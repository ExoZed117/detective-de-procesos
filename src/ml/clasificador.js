// =====================================================================
// CLASIFICADOR DE INTENCIONES = preprocesamiento + TF-IDF + Naive Bayes
// Es la pieza que usa el chat del "Asistente detective".
// =====================================================================

import { preprocesar, tokensSuperficie } from './preprocesamiento.js'
import { VectorizadorTfidf } from './tfidf.js'
import { NaiveBayesMultinomial } from './naiveBayes.js'

/** Si la mejor intención tiene menos confianza que esto, decimos "no entendí". */
export const UMBRAL_CONFIANZA = 0.4

/**
 * Entrena un clasificador con ejemplos [{ texto, intencion }].
 * Devuelve un objeto con el método `predecir(texto)`.
 */
export function entrenarClasificador(ejemplos, { alpha = 1, umbral = UMBRAL_CONFIANZA } = {}) {
  // Vocabulario "de superficie" (palabras sin stemmear) para corregir ortografía.
  // Solo entran palabras que aparecen >= 3 veces: así las faltas de ortografía
  // del propio dataset ("proseso") NO cuentan como palabras válidas.
  const frecuencias = new Map()
  for (const e of ejemplos) {
    for (const t of tokensSuperficie(e.texto)) frecuencias.set(t, (frecuencias.get(t) ?? 0) + 1)
  }
  const vocabularioOrtografico = new Set([...frecuencias].filter(([, n]) => n >= 3).map(([t]) => t))

  // Los ejemplos de entrenamiento también se "limpian" con la corrección ortográfica.
  const documentos = ejemplos.map((e) => preprocesar(e.texto, vocabularioOrtografico))
  const etiquetas = ejemplos.map((e) => e.intencion)

  const vectorizador = new VectorizadorTfidf().ajustar(documentos)
  const vectores = documentos.map((d) => vectorizador.transformar(d))
  const nb = new NaiveBayesMultinomial(alpha).ajustar(vectores, etiquetas, vectorizador.vocabulario.size)

  return {
    vectorizador,
    nb,
    umbral,
    vocabularioOrtografico,
    clases: nb.clases,

    /** Clasifica una frase. `entendido` es false si la confianza es baja. */
    predecir(texto) {
      const tokens = preprocesar(texto, vocabularioOrtografico)
      const conocidas = vectorizador.contarConocidas(tokens)
      const ranking = nb.clases
        .map((c, i) => ({ intencion: c, probabilidad: 0, i }))
      if (conocidas === 0) {
        // Ninguna palabra conocida: no hay evidencia, no adivinamos.
        return { intencion: null, mejor: null, confianza: 0, entendido: false, tokens, ranking: [] }
      }
      const probs = nb.probabilidades(vectorizador.transformar(tokens))
      ranking.forEach((r) => (r.probabilidad = probs[r.i]))
      ranking.sort((a, b) => b.probabilidad - a.probabilidad)
      const mejor = ranking[0]
      const entendido = mejor.probabilidad >= umbral
      return {
        intencion: entendido ? mejor.intencion : null,
        mejor: mejor.intencion,
        confianza: mejor.probabilidad,
        entendido,
        tokens,
        ranking: ranking.map(({ intencion, probabilidad }) => ({ intencion, probabilidad })),
      }
    },
  }
}
