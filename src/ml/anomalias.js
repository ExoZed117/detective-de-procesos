// =====================================================================
// DETECCIÓN DE ANOMALÍAS EN SERIES DE TIEMPO (z-score con ventana móvil)
//
// Para cada nuevo punto x calculamos:
//        z = (x - media_ventana) / desviación_ventana
// Si |z| supera el umbral (por defecto 3) el punto es una ANOMALÍA.
// Es decir: "este valor está a más de 3 desviaciones de lo normal reciente".
//
// Dos detalles que lo hacen más robusto:
//  1. La ventana NO incluye puntos ya marcados como anomalía. Así una fuga
//     de memoria (que sube y sube) no "contamina" la línea base y sigue
//     marcándose en vez de volverse "lo normal".
//  2. Si una anomalía dura demasiado (maxRacha puntos seguidos), asumimos
//     que es un cambio de régimen permanente y reiniciamos la línea base.
// =====================================================================

import { crearRNG, normal, entero } from './aleatorio.js'

export const PARAMS_DEFECTO = { ventana: 30, umbral: 3, minStd: 1, minMuestras: 10, maxRacha: 60 }

export class DetectorZScore {
  constructor(params = {}) {
    this.p = { ...PARAMS_DEFECTO, ...params }
    this.reiniciar()
  }

  reiniciar() {
    this.base = [] // últimos valores "normales"
    this.racha = 0 // anomalías consecutivas
  }

  /** Procesa un valor nuevo. Devuelve { z, anomalia }. */
  actualizar(x) {
    const { ventana, umbral, minStd, minMuestras, maxRacha } = this.p
    const n = this.base.length
    if (n < minMuestras) {
      this.base.push(x) // calentamiento: todavía no hay línea base confiable
      return { z: 0, anomalia: false }
    }
    const media = this.base.reduce((s, v) => s + v, 0) / n
    const varianza = this.base.reduce((s, v) => s + (v - media) ** 2, 0) / n
    const desv = Math.max(Math.sqrt(varianza), minStd) // piso para no dividir entre ~0
    const z = (x - media) / desv
    const anomalia = Math.abs(z) > umbral

    if (anomalia) {
      this.racha++
      if (this.racha > maxRacha) {
        this.base = [x] // nuevo régimen: reaprender la línea base
        this.racha = 0
      }
    } else {
      this.racha = 0
      this.base.push(x)
      if (this.base.length > ventana) this.base.shift()
    }
    return { z, anomalia }
  }
}

/** Aplica el detector a una serie completa. Devuelve { banderas, zs }. */
export function detectarSerie(serie, params = {}) {
  const d = new DetectorZScore(params)
  const banderas = []
  const zs = []
  for (const x of serie) {
    const r = d.actualizar(x)
    banderas.push(r.anomalia ? 1 : 0)
    zs.push(r.z)
  }
  return { banderas, zs }
}

// ---------------------------------------------------------------------
// Series sintéticas con anomalías inyectadas y ETIQUETADAS
// ---------------------------------------------------------------------

export const TIPOS_ANOMALIA = ['pico', 'fuga', 'caida', 'nivel']

/**
 * Genera una serie tipo "uso de CPU": nivel base + estacionalidad suave + ruido,
 * e inyecta anomalías de distintos tipos. Devuelve la etiqueta real de cada punto.
 *  - pico:  salto breve hacia arriba
 *  - fuga:  rampa creciente (como una fuga de memoria)
 *  - caida: caída brusca (como un proceso zombie que deja de trabajar)
 *  - nivel: cambio de nivel sostenido (CPU atascada al 100 %)
 */
export function generarSerieConAnomalias({ semilla = 1, largo = 300, nAnomalias = 4, ruido = 2 } = {}) {
  const rng = crearRNG(semilla)
  const valores = []
  for (let t = 0; t < largo; t++) {
    valores.push(40 + 3 * Math.sin((2 * Math.PI * t) / 80) + normal(rng, 0, ruido))
  }
  const etiquetas = new Array(largo).fill(0)
  const eventos = []

  // Cada anomalía ocupa un "carril" para que no se solapen.
  const inicioLibre = 45
  const carril = Math.floor((largo - inicioLibre - 10) / nAnomalias)
  for (let k = 0; k < nAnomalias; k++) {
    const tipo = TIPOS_ANOMALIA[entero(rng, 0, TIPOS_ANOMALIA.length - 1)]
    const duracion = { pico: entero(rng, 2, 4), fuga: entero(rng, 25, 35), caida: entero(rng, 6, 10), nivel: entero(rng, 15, 25) }[tipo]
    const inicio = inicioLibre + k * carril + entero(rng, 0, Math.max(0, carril - duracion - 5))
    const fin = Math.min(inicio + duracion - 1, largo - 1)
    const magnitud = entero(rng, 20, 35)
    for (let t = inicio; t <= fin; t++) {
      const progreso = (t - inicio + 1) / duracion
      if (tipo === 'pico') valores[t] += magnitud
      if (tipo === 'fuga') valores[t] += magnitud * 1.4 * progreso
      if (tipo === 'caida') valores[t] -= magnitud
      if (tipo === 'nivel') valores[t] += magnitud * 0.8
      etiquetas[t] = 1
    }
    eventos.push({ tipo, inicio, fin })
  }
  return { valores, etiquetas, eventos }
}

/** Precision / recall / F1 a nivel de PUNTO. */
export function metricasPunto(etiquetas, banderas) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  etiquetas.forEach((real, i) => {
    if (real && banderas[i]) tp++
    else if (!real && banderas[i]) fp++
    else if (real && !banderas[i]) fn++
    else tn++
  })
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
  return { tp, fp, fn, tn, precision, recall, f1 }
}

/** Un evento cuenta como detectado si se marca al menos un punto dentro de él. */
export function eventosDetectados(eventos, banderas) {
  return eventos.map((e) => ({ ...e, detectado: banderas.slice(e.inicio, e.fin + 1).some(Boolean) }))
}

/** Evalúa el detector sobre un lote de series con distintas semillas. */
export function evaluarDetector(params = {}, { nSeries = 30, semillaBase = 100, largo = 300 } = {}) {
  const total = { tp: 0, fp: 0, fn: 0, tn: 0 }
  let eventosTotal = 0
  let eventosOk = 0
  const porTipo = Object.fromEntries(TIPOS_ANOMALIA.map((t) => [t, { total: 0, detectados: 0 }]))
  for (let s = 0; s < nSeries; s++) {
    const { valores, etiquetas, eventos } = generarSerieConAnomalias({ semilla: semillaBase + s, largo })
    const { banderas } = detectarSerie(valores, params)
    const m = metricasPunto(etiquetas, banderas)
    for (const k of Object.keys(total)) total[k] += m[k]
    for (const e of eventosDetectados(eventos, banderas)) {
      eventosTotal++
      porTipo[e.tipo].total++
      if (e.detectado) {
        eventosOk++
        porTipo[e.tipo].detectados++
      }
    }
  }
  const precision = total.tp + total.fp === 0 ? 0 : total.tp / (total.tp + total.fp)
  const recall = total.tp + total.fn === 0 ? 0 : total.tp / (total.tp + total.fn)
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
  return {
    ...total, precision, recall, f1, nSeries,
    eventosTotal, eventosOk, recallEventos: eventosTotal ? eventosOk / eventosTotal : 0, porTipo,
  }
}
