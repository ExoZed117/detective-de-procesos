// Evalúa el clasificador NLP por consola:  npm run evaluar
import { readFileSync } from 'node:fs'
import { evaluarClasificador } from '../src/ml/evaluacion.js'
import { entrenarClasificador } from '../src/ml/clasificador.js'
import { preprocesarPasos } from '../src/ml/preprocesamiento.js'

const dataset = JSON.parse(readFileSync(new URL('../src/data/dataset.json', import.meta.url), 'utf8'))
const ejemplos = dataset.ejemplos
console.log(`Frases: ${ejemplos.length} | Intenciones: ${dataset.intenciones.length}`)

const r = evaluarClasificador(ejemplos, { semilla: 42 })
console.log(`Train: ${r.nTrain} | Test: ${r.nTest} | Vocabulario: ${r.vocabulario} | Semilla: ${r.semilla}`)
console.log(`\nAccuracy: ${(r.accuracy * 100).toFixed(2)}%`)
console.log(`Macro  P: ${(r.macro.precision * 100).toFixed(2)}%  R: ${(r.macro.recall * 100).toFixed(2)}%  F1: ${(r.macro.f1 * 100).toFixed(2)}%`)
console.table(r.porClase.map((c) => ({ clase: c.clase, P: +c.precision.toFixed(2), R: +c.recall.toFixed(2), F1: +c.f1.toFixed(2), n: c.soporte })))
console.log('\nErrores del conjunto de prueba:')
r.errores.forEach((e) => console.log(`  "${e.texto}"  real=${e.real}  predicha=${e.predicha}`))

console.log('\nMatriz de confusión (filas=real, columnas=predicha):')
console.log(r.matriz.map((f) => f.map((v) => String(v).padStart(2)).join(' ')).join('\n'))

// Pruebas cualitativas con frases NUEVAS (modelo entrenado con todo el dataset)
const modelo = entrenarClasificador(ejemplos)
const pruebas = [
  '¿Qué es un proceso?', 'ke es la memoria ram', 'como cierro chrome', 'quien gasta mas cpu',
  'q es un proseso zombi', 'dame una pistita', 'receta de pizza', 'asdfgh', 'que programa se come mi memoria',
  'cómo se ve la lista de procesos', 'explicame el nucleo', 'gracias detective',
]
console.log('\nPruebas con frases nuevas:')
for (const p of pruebas) {
  const x = modelo.predecir(p)
  console.log(`  "${p}" -> ${x.entendido ? x.intencion : '(no entendí, mejor=' + x.mejor + ')'}  conf=${(x.confianza * 100).toFixed(0)}%`)
}
console.log('\nPreprocesamiento paso a paso:')
preprocesarPasos('¿Qué es un proseso y cómo lo cierro?', modelo.vocabularioOrtografico).forEach((p) =>
  console.log(`  ${p.nombre}: ${JSON.stringify(p.resultado)}`),
)
