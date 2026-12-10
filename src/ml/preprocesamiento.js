// =====================================================================
// PREPROCESAMIENTO DE TEXTO EN ESPAÑOL
// Pipeline (cada paso es una función pura y se muestra en el Laboratorio):
//   1. minúsculas
//   2. quitar tildes
//   3. quitar signos de puntuación
//   4. tokenización
//   5. normalizar jerga ("ke" -> "que", "grax" -> "gracias")
//   6. quitar stopwords y números
//   7. corrección ortográfica ligera (distancia de Levenshtein)
//   8. stemming simple (recorte de sufijos)
// =====================================================================

/** Palabras vacías: aparecen en casi todas las frases y no ayudan a clasificar. */
export const STOPWORDS = new Set([
  'a', 'al', 'algo', 'algun', 'alguna', 'algunas', 'alguno', 'algunos', 'ante', 'antes', 'aqui',
  'como', 'con', 'contra', 'cual', 'cuales', 'cuando', 'de', 'del', 'desde', 'donde', 'e', 'el',
  'ella', 'ellas', 'ellos', 'en', 'entre', 'era', 'eres', 'es', 'esa', 'ese', 'eso', 'esta',
  'estan', 'estar', 'estas', 'este', 'esto', 'estos', 'fue', 'ha', 'hay', 'la', 'las', 'le', 'les',
  'lo', 'los', 'me', 'mi', 'mis', 'mucho', 'muy', 'nada', 'ni', 'no', 'nos', 'o', 'os', 'otra',
  'otro', 'para', 'pero', 'por', 'porque', 'que', 'quien', 'quienes', 'se', 'ser', 'si', 'sin',
  'sobre', 'son', 'soy', 'su', 'sus', 'tambien', 'te', 'ti', 'todo', 'todos', 'tu', 'tus', 'un',
  'una', 'unas', 'uno', 'unos', 'y', 'ya', 'yo', 'puedo', 'quiero', 'tengo', 'tiene',
])

/** Jerga y abreviaturas comunes en chats -> forma estándar. */
export const JERGA = {
  ke: 'que', q: 'que', k: 'que', xq: 'porque', pq: 'porque', porq: 'porque',
  grax: 'gracias', gracia: 'gracias', ola: 'hola', olaa: 'hola', buenaas: 'buenas',
  xfa: 'favor', porfa: 'favor', pls: 'favor', nose: 'no', pa: 'para',
}

/** Sufijos que recortamos (de más largo a más corto) para el stemming simple. */
const SUFIJOS = [
  'amientos', 'imientos', 'amiento', 'imiento', 'aciones', 'uciones', 'acion', 'ucion',
  'ante', 'antes', 'mente', 'ando', 'iendo', 'ados', 'adas',
  'idos', 'idas', 'ado', 'ada', 'ido', 'ida', 'ar', 'er', 'ir', 'es', 'os', 'as', 'an', 'en',
  's', 'a', 'o', 'e',
]

// ---------- Pasos individuales ----------

export const aMinusculas = (texto) => texto.toLowerCase()

/** "¿Qué es un proceso?" -> "¿Que es un proceso?" (NFD separa la tilde de la letra). */
export const quitarTildes = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Cambia todo lo que no sea letra o número por espacios. */
export const quitarSignos = (texto) => texto.replace(/[^a-z0-9\s]/g, ' ')

export const tokenizar = (texto) => texto.split(/\s+/).filter(Boolean)

export const normalizarJerga = (tokens) => tokens.map((t) => JERGA[t] ?? t)

/** Elimina stopwords y tokens que son solo números. */
export const quitarStopwords = (tokens) =>
  tokens.filter((t) => !STOPWORDS.has(t) && !/^\d+$/.test(t))

/** Distancia de Levenshtein: cuántas ediciones separan dos palabras. */
export function levenshtein(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1))
      diagonal = temp
    }
  }
  return prev[b.length]
}

/**
 * Corrige faltas de ortografía comparando contra el vocabulario del dataset.
 * Solo corrige palabras desconocidas de 4+ letras con 1 edición de distancia
 * (2 si la palabra es larga), para no "arreglar" lo que no hay que arreglar.
 */
export function corregirOrtografia(tokens, vocabulario) {
  if (!vocabulario) return tokens
  return tokens.map((t) => {
    if (t.length < 4 || vocabulario.has(t)) return t
    const maxDist = t.length >= 8 ? 2 : 1
    let mejor = t
    let mejorDist = maxDist + 1
    for (const palabra of vocabulario) {
      if (Math.abs(palabra.length - t.length) > maxDist) continue
      const d = levenshtein(t, palabra)
      if (d < mejorDist) {
        mejorDist = d
        mejor = palabra
      }
    }
    return mejorDist <= maxDist ? mejor : t
  })
}

/** Stemming simple: quita el primer sufijo que coincida, dejando al menos 2 letras. */
export function stem(token) {
  for (const suf of SUFIJOS) {
    if (token.length - suf.length >= 2 && token.endsWith(suf)) {
      return token.slice(0, -suf.length)
    }
  }
  return token
}

export const aplicarStemming = (tokens) => tokens.map(stem)

// ---------- Pipeline completo ----------

/**
 * Ejecuta el pipeline y devuelve CADA paso intermedio (para mostrarlo en el
 * Laboratorio de IA). `vocabulario` es opcional: sin él no se corrige ortografía.
 */
export function preprocesarPasos(texto, vocabulario = null) {
  const p1 = aMinusculas(texto)
  const p2 = quitarTildes(p1)
  const p3 = quitarSignos(p2)
  const p4 = tokenizar(p3)
  const p5 = normalizarJerga(p4)
  const p6 = quitarStopwords(p5)
  const p7 = corregirOrtografia(p6, vocabulario)
  const p8 = aplicarStemming(p7)
  return [
    { id: 'original', nombre: 'Texto original', resultado: texto },
    { id: 'minusculas', nombre: '1. Minúsculas', resultado: p1 },
    { id: 'tildes', nombre: '2. Sin tildes', resultado: p2 },
    { id: 'signos', nombre: '3. Sin signos', resultado: p3.replace(/\s+/g, ' ').trim() },
    { id: 'tokens', nombre: '4. Tokenización', resultado: p4 },
    { id: 'jerga', nombre: '5. Normalizar jerga', resultado: p5 },
    { id: 'stopwords', nombre: '6. Sin stopwords', resultado: p6 },
    { id: 'ortografia', nombre: '7. Corrección ortográfica', resultado: p7 },
    { id: 'stemming', nombre: '8. Stemming', resultado: p8 },
  ]
}

/** Versión corta: devuelve solo los tokens finales (stems). */
export function preprocesar(texto, vocabulario = null) {
  const pasos = preprocesarPasos(texto, vocabulario)
  return pasos[pasos.length - 1].resultado
}

/** Tokens "de superficie" (antes del stemming): sirven para armar el vocabulario ortográfico. */
export function tokensSuperficie(texto) {
  const pasos = preprocesarPasos(texto, null)
  return pasos[6].resultado
}

