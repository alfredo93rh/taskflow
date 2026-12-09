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
| Prueba manual del autor en el navegador (tras `npm run build`) | Correcta: mensajes de error y botón atenuado visibles |

Los estilos nuevos (`disabled:` y el mensaje de error) necesitan regenerar `css/output.css` con `npm run build`.

### Valoración

- La IA encontró **fallos reales** que no se veían usando la aplicación con normalidad: la pérdida de todas las tareas por un solo dato dañado y el error con una prioridad manipulada.
- Proponer los cambios antes de aplicarlos permitió decidir qué hacer (por ejemplo, no rechazar duplicados) en lugar de aceptar un resultado cerrado.
- Las pruebas automáticas, escritas también con ayuda de la IA, dieron confianza en que la refactorización no rompía nada, algo que en la fase 3 solo se comprobó a mano.

---

## Servidores MCP

### ¿Qué es MCP?

**MCP (Model Context Protocol)** es un protocolo abierto, creado por Anthropic, que define cómo una aplicación de IA se conecta con herramientas y datos externos. Se suele comparar con un «USB-C para la IA»: en lugar de que cada asistente tenga su propia integración con cada servicio, existe un estándar común.

Hay tres piezas:

| Pieza | Qué es | En esta práctica |
|---|---|---|
| **Cliente** | La aplicación de IA que usa las herramientas | Claude Desktop |
| **Servidor MCP** | Un pequeño programa que expone herramientas (leer archivos, buscar, consultar GitHub…) | `@modelcontextprotocol/server-filesystem` |
| **Recursos** | Los datos a los que da acceso el servidor | La carpeta `taskflow` y nada más |

El servidor se ejecuta en el propio ordenador y **solo puede acceder a las carpetas indicadas en la configuración**. Además, el cliente pide permiso al usuario antes de usar cada herramienta. Un mismo servidor sirve para cualquier cliente compatible con MCP (Claude Desktop, Cursor, VS Code…).

**Por qué el servidor de sistema de archivos y no el de GitHub:** el de GitHub necesita un token personal de acceso a la cuenta, que es un dato sensible y daría permisos sobre todos los repositorios. El de sistema de archivos se limita a una carpeta local y no necesita credenciales, así que es más seguro para una primera prueba.

### Configuración

| Dato | Valor |
|---|---|
| Cliente | Claude Desktop para Windows (instalado desde Microsoft Store) |
| Servidor | `@modelcontextprotocol/server-filesystem`, ejecutado con `npx` (requiere Node.js) |
| Carpeta permitida | `C:\Users\alfre\proyectos\taskflow` (solo esa) |
| Credenciales | Ninguna |

Pasos:

1. En Claude Desktop: **Ajustes → Aplicación de escritorio → Servidores MCP locales → Editar configuración**. Se abre la carpeta que contiene `claude_desktop_config.json`. Al estar instalado desde Microsoft Store, esa carpeta no es `%APPDATA%\Claude` como indica la documentación, sino una carpeta propia de la aplicación: por eso conviene llegar siempre con el botón.
2. El archivo ya existía y contenía las preferencias de la aplicación, así que **no se sustituyó**: se hizo una copia de seguridad y se añadió el bloque `mcpServers` al principio, con Claude Desktop cerrado para que no sobrescribiera el archivo.

```json
"mcpServers": {
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "C:\\Users\\alfre\\proyectos\\taskflow"
    ]
  }
},
```

3. Al reiniciar Claude Desktop, el servidor aparece como **«En ejecución»** en *Servidores MCP locales* ([captura](anexos/fase-4/mcp-servidor-en-ejecucion.png)).

Las barras invertidas van dobles porque el formato JSON lo exige.

### Consultas contextuales

Las consultas se hicieron en un chat nuevo de Claude Desktop, fuera del proyecto de Claude, para que la IA solo conociera TaskFlow a través del servidor MCP. Respuestas completas en [`respuestas-consultas-mcp.md`](anexos/fase-4/respuestas-consultas-mcp.md).

| # | Consulta | Resultado | Observaciones |
|---|---|---|---|
| M1 | ¿A qué carpetas tienes acceso? Estructura del proyecto sin `node_modules` ni `.git` | Correcta | Identifica que solo tiene la carpeta `taskflow` y que llega a ella a través del servidor MCP. Dibuja el árbol completo, anexos incluidos, sin las carpetas excluidas. |
| M2 | Dónde se usa `localStorage` (archivo y función) | Correcta | Encuentra los dos usos en `cargarTareas()` y `guardarTareas()`, explica la cadena `guardarYActualizar()` → acciones y localiza también los usos en los scripts de prueba. Aclara qué archivos no revisó (`.md`, `.odt`). |
| M3 | ¿El README describe todo lo que hace la app? (20 s) | Correcta, con una confusión | Detecta lo que falta en el README tras la fase 4 (validación, carga robusta, prioridad validada, desmarcar tareas, botón desactivado) y detalles reales que nadie había señalado: `"main": "index.js"` en `package.json` apunta a un archivo inexistente y `fechaCreacion` se guarda pero no se muestra. **Error:** mezcla las fases del README principal (las del curso de desarrollo web) con las fases de `docs/ai`, y concluye que «la fase 5 está terminada pero no hay filtros por prioridad». |
| M4 | Qué fases están completadas según `docs/ai/README.md` (8 s) | Correcta | Lee bien el progreso y además señala que la fase 4 tiene más hecho de lo que indica el índice y que la carpeta `anexos/fase-4` no está enlazada. Detecta que el propio servidor MCP que está usando es la evidencia de la fase 4. |
| M5 | Crear `docs/ai/anexos/fase-4/consulta-mcp.md` con un resumen de la arquitectura (8 s) | Correcta | Creó el archivo ([`consulta-mcp.md`](anexos/fase-4/consulta-mcp.md)) con 5 líneas precisas. Es la prueba de que el servidor también puede **escribir** en la carpeta. |

### Permisos

Claude Desktop **no pidió permiso** para ninguna herramienta, tampoco para crear el archivo de M5, porque el chat estaba en el modo de permisos **«Automático»** (selector junto al modelo). En ese modo las herramientas se usan sin preguntar. Con un servidor que puede escribir archivos, conviene usar un modo que pida confirmación al menos para las operaciones de escritura, o limitar el servidor a carpetas donde un error no sea grave, como se hizo aquí al darle acceso solo a `taskflow`, que además está bajo Git.

### Valoración de MCP

1. **Más contexto, menos copiar y pegar.** Igual que Cursor en la fase 3, la IA trabaja con los archivos reales; pero aquí se consigue en un chat de uso general, sin cambiar de editor.
2. **Respuestas que cruzan archivos.** La consulta M3 comparó el README con el código y encontró incoherencias reales en pocos segundos, algo costoso de revisar a mano.
3. **El acceso está acotado**, pero solo por la configuración: el servidor ve únicamente la carpeta indicada. Es importante no dar acceso a carpetas más amplias de lo necesario (por ejemplo, todo el perfil de usuario).
4. **Sigue siendo necesario revisar.** Incluso con acceso a los archivos, en M3 mezcló dos numeraciones de fases distintas.
5. **Un estándar, varios clientes.** Una vez configurado, el mismo servidor quedó disponible también en otras sesiones de Claude conectadas al ordenador; la misma configuración serviría en Cursor o VS Code.
