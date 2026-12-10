// =====================================================================
// CASOS (misiones) del juego. Cada caso describe:
//  - qué procesos existen en la computadora simulada
//  - cuál es el culpable y cómo se comporta mal ("comportamientos")
//  - pistas escalonadas y la explicación educativa final
//
// Los tiempos (`inicio`, `fin`) están en segundos de juego.
// =====================================================================

/** Procesos "normales" de una PC cualquiera (cpu en %, ram en MB). */
const base = (extra = {}) =>
  [
    { pid: 4, ppid: 0, nombre: 'System', cpu: 0.8, ram: 150, protegido: true },
    { pid: 904, ppid: 4, nombre: 'svchost.exe', cpu: 0.6, ram: 60 },
    { pid: 1204, ppid: 4, nombre: 'explorer.exe', cpu: 1.8, ram: 180 },
    { pid: 3321, ppid: 1204, nombre: 'chrome.exe', cpu: 6, ram: 720 },
    { pid: 4102, ppid: 1204, nombre: 'spotify.exe', cpu: 3, ram: 310 },
    { pid: 5120, ppid: 1204, nombre: 'discord.exe', cpu: 2.5, ram: 280 },
    { pid: 2870, ppid: 1204, nombre: 'code.exe', cpu: 4, ram: 540 },
    { pid: 1788, ppid: 4, nombre: 'antivirus.exe', cpu: 2.5, ram: 230 },
    { pid: 6240, ppid: 1204, nombre: 'word.exe', cpu: 1.2, ram: 260 },
    { pid: 8120, ppid: 1204, nombre: 'notas.exe', cpu: 0.3, ram: 45 },
  ].map((p) => ({ ...p, ...(extra[p.nombre] ?? {}) }))

const zoom = { pid: 7012, ppid: 1204, nombre: 'zoom.exe', cpu: 14, ram: 420 }

export const CASOS = [
  {
    id: 1,
    titulo: 'El visor glotón',
    dificultad: 1,
    puntos: 100,
    resumen: 'La computadora se pone cada vez más lenta. Algo se está comiendo la memoria.',
    historia:
      'Un compañero te avisa: "Mi compu va más lenta cada minuto y no sé por qué". Abre el Administrador de tareas y observa la gráfica de RAM.',
    concepto: 'Fuga de memoria',
    procesos: [
      ...base(),
      {
        pid: 6010, ppid: 1204, nombre: 'visor_fotos.exe', cpu: 1.5, ram: 180, culpable: true,
        comportamientos: [{ tipo: 'fuga', inicio: 8, tasa: 28 }],
      },
    ],
    pistas: [
      'Mira la gráfica de RAM: ¿hay una línea que sube sin parar? Las anomalías se marcan en rojo.',
      'Haz clic en las filas de la tabla: el proceso sospechoso tiene su RAM creciendo cada segundo.',
      'El culpable es visor_fotos.exe. Escribe en la terminal: kill 6010',
    ],
    explicacion:
      'visor_fotos.exe tenía una FUGA DE MEMORIA: pedía RAM al sistema operativo y nunca la devolvía, así que su consumo crecía sin parar. Al cerrar el proceso, el kernel recuperó toda su memoria.',
  },
  {
    id: 2,
    titulo: 'CPU al 100 %',
    dificultad: 2,
    puntos: 150,
    resumen: 'El ventilador suena como un avión. Un proceso acapara todo el procesador.',
    historia:
      'La computadora se calienta y todo va a tirones. Ojo: zoom.exe usa bastante CPU, pero siempre lo ha hecho. ¿Qué cambió de repente?',
    concepto: 'Uso de CPU y anomalías',
    procesos: [
      ...base(),
      { ...zoom },
      {
        pid: 7733, ppid: 4, nombre: 'actualizador_java.exe', cpu: 0.8, ram: 90, culpable: true,
        comportamientos: [{ tipo: 'cpu_alta', inicio: 10, nivel: 96 }],
      },
    ],
    pistas: [
      'Alto no es lo mismo que anómalo: busca el proceso cuya CPU cambió bruscamente, no el que siempre usa mucha.',
      'Escribe "top" en la terminal para ver los procesos ordenados por CPU.',
      'El culpable es actualizador_java.exe. Escribe: kill 7733',
    ],
    explicacion:
      'actualizador_java.exe se quedó atrapado en un bucle infinito y consumía ~96 % de la CPU. zoom.exe usaba más CPU de lo normal, pero su comportamiento era estable: el detector se fija en los CAMBIOS bruscos, no solo en valores altos.',
  },
  {
    id: 3,
    titulo: 'El zombie del reproductor',
    dificultad: 3,
    puntos: 200,
    resumen: 'Un proceso murió pero sigue en la lista. Y spotify hace cosas raras…',
    historia:
      'reproductor.exe dejó de funcionar. En la lista aparece con estado Z. Además spotify.exe tuvo un pico de CPU: ¿será culpable o es una falsa alarma?',
    concepto: 'Proceso zombie y relación padre-hijo (PPID)',
    procesos: [
      ...base(),
      { pid: 5555, ppid: 4, nombre: 'lanzador.exe', cpu: 0.5, ram: 70 },
      {
        pid: 5601, ppid: 5555, nombre: 'reproductor.exe', cpu: 7, ram: 190, culpable: true,
        comportamientos: [{ tipo: 'zombie', inicio: 10 }],
      },
    ],
    decoys: [{ nombre: 'spotify.exe', comportamientos: [{ tipo: 'pico', inicio: 28, fin: 36, altura: 22 }] }],
    // Un zombie no se mata directamente: hay que cerrar a su proceso PADRE.
    solucion: { pidEs: 'padre' },
    pistas: [
      'Una anomalía no siempre es culpable. Fíjate en la columna ESTADO de la tabla: ¿quién está en Z?',
      'Un zombie ya está muerto, no se le puede hacer kill. Mira su PPID: ese es su proceso padre.',
      'El padre de reproductor.exe es lanzador.exe. Escribe: kill 5555',
    ],
    explicacion:
      'Un proceso ZOMBIE ya terminó, pero su proceso PADRE (lanzador.exe) no recogió su estado de salida, así que sigue ocupando una fila en la tabla. No se mata al zombie: se cierra al padre para que el sistema limpie la entrada. El pico de spotify.exe fue una falsa alarma pasajera.',
  },
  {
    id: 4,
    titulo: 'El impostor svchost',
    dificultad: 4,
    puntos: 250,
    resumen: 'Dos procesos se llaman igual. Solo uno es de verdad.',
    historia:
      'Hay DOS procesos llamados svchost.exe. Uno es legítimo y el otro es un impostor que se disfraza con ese nombre. Cerrar el equivocado te cuesta puntos.',
    concepto: 'PID, PPID y comportamiento sospechoso',
    procesos: [
      ...base(),
      { ...zoom },
      {
        pid: 6666, ppid: 3321, nombre: 'svchost.exe', cpu: 1, ram: 40, culpable: true,
        comportamientos: [
          { tipo: 'cpu_alta', inicio: 12, nivel: 72 },
          { tipo: 'fuga', inicio: 12, tasa: 6 },
        ],
      },
    ],
    decoys: [{ nombre: 'zoom.exe', comportamientos: [{ tipo: 'pico', inicio: 24, fin: 30, altura: 25 }] }],
    pistas: [
      'Dos procesos con el mismo nombre: el nombre NO sirve para distinguirlos, usa el PID.',
      'El svchost verdadero es hijo de System (PPID 4). ¿Cuál svchost tiene otro padre y consume mucho?',
      'El impostor tiene el PID 6666. Escribe: kill 6666',
    ],
    explicacion:
      'El impostor imitaba el nombre de un proceso del sistema, pero su PPID (chrome.exe) y su comportamiento (CPU alta + memoria creciendo) lo delataron. Por eso en sistemas operativos se identifica a los procesos por su PID, no por su nombre.',
  },
]

export const obtenerCaso = (id) => CASOS.find((c) => c.id === id) ?? CASOS[0]
