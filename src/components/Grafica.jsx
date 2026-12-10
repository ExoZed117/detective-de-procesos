// Gráfica de línea en tiempo real (Chart.js). Marca en rojo los puntos anómalos.
import { useEffect, useRef } from 'react'
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip } from 'chart.js'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip)

const ROJO = '#ff4d6d'

/**
 * @param {number[]} valores     serie a dibujar
 * @param {number[]} anomalias   0/1/true/false por punto (marca de anomalía)
 * @param {string}   color       color de la línea
 * @param {number}   maximo      valor sugerido para el eje Y
 */
export default function Grafica({ valores, anomalias = [], color = '#22ff9c', maximo = 100, minimo = 0, unidad = '', altura = 190 }) {
  const canvas = useRef(null)
  const grafica = useRef(null)

  // Crear la gráfica una sola vez
  useEffect(() => {
    grafica.current = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{ data: [], borderColor: color, borderWidth: 2.5, tension: 0.3, fill: true, backgroundColor: color + '22', pointRadius: 0 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${c.parsed.y.toFixed(1)} ${unidad}` } } },
        scales: {
          x: { ticks: { color: '#7d8db0', maxTicksLimit: 6 }, grid: { color: '#1c2b4a55' } },
          y: { min: 0, suggestedMax: maximo, ticks: { color: '#7d8db0' }, grid: { color: '#1c2b4a88' } },
        },
      },
    })
    return () => grafica.current.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Actualizar datos en cada tick, sin animación
  useEffect(() => {
    const g = grafica.current
    if (!g) return
    const n = valores.length
    g.data.labels = valores.map((_, i) => `-${n - 1 - i}s`)
    const ds = g.data.datasets[0]
    ds.data = valores
    ds.borderColor = color
    ds.backgroundColor = color + '22'
    ds.pointRadius = anomalias.map((a) => (a ? 5 : 0))
    ds.pointBackgroundColor = anomalias.map((a) => (a ? ROJO : color))
    ds.pointBorderColor = '#ffffff'
    g.options.scales.y.suggestedMax = maximo
    g.options.scales.y.min = minimo
    g.update('none')
  }, [valores, anomalias, color, maximo, minimo])

  return (
    <div className="grafica" style={{ height: altura }}>
      <canvas ref={canvas} />
    </div>
  )
}
