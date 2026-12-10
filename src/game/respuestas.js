// =====================================================================
// RESPUESTAS DEL ASISTENTE DETECTIVE
// Cada intención detectada por el clasificador NLP tiene una respuesta con
// una explicación simple, una analogía y, cuando aplica, DATOS EN VIVO de
// la simulación (por ejemplo, qué proceso usa más RAM ahora mismo).
// Formato de texto: **negrita** y `código` (los interpreta el componente Chat).
// =====================================================================

import { RAM_TOTAL } from './simulador.js'

/** Preguntas de ejemplo que se sugieren cuando el asistente no entiende. */
export const SUGERENCIAS_BASE = [
  '¿Qué es un proceso?',
  '¿Qué programa usa más RAM?',
  '¿Cómo cierro un programa?',
  '¿Qué es una fuga de memoria?',
  'Dame una pista',
]

const mb = (n) => `${Math.round(n)} MB`
const lista = (procesos, campo) =>
  procesos
    .map((p, i) => `${i + 1}. **${p.nombre}** (PID ${p.pid}): ${campo === 'cpu' ? p.cpu.toFixed(1) + ' %' : mb(p.ram)}`)
    .join('\n')

/**
 * @param {string} intencion  etiqueta que devolvió el clasificador
 * @param {Simulador} sim     simulación en curso
 * @param {{pedirPista: Function}} acciones
 * @returns {{ texto: string, sugerencias?: string[] }}
 */
export function responder(intencion, sim, acciones) {
  switch (intencion) {
    case 'saludo_despedida':
      return {
        texto: '¡Hola, detective! 🕵️ Soy tu asistente. Pregúntame sobre procesos, RAM, CPU o comandos, y juntos resolvemos el caso. ¡Hasta luego si ya te vas!',
        sugerencias: ['¿Qué es un proceso?', 'Dame una pista'],
      }

    case 'ayuda':
      return {
        texto:
          '**Cómo se juega:**\n1. Mira la tabla de procesos y las gráficas: las **anomalías** se marcan en rojo.\n2. Pregúntame lo que no entiendas (en lenguaje normal).\n3. Usa la terminal para investigar (`ps`, `top`, `free`) y cierra al culpable con `kill <PID>`.\n\n**Comandos:** `help`, `ps`, `top`, `free`, `kill <PID>`, `uptime`, `man <comando>`.\nCuidado: cada pista cuesta 20 puntos y cerrar un proceso inocente, 30.',
        sugerencias: ['¿Qué programa usa más CPU?', '¿Cómo veo los procesos?', 'Dame una pista'],
      }

    case 'pista': {
      if (sim.resuelto) return { texto: '¡Este caso ya está resuelto! Elige otro en el panel de casos. 😉' }
      const p = sim.pedirPista()
      acciones?.pedirPista?.()
      return {
        texto: `💡 **Pista ${p.numero} de ${p.total}:** ${p.texto}\n(−20 puntos)`,
        sugerencias: p.numero < p.total ? ['Dame otra pista'] : undefined,
      }
    }

    case 'que_es_so':
      return {
        texto:
          'Un **sistema operativo** (SO) es el programa jefe de la computadora: administra el hardware (CPU, RAM, disco) y reparte esos recursos entre todos los programas.\n\n🏢 **Analogía:** es el administrador de un edificio. Decide quién usa cada piso, cuánta luz recibe cada departamento y evita que los vecinos se pisen. Ejemplos: Windows, Linux, macOS y Android.',
        sugerencias: ['¿Qué es el kernel?', '¿Qué es un proceso?'],
      }

    case 'que_es_proceso':
      return {
        texto:
          'Un **proceso** es un programa en ejecución.\n\n👨‍🍳 **Analogía:** el programa es la receta guardada en el libro (disco); el proceso es el cocinero preparándola ahora mismo, con sus ingredientes (RAM), su turno en la estufa (CPU) y un gafete con número (PID).\n\nSi abres Chrome dos veces, hay un solo programa pero varios procesos.',
        sugerencias: ['¿Qué es el PID?', '¿Cómo veo los procesos?'],
      }

    case 'que_es_pid':
      return {
        texto:
          'El **PID** (Process ID) es el número único que el sistema operativo le da a cada proceso, como un número de gafete. El **PPID** es el PID de su proceso *padre* (el que lo creó).\n\nSirve para decirle al SO exactamente cuál proceso cerrar, aunque dos se llamen igual: `kill 1234`.',
        sugerencias: ['¿Cómo cierro un programa?', '¿Qué es un proceso zombie?'],
      }

    case 'que_es_ram':
      return {
        texto: `La **RAM** es la memoria de trabajo de la computadora: donde viven los programas y datos que se están usando *ahora*.\n\n🪑 **Analogía:** la RAM es tu escritorio (rápido y limitado) y el disco duro es el archivero (grande pero lento). Si el escritorio se llena, trabajas lento. Al apagar, el escritorio se despeja.\n\n📊 **Ahora mismo:** se usan ${(sim.ramTotal / 1024).toFixed(1)} GB de ${RAM_TOTAL / 1024} GB.`,
        sugerencias: ['¿Qué programa usa más RAM?', '¿Qué es una fuga de memoria?'],
      }

    case 'que_es_cpu':
      return {
        texto: `La **CPU** (procesador) es el cerebro de la computadora: ejecuta las instrucciones de los programas, una tras otra, a velocidades enormes. Tiene varios *núcleos*, cada uno puede trabajar en algo distinto.\n\n👨‍🍳 **Analogía:** es la cocina del restaurante; los núcleos son los cocineros. El **% de CPU** indica qué tan ocupados están.\n\n📊 **Ahora mismo:** la CPU está al ${sim.cpuTotal.toFixed(0)} %.`,
        sugerencias: ['¿Qué programa usa más CPU?', '¿Qué es el kernel?'],
      }

    case 'que_es_kernel':
      return {
        texto:
          'El **kernel** es el núcleo del sistema operativo: la parte que habla directamente con el hardware y decide quién usa la CPU y la RAM.\n\n🛎️ **Analogía:** es el jefe de seguridad y recepcionista del edificio: los programas no tocan el hardware, le piden permiso al kernel (con "llamadas al sistema"). Si el kernel falla, ocurre una pantalla azul o un *kernel panic*.',
        sugerencias: ['¿Qué es un sistema operativo?', '¿Qué es la CPU?'],
      }

    case 'cerrar_proceso':
      return {
        texto:
          'Para cerrar un proceso en la terminal:\n1. Averigua su PID con `ps` (o `ps | grep nombre`).\n2. Ejecuta `kill <PID>`. Ejemplo: `kill 1234`.\n\n⚠️ Piensa bien: si cierras el proceso equivocado pierdes 30 puntos. Los procesos protegidos del sistema (como `System`) no se pueden cerrar, y los **zombies** no responden a kill.',
        sugerencias: ['¿Qué es un proceso zombie?', '¿Cómo veo los procesos?'],
      }

    case 'ver_procesos': {
      const top = sim.ordenados('cpu').slice(0, 5)
      return {
        texto: `Para ver los procesos usa \`ps\` (lista completa) o \`top\` (ordenados por CPU).\n\nEste es el **top 5 por CPU** ahora mismo:\n${lista(top, 'cpu')}`,
        sugerencias: ['¿Qué programa usa más RAM?', '¿Qué es el PID?'],
      }
    }

    case 'mas_ram': {
      const top = sim.ordenados('ram').slice(0, 3)
      const an = sim.sospechosos().filter((p) => p.anomalia.ram)
      const nota = an.length
        ? `\n\n🚨 Ojo: el detector marcó **${an[0].nombre}** porque su RAM está creciendo de forma anormal. Eso huele a *fuga de memoria*.`
        : '\n\nUsar mucha RAM no siempre es malo: lo sospechoso es que **crezca sin parar**.'
      return { texto: `Los 3 procesos con más **RAM**:\n${lista(top, 'ram')}${nota}`, sugerencias: ['¿Qué es una fuga de memoria?', 'Dame una pista'] }
    }

    case 'mas_cpu': {
      const top = sim.ordenados('cpu').slice(0, 3)
      const an = sim.sospechosos().filter((p) => p.anomalia.cpu)
      const nota = an.length
        ? `\n\n🚨 El detector marcó un cambio brusco de CPU en **${an.map((p) => p.nombre).join(', ')}**. ¿Es un pico pasajero o algo que se queda?`
        : '\n\nUna CPU alta no siempre es un problema; lo importante es si cambió de repente.'
      return { texto: `Los 3 procesos con más **CPU**:\n${lista(top, 'cpu')}${nota}`, sugerencias: ['¿Cómo cierro un programa?', 'Dame una pista'] }
    }

    case 'fuga_memoria': {
      const an = sim.sospechosos().filter((p) => p.anomalia.ram)
      const nota = an.length ? `\n\n🔎 Ahora mismo **${an[0].nombre}** (PID ${an[0].pid}) muestra un crecimiento de RAM anómalo.` : ''
      return {
        texto: `Una **fuga de memoria** (*memory leak*) ocurre cuando un programa pide memoria y nunca la devuelve, así que su consumo de RAM sube y sube hasta ahogar al sistema.\n\n🚰 **Analogía:** es un grifo abierto sin desagüe: la tina se llena hasta desbordarse. En la gráfica se ve como una línea que **sube sin parar**.${nota}`,
        sugerencias: ['¿Qué programa usa más RAM?', '¿Cómo cierro un programa?'],
      }
    }

    case 'proceso_zombie': {
      const z = sim.procesos.find((p) => p.zombie)
      const nota = z ? `\n\n🧟 Ahora mismo hay un zombie: **${z.nombre}** (PID ${z.pid}). Su padre es el PID ${z.ppid}.` : ''
      return {
        texto: `Un **proceso zombie** ya terminó su trabajo, pero su proceso padre no "recogió" su resultado, así que sigue apareciendo en la lista con estado **Z**. No gasta CPU, solo una fila en la tabla.\n\n🧟 **Analogía:** es un empleado que ya renunció pero su jefe no firmó el papel de salida. No se le puede hacer \`kill\` (¡ya está muerto!): hay que resolverlo con su **padre** (mira el PPID).${nota}`,
        sugerencias: ['¿Qué es el PID?', 'Dame una pista'],
      }
    }

    default:
      return {
        texto: 'Hmm, no estoy seguro de haberte entendido 🤔. Prueba con alguna de estas preguntas:',
        sugerencias: SUGERENCIAS_BASE,
      }
  }
}

/** Mensaje cuando el clasificador tiene baja confianza. */
export function noEntendi(mejor, confianza) {
  return {
    texto: `No estoy seguro de haberte entendido 🤔${mejor ? ` (mi mejor intento fue "${mejor}" con solo ${(confianza * 100).toFixed(0)} % de confianza)` : ''}. Intenta con otra frase, por ejemplo:`,
    sugerencias: SUGERENCIAS_BASE,
  }
}
