// Ventana que aparece al resolver un caso: explica qué pasó y muestra el puntaje.
import { INSIGNIAS } from '../game/progreso.js'

export default function ModalResultado({ caso, puntos, nuevas, haySiguiente, onSiguiente, onRepetir, onCerrar }) {
  return (
    <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Caso resuelto">
      <div className="modal">
        <div className="modal-sello">CASO RESUELTO</div>
        <h2>{caso.titulo}</h2>
        <p className="modal-explicacion">{caso.explicacion}</p>

        <table className="puntaje">
          <tbody>
            <tr><td>Puntos del caso</td><td className="mono">+{puntos.base}</td></tr>
            <tr><td>Bonus de rapidez</td><td className="mono">+{puntos.bonus}</td></tr>
            <tr><td>Pistas usadas</td><td className="mono">−{puntos.penalPistas}</td></tr>
            <tr><td>Errores</td><td className="mono">−{puntos.penalErrores}</td></tr>
            <tr className="total"><td>Total</td><td className="mono">{puntos.total}</td></tr>
          </tbody>
        </table>

        {nuevas.length > 0 && (
          <div className="nuevas-insignias">
            <strong>¡Nuevas insignias!</strong>
            {nuevas.map((id) => {
              const i = INSIGNIAS.find((x) => x.id === id)
              return <span key={id} className="insignia ganada">{i.icono} {i.nombre}</span>
            })}
          </div>
        )}

        <div className="modal-botones">
          {haySiguiente && <button className="btn btn-primario" onClick={onSiguiente}>Siguiente caso →</button>}
          <button className="btn" onClick={onRepetir}>Repetir caso</button>
          <button className="btn" onClick={onCerrar}>Seguir investigando</button>
        </div>
      </div>
    </div>
  )
}
