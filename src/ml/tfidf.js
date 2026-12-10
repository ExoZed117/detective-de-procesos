// =====================================================================
// TF-IDF implementado desde cero
//
//   TF  (frecuencia del término): cuántas veces aparece la palabra en la frase.
//   IDF (frecuencia inversa de documento): palabras raras pesan más.
//       idf(t) = ln((1 + N) / (1 + df(t))) + 1      (suavizado, nunca es 0)
//   Peso = TF * IDF   (sin normalizar, ver comentario en `transformar`).
//
// Los vectores son DISPERSOS: Map<índiceDePalabra, peso>.
// =====================================================================

export class VectorizadorTfidf {
  constructor() {
    this.vocabulario = new Map() // palabra -> índice
    this.idf = [] // índice -> idf
  }

  /** Aprende el vocabulario y el IDF a partir de documentos ya tokenizados. */
  ajustar(documentos) {
    const df = new Map() // en cuántos documentos aparece cada palabra
    for (const doc of documentos) {
      for (const palabra of new Set(doc)) df.set(palabra, (df.get(palabra) ?? 0) + 1)
    }
    const N = documentos.length
    this.vocabulario = new Map()
    this.idf = []
    for (const [palabra, frecuencia] of [...df.entries()].sort()) {
      this.vocabulario.set(palabra, this.idf.length)
      this.idf.push(Math.log((1 + N) / (1 + frecuencia)) + 1)
    }
    return this
  }

  /**
   * Convierte un documento tokenizado en un vector disperso TF-IDF.
   * NO normalizamos (norma L2) a propósito: Naive Bayes necesita que el peso
   * total de la frase refleje cuánta evidencia hay; si se normaliza, las
   * probabilidades salen planas y el modelo nunca está "seguro".
   */
  transformar(tokens) {
    const vector = new Map()
    for (const t of tokens) {
      const i = this.vocabulario.get(t)
      if (i !== undefined) vector.set(i, (vector.get(i) ?? 0) + 1) // TF (conteo)
    }
    for (const [i, tf] of vector) vector.set(i, tf * this.idf[i]) // TF * IDF
    return vector
  }

  /** Cuántas palabras de la frase existen en el vocabulario aprendido. */
  contarConocidas(tokens) {
    return tokens.filter((t) => this.vocabulario.has(t)).length
  }
}
