// Panel superior del juego: selector de casos, estado del caso actual, puntaje e insignias.
import { CASOS } from '../game/casos.js'
import { INSIGNIAS, puntosTotales } from '../game/progreso.js'

const estrellas = (n) => '★'.repeat(n) + '☆'.repeat(4 - n)
const reloj = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

export default function PanelCaso({ caso, sim, progreso, onElegir, onReiniciar, onPista, onReiniciarProgreso }) {
  return (
    <section className="panel panel-caso activo-siempre" aria-label="Casos">
      <div className="casos-selector" role="tablist">
        {CASOS.map((c) => {
          const hecho = progreso.resueltos[c.id]
          return (
            <button key={c.id} role="tab" aria-selected={c.id === caso.id} className={`caso-btn ${c.id === caso.id ? 'activo' : ''} ${hecho ? 'hecho' : ''}`} onClick={() => onElegir(c.id)}>
              <span className="caso-num">{hecho ? '✔' : c.id}</span>
              <span className="caso-nombre">{c.titulo}</span>
              <span className="estrellas" aria-label={`Dificultad ${c.dificultad} de 4`}>{estrellas(c.dificultad)}</span>
            </button>
          )
        })}
      </div>

      <div className="caso-info">
        <div className="caso-texto">
          <h2>
            Caso {caso.id}: {caso.titulo}
            {sim.resuelto && <span className="chip chip-verde">resuelto</span>}
          </h2>
          <p>{caso.historia}</p>
          <p className="nota">
            Concepto: <strong>{caso.concepto}</strong>
          </p>
        </div>

        <div className="caso-stats">
          <div className="stat">
            <span className="stat-valor mono">{reloj(sim.t)}</span>
            <span className="stat-etiqueta">tiempo</span>
          </div>
          <div className="stat">
            <span className="stat-valor mono">{puntosTotales(progreso)}</span>
            <span className="stat-etiqueta">puntos totales</span>
          </div>
          <div className="stat">
            <span className="stat-valor mono">{sim.pistas}</span>
            <span className="stat-etiqueta">pistas (−20)</span>
          </div>
          <div className="stat">
            <span className="stat-valor mono">{sim.errores}</span>
            <span className="stat-etiqueta">errores (−30)</span>
          </div>
        </div>

        <div className="caso-acciones">
          <button className="btn" onClick={onPista} disabled={sim.resuelto}>💡 Pista</button>
          <button className="btn" onClick={onReiniciar}>↻ Reiniciar caso</button>
        </div>
      </div>

      {sim.pistas > 0 && (
        <div className="pista-activa" role="note">
          💡 <strong>Pista {sim.pistas}:</strong> {caso.pistas[Math.min(sim.pistas, caso.pistas.length) - 1]}
        </div>
      )}

      <div className="insignias" aria-label="Insignias">
        {INSIGNIAS.map((i) => {
          const ganada = progreso.insignias.includes(i.id)
          return (
            <span key={i.id} className={`insignia ${ganada ? 'ganada' : ''}`} title={`${i.nombre}: ${i.descripcion}`}>
              {i.icono}
              <span className="insignia-nombre">{i.nombre}</span>
            </span>
          )
        })}
        <button className="link-btn" onClick={onReiniciarProgreso}>borrar progreso</button>
      </div>
    </section>
  )
}
