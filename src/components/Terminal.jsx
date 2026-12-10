// Terminal simulada: el estudiante practica comandos reales (ps, top, free, kill…).
import { useEffect, useRef, useState } from 'react'
import { ejecutarComando } from '../game/comandos.js'

const PROMPT = 'detective@eduso:~$'
const INICIO = [
  { texto: 'EduSO Terminal v1.0 — escribe "help" para ver los comandos.', tipo: 'info' },
]

export default function Terminal({ sim, onComando, onKill }) {
  const [lineas, setLineas] = useState(INICIO)
  const [entrada, setEntrada] = useState('')
  const [historial, setHistorial] = useState([])
  const [pos, setPos] = useState(-1)
  const fin = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'nearest' })
  }, [lineas])

  function ejecutar(linea) {
    const limpia = linea.trim()
    const eco = { texto: `${PROMPT} ${limpia}`, tipo: 'prompt' }
    if (!limpia) return setLineas((l) => [...l, eco])
    const r = ejecutarComando(limpia, sim)
    setLineas((l) => (r.limpiar ? [] : [...l, eco, ...r.lineas]))
    setHistorial((h) => [limpia, ...h])
    setPos(-1)
    onComando?.(limpia.split(/\s+/)[0])
    if (r.resultadoKill) onKill?.(r.resultadoKill)
  }

  function teclas(e) {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const n = Math.min(pos + 1, historial.length - 1)
      setPos(n)
      if (historial[n] !== undefined) setEntrada(historial[n])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const n = Math.max(pos - 1, -1)
      setPos(n)
      setEntrada(n === -1 ? '' : historial[n])
    }
  }

  return (
    <div className="terminal" onClick={() => input.current?.focus()}>
      <div className="terminal-salida" role="log">
        {lineas.map((l, i) => (
          <pre key={i} className={`linea ${l.tipo ?? 'normal'}`}>
            {l.texto}
          </pre>
        ))}
        <div ref={fin} />
      </div>
      <div className="terminal-rapidos">
        {['help', 'ps', 'top', 'free'].map((c) => (
          <button key={c} className="chip-btn mono" onClick={() => ejecutar(c)}>
            {c}
          </button>
        ))}
      </div>
      <form
        className="terminal-form"
        onSubmit={(e) => {
          e.preventDefault()
          ejecutar(entrada)
          setEntrada('')
        }}
      >
        <span className="prompt">{PROMPT}</span>
        <input
          ref={input}
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
          onKeyDown={teclas}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Línea de comandos"
          placeholder="escribe un comando…"
        />
      </form>
    </div>
  )
}
