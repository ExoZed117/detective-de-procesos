# 🔍 Detective de Procesos — EduSO

> Hackathon **«EduSO: Enseñando las Bases de las Computadoras con IA»** · Tecnologías Emergentes II

Juego educativo para estudiantes de **primer semestre** que enseña Sistemas Operativos (procesos, memoria, CPU y comandos) con IA. El estudiante es un detective dentro de una computadora simulada: investiga qué proceso se porta mal, conversa con un asistente en español y lo cierra desde una terminal.

**Unidades integradas:** NLP (Unidad 5) + Series de tiempo con detección de anomalías. **100 % frontend**: todo corre en el navegador, sin backend ni APIs externas.

---

## 1. Problema

Los conceptos básicos de un sistema operativo (qué es un proceso, la RAM, la CPU, el PID, un zombie, una fuga de memoria) son abstractos. Los novatos no ven lo que ocurre dentro de la computadora, los comandos de terminal dan miedo y las explicaciones de los libros no son interactivas.

## 2. Solución

Un juego de investigación con cuatro piezas conectadas:

| Pieza | Qué hace |
|---|---|
| **Administrador de tareas simulado** | Procesos ficticios (chrome.exe, spotify.exe…) con PID, %CPU y MB de RAM que cambian cada segundo. |
| **Series de tiempo + detector de anomalías** | Gráficas de CPU y RAM en vivo. Un z-score sobre ventana móvil marca en rojo los comportamientos anormales. |
| **Asistente detective (NLP)** | Chat en español. Un clasificador de intenciones entiende la pregunta y responde con analogías y datos de la simulación. |
| **Terminal simulada** | `ps`, `top`, `free`, `kill <PID>`, `grep`, `man`… para resolver el caso sin riesgo. |

### Casos (dificultad creciente)

| # | Caso | Concepto | Puntos |
|---|---|---|---|
| 1 | El visor glotón | Fuga de memoria | 100 |
| 2 | CPU al 100 % | Uso de CPU; alto ≠ anómalo | 150 |
| 3 | El zombie del reproductor | Proceso zombie y PPID (hay que cerrar al *padre*) | 200 |
| 4 | El impostor svchost | PID vs nombre; dos procesos con el mismo nombre | 250 |

**Puntaje:** puntos base + bonus de rapidez − 20 por pista − 30 por cerrar un proceso inocente. **8 insignias** (Primer caso, Mente brillante, Caso perfecto, Rayo, Mente curiosa, Hacker novato, Cazazombis, Detective Senior). El progreso se guarda en `localStorage`.

### Páginas

- **Inicio**: presentación y botón «Empezar investigación».
- **Juego**: administrador de tareas + gráficas + chat + terminal (en celular se muestra por pestañas).
- **Laboratorio de IA**: dataset, preprocesamiento paso a paso, métricas, matriz de confusión, evaluación del detector y justificación de los modelos (pensada para el jurado).
- **Cómo funciona**: diagrama de arquitectura.

---

## 3. Arquitectura

```
Estudiante ─► Preprocesamiento ─► TF-IDF + Naive Bayes ─► Respuestas (analogías + datos en vivo)
                                         ▲                          │
                                   dataset.json                     ▼
Simulador ─► Series de tiempo ─► Detector z-score ─► Interfaz (tabla · gráficas · alertas)
    ▲                                                               │
    └────────────── Terminal simulada (ps · top · kill PID) ◄───────┘
```

```
src/
├─ ml/          aleatorio.js · preprocesamiento.js · tfidf.js · naiveBayes.js
│               clasificador.js · evaluacion.js · anomalias.js · modeloGlobal.js
├─ data/        dataset.json
├─ game/        casos.js · simulador.js · comandos.js · respuestas.js · progreso.js
├─ components/  Navbar · Chat · Terminal · TablaProcesos · Grafica · PanelCaso · ModalResultado
└─ pages/       Inicio · Juego · Laboratorio · ComoFunciona
scripts/        evaluar.mjs · evaluar-anomalias.mjs · probar-juego.mjs   (pruebas por consola)
```

El simulador y los modelos **no dependen de React**, por eso se pueden probar desde la consola con Node.

---

## 4. Cómo ejecutar

Requisito: **Node.js 18+**.

```bash
npm install
npm run dev        # servidor de desarrollo (http://localhost:5173)
npm run build      # build de producción en dist/
npm run preview    # sirve el build para probarlo
```

Pruebas por consola (no necesitan navegador):

```bash
npm run evaluar             # métricas del clasificador NLP
npm run evaluar:anomalias   # métricas del detector de anomalías
npm run probar:juego        # simula los 4 casos y prueba la terminal
```

> `requirements.txt` existe porque la rúbrica lo pide: aclara que el proyecto es frontend y lista las dependencias de `package.json`.

### Despliegue

- **Vercel:** importar el repositorio; Vite se detecta solo (build `npm run build`, salida `dist`).
- **GitHub Pages:** `npm run build` y publicar la carpeta `dist` (por ejemplo con la acción oficial `actions/deploy-pages`). El proyecto usa `base: './'` y `HashRouter`, así que funciona en subcarpetas sin configuración extra.

---

## 5. Dataset

Archivo: [`src/data/dataset.json`](src/data/dataset.json) — **332 frases** en español, **15 intenciones** (≈ 20 frases por intención), escritas por el equipo:

`saludo_despedida`, `ayuda`, `pista`, `que_es_so`, `que_es_proceso`, `que_es_pid`, `que_es_ram`, `que_es_cpu`, `que_es_kernel`, `cerrar_proceso`, `ver_procesos`, `mas_ram`, `mas_cpu`, `fuga_memoria`, `proceso_zombie`.

Incluye variaciones informales («ke es la ram», «grax», «q es un kernel») y faltas de ortografía intencionales («proseso», «zombi»).

## 6. Modelo NLP

Todo implementado desde cero en JavaScript (sin librerías de ML):

1. **Preprocesamiento** (`ml/preprocesamiento.js`): minúsculas → quitar tildes → quitar signos → tokenización → normalizar jerga (`ke→que`) → quitar stopwords y números → corrección ortográfica ligera (distancia de Levenshtein contra el vocabulario) → stemming simple por sufijos. Cada paso se muestra en el Laboratorio.
2. **TF-IDF** (`ml/tfidf.js`): `idf = ln((1+N)/(1+df)) + 1`; peso = TF × IDF.
3. **Naive Bayes multinomial** (`ml/naiveBayes.js`): `log P(c) + Σ peso · log P(palabra|c)` con suavizado de Laplace (α = 1) y softmax para obtener la confianza.
4. **Rechazo por baja confianza** (`ml/clasificador.js`): si no hay palabras conocidas o la confianza es < 40 %, el asistente dice que no entendió y sugiere preguntas.

## 7. Evaluación y métricas

División **estratificada 80/20 con semilla fija (42)**: 267 frases de entrenamiento, 65 de prueba.

| Métrica | Valor |
|---|---|
| Accuracy | **83.1 %** |
| Precision macro | 85.8 % |
| Recall macro | 83.2 % |
| F1 macro | 81.9 % |

La matriz de confusión y el detalle por intención se ven en el Laboratorio de IA (`npm run evaluar` los imprime en consola). Las confusiones se concentran entre intenciones que comparten vocabulario (p. ej. `mas_ram` ↔ `mas_cpu`) y en saludos de una sola palabra. Con un conjunto de prueba de solo 65 frases, estas cifras varían unos puntos según la semilla.

## 8. Detector de anomalías

`ml/anomalias.js`: **z-score sobre ventana móvil** (`z = (x − media) / desviación`; anomalía si |z| > umbral). Mejoras propias: la ventana ignora los puntos ya marcados (una fuga de memoria no se vuelve «lo normal»), hay un piso de desviación para evitar divisiones por casi cero y se reinicia la línea base si la anomalía dura demasiado.

**Evaluación:** 30 series sintéticas de 300 puntos con 4 anomalías etiquetadas cada una (picos, fugas, caídas, cambios de nivel; 120 eventos).

| Umbral | Precision | Recall (puntos) | F1 | Eventos detectados |
|---|---|---|---|---|
| 2.5 | 68.2 % | 93.3 % | 78.8 % | 120/120 |
| **3.0** | **90.0 %** | **89.5 %** | **89.7 %** | **119/120** |
| 3.5 | 95.9 % | 72.8 % | 82.8 % | 107/120 |
| 4.0 | 99.3 % | 53.1 % | 69.2 % | 95/120 |

Un umbral bajo detecta más pero genera falsas alarmas; uno alto es más preciso pero se pierde anomalías. En el juego se usa 3.5 y se exigen 2 puntos seguidos para confirmar una alerta, priorizando pocas falsas alarmas.

## 9. ¿Por qué estos modelos?

**Naive Bayes + TF-IDF:** dataset pequeño (una red neuronal sobreajustaría), entrenamiento y predicción instantáneos, interpretable (se muestran las probabilidades), corre en el navegador sin servidor y su probabilidad permite rechazar lo que no entiende.

**Z-score con ventana móvil:** no necesita datos de fallas para entrenar, es fácil de explicar a un novato, es ligero para vigilar decenas de series en tiempo real y se adapta a cambios lentos. Limitación: asume ruido aproximadamente normal y no modela estacionalidad compleja.

---

## 10. Equipo

Proyecto de la materia **Tecnologías Emergentes II**. _(Agregar nombres de los integrantes.)_
