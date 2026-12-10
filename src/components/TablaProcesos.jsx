// "Administrador de tareas" simulado: tabla de procesos con CPU y RAM en vivo.
import { useState } from 'react'
import { RAM_TOTAL } from '../game/simulador.js'

const ESTADOS = { R: 'Corriendo', S: 'Durmiendo', Z: 'Zombie' }

export default function TablaProcesos({ sim, seleccion, onSeleccionar }) {
  const [orden, setOrden] = useState('cpu') // cpu | ram | pid

  const filas = [...sim.procesos].sort((a, b) => (orden === 'pid' ? a.pid - b.pid : b[orden] - a[orden]))
  const maxRam = Math.max(...sim.procesos.map((p) => p.ram), 1)

  const th = (clave, texto) => (
    <th>
      <button className={`th-btn ${orden === clave ? 'activo' : ''}`} onClick={() => setOrden(clave)} aria-label={`Ordenar por ${texto}`}>
        {texto}
        {orden === clave ? ' ▼' : ''}
      </button>
    </th>
  )

  return (
    <div className="tabla-wrap">
      <table className="tabla">
        <thead>
          <tr>
            {th('pid', 'PID')}
            <th className="oculta-movil">PPID</th>
            <th>Proceso</th>
            <th className="oculta-movil">Estado</th>
            {th('cpu', 'CPU')}
            {th('ram', 'RAM')}
          </tr>
        </thead>
        <tbody>
          {filas.map((p) => {
            const alerta = p.anomalia.cpu || p.anomalia.ram
            return (
              <tr
                key={p.pid}
                className={[alerta ? 'fila-alerta' : '', p.zombie ? 'fila-zombie' : '', seleccion === p.pid ? 'fila-sel' : ''].join(' ')}
                onClick={() => onSeleccionar(seleccion === p.pid ? null : p.pid)}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onSeleccionar(seleccion === p.pid ? null : p.pid)}
              >
                <td className="mono">{p.pid}</td>
                <td className="mono oculta-movil">{p.ppid}</td>
                <td className="nombre">
                  {p.nombre}
                  {alerta && <span className="chip chip-rojo">⚠ anomalía</span>}
                  {p.zombie && <span className="chip chip-ambar">🧟 zombie</span>}
                </td>
                <td className={`oculta-movil estado estado-${p.estado}`}>{ESTADOS[p.estado]}</td>
                <td>
                  <div className="barra-celda">
                    <div className={`barra ${p.anomalia.cpu ? 'roja' : ''}`} style={{ width: `${Math.min(100, p.cpu)}%` }} />
                    <span className="mono">{p.cpu.toFixed(1)}%</span>
                  </div>
                </td>
                <td>
                  <div className="barra-celda">
                    <div className={`barra cian ${p.anomalia.ram ? 'roja' : ''}`} style={{ width: `${(p.ram / maxRam) * 100}%` }} />
                    <span className="mono">{Math.round(p.ram)} MB</span>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="nota">
        Haz clic en un proceso para ver sus gráficas. Total RAM: {RAM_TOTAL / 1024} GB.
      </p>
    </div>
  )
}
