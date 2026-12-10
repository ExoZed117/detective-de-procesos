// =====================================================================
// PROGRESO, PUNTAJE E INSIGNIAS (se guarda en localStorage del navegador)
// =====================================================================

const CLAVE = 'eduso-detective-progreso-v1'

export const INSIGNIAS = [
  { id: 'primer_caso', icono: '🔍', nombre: 'Primer caso', descripcion: 'Resuelve tu primer caso', cumple: (p) => Object.keys(p.resueltos).length >= 1 },
  { id: 'sin_pistas', icono: '🧠', nombre: 'Mente brillante', descripcion: 'Resuelve un caso sin pedir pistas', cumple: (p) => Object.values(p.resueltos).some((r) => r.pistas === 0) },
  { id: 'perfecto', icono: '💎', nombre: 'Caso perfecto', descripcion: 'Sin pistas y sin errores', cumple: (p) => Object.values(p.resueltos).some((r) => r.pistas === 0 && r.errores === 0) },
  { id: 'rapido', icono: '⚡', nombre: 'Rayo', descripcion: 'Resuelve un caso en menos de 45 s', cumple: (p) => Object.values(p.resueltos).some((r) => r.tiempo < 45) },
  { id: 'curioso', icono: '💬', nombre: 'Mente curiosa', descripcion: 'Haz 10 preguntas al asistente', cumple: (p) => p.preguntas >= 10 },
  { id: 'hacker', icono: '⌨️', nombre: 'Hacker novato', descripcion: 'Usa 5 comandos distintos', cumple: (p) => p.comandos.length >= 5 },
  { id: 'zombi', icono: '🧟', nombre: 'Cazazombis', descripcion: 'Resuelve el caso del zombie', cumple: (p) => Boolean(p.resueltos[3]) },
  { id: 'maestro', icono: '🏆', nombre: 'Detective Senior', descripcion: 'Resuelve los 4 casos', cumple: (p) => [1, 2, 3, 4].every((id) => p.resueltos[id]) },
]

const vacio = () => ({ resueltos: {}, preguntas: 0, comandos: [], insignias: [] })

export function cargarProgreso() {
  try {
    return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }
  } catch {
    return vacio()
  }
}

function guardar(p) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p))
  } catch {
    /* sin almacenamiento disponible: el juego sigue funcionando */
  }
}

/** Revisa qué insignias nuevas se ganaron. Devuelve [progreso, nuevasInsignias]. */
function evaluarInsignias(p) {
  const nuevas = INSIGNIAS.filter((i) => !p.insignias.includes(i.id) && i.cumple(p))
  const actualizado = { ...p, insignias: [...p.insignias, ...nuevas.map((i) => i.id)] }
  guardar(actualizado)
  return [actualizado, nuevas]
}

export function registrarCaso(p, caso, sim, puntos) {
  const anterior = p.resueltos[caso.id]
  const mejor = !anterior || puntos.total > anterior.puntos
  const resueltos = {
    ...p.resueltos,
    [caso.id]: mejor ? { puntos: puntos.total, pistas: sim.pistas, errores: sim.errores, tiempo: sim.t } : anterior,
  }
  return evaluarInsignias({ ...p, resueltos })
}

export const registrarPregunta = (p) => evaluarInsignias({ ...p, preguntas: p.preguntas + 1 })

export function registrarComando(p, cmd) {
  if (!cmd || p.comandos.includes(cmd)) return [p, []]
  return evaluarInsignias({ ...p, comandos: [...p.comandos, cmd] })
}

export const puntosTotales = (p) => Object.values(p.resueltos).reduce((s, r) => s + r.puntos, 0)

export function reiniciarProgreso() {
  guardar(vacio())
  return vacio()
}
