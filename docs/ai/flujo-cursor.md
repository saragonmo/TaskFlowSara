En este documento se detallan las funcionalidades principales del editor **Cursor** aplicadas al desarrollo diario de **TaskFlow**, así como los casos prácticos ejecutados sobre el código real del proyecto (`index.html` y `app.js`).

## Atajos de teclado clave

Durante el flujo de trabajo en Cursor se han utilizado los siguientes atajos fundamentales:

| Atajo | Función | Uso principal en el flujo |
| :--- | :--- | :--- |
`Ctrl + K` **Edición Inline** Modificar, refactorizar o documentar un bloque de código seleccionado directamente sobre el archivo abierto mediante un diff visual (verde/rojo).
`Ctrl + L`**Chat Contextual** Abrir el panel lateral de consulta permitiendo referenciar archivos concretos con `@` para pedir explicaciones, revisiones de seguridad o diagnósticos.
`Ctrl + I` **Composer / Agent** Ejecutar cambios coordinados en múltiples archivos de forma simultánea a partir de una única instrucción en lenguaje natural.
`Ctrl + Enter`**Aceptar cambios** Aplicar rápidamente las sugerencias generadas tanto en la edición inline como en el chat o Composer.


## Uso de Chat contextual y Edición Inline

### 1. Edición Inline (`Ctrl + K`) — Manejo de errores en `localStorage`
* **Contexto:** Selección de la función `saveTasksToLocalStorage()` dentro de `app.js`.
* **Prompt utilizado:**
"Añade un bloque try...catch para capturar posibles errores de cuota llena en localStorage y mostrar un console.error descriptivo."
* **Resultado:** Cursor modificó la función en el sitio añadiendo el bloque `try...catch` sin alterar el resto del archivo ni perder el contexto de edición.

### 2. Chat Contextual (`Ctrl + L`) — Auditoría de seguridad (XSS) y accesibilidad
* **Contexto:** Referencia cruzada a `@index.html` y `@app.js`.
* **Prompt utilizado:**
  "Analiza @index.html y @app.js y dime si existe algún riesgo de seguridad (como XSS) o problema de accesibilidad al renderizar las tareas nuevas."
* **Resultado:** Al leer ambos archivos a la vez, Cursor confirmó que la aplicación está protegida frente a ataques XSS porque inserta los datos de usuario mediante `textContent` en `renderTask()`. Sin embargo, detectó un fallo de accesibilidad real entre ambos archivos: el atributo `aria-label="Eliminar tarea "` estaba colocado en la etiqueta `<template>` de `index.html` (donde no se clona) en lugar de asignarse dinámicamente a cada botón de eliminar.

## Cambios multi-archivo con Composer

Para resolver el problema de accesibilidad detectado en el chat contextual, se utilizó **Composer (`Ctrl + I`)** referenciando simultáneamente `@index.html` y `@app.js`:

* **Prompt utilizado:**
  > *"Corrige el problema de accesibilidad del botón eliminar en @index.html y @app.js: quita el aria-label de la etiqueta `<template>` en @index.html y añade dinámicamente `btnDelete.setAttribute('aria-label', \`Eliminar: \${task.title}\`)` dentro de `renderTask()` en @app.js."*
* **Resultado:** Cursor generó los cambios sincronizados en los dos archivos a la vez, limpiando la plantilla HTML y haciendo que cada botón de borrado tenga un nombre accesible único para lectores de pantalla.

---

## Ejemplos de mejora de productividad

1. **Diagnóstico cruzado sin copiar y pegar:** Gracias al uso de `@index.html` y `@app.js`, la IA detectó incoherencias entre la plantilla HTML y la lógica JavaScript (como el `aria-label` mal ubicado o contadores desactualizados) sin necesidad de ir pegando fragmentos manualmente en un navegador externo.
2. **Refactorización segura mediante *diffs*:** La combinación de `Ctrl + K` y `Ctrl + I` permite revisar línea por línea qué se añade y qué se elimina antes de aceptar el cambio, reduciendo errores de sintaxis.
3. **Gestión de saturación del servicio:** En momentos de alta demanda en los servidores de modelos concretos, el selector de modelos integrado permite cambiar rápidamente a otro modelo disponible (o al modo `Auto`) para continuar trabajando sin interrupciones.