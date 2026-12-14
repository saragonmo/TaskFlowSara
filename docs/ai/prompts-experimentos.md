# Ingeniería de Prompts, MCP y Experimentos

## Configuración y consultas con servidores MCP
Mediante Cline en Cursor, se configuró el protocolo MCP conectando el servidor oficial de sistema de archivos (@modelcontextprotocol/server-filesystem) restringido exclusivamente al directorio C:\Users\sarag\TaskFLowSara.

Capacidades comprobadas: El agente pudo listar el árbol de archivos del proyecto, leer el contenido actualizado de index.html, styles.css y app.js sin copiar y pegar código manualmente en el chat, y ejecutar comprobaciones de sintaxis mediante terminal (node --check).

Limitación práctica detectada: Durante las pruebas de refactorización con el proveedor Google AI Studio se alcanzó el límite diario del nivel gratuito (429 Quota exceeded), demostrando en un caso real la dependencia de cuotas externas y la importancia de dominar el código para continuar de forma autónoma.
## Técnicas de Role y Few-Shot Prompting
Para evitar respuestas genéricas y conseguir que el código generado se integrara limpiamente en la arquitectura por capas de TaskFlow, se estructuraron los prompts aplicando dos técnicas principales:

Asignación de rol (Role Prompting): Se definió explícitamente el perfil del asistente ("Actúa como un desarrollador senior especialista en JavaScript Vanilla, HTML5 semántico y accesibilidad web"), estableciendo restricciones claras: no utilizar librerías externas, mantener separación de responsabilidades (Estado, Persistencia, Lógica de negocio y DOM) y documentar con JSDoc.

Ejemplos guiados (Few-Shot Prompting): Se proporcionaron ejemplos previos del formato exacto de los objetos de tarea ({ id, title, category, completed }) y del estilo de las funciones existentes en app.js, logrando que las nuevas funciones mantuvieran la misma nomenclatura, manejo de errores y convenciones del proyecto desde el primer intento.
## Comparativa: Resolución de problemas con y sin IA
Tiempo de ejecución	Mayor manualmente inversión de tiempo (1,5h) entre diseñar la lógica de comparación, consultar sintaxis y probar el resultado.	Menos de 1 minuto con IA para refactorizar, blindar y documentar la función completa a partir de un prompt bien definido.ç
Comprensión de la lógica sin IA Alta desde el inicio: escribir a mano cada condición obliga a entender cómo funciona .sort(), la conversión booleana y localeCompare().
Con IA Requiere lectura crítica posterior para asegurar que se comprende cada mejora propuesta y evitar aceptar código sin criterio.
Documentación y mantenibilidad sin IA Comentarios breves o básicos escritos manualmente durante el desarrollo.
con IA Generación inmediata de documentación profesional en formato JSDoc con descripción de criterios, tipos de parámetros y excepciones (@throws).
## Nuevas funcionalidades en TaskFlow (Filtros, búsqueda y edición)
Apoyándose en el flujo asistido por IA, se amplió la versión base de TaskFlow manteniendo la separación por capas entre interfaz (index.html), estilos (styles.css) y lógica de aplicación (app.js):
Búsqueda en tiempo real por texto: Se incorporó un campo de búsqueda (#search-input) que filtra instantáneamente las tareas según escribe el usuario (evento input), ignorando mayúsculas, minúsculas y espacios innecesarios.

Filtros combinados por estado y categoría: Además del selector de estado (Todas, Pendientes, Completadas), se añadió un desplegable de categorías (#category-filter) y la función filterTasksAdvanced(), permitiendo cruzar los tres criterios de forma simultánea.

Botón de limpieza rápida de filtros: Se integró una acción para restablecer de un solo clic el texto de búsqueda, la categoría seleccionada y el estado activo, devolviendo la vista al listado completo sin recargar la página.

Edición en línea de tareas: Se habilitó la modificación directa del título de cualquier tarea existente desde su propia fila, validando que el nuevo texto no quede vacío antes de actualizar el estado en memoria y persistir el cambio en localStorage.

Ordenación automática integrada en el renderizado: Se conectó ordenarTareas() dentro del flujo de renderTaskList(), garantizando que los resultados visibles aparezcan siempre organizados por estado pendiente, prioridad de categoría y orden alfabético.