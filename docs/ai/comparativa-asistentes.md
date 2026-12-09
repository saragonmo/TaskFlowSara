# Comparativa de Asistentes IA (ChatGPT vs Claude)

## 1. Explicación de conceptos técnicos
Prompt utilizado: Actúa como un desarrollador senior de frontend. Explícame de forma clara y con un ejemplo sencillo qué es la "delegación de eventos" (Event Delegation) en JavaScript y por qué es mejor usarla en una lista dinámica de tareas en lugar de añadir un addEventListener a cada botón de eliminar.

## 2. Detección de errores en código
Revisa este código JavaScript de una app de tareas, encuentra todos los errores que tiene, explícame por qué fallan y dame el código corregido:

function loadTasks() {
  const data = localStorage.get('tasks');
  if (data) {
    const tasks = JSON.parse(data);
    tasks.forEach(task => {
      if (task.completed = true) {
        console.log('Completada:', task.title);
      }
    });
  }
}

function getPendingTasks(tasks) {
  return tasks.filter(task => task.completed);
}
## 3. Generación de funciones desde lenguaje natural
Escribe una función en JavaScript puro llamada `filtrarYOrdenarTareas` que reciba un array de objetos tarea (con propiedades `id`, `title`, `category` y `completed`), un texto de búsqueda y una categoría. Debe devolver las tareas que coincidan con la categoría (o todas si la categoría es 'Todas'), que contengan el texto de búsqueda en su título (sin importar mayúsculas o minúsculas) y ordenadas poniendo primero las tareas pendientes y después las completadas.
## 4. Conclusiones
Lo que he podido observar al realizar las comparativas es que con Chat GPT obtengo respuestas mas claras y fáciles de entender sin dar muchos rodeos pero sí haciendo una pequeña introducción en la explicación para poder situarte y entender mejor lo que viene después en la explicación, Claude da respuestas de mayor calidad 

# Comparativa de Asistentes IA (ChatGPT vs Claude)

En este documento se recoge el análisis comparativo entre **ChatGPT** y **Claude** tras someter ambos modelos a exactamente los mismos tres prompts aplicados al contexto técnico del proyecto **TaskFlow** (JavaScript Vanilla, manipulación del DOM y `localStorage`).

---

## 1. Explicación de conceptos técnicos

**Prompt utilizado:**
> *"Actúa como un desarrollador senior de frontend. Explícame de forma clara y con un ejemplo sencillo qué es la 'delegación de eventos' (Event Delegation) en JavaScript y por qué es mejor usarla en una lista dinámica de tareas en lugar de añadir un addEventListener a cada botón de eliminar."*

**Comparativa de respuestas:**

**ChatGPT:** Adoptó un enfoque muy didáctico y progresivo. Construyó el escenario paso a paso (problema tradicional con `querySelectorAll`, diagramas en texto del burbujeo, implementación con `document.createElement` y tabla resumen). Aclaró de forma realista que en listas pequeñas la ganancia de rendimiento es mínima y que la ventaja real está en el mantenimiento de elementos dinámicos. Cerró con enlaces de referencia a MDN y JavaScript.info.

**Claude:** Fue más directo y técnico desde la primera línea. Explicó el *event bubbling* (`li → ul → body → document`) y enumeró tres riesgos reales del enfoque tradicional (elementos dinámicos sin listener, consumo de memoria O(N) y fugas/duplicados al re-renderizar). Aportó detalles avanzados de producción como la diferencia entre `e.target` y `e.currentTarget`, el uso de `closest()` frente a botones con iconos internos, patrones escalables con `data-attributes` y las excepciones de eventos que no burbujean (`focus`, `blur`, `mouseenter`).

---

## 2. Detección de errores en código

**Prompt utilizado:**
> *"Revisa este código JavaScript de una app de tareas, encuentra todos los errores que tiene, explícame por qué fallan y dame el código corregido: [fragmento con `localStorage.get`, `task.completed = true` y `tasks.filter(task => task.completed)` en `getPendingTasks`]"*

**Comparativa de respuestas:**

* **ChatGPT:** Identificó los 3 errores intencionados (`localStorage.get` en lugar de `getItem`, operador de asignación `=` en lugar de comparación `===` y lógica invertida en `getPendingTasks`). Además, detectó un cuarto problema de robustez: la ausencia de `try...catch` alrededor de `JSON.parse()` y la falta de validación con `Array.isArray()`. Incluyó un caso de prueba completo con datos de ejemplo y salida esperada.

* **Claude:** Detectó exactamente los mismos 4 fallos con un diagnóstico muy preciso: señaló que el `TypeError` inicial detiene la ejecución en la línea 1, explicó que `task.completed = true` no solo fuerza el `if` sino que **muta los datos en memoria**, y advirtió que `loadTasks()` no retornaba el array. Propuso extraer `STORAGE_KEY` como constante y recomendó activar la regla `no-cond-assign` de ESLint para prevenir este error de forma automática.

## 3. Generación de funciones desde lenguaje natural

**Prompt utilizado:**

*"Escribe una función en JavaScript puro (ES6+) llamada `filtrarYOrdenarTareas` que reciba un array de objetos tarea (con propiedades `id`, `title`, `category` y `completed`), un texto de búsqueda y una categoría. Debe devolver las tareas que coincidan con la categoría (o todas si la categoría es 'Todas'), que contengan el texto de búsqueda en su título (sin importar mayúsculas o minúsculas) y ordenadas poniendo primero las tareas pendientes y después las completadas."*

**Comparativa de respuestas:**

**ChatGPT:** Generó una función declarativa clara encadenando dos llamadas separadas a `.filter()` (una para categoría y otra para texto de búsqueda) con comentarios numerados, seguidas de `.sort((a, b) => Number(a.completed) - Number(b.completed))`. Es muy fácil de leer paso a paso, aunque realiza dos pasadas sobre el array y no incluye valores por defecto en los parámetros (lo que provocaría un error si se llama omitiendo el texto de búsqueda).

**Claude:** Entregó una *arrow function* más compacta, eficiente y defensiva: definió parámetros por defecto (`busqueda = ''`, `categoria = 'Todas'`), normalizó el texto de búsqueda una sola vez, utilizó desestructuración de objetos (`({ title, category })`) para filtrar ambas condiciones en una única pasada del array y aplicó la misma ordenación booleana moderna con `Number(a.completed) - Number(b.completed)`.

---

## 4. Conclusiones

**Claridad pedagógica**
-CHATGPT:Sobresaliente para aprender desde cero. Estructura las explicaciones de menor a mayor complejidad con ejemplos guiados y casos de prueba. 
-CLAUDE: Muy alta, aunque asume mayor base técnica. Va directo al núcleo del problema sin introducciones largas. 
**Precisión en depuración**
-CHATGPT:Detectó el 100 % de los errores y añadió validaciones defensivas (`Array.isArray`, comprobación de nulos).
-CLAUDE: Detectó el 100 % de los errores, identificó efectos secundarios ocultos (mutación de estado) y sugirió herramientas preventivas (ESLint).
**Calidad del código generado**
-CHATGPT: Código limpio, muy legible y bien comentado, priorizando la claridad didáctica. | 
-CLAUDE: Código más idiomático en ES6+, más eficiente (menos iteraciones) y mejor protegido frente a argumentos omitidos. |

**Veredicto final para el flujo de desarrollo:**
* **ChatGPT** resulta ideal como **tutor o guía de aprendizaje** cuando se necesita entender un concepto nuevo paso a paso o comprobar ejemplos ejecutables.
* **Claude** destaca como **copiloto técnico de desarrollo** para revisar código existente, detectar fallos sutiles de arquitectura o mutación de estado y generar funciones concisas y listas para producción.