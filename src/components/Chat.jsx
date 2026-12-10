// Chat con el "Asistente detective": usa el clasificador NLP (TF-IDF + Naive Bayes).
import { useEffect, useRef, useState } from 'react'
import { modelo } from '../ml/modeloGlobal.js'
import { responder, noEntendi, SUGERENCIAS_BASE } from '../game/respuestas.js'

/** Convierte **negrita**, *cursiva* y `código` en elementos React. */
function Formato({ texto }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g)
  return partes.map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    if (p.length > 2 && p.startsWith('*') && p.endsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>
    return <span key={i}>{p}</span>
  })
}

export default function Chat({ sim, caso, onPregunta }) {
  const [mensajes, setMensajes] = useState([
    { rol: 'bot', texto: `🕵️ **Caso ${caso.id}: ${caso.titulo}**\n${caso.historia}\n\nPregúntame lo que quieras sobre procesos, RAM o CPU.`, sugerencias: SUGERENCIAS_BASE.slice(0, 4) },
  ])
  const [texto, setTexto] = useState('')
  const [escribiendo, setEscribiendo] = useState(false)
  const fin = useRef(null)

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [mensajes, escribiendo])

  function enviar(frase) {
    const limpia = frase.trim()
    if (!limpia) return
    const r = modelo.predecir(limpia)
    setMensajes((m) => [...m, { rol: 'usuario', texto: limpia }])
    setTexto('')
    setEscribiendo(true)
    onPregunta?.()
    // Pequeña pausa con "escribiendo…": hace que la conversación se sienta natural.
    setTimeout(() => {
      const respuesta = r.entendido ? responder(r.intencion, sim, {}) : noEntendi(r.mejor, r.confianza)
      setMensajes((m) => [
        ...m,
        { rol: 'bot', ...respuesta, meta: r.entendido ? { intencion: r.intencion, confianza: r.confianza } : { baja: true, confianza: r.confianza } },
      ])
      setEscribiendo(false)
    }, 420)
  }

  const ultimo = mensajes[mensajes.length - 1]

  return (
    <div className="chat">
      <div className="chat-mensajes" role="log" aria-live="polite">
        {mensajes.map((m, i) => (
          <div key={i} className={`burbuja ${m.rol}`}>
            <div className="burbuja-texto">
              <Formato texto={m.texto} />
            </div>
            {m.meta && (
              <div className={`meta-ia ${m.meta.baja ? 'baja' : ''}`} title="Salida del clasificador NLP">
                🤖 {m.meta.baja ? 'baja confianza' : m.meta.intencion} · {(m.meta.confianza * 100).toFixed(0)}%
              </div>
            )}
          </div>
        ))}
        {escribiendo && (
          <div className="burbuja bot" aria-label="El asistente está escribiendo">
            <div className="burbuja-texto escribiendo"><i /><i /><i /></div>
          </div>
        )}
        <div ref={fin} />
      </div>

      {!escribiendo && ultimo.sugerencias && (
        <div className="sugerencias">
          {ultimo.sugerencias.map((s) => (
            <button key={s} className="chip-btn" onClick={() => enviar(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault()
          enviar(texto)
        }}
      >
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pregúntale al asistente… (ej: ¿qué es la RAM?)" aria-label="Mensaje para el asistente" />
        <button type="submit" className="btn btn-primario">
          Enviar
        </button>
      </form>
    </div>
  )
}
