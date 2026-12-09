# Arquitectura de TaskFlow (resumen obtenido mediante servidor MCP)

1. **Estructura:** aplicación web de una sola página, sin backend: `index.html` (estructura y plantilla `<template>` de cada tarea), `js/app.js` (toda la lógica) y `src/input.css`, que Tailwind CSS v4 compila a `css/output.css`.
2. **Estado:** un único array `tareas` (objetos con `id`, `texto`, `completada`, `prioridad` y `fechaCreacion`) y la variable `filtroActual`, ambos en memoria dentro de `app.js`.
3. **Persistencia:** `cargarTareas()` lee de LocalStorage (clave `taskflow-tareas`) descartando datos dañados, y `guardarTareas()` escribe la lista completa tras cada cambio.
4. **Flujo:** los eventos del formulario, la lista y los filtros llaman a acciones (`anadirTarea`, `alternarTarea`, `eliminarTarea`, `borrarCompletadas`, `cambiarFiltro`) que modifican el estado y ejecutan `guardarYActualizar()`, que vuelve a pintar toda la pantalla.
5. **Calidad:** validación del texto y de la prioridad, protección XSS con `textContent`, accesibilidad con ARIA y una zona `aria-live`, tipado con JSDoc y `// @ts-check`, y despliegue automático en Vercel.
