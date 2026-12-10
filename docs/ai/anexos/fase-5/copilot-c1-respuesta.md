# Fase 5 · Copilot: respuesta del ejercicio C1 (chat)

Herramienta: GitHub Copilot en VS Code, modo Ask, modelo Copilot Fusion (plan gratuito). Contexto: `js/app.js`. Fecha: 10/12/2026.

Texto copiado tal cual de Copilot, incluidos los pasos de búsqueda y lectura que muestra antes de responder.

---

C1
Voy a localizar los puntos de entrada, los listeners y la cadena de funciones que transforma el conjunto visible de tareas.

Search for `filter|Filter|filtr|search|Search|category|Category`

Search for `function\s+[A-Za-z_$][\w$]*|const\s+[A-Za-z_$][\w$]*\s*=|addEventListener`

Read , lines 373 to 430
Completed with input: {
  "path": "C:\\Users\\alfre\\proyectos\\taskflow\\js\\app.js",
  "view_range": [
    373,
    430
  ]
}

Read , lines 504 to 590
Completed with input: {
  "path": "C:\\Users\\alfre\\proyectos\\taskflow\\js\\app.js",
  "view_range": [
    504,
    590
  ]
}

Read , lines 664 to 716
Completed with input: {
  "path": "C:\\Users\\alfre\\proyectos\\taskflow\\js\\app.js",
  "view_range": [
    664,
    716
  ]
}

Read , lines 792 to 888
Completed with input: {
  "path": "C:\\Users\\alfre\\proyectos\\taskflow\\js\\app.js",
  "view_range": [
    792,
    888
  ]
}

Read , lines 316 to 340
Completed with input: {
  "path": "C:\\Users\\alfre\\proyectos\\taskflow\\js\\app.js",
  "view_range": [
    316,
    340
  ]
}

El filtrado combina tres criterios; el resultado visible es la intersección de todos ellos:

1. Estado: todas, pendientes o completadas.
2. Prioridad: todas, alta, media o baja.
3. Texto del buscador.

El estado inicial es “todas”, “todas las prioridades” y búsqueda vacía (`app.js`).

### Flujo al iniciar

Al cargar el script:

1. Se ejecuta `actualizarPantalla()` (`app.js`).
2. `actualizarPantalla()` llama en este orden:
   - `renderizarTareas()`
   - `actualizarEstadisticas()`
   - `actualizarBotonesFiltro()`
3. `renderizarTareas()` llama a `obtenerTareasFiltradas()` (`app.js`).
4. `obtenerTareasFiltradas()` genera y ordena la lista visible (`app.js`).

### Secuencia de aplicación de filtros

Dentro de `obtenerTareasFiltradas()`:

1. **Filtro por estado**
   - `pendientes`: conserva las tareas con `completada === false`.
   - `completadas`: conserva las tareas con `completada === true`.
   - `todas`: no elimina ninguna por estado.
2. **Filtro por prioridad**
   - Si no es `todas`, conserva únicamente las tareas cuya prioridad coincide.
3. **Filtro por texto**
   - Normaliza el texto escrito con `normalizarParaBusqueda()`.
   - Normaliza también el texto de cada tarea.
   - Conserva las tareas cuyo texto normalizado contiene el texto buscado.
4. **Ordenación final**
   - Copia el resultado y ordena sin modificar el array original.
   - Alta → media → baja según `PRIORIDADES[...] .orden`.
   - Dentro de una misma prioridad mantiene el orden original, dejando las tareas más nuevas arriba.

### Activación desde la interfaz

Los filtros tienen listeners registrados al final del archivo:

- Botones de estado:
  - El clic llama a `cambiarFiltro(nombre)`.
  - `cambiarFiltro()` valida el nombre, asigna `filtroActual` y llama a `actualizarPantalla()`.
  - Después vuelve a llamar a `obtenerTareasFiltradas()` para informar de la cantidad mediante `anunciar()` (`app.js`).
- Botones de prioridad:
  - El clic llama a `cambiarFiltroPrioridad(nombre)`.
  - Actualiza `filtroPrioridad` y ejecuta `actualizarPantalla()` (`app.js`).
- Buscador:
  - El evento `input` llama a `buscarTareas(buscador.value)`.
  - `buscarTareas()` normaliza el texto y llama directamente a `renderizarTareas()` (`app.js`).
  - El anuncio para lectores de pantalla se difiere 600 ms con `setTimeout()` para evitar avisos por cada tecla.

Los listeners se registran en `app.js`.

### Actualización visual

`renderizarTareas()`:

- Limpia `lista.innerHTML`.
- Obtiene las tareas visibles mediante `obtenerTareasFiltradas()`.
- Reconstruye cada elemento con `crearElementoTarea()` o `crearElementoEdicion()`.
- Decide el mensaje de lista vacía.
- Si existen filtros adicionales activos, muestra “Ninguna tarea coincide con la búsqueda o el filtro de prioridad”.

`actualizarBotonesFiltro()` marca con `aria-pressed` el estado y la prioridad actualmente seleccionados (`app.js`).