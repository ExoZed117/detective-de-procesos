// Página de inicio: presenta el proyecto y lleva al juego.
import { Link } from 'react-router-dom'
import { DATASET } from '../ml/modeloGlobal.js'

const CONCEPTOS = [
  ['🧩', 'Procesos y PID', 'Cada programa en ejecución es un proceso con su propio número de identificación.'],
  ['🧠', 'Memoria RAM', 'Descubre qué es una fuga de memoria viéndola crecer en una gráfica en vivo.'],
  ['⚙️', 'CPU', 'Aprende a distinguir un proceso que usa mucho de uno que se descontroló.'],
  ['⌨️', 'Comandos', 'Practica ps, top, free y kill en una terminal segura donde nada se rompe.'],
]

export default function Inicio() {
  return (
    <main className="inicio">
      <section className="hero contenedor">
        <p className="etiqueta">// Hackathon EduSO · Tecnologías Emergentes II</p>
        <h1>
          Detective <span className="verde">de Procesos</span>
        </h1>
        <p className="hero-sub">
          Entra a una computadora simulada, investiga qué programa se está portando mal y ciérralo desde la terminal.
          Aprende <strong>Sistemas Operativos</strong> jugando, con ayuda de una <strong>IA que corre 100 % en tu navegador</strong>.
        </p>
        <div className="hero-botones">
          <Link to="/juego" className="btn btn-primario btn-grande">▶ Empezar investigación</Link>
          <Link to="/laboratorio" className="btn btn-grande">🔬 Laboratorio de IA</Link>
        </div>

        <div className="hero-terminal" aria-hidden="true">
          <pre>
{`detective@eduso:~$ top
  PID  PPID  EST   %CPU  RAM(MB)  NOMBRE
 6010  1204   R     9.8     1666   visor_fotos.exe   ⚠ ANOMALÍA
 3321  1204   R     5.4      719   chrome.exe
detective@eduso:~$ kill 6010
`}<span className="verde">Proceso visor_fotos.exe (PID 6010) terminado. ¡Caso resuelto!</span>
{'\n'}<span className="verde">detective@eduso:~$</span> <span className="cursor" />
          </pre>
        </div>
      </section>

      <section className="contenedor">
        <h2 className="titulo-seccion">¿Qué vas a aprender?</h2>
        <div className="tarjetas">
          {CONCEPTOS.map(([icono, titulo, texto]) => (
            <article key={titulo} className="tarjeta">
              <div className="tarjeta-icono">{icono}</div>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="contenedor">
        <h2 className="titulo-seccion">La IA detrás del juego</h2>
        <div className="tarjetas dos">
          <article className="tarjeta">
            <div className="tarjeta-icono">💬</div>
            <h3>NLP · Unidad 5</h3>
            <p>
              El asistente entiende tus preguntas en español con un clasificador de intenciones: preprocesamiento de texto + TF-IDF + Naive Bayes multinomial, implementado desde cero ({DATASET.ejemplos.length} frases, {DATASET.intenciones.length} intenciones).
            </p>
          </article>
          <article className="tarjeta">
            <div className="tarjeta-icono">📈</div>
            <h3>Series de tiempo · Anomalías</h3>
            <p>
              Un detector de z-score sobre ventana móvil vigila el CPU y la RAM de cada proceso y marca en rojo los comportamientos anormales: fugas de memoria, CPU atascada, zombies…
            </p>
          </article>
        </div>
        <p className="centrado">
          <Link to="/como-funciona" className="link-claro">Ver cómo funciona →</Link>
        </p>
      </section>
    </main>
  )
}
