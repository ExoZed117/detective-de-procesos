// =====================================================================
// EVALUACIÓN DEL CLASIFICADOR
//  - División train/test estratificada (80/20) con semilla fija
//  - Accuracy, precision, recall y F1 por clase y macro
//  - Matriz de confusión
// =====================================================================

import { crearRNG, barajar } from './aleatorio.js'
import { entrenarClasificador } from './clasificador.js'

/**
 * Divide los ejemplos 80/20 conservando la proporción de cada intención
 * (estratificado). La semilla fija hace el resultado reproducible.
 */
export function dividirTrainTest(ejemplos, proporcionTest = 0.2, semilla = 42) {
  const rng = crearRNG(semilla)
  const porClase = new Map()
  for (const e of ejemplos) {
    if (!porClase.has(e.intencion)) porClase.set(e.intencion, [])
    porClase.get(e.intencion).push(e)
  }
  const train = []
  const test = []
  for (const clase of [...porClase.keys()].sort()) {
    const mezclados = barajar(porClase.get(clase), rng)
    const nTest = Math.max(1, Math.round(mezclados.length * proporcionTest))
    test.push(...mezclados.slice(0, nTest))
    train.push(...mezclados.slice(nTest))
  }
  return { train, test }
}

/** Calcula todas las métricas a partir de etiquetas reales y predichas. */
export function calcularMetricas(reales, predichas, clases) {
  const n = clases.length
  const idx = new Map(clases.map((c, i) => [c, i]))
  const matriz = Array.from({ length: n }, () => new Array(n).fill(0)) // [real][predicha]
  reales.forEach((r, k) => matriz[idx.get(r)][idx.get(predichas[k])]++)

  const porClase = clases.map((clase, c) => {
    const tp = matriz[c][c]
    const fp = matriz.reduce((s, fila, r) => s + (r === c ? 0 : fila[c]), 0)
    const fn = matriz[c].reduce((s, v, p) => s + (p === c ? 0 : v), 0)
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
    return { clase, precision, recall, f1, soporte: tp + fn }
  })

  const promedio = (campo) => porClase.reduce((s, c) => s + c[campo], 0) / n
  const aciertos = matriz.reduce((s, fila, i) => s + fila[i], 0)
  return {
    accuracy: aciertos / reales.length,
    macro: { precision: promedio('precision'), recall: promedio('recall'), f1: promedio('f1') },
    porClase,
    matriz,
    clases,
    total: reales.length,
  }
}

/** Entrena con el 80% y evalúa con el 20%. Devuelve métricas y detalle de errores. */
export function evaluarClasificador(ejemplos, { semilla = 42, alpha = 1 } = {}) {
  const { train, test } = dividirTrainTest(ejemplos, 0.2, semilla)
  const modelo = entrenarClasificador(train, { alpha })
  const clases = [...new Set(ejemplos.map((e) => e.intencion))].sort()

  const predichas = test.map((e) => modelo.predecir(e.texto).mejor ?? clases[0])
  const metricas = calcularMetricas(test.map((e) => e.intencion), predichas, clases)
  const errores = test
    .map((e, k) => ({ texto: e.texto, real: e.intencion, predicha: predichas[k] }))
    .filter((e) => e.real !== e.predicha)

  return { ...metricas, errores, nTrain: train.length, nTest: test.length, semilla, vocabulario: modelo.vectorizador.vocabulario.size }
}
