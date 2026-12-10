// Laboratorio de IA: página pensada para la exposición ante el jurado.
// Muestra dataset, preprocesamiento, métricas, matriz de confusión,
// detector de anomalías y la justificación de los modelos elegidos.
import { useMemo, useState } from 'react'
import { DATASET, modelo } from '../ml/modeloGlobal.js'
import { preprocesarPasos, STOPWORDS } from '../ml/preprocesamiento.js'
import { evaluarClasificador } from '../ml/evaluacion.js'
import { generarSerieConAnomalias, detectarSerie, metricasPunto, evaluarDetector, eventosDetectados } from '../ml/anomalias.js'
import Grafica from '../components/Grafica.jsx'

const pct = (x) => (x * 100).toFixed(1) + '%'

function Metrica({ valor, etiqueta }) {
  return (
    <div className="metrica">
      <span className="metrica-valor">{valor}</span>
      <span className="metrica-etiqueta">{etiqueta}</span>
    </div>
  )
}

// ---------- 1. Dataset ----------
function SeccionDataset() {
  const [filtro, setFiltro] = useState('todas')
  const conteo = useMemo(() => {
    const c = {}
    DATASET.ejemplos.forEach((e) => (c[e.intencion] = (c[e.intencion] ?? 0) + 1))
    return c
  }, [])
  const filas = DATASET.ejemplos.filter((e) => filtro === 'todas' || e.intencion === filtro)
  const max = Math.max(...Object.values(conteo))
  return (
    <>
      <h2>1. Dataset propio</h2>
      <p className="lab-intro">
        {DATASET.ejemplos.length} frases en español escritas por el equipo, en {DATASET.intenciones.length} intenciones, con variaciones informales («ke es la ram», «grax») y faltas de ortografía intencionales («proseso»).
      </p>
      <div className="bloque">
        {DATASET.intenciones.map((i) => (
          <div key={i.id} className="prob-fila" style={{ marginBottom: 4 }}>
            <span>{i.id}</span>
            <div className="prob-barra"><div style={{ width: `${(conteo[i.id] / max) * 100}%` }} /></div>
            <span>{conteo[i.id]}</span>
          </div>
        ))}
      </div>
      <div className="bloque">
        <div className="fila-ctrl">
          <label>
            Filtrar por intención:
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="todas">todas ({DATASET.ejemplos.length})</option>
              {DATASET.intenciones.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
            </select>
          </label>
        </div>
        <div className="dataset-scroll">
          <table className="tabla-simple">
            <thead><tr><th>#</th><th>Frase</th><th>Intención</th></tr></thead>
            <tbody>
              {filas.map((e, i) => <tr key={i}><td>{i + 1}</td><td>{e.texto}</td><td className="mono">{e.intencion}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

// ---------- 2. Preprocesamiento + clasificación en vivo ----------
function SeccionPreproceso() {
  const [frase, setFrase] = useState('¿Qué es un proseso y cómo lo cierro?')
  const pasos = preprocesarPasos(frase, modelo.vocabularioOrtografico)
  const r = modelo.predecir(frase)
  const tokens = pasos[4].resultado
  const finales = pasos[6].resultado
  return (
    <>
      <h2>2. Preprocesamiento, paso a paso</h2>
      <p className="lab-intro">Escribe cualquier frase y mira cómo se transforma antes de llegar al modelo.</p>
      <div className="bloque">
        <input type="text" value={frase} onChange={(e) => setFrase(e.target.value)} aria-label="Frase de ejemplo" />
        <div style={{ marginTop: 12 }}>
          {pasos.map((p) => (
            <div className="paso" key={p.id}>
              <span className="paso-nombre">{p.nombre}</span>
              <span className="paso-valor">
                {p.id === 'stopwords'
                  ? tokens.map((t, i) => <span key={i} className={`token ${STOPWORDS.has(t) || /^\d+$/.test(t) ? 'quitado' : ''}`}>{t}</span>)
                  : Array.isArray(p.resultado)
                    ? p.resultado.map((t, i) => <span key={i} className="token">{t}</span>)
                    : p.resultado}
              </span>
            </div>
          ))}
        </div>
        <p className="nota">Palabras tachadas = stopwords eliminadas. Tokens finales (stems): <code>{JSON.stringify(pasos[8].resultado)}</code> · tokens antes de stemming: <code>{JSON.stringify(finales)}</code></p>
      </div>

      <div className="bloque">
        <h3>Predicción del modelo (TF-IDF + Naive Bayes)</h3>
        <p>
          {r.entendido
            ? <>Intención: <strong className="verde">{r.intencion}</strong> con {pct(r.confianza)} de confianza.</>
            : <>⚠ Confianza baja ({pct(r.confianza)}): el asistente respondería «no entendí» y sugeriría preguntas.</>}
          {' '}Umbral: {pct(modelo.umbral)}.
        </p>
        {r.ranking.slice(0, 5).map((x, i) => (
          <div key={x.intencion} className={`prob-fila ${i === 0 ? 'top' : ''}`}>
            <span>{x.intencion}</span>
            <div className="prob-barra"><div style={{ width: `${x.probabilidad * 100}%` }} /></div>
            <span>{pct(x.probabilidad)}</span>
          </div>
        ))}
      </div>
    </>
  )
}

// ---------- 3. Métricas y matriz ----------
function colorCelda(v, max, diagonal) {
  if (v === 0) return 'transparent'
  const a = 0.15 + 0.85 * (v / max)
  return diagonal ? `rgba(34,255,156,${a})` : `rgba(255,77,109,${a})`
}

function SeccionMetricas() {
  const [semilla, setSemilla] = useState(42)
  const r = useMemo(() => evaluarClasificador(DATASET.ejemplos, { semilla }), [semilla])
  const max = Math.max(...r.matriz.flat())
  return (
    <>
      <h2>3. Evaluación del clasificador</h2>
      <p className="lab-intro">
        División estratificada 80/20 con semilla fija: {r.nTrain} frases para entrenar y {r.nTest} para probar (el modelo nunca ve estas últimas al entrenar). Vocabulario: {r.vocabulario} palabras.
      </p>
      <div className="fila-ctrl">
        <label>Semilla aleatoria: <input type="number" value={semilla} onChange={(e) => setSemilla(Number(e.target.value) || 0)} style={{ width: 90 }} /></label>
        <span className="nota">Con la misma semilla el resultado es idéntico siempre.</span>
      </div>
      <div className="metricas-grid">
        <Metrica valor={pct(r.accuracy)} etiqueta="Accuracy" />
        <Metrica valor={pct(r.macro.precision)} etiqueta="Precision macro" />
        <Metrica valor={pct(r.macro.recall)} etiqueta="Recall macro" />
        <Metrica valor={pct(r.macro.f1)} etiqueta="F1 macro" />
      </div>
      <div className="bloque">
        <table className="tabla-simple">
          <thead><tr><th>Intención</th><th>Precision</th><th>Recall</th><th>F1</th><th>n test</th></tr></thead>
          <tbody>
            {r.porClase.map((c) => (
              <tr key={c.clase}><td className="mono">{c.clase}</td><td>{pct(c.precision)}</td><td>{pct(c.recall)}</td><td>{pct(c.f1)}</td><td>{c.soporte}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Matriz de confusión</h3>
      <p className="nota">Filas = intención real · columnas = intención predicha. Verde = aciertos (diagonal), rojo = confusiones.</p>
      <div className="bloque">
        <table className="matriz">
          <thead>
            <tr><th />{r.clases.map((c) => <th key={c} className="vertical">{c}</th>)}</tr>
          </thead>
          <tbody>
            {r.matriz.map((fila, i) => (
              <tr key={i}>
                <td className="etq-fila">{r.clases[i]}</td>
                {fila.map((v, j) => <td key={j} style={{ background: colorCelda(v, max, i === j) }} title={`real: ${r.clases[i]} → predicha: ${r.clases[j]}`}>{v || ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {r.errores.length > 0 && (
        <div className="bloque">
          <h3>Errores del conjunto de prueba ({r.errores.length})</h3>
          <table className="tabla-simple">
            <thead><tr><th>Frase</th><th>Real</th><th>Predicha</th></tr></thead>
            <tbody>{r.errores.map((e, i) => <tr key={i}><td>{e.texto}</td><td className="mono">{e.real}</td><td className="mono">{e.predicha}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  )
}

// ---------- 4. Detector de anomalías ----------
function SeccionAnomalias() {
  const [semilla, setSemilla] = useState(101)
  const [umbral, setUmbral] = useState(3)
  const [ventana, setVentana] = useState(30)

  const serie = useMemo(() => generarSerieConAnomalias({ semilla }), [semilla])
  const { banderas } = useMemo(() => detectarSerie(serie.valores, { umbral, ventana }), [serie, umbral, ventana])
  const m = metricasPunto(serie.etiquetas, banderas)
  const eventos = eventosDetectados(serie.eventos, banderas)
  const lote = useMemo(() => evaluarDetector({ umbral, ventana }, { nSeries: 30 }), [umbral, ventana])

  return (
    <>
      <h2>4. Detector de anomalías (series de tiempo)</h2>
      <p className="lab-intro">
        Generamos series de CPU sintéticas con anomalías inyectadas y etiquetadas (picos, fugas de memoria, caídas y cambios de nivel). Luego medimos qué tan bien las encuentra el z-score con ventana móvil. Mueve los controles y mira cómo cambia el equilibrio precision / recall.
      </p>
      <div className="fila-ctrl">
        <label>Umbral z: <strong className="mono">{umbral.toFixed(1)}</strong>
          <input type="range" min="1.5" max="5" step="0.1" value={umbral} onChange={(e) => setUmbral(Number(e.target.value))} /></label>
        <label>Ventana: <strong className="mono">{ventana}</strong>
          <input type="range" min="10" max="60" step="5" value={ventana} onChange={(e) => setVentana(Number(e.target.value))} /></label>
        <label>Semilla de la serie: <input type="number" value={semilla} onChange={(e) => setSemilla(Number(e.target.value) || 0)} style={{ width: 90 }} /></label>
      </div>

      <div className="bloque">
        <p className="leyenda">Serie con anomalías inyectadas — puntos <span className="punto-rojo">rojos</span> = anomalía REAL (etiqueta)</p>
        <Grafica valores={serie.valores} anomalias={serie.etiquetas} color="#38bdf8" maximo={100} altura={200} />
        <p className="leyenda">Lo que detecta el z-score — puntos <span className="punto-rojo">rojos</span> = alarma del detector</p>
        <Grafica valores={serie.valores} anomalias={banderas} color="#22ff9c" maximo={100} altura={200} />
        <p className="nota">
          Eventos de esta serie: {eventos.map((e) => `${e.tipo} (${e.inicio}-${e.fin}) ${e.detectado ? '✔' : '✘'}`).join(' · ')}
        </p>
      </div>

      <h3>Métricas</h3>
      <div className="metricas-grid">
        <Metrica valor={pct(lote.precision)} etiqueta={`Precision (${lote.nSeries} series)`} />
        <Metrica valor={pct(lote.recall)} etiqueta="Recall por punto" />
        <Metrica valor={pct(lote.f1)} etiqueta="F1" />
        <Metrica valor={`${lote.eventosOk}/${lote.eventosTotal}`} etiqueta="Eventos detectados" />
      </div>
      <div className="bloque">
        <table className="tabla-simple">
          <thead><tr><th>Alcance</th><th>TP</th><th>FP</th><th>FN</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
          <tbody>
            <tr><td>Esta serie</td><td>{m.tp}</td><td>{m.fp}</td><td>{m.fn}</td><td>{pct(m.precision)}</td><td>{pct(m.recall)}</td><td>{pct(m.f1)}</td></tr>
            <tr><td>Lote de {lote.nSeries} series</td><td>{lote.tp}</td><td>{lote.fp}</td><td>{lote.fn}</td><td>{pct(lote.precision)}</td><td>{pct(lote.recall)}</td><td>{pct(lote.f1)}</td></tr>
          </tbody>
        </table>
        <p className="nota">
          Por tipo de anomalía: {Object.entries(lote.porTipo).map(([t, v]) => `${t} ${v.detectados}/${v.total}`).join(' · ')}.
          Precision = de las alarmas, cuántas eran reales. Recall = de las anomalías reales, cuántas encontramos.
        </p>
      </div>
    </>
  )
}

// ---------- 5. Justificación ----------
function SeccionJustificacion() {
  return (
    <>
      <h2>5. ¿Por qué estos modelos?</h2>
      <div className="justificacion">
        <div className="bloque">
          <h3>Naive Bayes + TF-IDF</h3>
          <ul className="lista-just">
            <li><strong>Dataset pequeño:</strong> con unos cientos de frases, una red neuronal sobreajustaría; Naive Bayes funciona bien con pocos datos.</li>
            <li><strong>Rápido:</strong> entrena en milisegundos y predice al instante, sin GPU.</li>
            <li><strong>Interpretable:</strong> podemos mostrar las probabilidades por intención y explicar cada decisión.</li>
            <li><strong>Corre en el navegador:</strong> son solo sumas y logaritmos en JavaScript; sin servidor ni API externa, y funciona sin internet.</li>
            <li><strong>Confianza usable:</strong> la probabilidad posterior permite decir «no entendí» cuando no está seguro.</li>
          </ul>
        </div>
        <div className="bloque">
          <h3>Z-score con ventana móvil</h3>
          <ul className="lista-just">
            <li><strong>Sin etiquetas:</strong> no necesita ejemplos de fallas para entrenarse; aprende lo «normal» de cada proceso en vivo.</li>
            <li><strong>Interpretable:</strong> «este valor está a 5 desviaciones de lo normal» lo entiende un estudiante de primer semestre.</li>
            <li><strong>Liviano y en tiempo real:</strong> O(ventana) por punto; vigila decenas de series cada segundo.</li>
            <li><strong>Se adapta:</strong> la ventana móvil sigue los cambios lentos; ignorar los puntos anómalos evita que una fuga de memoria «se vuelva normal».</li>
            <li><strong>Limitaciones:</strong> asume ruido aproximadamente normal y no modela estacionalidad compleja (se resuelve con ventanas o modelos más avanzados).</li>
          </ul>
        </div>
      </div>
    </>
  )
}

export default function Laboratorio() {
  return (
    <main className="contenedor lab">
      <p className="etiqueta">// Laboratorio de IA</p>
      <h1>Cómo piensa nuestra IA</h1>
      <p className="lab-intro">
        Todo lo que ves aquí se calcula en tu navegador en este momento: el modelo de lenguaje (NLP, Unidad 5) y el detector de anomalías (series de tiempo) están implementados desde cero en JavaScript, sin librerías de machine learning.
      </p>
      <SeccionDataset />
      <SeccionPreproceso />
      <SeccionMetricas />
      <SeccionAnomalias />
      <SeccionJustificacion />
    </main>
  )
}
