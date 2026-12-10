// =====================================================================
// TERMINAL SIMULADA
// `ejecutarComando(linea, sim)` interpreta un comando y devuelve:
//   { lineas: [{ texto, tipo }], limpiar?: boolean, resultadoKill?: {...} }
// tipo: 'ok' | 'err' | 'info' | 'normal'
// Soporta tuberías sencillas:  ps | grep chrome
// =====================================================================

import { RAM_TOTAL } from './simulador.js'

const L = (texto, tipo = 'normal') => ({ texto, tipo })

export const AYUDA_COMANDOS = [
  ['ps', 'lista todos los procesos (PID, PPID, estado, CPU, RAM)'],
  ['top', 'procesos ordenados por uso de CPU'],
  ['free', 'muestra la memoria RAM usada y libre'],
  ['kill <PID>', 'cierra el proceso con ese número (PID)'],
  ['uptime', 'tiempo que lleva encendida la computadora'],
  ['whoami', 'quién eres en esta computadora'],
  ['grep <texto>', 'filtra líneas; se usa con tubería: ps | grep chrome'],
  ['man <comando>', 'explica un comando'],
  ['clear', 'limpia la pantalla'],
]

const MANUAL = {
  ps: 'ps (process status): muestra una "foto" de los procesos. PID = número único, PPID = PID de su padre, EST = estado (R corriendo, S durmiendo, Z zombie).',
  top: 'top: como ps, pero ordenado por uso de CPU, para ver quién consume más.',
  free: 'free: muestra cuánta memoria RAM hay en total, cuánta se usa y cuánta queda libre.',
  kill: 'kill <PID>: pide al sistema operativo que termine el proceso con ese PID. Ejemplo: kill 1234. Ojo: ¡cerrar el proceso equivocado tiene consecuencias!',
  uptime: 'uptime: cuánto tiempo lleva la computadora encendida.',
  whoami: 'whoami: muestra tu usuario actual.',
  grep: 'grep <texto>: deja solo las líneas que contienen el texto. Ejemplo: ps | grep chrome',
  clear: 'clear: borra la pantalla de la terminal.',
}

const fmt = (n, d = 1) => n.toFixed(d)

function tablaProcesos(procesos) {
  const filas = procesos.map((p) =>
    [String(p.pid).padStart(5), String(p.ppid).padStart(5), `  ${p.estado}  `, fmt(p.cpu).padStart(6), fmt(p.ram, 0).padStart(8), '  ' + p.nombre].join(' '),
  )
  const encabezado = '  PID  PPID  EST   %CPU  RAM(MB)  NOMBRE'
  return [L(encabezado, 'info'), ...filas.map((f, i) => L(f, procesos[i].zombie ? 'err' : 'normal'))]
}

const segundosATexto = (s) => {
  const m = Math.floor(s / 60)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** Ejecuta UN comando (sin tuberías). */
function ejecutarSimple(linea, sim) {
  const partes = linea.trim().split(/\s+/)
  const cmd = partes[0]
  const args = partes.slice(1)

  switch (cmd) {
    case 'help':
    case 'ayuda':
      return { lineas: [L('Comandos disponibles:', 'info'), ...AYUDA_COMANDOS.map(([c, d]) => L(`  ${c.padEnd(15)} ${d}`))] }
    case 'ps':
      return { lineas: tablaProcesos([...sim.procesos].sort((a, b) => a.pid - b.pid)) }
    case 'top': {
      const orden = sim.ordenados('cpu').slice(0, 10)
      return {
        lineas: [
          L(`top - activo ${segundosATexto(Math.max(0, sim.t))} | tareas: ${sim.procesos.length} | CPU: ${fmt(sim.cpuTotal)}% | RAM: ${fmt(sim.ramTotal / 1024, 2)}/${fmt(RAM_TOTAL / 1024, 1)} GB`, 'info'),
          ...tablaProcesos(orden),
        ],
      }
    }
    case 'free':
      return {
        lineas: [
          L('              total     usado     libre   (MB)', 'info'),
          L(`Mem:    ${String(RAM_TOTAL).padStart(10)}${fmt(sim.ramTotal, 0).padStart(10)}${fmt(sim.ramLibre, 0).padStart(10)}`),
          L(`Uso de RAM: ${fmt((sim.ramTotal / RAM_TOTAL) * 100, 0)}%`),
        ],
      }
    case 'uptime':
      return { lineas: [L(`activo desde hace ${segundosATexto(Math.max(0, sim.t))}`)] }
    case 'whoami':
      return { lineas: [L('detective', 'ok')] }
    case 'man':
      if (!args[0]) return { lineas: [L('man: ¿qué comando quieres consultar? Ejemplo: man kill', 'err')] }
      return { lineas: [L(MANUAL[args[0]] ?? `man: no hay manual para "${args[0]}"`, MANUAL[args[0]] ? 'normal' : 'err')] }
    case 'clear':
      return { lineas: [], limpiar: true }
    case 'echo':
      return { lineas: [L(args.join(' '))] }
    case 'kill': {
      const objetivo = args.filter((a) => !a.startsWith('-'))[0]
      if (!objetivo) return { lineas: [L('uso: kill <PID>   (ejemplo: kill 1234)', 'err')] }
      if (!/^\d+$/.test(objetivo)) {
        return { lineas: [L(`kill: "${objetivo}" no es un PID. Usa el NÚMERO del proceso (mira la columna PID con ps).`, 'err')] }
      }
      const r = sim.matar(Number(objetivo))
      return {
        lineas: [L(r.mensaje, r.resuelto ? 'ok' : r.errorJuego || !r.ok ? 'err' : 'ok')],
        resultadoKill: r,
      }
    }
    case '':
      return { lineas: [] }
    default:
      return { lineas: [L(`${cmd}: comando no encontrado. Escribe "help" para ver los comandos.`, 'err')] }
  }
}

/** Ejecuta una línea completa, con soporte para `| grep`. */
export function ejecutarComando(linea, sim) {
  const segmentos = linea.split('|').map((s) => s.trim())
  const resultado = ejecutarSimple(segmentos[0], sim)
  for (const seg of segmentos.slice(1)) {
    const [cmd, ...resto] = seg.split(/\s+/)
    if (cmd !== 'grep' || resto.length === 0) {
      return { lineas: [L('Solo se admite la tubería con grep. Ejemplo: ps | grep chrome', 'err')] }
    }
    const texto = resto.join(' ').toLowerCase()
    resultado.lineas = resultado.lineas.filter((l, i) => i === 0 || l.texto.toLowerCase().includes(texto))
  }
  return resultado
}
