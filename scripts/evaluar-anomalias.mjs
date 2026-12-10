// Evalúa el detector de anomalías por consola:  npm run evaluar:anomalias
import { evaluarDetector } from '../src/ml/anomalias.js'

const pct = (x) => (x * 100).toFixed(1) + '%'
for (const umbral of [2, 2.5, 3, 3.5, 4]) {
  const m = evaluarDetector({ umbral }, { nSeries: 30 })
  console.log(
    `umbral=${umbral}  precision=${pct(m.precision)}  recall=${pct(m.recall)}  F1=${pct(m.f1)}  ` +
      `eventos detectados=${m.eventosOk}/${m.eventosTotal} (${pct(m.recallEventos)})  FP=${m.fp}`,
  )
}
const m = evaluarDetector({}, { nSeries: 30 })
console.log('\nPor tipo de anomalía (umbral 3):')
for (const [tipo, v] of Object.entries(m.porTipo)) console.log(`  ${tipo}: ${v.detectados}/${v.total}`)
