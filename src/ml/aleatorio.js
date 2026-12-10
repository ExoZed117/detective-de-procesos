// =====================================================================
// Generador de números pseudoaleatorios con SEMILLA (reproducible).
// Usamos mulberry32: pequeño, rápido y suficiente para este proyecto.
// Con la misma semilla siempre obtenemos la misma división train/test
// y las mismas series sintéticas, así los resultados se pueden repetir
// ante el jurado.
// =====================================================================

/** Crea un generador que devuelve números en [0, 1). */
export function crearRNG(semilla = 42) {
  let a = semilla >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Número con distribución normal N(media, desv) usando Box-Muller. */
export function normal(rng, media = 0, desv = 1) {
  const u = Math.max(rng(), 1e-12)
  const v = rng()
  return media + desv * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Entero aleatorio en [min, max] (ambos incluidos). */
export function entero(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1))
}

/** Baraja un arreglo (Fisher-Yates) sin modificar el original. */
export function barajar(arreglo, rng) {
  const copia = [...arreglo]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}
