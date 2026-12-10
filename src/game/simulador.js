// =====================================================================
// SIMULADOR DE LA COMPUTADORA
// Cada segundo ("tick") actualiza CPU y RAM de cada proceso con ruido
// aleatorio, aplica el comportamiento del culpable y pasa cada serie de
// tiempo por el detector de anomalías (z-score con ventana móvil).
// No depende de React: se puede probar desde la consola.
// =====================================================================

import { crearRNG, normal } from '../ml/aleatorio.js'
import { DetectorZScore } from '../ml/anomalias.js'

export const RAM_TOTAL = 8192 // MB que tiene la computadora simulada
export const RAM_SISTEMA = 900 // MB reservados por el kernel y el sistema
export const LARGO_HISTORIAL = 60 // segundos que se muestran en las gráficas
const CALENTAMIENTO = 45 // segundos "silenciosos" para que el detector aprenda lo normal

const PARAMS_CPU = { umbral: 3.5, minStd: 1.5 }
const PARAMS_RAM = { umbral: 3.5, minStd: 8 }

const nuevoHistorial = () => ({ cpu: [], ram: [], aCpu: [], aRam: [] })

function empujar(h, cpu, ram, aCpu, aRam) {
  h.cpu.push(cpu)
  h.ram.push(ram)
  h.aCpu.push(aCpu)
  h.aRam.push(aRam)
  if (h.cpu.length > LARGO_HISTORIAL) for (const k of Object.keys(h)) h[k].shift()
}

export class Simulador {
  constructor(caso, semilla = 7) {
    this.caso = caso
    this.rng = crearRNG(semilla)
    this.t = -CALENTAMIENTO
    this.resuelto = false
    this.errores = 0
    this.pistas = 0
    this.alertas = [] // { t, pid, nombre, metrica, z }
    this.eventos = [] // mensajes de bitácora

    this.procesos = caso.procesos.map((def) => this._crearProceso(def))
    for (const d of caso.decoys ?? []) {
      const p = this.procesos.find((x) => x.nombre === d.nombre)
      if (p) p.comportamientos = [...p.comportamientos, ...d.comportamientos]
    }
    this.total = {
      hist: nuevoHistorial(),
      detCpu: new DetectorZScore(PARAMS_CPU),
      detRam: new DetectorZScore(PARAMS_RAM),
      rachaCpu: 0,
      rachaRam: 0,
    }

    // El culpable se calcula una sola vez; si es zombie, la solución es su padre.
    const culpable = this.procesos.find((p) => p.culpable)
    this.pidCulpable = culpable.pid
    this.pidSolucion = caso.solucion?.pidEs === 'padre' ? culpable.ppid : culpable.pid

    while (this.t < 0) this.tick() // calentamiento (el tiempo de juego arranca en 0)
  }

  _crearProceso(def) {
    return {
      ...def,
      cpuBase: def.cpu,
      ramBase: def.ram,
      comportamientos: def.comportamientos ?? [],
      ramExtra: 0,
      deriva: 0,
      zombie: false,
      estado: 'S',
      anomalia: { cpu: false, ram: false },
      hist: nuevoHistorial(),
      detCpu: new DetectorZScore(PARAMS_CPU),
      detRam: new DetectorZScore(PARAMS_RAM),
      rachaCpu: 0,
      rachaRam: 0,
    }
  }

  /** Avanza la simulación 1 segundo. */
  tick() {
    this.t++
    for (const p of this.procesos) {
      this._actualizarProceso(p)
      this._detectar(p, p.detCpu, p.detRam, p.hist, p)
    }
    // Totales del sistema
    const sumaCpu = this.procesos.reduce((s, p) => s + p.cpu, 0) + 2
    const cpu = Math.min(100, sumaCpu)
    const ram = Math.min(RAM_TOTAL, this.procesos.reduce((s, p) => s + p.ram, 0) + RAM_SISTEMA)
    this.cpuTotal = cpu
    this.ramTotal = ram
    this._detectar({ cpu, ram }, this.total.detCpu, this.total.detRam, this.total.hist, this.total)
  }

  _actualizarProceso(p) {
    if (p.zombie) {
      p.cpu = 0
      p.estado = 'Z'
      return
    }
    const rng = this.rng
    let cpu = p.cpuBase + normal(rng, 0, Math.max(0.4, p.cpuBase * 0.08))
    p.deriva = Math.max(-0.03 * p.ramBase, Math.min(0.03 * p.ramBase, p.deriva + normal(rng, 0, p.ramBase * 0.0015)))

    for (const c of p.comportamientos) {
      if (this.t < c.inicio) continue
      if (c.tipo === 'fuga') {
        p.ramExtra += c.tasa * (0.8 + 0.4 * rng()) // crece sin parar
        cpu += Math.min(8, (this.t - c.inicio) * 0.2)
      } else if (c.tipo === 'cpu_alta') {
        const rampa = Math.min(1, (this.t - c.inicio + 1) / 3)
        cpu = p.cpuBase + (c.nivel - p.cpuBase) * rampa + normal(rng, 0, 1.5)
      } else if (c.tipo === 'pico' && this.t < c.fin) {
        cpu += c.altura // pico temporal (falsa alarma)
      } else if (c.tipo === 'zombie') {
        p.zombie = true
        p.cpu = 0
        p.estado = 'Z'
        return
      }
    }
    p.cpu = Math.max(0, Math.min(100, cpu))
    p.ram = Math.max(1, p.ramBase + p.deriva + p.ramExtra)
    p.estado = p.cpu > 1 ? 'R' : 'S'
  }

  /** Pasa los valores actuales por los detectores y guarda historial/alertas. */
  _detectar(valores, detCpu, detRam, hist, dueno) {
    const rc = detCpu.actualizar(valores.cpu)
    const rr = detRam.actualizar(valores.ram)
    dueno.rachaCpu = rc.anomalia ? dueno.rachaCpu + 1 : 0
    dueno.rachaRam = rr.anomalia ? dueno.rachaRam + 1 : 0
    empujar(hist, valores.cpu, valores.ram, rc.anomalia, rr.anomalia)

    if (dueno.anomalia) {
      // Para procesos: se confirma la alerta con 2 puntos seguidos (menos falsos positivos).
      const antes = { ...dueno.anomalia }
      dueno.anomalia = { cpu: dueno.rachaCpu >= 2, ram: dueno.rachaRam >= 2 }
      if (this.t >= 0) {
        if (dueno.anomalia.cpu && !antes.cpu) this._alerta(dueno, 'CPU', rc.z)
        if (dueno.anomalia.ram && !antes.ram) this._alerta(dueno, 'RAM', rr.z)
      }
    }
  }

  _alerta(p, metrica, z) {
    const alerta = { t: this.t, pid: p.pid, nombre: p.nombre, metrica, z }
    this.alertas.unshift(alerta)
    this.alertas = this.alertas.slice(0, 20)
  }

  // ---------------- Acciones del jugador ----------------

  buscar(pid) {
    return this.procesos.find((p) => p.pid === pid)
  }

  /** Puntaje actual si se resolviera ahora. */
  calcularPuntos() {
    const bonus = Math.max(0, Math.round(((120 - this.t) / 120) * 50))
    const total = this.caso.puntos + bonus - this.pistas * 20 - this.errores * 30
    return { base: this.caso.puntos, bonus, penalPistas: this.pistas * 20, penalErrores: this.errores * 30, total: Math.max(20, total) }
  }

  /** Intenta cerrar un proceso. Devuelve { ok, resuelto, mensaje }. */
  matar(pid) {
    const p = this.buscar(pid)
    if (!p) return { ok: false, mensaje: `kill: (${pid}): no existe ese proceso` }
    if (p.protegido) return { ok: false, mensaje: `kill: (${pid}): acceso denegado. ${p.nombre} es un proceso protegido del kernel` }
    if (p.zombie) {
      return {
        ok: false,
        mensaje: `${p.nombre} (PID ${pid}) es un ZOMBIE: ya está muerto y no responde a kill. Pista: busca a su proceso padre (PPID ${p.ppid}).`,
      }
    }
    if (this.resuelto) {
      this.procesos = this.procesos.filter((x) => x.pid !== pid)
      return { ok: true, mensaje: `Proceso ${p.nombre} (PID ${pid}) terminado.` }
    }
    if (pid === this.pidSolucion) {
      // Se retira al culpable y, si era zombie, también al padre.
      this.procesos = this.procesos.filter((x) => x.pid !== this.pidSolucion && x.pid !== this.pidCulpable)
      this.resuelto = true
      return { ok: true, resuelto: true, puntos: this.calcularPuntos(), mensaje: `Proceso ${p.nombre} (PID ${pid}) terminado. ¡Caso resuelto!` }
    }
    // Cerró un proceso inocente
    this.procesos = this.procesos.filter((x) => x.pid !== pid)
    this.errores++
    return { ok: true, errorJuego: true, mensaje: `Terminaste ${p.nombre} (PID ${pid}), pero NO era el culpable. −30 puntos.` }
  }

  /** Pide una pista (cuesta 20 puntos). Devuelve el texto o null si ya no hay más. */
  pedirPista() {
    const pistas = this.caso.pistas
    const i = Math.min(this.pistas, pistas.length - 1)
    if (this.pistas < pistas.length) this.pistas++
    return { texto: pistas[i], numero: i + 1, total: pistas.length }
  }

  // ---------------- Consultas para el chat y la terminal ----------------

  /** Procesos ordenados por una métrica ('cpu' | 'ram'), de mayor a menor. */
  ordenados(metrica = 'cpu') {
    return [...this.procesos].sort((a, b) => b[metrica] - a[metrica])
  }

  /** Procesos con alerta de anomalía activa. */
  sospechosos() {
    return this.procesos.filter((p) => p.anomalia.cpu || p.anomalia.ram || p.zombie)
  }

  get ramLibre() {
    return RAM_TOTAL - this.ramTotal
  }
}
