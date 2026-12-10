// =====================================================================
// NAIVE BAYES MULTINOMIAL implementado desde cero
//
// Idea: elegimos la clase c que maximiza  P(c) * Π P(palabra | c)
// Trabajamos con LOGARITMOS para evitar números diminutos:
//
//   log P(c | frase) ∝ log P(c) + Σ peso_i * log P(palabra_i | c)
//
// donde  P(palabra_i | c) = (suma de pesos de la palabra en la clase c + α)
//                           / (suma total de pesos de la clase c + α * |V|)
//
// α = 1 es el suavizado de Laplace: evita probabilidad 0 para palabras que
// nunca se vieron en una clase. En vez de conteos enteros usamos los pesos
// TF-IDF (así se hace en la práctica con "TF-IDF + NB").
// =====================================================================

export class NaiveBayesMultinomial {
  constructor(alpha = 1) {
    this.alpha = alpha
    this.clases = []
    this.logPrior = [] // log P(c)
    this.logVerosimilitud = [] // [clase][palabra] = log P(palabra | c)
  }

  /**
   * @param {Map<number, number>[]} vectores  vectores TF-IDF dispersos
   * @param {string[]} etiquetas              clase de cada vector
   * @param {number} tamVocabulario           |V|
   */
  ajustar(vectores, etiquetas, tamVocabulario) {
    this.clases = [...new Set(etiquetas)].sort()
    const nClases = this.clases.length
    const indiceClase = new Map(this.clases.map((c, i) => [c, i]))

    const conteos = Array.from({ length: nClases }, () => new Float64Array(tamVocabulario))
    const totales = new Float64Array(nClases)
    const ejemplos = new Float64Array(nClases)

    vectores.forEach((vec, k) => {
      const c = indiceClase.get(etiquetas[k])
      ejemplos[c]++
      for (const [i, peso] of vec) {
        conteos[c][i] += peso
        totales[c] += peso
      }
    })

    this.logPrior = Array.from(ejemplos, (n) => Math.log(n / vectores.length))
    this.logVerosimilitud = conteos.map((fila, c) => {
      const denom = totales[c] + this.alpha * tamVocabulario
      return Float64Array.from(fila, (n) => Math.log((n + this.alpha) / denom))
    })
    return this
  }

  /** Devuelve las probabilidades posteriores (suman 1) de cada clase. */
  probabilidades(vector) {
    const logPost = this.clases.map((_, c) => {
      let s = this.logPrior[c]
      for (const [i, peso] of vector) s += peso * this.logVerosimilitud[c][i]
      return s
    })
    // softmax estable: restamos el máximo antes de exponenciar
    const max = Math.max(...logPost)
    const exps = logPost.map((l) => Math.exp(l - max))
    const suma = exps.reduce((a, b) => a + b, 0)
    return exps.map((e) => e / suma)
  }
}
