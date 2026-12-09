# Fase 4 · Respuestas de las consultas con el servidor MCP

Cliente: Claude Desktop (Opus 5.5, modo de permisos «Automático»). Servidor: `@modelcontextprotocol/server-filesystem`, limitado a la carpeta `taskflow`. Fecha: 09/12/2026.

Texto copiado tal cual de Claude Desktop.

---

1¿A qué carpetas tienes acceso? Muéstrame la estructura del proyecto taskflow, sin node_modules ni .git.
Miro primero qué carpetas de tu ordenador tengo conectadas y luego busco el proyecto taskflow.

Tengo acceso a una sola carpeta de tu PC (arhpc, Windows): **`C:\Users\alfre\proyectos\taskflow`**. Llego a ella a través del servidor MCP `filesystem` que tienes instalado en el ordenador. Por la vía propia de la app de Claude ("Add folder") no hay ninguna carpeta conectada. Puedo ver los nombres de las carpetas de tu perfil (Documents, Desktop, proyectos…), pero no su contenido.

Esta es la estructura de taskflow, sin `node_modules` ni `.git`:

```
taskflow/
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── css/
│   └── output.css
├── src/
│   └── input.css
├── js/
│   └── app.js
├── memoria/
│   └── memoria_taskflow.md
└── docs/
    └── ai/
        ├── README.md
        ├── comparativa-asistentes.md
        ├── experimentos.md
        ├── flujo-trabajo-cursor.md
        ├── prompts.md
        ├── refactorizacion-mcp.md
        ├── reflexion-final.md
        └── anexos/
            ├── fase-2/
            │   ├── claude-exportarCSV.js
            │   ├── claude-validarTextoTarea.js
            │   ├── Respuestas_chatgpt.odt
            │   ├── Respuestas_chatgpt_pensar.odt
            │   └── Respuestas_claude.odt
            ├── fase-3/
            │   ├── ejercicio-2-1-jsdoc.png
            │   ├── ejercicio-2-2-refactorizacion.png
            │   ├── ejercicio-2-3-funcion-nueva.png
            │   ├── ejercicio-3-cambios.png
            │   ├── ejercicio-3-comandos.png
            │   ├── ejercicio-3-resumen.png
            │   └── respuestas-ejercicio-1.md
            └── fase-4/
                ├── pruebas-refactorizacion.js
                └── pruebas-version-anterior.js
```

Es una app web sencilla: un `index.html` y toda la lógica en `js/app.js`. Usa Tailwind para los estilos: escribes en `src/input.css` y se genera `css/output.css`. La carpeta `docs/ai/` es la documentación sobre trabajar con asistentes de IA, organizada por fases.


2 Busca en el proyecto taskflow dónde se usa localStorage e indica en qué archivo y en qué función.
En el código de la aplicación, `localStorage` se usa solo en **`js/app.js`**, dentro de dos funciones de la sección `// ===== PERSISTENCIA (LocalStorage) =====`:

| Función | Uso | Qué hace |
|---|---|---|
| `cargarTareas()` | `localStorage.getItem(CLAVE_STORAGE)` | Lee las tareas guardadas, descarta las que estén dañadas y pone la prioridad `'media'` a las que no tengan una válida. Si algo falla devuelve `[]`, porque está dentro de un `try/catch`. |
| `guardarTareas()` | `localStorage.setItem(CLAVE_STORAGE, JSON.stringify(tareas))` | Guarda la lista completa. Si falla (por ejemplo, porque el almacenamiento está lleno), muestra el error en la consola sin romper la app. |

Otras partes de `app.js` relacionadas:
- **`CLAVE_STORAGE = 'taskflow-tareas'`**, en la sección de configuración, es la clave con la que se guardan los datos.
- **`let tareas = cargarTareas();`**, en la sección de estado, carga las tareas al arrancar la app.
- **`guardarYActualizar()`** llama a `guardarTareas()`. A su vez la usan `anadirTarea`, `alternarTarea`, `eliminarTarea` y `borrarCompletadas`, así que cualquier cambio en la lista acaba guardándose.

Fuera de la app, también aparece en los scripts de pruebas con Playwright de `docs/ai/anexos/fase-4/`:
- `pruebas-refactorizacion.js` usa `localStorage.getItem` para comprobar que una prioridad manipulada se guarda como `'media'`. Usa `localStorage.setItem` para meter datos dañados, un objeto que no es una lista y JSON roto, y así probar `cargarTareas()`.
- `pruebas-version-anterior.js` usa `localStorage.setItem` para cargar una tarea buena y otra dañada.

En estos dos scripts no está dentro de funciones con nombre: va en callbacks anónimos de `page.evaluate()`.

`index.html` y los dos archivos `.js` de `fase-2` no lo usan. No revisé los `.md` ni los `.odt` de `docs/`, porque son documentación y no código.

3Lee README.md y js/app.js del proyecto taskflow y dime si el README describe correctamente todo lo que hace la aplicación o si falta algo. (20 segundos)
En general el README es correcto: todo lo que dice que hace la aplicación está en `app.js`, y los comandos `npm run dev` y `npm run build` existen en `package.json`. Pero se queda corto en varias cosas que el código sí hace, y tiene un par de detalles que no cuadran.

**Lo que hace la app y el README no menciona**

- **La validación del texto.** Es lo más importante que falta. `validarTextoTarea()` quita los espacios del principio y del final, reduce los espacios repetidos a uno, rechaza el texto vacío o que tenga solo espacios y limita la tarea a 100 caracteres (los emojis cuentan como uno). Si hay error, aparece un mensaje debajo del campo con `aria-invalid`, y el mensaje desaparece en cuanto vuelves a escribir.
- **La carga de datos es robusta.** `cargarTareas()` descarta solo las tareas dañadas y conserva las demás. Si el JSON está roto o no es una lista, empieza con la lista vacía sin romperse. Las tareas guardadas antes de que existieran las prioridades reciben la prioridad "media".
- **Se valida la prioridad.** Si llega una prioridad que no es alta, media o baja (por ejemplo, porque alguien manipula el `<select>`), se guarda como "media". Con los filtros pasa algo parecido: si el nombre no se reconoce, se ignora.
- **El orden dentro de cada prioridad.** El README dice que las tareas se ordenan por prioridad. No dice que, dentro de la misma prioridad, las más nuevas salen arriba.
- **Las tareas se pueden desmarcar.** Una tarea completada puede volver a pendiente. El README solo habla de "marcar como completadas".
- **Detalles de la interfaz:**
  - Cada filtro tiene su propio mensaje cuando la lista está vacía.
  - El botón "Borrar completadas" se desactiva cuando no hay ninguna completada.
  - Las estadísticas son tres: total, pendientes y completadas.
- **Tipado con JSDoc y `// @ts-check`.** Se podría añadir a la sección Tecnologías.

**Lo que no cuadra**

- **Hay código preparado para algo que no existe.** `contarPorPrioridad()` tiene el comentario "Preparada para los filtros por prioridad de la fase 5", pero no se usa en ningún sitio. Además, el README da la fase 5 por terminada y el proyecto como "terminado", y no hay filtros por prioridad. O añades el filtro, o quitas la función (o al menos el comentario).
- **La fecha se guarda pero no se ve.** Cada tarea guarda `fechaCreacion`, pero la app no la muestra en ningún sitio. No es un error del README, pero conviene saberlo.
- **A la estructura del proyecto le faltan carpetas.** No aparecen `docs/` ni `memoria/`. Es cierto que `docs/ai` se enlaza más abajo, en "Integración de IA".

**Un detalle fuera del README:** en `package.json`, `"main": "index.js"` apunta a un archivo que no existe. No afecta al funcionamiento, pero se puede borrar o cambiar.

Si quieres, actualizo el README con todo esto. Tengo acceso de escritura a la carpeta del proyecto.

4Lee docs/ai/README.md del proyecto taskflow y dime qué fases están completadas y cuáles faltan. (8segundos)
Según la sección "Progreso" de `docs/ai/README.md`:

**Completadas**
- Fase 1: espacio de documentación
- Fase 2: comparativa de asistentes (ChatGPT frente a Claude)
- Fase 3: flujo de trabajo con Cursor

**Pendientes**
- Fase 4: refactorización y servidores MCP
- Fase 5: ingeniería de prompts, experimentos y reflexión final

En la tabla de herramientas también quedan dos como "Pendiente": **GitHub Copilot**, para la comparativa con Cursor de la fase 5, y el **servidor MCP** de la fase 4.

Hay tres cosas que no cuadran del todo:

- **El servidor MCP ya está funcionando.** En esta misma conversación estoy leyendo tu proyecto a través del servidor MCP `filesystem` que tienes instalado. Eso es justo lo que pide la fase 4: consultas contextuales sobre el repositorio. Podrías usar esta sesión como evidencia.
- **La fase 4 tiene más hecho de lo que indica el progreso.** Existe `anexos/fase-4/` con los dos scripts de pruebas de Playwright, y `app.js` ya tiene la refactorización, las validaciones y el JSDoc. Además, esa carpeta de anexos no aparece en la tabla del índice, que solo enlaza `anexos/fase-2` y `anexos/fase-3`.
- **Ya existen los archivos de la fase 5:** `prompts.md`, `experimentos.md` y `reflexion-final.md`. No los he abierto, así que no sé si están completos o son plantillas a medio rellenar. Si quieres, los reviso y te digo qué le falta a cada uno para dar las fases 4 y 5 por cerradas.

5Crea el archivo docs/ai/anexos/fase-4/consulta-mcp.md con un resumen en 5 líneas de la arquitectura de TaskFlow.(8 segundos)
He creado `docs/ai/anexos/fase-4/consulta-mcp.md` en tu proyecto con un título y estas 5 líneas:

1. **Estructura:** página única sin backend, con `index.html`, `js/app.js` y Tailwind (`src/input.css` → `css/output.css`).
2. **Estado:** un array `tareas` y la variable `filtroActual`, ambos en memoria.
3. **Persistencia:** `cargarTareas()` y `guardarTareas()` sobre LocalStorage, con la clave `taskflow-tareas`.
4. **Flujo:** los eventos llaman a acciones, que modifican el estado y llaman a `guardarYActualizar()` para volver a pintar la pantalla.
5. **Calidad:** validación, protección XSS, accesibilidad, JSDoc con `@ts-check` y despliegue en Vercel.

El archivo se ha escrito a través del servidor MCP `filesystem`, así que también sirve como evidencia de la fase 4. Esta carpeta de anexos sigue sin aparecer en el índice de `docs/ai/README.md`.