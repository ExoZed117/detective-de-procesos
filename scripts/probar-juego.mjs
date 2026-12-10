// Prueba el simulador + detector sin interfaz:  npm run probar:juego
import { CASOS } from '../src/game/casos.js'
import { Simulador } from '../src/game/simulador.js'
import { ejecutarComando } from '../src/game/comandos.js'

for (const caso of CASOS) {
  const sim = new Simulador(caso, 7)
  let primeraAlertaCulpable = null
  let falsosPositivos = new Set()
  for (let s = 1; s <= 60; s++) {
    sim.tick()
    for (const p of sim.procesos) {
      if (p.anomalia.cpu || p.anomalia.ram) {
        if (p.pid === sim.pidCulpable) primeraAlertaCulpable ??= s
        else falsosPositivos.add(p.nombre)
      }
    }
  }
  const culpable = sim.buscar(sim.pidCulpable)
  console.log(`\nCaso ${caso.id} "${caso.titulo}"`)
  console.log(`  culpable: ${culpable.nombre} (PID ${culpable.pid}) estado=${culpable.estado} cpu=${culpable.cpu.toFixed(0)} ram=${culpable.ram.toFixed(0)}`)
  console.log(`  detectado en el segundo: ${primeraAlertaCulpable ?? 'NUNCA'}`)
  console.log(`  otros procesos marcados (alarmas falsas/decoys): ${[...falsosPositivos].join(', ') || 'ninguno'}`)
  console.log(`  RAM total: ${sim.ramTotal.toFixed(0)} MB | CPU total: ${sim.cpuTotal.toFixed(0)}%`)

  // Probar la terminal
  if (caso.id === 3) {
    console.log('  > kill (zombie):', ejecutarComando(`kill ${sim.pidCulpable}`, sim).lineas[0].texto)
  }
  if (caso.id === 4) {
    const r = ejecutarComando('kill 904', sim)
    console.log('  > kill 904 (svchost legítimo):', r.lineas[0].texto)
  }
  const r = ejecutarComando(`kill ${sim.pidSolucion}`, sim)
  console.log(`  > kill ${sim.pidSolucion}:`, r.lineas[0].texto, '| puntos:', JSON.stringify(r.resultadoKill?.puntos))
}

const sim = new Simulador(CASOS[0])
console.log('\n$ ps | grep chrome')
ejecutarComando('ps | grep chrome', sim).lineas.forEach((l) => console.log(l.texto))
console.log('$ top')
ejecutarComando('top', sim).lineas.slice(0, 5).forEach((l) => console.log(l.texto))
console.log('$ free')
ejecutarComando('free', sim).lineas.forEach((l) => console.log(l.texto))
