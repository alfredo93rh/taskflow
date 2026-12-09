# Refactorización y servidores MCP

## Refactorización de TaskFlow

### Cómo se hizo

- **Herramienta:** Claude (Opus 5.5), con acceso a la carpeta del proyecto.
- **Proceso:** Claude analizó `js/app.js` completo y propuso una lista de cambios (refactorización, validaciones y JSDoc). **No se tocó nada hasta que el autor aprobó la lista.** Después aplicó los cambios, comprobó los tipos con TypeScript y ejecutó pruebas automáticas en un navegador (Playwright).
- **Rama:** `ia-fase-4-refactorizacion`.

### Funciones revisadas

| # | Problema detectado | Cambio aplicado |
|---|---|---|
| R1 | `guardarTareas()` + `actualizarPantalla()` repetidas en 4 acciones | Nueva función `guardarYActualizar()` |
| R2 | `tareas.find((t) => t.id === id)` duplicado en `alternarTarea` y `eliminarTarea` | Nueva función `buscarTarea(id)` |
| R3 | Las completadas se contaban de dos formas: un bucle `for...of` en `actualizarEstadisticas` (introducido por Cursor en la fase 3) y un `filter` en `borrarCompletadas` | Nueva función `contarCompletadas()` con `filter`, más legible. El `for...of` no ahorraba recorridos (ver fase 3, ejercicio 2.2) |
| R4 | Singular/plural escrito a mano en dos funciones | Nueva función `pluralizar(cantidad, singular, plural)` |
| R5 | `contarPorPrioridad` estaba detrás de la sección `ARRANQUE` (la colocó así Cursor) | Movida a `FILTROS Y ORDEN`; se guarda para los filtros de la fase 5 |
| — | El botón «Borrar completadas» no se distinguía cuando estaba desactivado y tenía clases `aria-pressed` inútiles (tarea pendiente de la fase 3) | Estilos `disabled:` de Tailwind (opacidad, cursor y sin efecto hover) y clases sobrantes eliminadas en `index.html` |

### Mejoras de validación

Antes de cambiar nada se reprodujeron los fallos en la versión anterior con un script de Playwright ([`pruebas-version-anterior.js`](anexos/fase-4/pruebas-version-anterior.js)):

| # | Prueba | Versión anterior | Versión nueva |
|---|---|---|---|
| V1 | Enviar solo espacios | No se añade, pero **no se avisa** al usuario | Mensaje «Escribe el texto de la tarea.» bajo el campo, con `aria-invalid` y aviso para lectores de pantalla |
| V1 | Texto de 101 caracteres (saltándose el `maxlength` del HTML) | **Se acepta** | Se rechaza: «La tarea no puede superar los 100 caracteres.» |
| V1 | «  Comprar   pan  » | Se guarda con los espacios repetidos | Se guarda «Comprar pan» |
| V2 | LocalStorage con 1 tarea buena y 1 dañada (`null`) | **Se pierden las dos** (0 tareas cargadas) | Se conserva la buena y se descarta solo la dañada |
| V3 | Prioridad manipulada desde DevTools (`urgente`) | **Error de JavaScript** (`Cannot read properties of undefined (reading 'orden')`) y la lista deja de pintarse | Se guarda con prioridad «media» |
| V4 | `cambiarFiltro('inventado')` | Se acepta y la lista queda sin mensaje | Se ignora |

Funciones nuevas: `validarTextoTarea()`, `esTareaGuardadaValida()`, `esPrioridad()`, `esFiltro()`, `normalizarPrioridad()`, `mostrarErrorTarea()` y `limpiarErrorTarea()`. El formulario usa ahora `novalidate`, para que todos los errores (también el campo vacío) se muestren con el mismo mensaje propio en español en lugar del aviso del navegador. Las comprobaciones con `Object.hasOwn` evitan además que valores como `toString` se tomen por prioridades válidas.

Se decidió **no rechazar tareas duplicadas**: repetir una tarea puede ser intencionado.

### Documentación JSDoc

- Tipos definidos una sola vez al principio del archivo con `@typedef`: `Prioridad`, `Filtro`, `Tarea` y `ResultadoValidacion`. Sustituyen al tipo largo que Cursor escribió dentro del JSDoc de `cargarTareas`.
- **Todas las funciones** (28) tienen descripción, `@param` y `@returns`.
- Se añadió `// @ts-check` en la primera línea: VS Code y Cursor usan los JSDoc para avisar de errores de tipo mientras se escribe. Los elementos del DOM se declaran con su tipo concreto (`HTMLInputElement`, `HTMLTemplateElement`…) para que la comprobación no dé falsos avisos.

Ejemplo:

```js
/**
 * Valida y normaliza el texto de una tarea: quita los espacios del principio
 * y del final, reduce los espacios repetidos a uno y comprueba la longitud.
 * @param {string} texto - Texto escrito por el usuario.
 * @returns {ResultadoValidacion} Resultado de la validación.
 */
function validarTextoTarea(texto) { ... }
```

### Verificación

| Comprobación | Resultado |
|---|---|
| Tipos con TypeScript en modo estricto (`tsc --checkJs --strict`) | Sin errores |
| Pruebas automáticas en Chromium ([`pruebas-refactorizacion.js`](anexos/fase-4/pruebas-refactorizacion.js)): validaciones, normalización, prioridad manipulada, filtros, estadísticas, confirmación al borrar, eliminación, datos dañados y ausencia de errores de JavaScript | **26 de 26 correctas** |
| Prueba manual del autor en el navegador | _pendiente_ |

Los estilos nuevos (`disabled:` y el mensaje de error) necesitan regenerar `css/output.css` con `npm run build`.

### Valoración

- La IA encontró **fallos reales** que no se veían usando la aplicación con normalidad: la pérdida de todas las tareas por un solo dato dañado y el error con una prioridad manipulada.
- Proponer los cambios antes de aplicarlos permitió decidir qué hacer (por ejemplo, no rechazar duplicados) en lugar de aceptar un resultado cerrado.
- Las pruebas automáticas, escritas también con ayuda de la IA, dieron confianza en que la refactorización no rompía nada, algo que en la fase 3 solo se comprobó a mano.

---

## Servidores MCP

### ¿Qué es MCP?

_Pendiente._

### Configuración

_Pendiente: servidor elegido, cliente usado y archivo de configuración._

### Consultas contextuales

| Consulta | Resultado | Observaciones |
|---|---|---|
| _pendiente_ | | |
