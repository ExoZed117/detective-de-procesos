// Arquitectura del sistema en un diagrama simple (SVG).
const Caja = ({ x, y, w = 190, h = 56, titulo, sub, color = '#22ff9c' }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="10" fill="#0d1526" stroke={color} strokeWidth="2" />
    <text x={x + w / 2} y={y + 24} textAnchor="middle" fontSize="15" fontWeight="700" style={{ fill: color }}>{titulo}</text>
    <text x={x + w / 2} y={y + 43} textAnchor="middle" fontSize="12" style={{ fill: '#8b9bbf' }}>{sub}</text>
  </g>
)
const Flecha = ({ d, color = '#8b9bbf' }) => <path d={d} fill="none" stroke={color} strokeWidth="2" markerEnd="url(#punta)" />

const PASOS = [
  ['1. Preguntas', 'El estudiante escribe en el chat: «ke programa usa mas ram?».'],
  ['2. NLP', 'Se limpia el texto, se vectoriza con TF-IDF y Naive Bayes elige la intención (mas_ram). Si la confianza es baja, sugiere preguntas.'],
  ['3. Datos en vivo', 'La respuesta mezcla una explicación simple con datos reales de la simulación (el proceso que más RAM usa ahora).'],
  ['4. Series de tiempo', 'Cada segundo el simulador genera CPU y RAM; el detector z-score marca en rojo lo anormal en tablas y gráficas.'],
  ['5. Terminal', 'El estudiante usa ps, top y kill <PID>. Si cierra al culpable, se resuelve el caso y se gana puntaje e insignias.'],
]

export default function ComoFunciona() {
  return (
    <main className="contenedor lab">
      <p className="etiqueta">// Arquitectura</p>
      <h1>Cómo funciona</h1>
      <p className="lab-intro">Todo corre en el navegador (React + JavaScript). No hay backend, base de datos ni APIs externas: por eso se puede desplegar como un sitio estático.</p>

      <svg className="diagrama" viewBox="0 0 920 470" role="img" aria-label="Diagrama de arquitectura del sistema">
        <defs>
          <marker id="punta" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0 0L10 4L0 8z" fill="#8b9bbf" /></marker>
        </defs>

        <text x="20" y="28" fontSize="14" style={{ fill: '#38bdf8' }}>NLP · Unidad 5</text>
        <text x="20" y="262" fontSize="14" style={{ fill: '#fbbf24' }}>Series de tiempo · Anomalías</text>

        {/* Fila NLP */}
        <Caja x={20} y={40} titulo="Estudiante" sub="chat en español" color="#e6edf7" />
        <Caja x={250} y={40} titulo="Preprocesamiento" sub="minúsculas · stopwords · stem" color="#38bdf8" />
        <Caja x={480} y={40} titulo="TF-IDF + Naive Bayes" sub="clasifica la intención" color="#38bdf8" />
        <Caja x={710} y={40} titulo="Respuestas" sub="analogías + datos en vivo" color="#38bdf8" />
        <Flecha d="M210 68H248" /><Flecha d="M440 68H478" /><Flecha d="M670 68H708" />

        <Caja x={480} y={150} titulo="Dataset JSON" sub="332 frases · 15 intenciones" color="#8b9bbf" />
        <Flecha d="M575 150V98" />

        {/* Fila series de tiempo */}
        <Caja x={20} y={280} titulo="Simulador" sub="procesos, CPU y RAM (1 s)" color="#fbbf24" />
        <Caja x={250} y={280} titulo="Series de tiempo" sub="historial por proceso" color="#fbbf24" />
        <Caja x={480} y={280} titulo="Detector z-score" sub="ventana móvil · umbral 3.5" color="#fbbf24" />
        <Caja x={710} y={280} titulo="Interfaz del juego" sub="tabla · gráficas · alertas" color="#22ff9c" />
        <Flecha d="M210 308H248" /><Flecha d="M440 308H478" /><Flecha d="M670 308H708" />

        {/* Conexiones entre ambos mundos */}
        <Flecha d="M805 96V278" color="#38bdf8" />
        <text x="815" y="190" fontSize="12" style={{ fill: '#38bdf8' }}>texto de la</text>
        <text x="815" y="206" fontSize="12" style={{ fill: '#38bdf8' }}>respuesta</text>
        <Flecha d="M115 96V278" color="#e6edf7" />
        <text x="125" y="190" fontSize="12" style={{ fill: '#e6edf7' }}>datos en vivo</text>

        {/* Terminal */}
        <Caja x={20} y={400} titulo="Terminal simulada" sub="ps · top · free · kill PID" color="#e6edf7" />
        <Flecha d="M115 400V338" color="#e6edf7" />
        <Caja x={250} y={400} titulo="Puntaje e insignias" sub="localStorage del navegador" color="#22ff9c" />
        <Flecha d="M210 428H248" />
        <Flecha d="M440 428H760V338" color="#22ff9c" />
      </svg>

      <h2>Flujo de una partida</h2>
      <div className="tarjetas">
        {PASOS.map(([t, d]) => (
          <article className="tarjeta" key={t}>
            <h3 className="verde">{t}</h3>
            <p>{d}</p>
          </article>
        ))}
      </div>

      <h2>Estructura del código</h2>
      <div className="bloque">
        <pre className="mono" style={{ margin: 0, fontSize: '0.85rem', overflowX: 'auto' }}>{`src/
├─ ml/          NLP (preprocesamiento, TF-IDF, Naive Bayes, evaluación) y anomalías z-score
├─ data/        dataset.json (frases etiquetadas)
├─ game/        simulador de procesos, casos, terminal, respuestas, puntaje
├─ components/  Chat, Terminal, tabla de procesos, gráficas, modal…
└─ pages/       Inicio, Juego, Laboratorio de IA, Cómo funciona`}</pre>
      </div>
    </main>
  )
}
