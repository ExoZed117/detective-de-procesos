// Página del juego: administrador de tareas + gráficas + chat + terminal.
import { useEffect, useMemo, useReducer, useState } from 'react'
import { CASOS, obtenerCaso } from '../game/casos.js'
import { Simulador, RAM_TOTAL } from '../game/simulador.js'
import { cargarProgreso, registrarCaso, registrarComando, registrarPregunta, reiniciarProgreso } from '../game/progreso.js'
import TablaProcesos from '../components/TablaProcesos.jsx'
import Grafica from '../components/Grafica.jsx'
import Chat from '../components/Chat.jsx'
import Terminal from '../components/Terminal.jsx'
import PanelCaso from '../components/PanelCaso.jsx'
import ModalResultado from '../components/ModalResultado.jsx'

const PESTANAS = [
  ['procesos', '📋 Procesos'],
  ['graficas', '📈 Gráficas'],
  ['chat', '💬 Asistente'],
  ['terminal', '⌨️ Terminal'],
]

const reloj = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function Juego() {
  const [casoId, setCasoId] = useState(1)
  const [intento, setIntento] = useState(0)
  const [progreso, setProgreso] = useState(cargarProgreso)
  const [seleccion, setSeleccion] = useState(null) // PID elegido para las gráficas
  const [pestana, setPestana] = useState('procesos') // solo se usa en pantallas pequeñas
  const [resultado, setResultado] = useState(null) // { puntos, nuevas }
  const [, forzar] = useReducer((n) => n + 1, 0)

  const caso = obtenerCaso(casoId)
  // Una simulación nueva por cada (caso, intento). La semilla cambia para que no sea idéntica.
  const sim = useMemo(() => new Simulador(caso, 7 + intento * 13 + casoId), [casoId, intento]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reloj del juego: 1 tick por segundo
  useEffect(() => {
    const id = setInterval(() => {
      sim.tick()
      forzar()
    }, 1000)
    return () => clearInterval(id)
  }, [sim])

  function elegirCaso(id) {
    setCasoId(id)
    setIntento(0)
    setSeleccion(null)
    setResultado(null)
  }
  const reiniciar = () => {
    setIntento((i) => i + 1)
    setSeleccion(null)
    setResultado(null)
  }

  function alMatar(r) {
    forzar()
    if (r.resuelto) {
      const [nuevo, nuevas] = registrarCaso(progreso, caso, sim, r.puntos)
      setProgreso(nuevo)
      setResultado({ puntos: r.puntos, nuevas: nuevas.map((i) => i.id) })
    }
  }
  const alComando = (cmd) => setProgreso((p) => registrarComando(p, cmd)[0])
  const alPreguntar = () => setProgreso((p) => registrarPregunta(p)[0])

  // Datos de las gráficas: el proceso elegido o el total del sistema
  const proc = seleccion ? sim.buscar(seleccion) : null
  const h = proc ? proc.hist : sim.total.hist
  const titulo = proc ? `${proc.nombre} (PID ${proc.pid})` : 'Sistema completo'
  // Eje de RAM autoajustado: así una fuga se ve como una pendiente clara y no como una línea plana.
  const minRam = Math.max(0, Math.floor((Math.min(...h.ram) * 0.9) / 50) * 50)
  const maxRam = Math.max(...h.ram) * 1.08 + 20

  const presionRam = sim.ramTotal / RAM_TOTAL
  const hayAlertas = sim.alertas.length > 0

  return (
    <main className="juego contenedor">
      <PanelCaso
        caso={caso}
        sim={sim}
        progreso={progreso}
        onElegir={elegirCaso}
        onReiniciar={reiniciar}
        onPista={() => { sim.pedirPista(); forzar() }}
        onReiniciarProgreso={() => setProgreso(reiniciarProgreso())}
      />

      {/* Barra de pestañas: solo visible en celular */}
      <nav className="pestanas" aria-label="Paneles del juego">
        {PESTANAS.map(([id, texto]) => (
          <button key={id} className={pestana === id ? 'activo' : ''} onClick={() => setPestana(id)}>
            {texto}
          </button>
        ))}
      </nav>

      <div className="rejilla-juego">
        <section className={`panel area-procesos ${pestana === 'procesos' ? 'activo' : ''}`}>
          <h3>📋 Administrador de tareas <span className="subtitulo">en vivo</span></h3>
          {presionRam > 0.9 && <div className="aviso-rojo">⚠ ¡La RAM casi se llena! El sistema se está congelando.</div>}
          <TablaProcesos sim={sim} seleccion={seleccion} onSeleccionar={setSeleccion} />
        </section>

        <section className={`panel area-graficas ${pestana === 'graficas' ? 'activo' : ''}`}>
          <h3>📈 Series de tiempo: {titulo}</h3>
          <div className="metricas-vivas">
            <span>CPU sistema: <strong className="mono">{sim.cpuTotal.toFixed(0)}%</strong></span>
            <span>RAM: <strong className="mono">{(sim.ramTotal / 1024).toFixed(2)} GB</strong> / {RAM_TOTAL / 1024} GB</span>
            <span>Tiempo: <strong className="mono">{reloj(Math.max(0, sim.t))}</strong></span>
          </div>
          <p className="leyenda">CPU (%) — los puntos <span className="punto-rojo">rojos</span> son anomalías detectadas por z-score</p>
          <Grafica valores={[...h.cpu]} anomalias={[...h.aCpu]} color="#22ff9c" maximo={100} unidad="%" />
          <p className="leyenda">RAM (MB)</p>
          <Grafica valores={[...h.ram]} anomalias={[...h.aRam]} color="#38bdf8" maximo={maxRam} minimo={minRam} unidad="MB" />

          <h4>🚨 Alertas del detector</h4>
          <ul className="alertas">
            {!hayAlertas && <li className="nota">Todo tranquilo… por ahora. 👀</li>}
            {sim.alertas.slice(0, 5).map((a, i) => (
              <li key={i}>
                <span className="mono">{reloj(Math.max(0, a.t))}</span> <strong>{a.nombre}</strong> (PID {a.pid}): {a.metrica} anómala (z = {a.z.toFixed(1)})
              </li>
            ))}
          </ul>
        </section>

        <section className={`panel area-chat ${pestana === 'chat' ? 'activo' : ''}`}>
          <h3>💬 Asistente detective <span className="subtitulo">NLP</span></h3>
          <Chat key={`chat-${casoId}-${intento}`} sim={sim} caso={caso} onPregunta={alPreguntar} />
        </section>

        <section className={`panel area-terminal ${pestana === 'terminal' ? 'activo' : ''}`}>
          <h3>⌨️ Terminal</h3>
          <Terminal key={`term-${casoId}-${intento}`} sim={sim} onComando={alComando} onKill={alMatar} />
        </section>
      </div>

      {resultado && (
        <ModalResultado
          caso={caso}
          puntos={resultado.puntos}
          nuevas={resultado.nuevas}
          haySiguiente={casoId < CASOS.length}
          onSiguiente={() => elegirCaso(casoId + 1)}
          onRepetir={reiniciar}
          onCerrar={() => setResultado(null)}
        />
      )}
    </main>
  )
}
