# Flujo de trabajo con Cursor

## Instalación y primeros pasos

| Dato | Valor |
|---|---|
| Versión de Cursor | _pendiente (menú Help → About)_ |
| Sistema operativo | Windows |
| Plan | Gratuito |
| Modelo de IA | Grok 4.7 (el mismo en todos los ejercicios) |
| Fecha | 08/12/2026 |

### Primeras impresiones de la interfaz

- Cursor está construido sobre VS Code: menús, explorador de archivos, terminal y atajos básicos son los mismos, así que la adaptación es inmediata.
- Tiene **dos vistas**: una ventana de agentes (lista de repositorios y un cuadro para pedir tareas) y el editor clásico, al que se pasa con el botón **IDE**.
- El chat tiene un **selector de modo**: *Ask* solo responde y *Agent* puede modificar archivos y ejecutar comandos. Para preguntar sin riesgo de cambios hay que elegir *Ask*.
- Los cambios propuestos se muestran como diff en el propio editor, con botones *Undo* y *Keep*, y en un panel *Changes* con todo lo modificado.
- Incluye un **navegador integrado** que el agente usa para probar la página.
- Al principio es fácil equivocarse de carpeta: hay que abrir la raíz del proyecto (`taskflow`), no una subcarpeta.

---

## Ejercicios

Para cada ejercicio se anota: el atajo usado, el prompt exacto, qué hizo Cursor, si el resultado fue correcto y cuánto tiempo llevó. Todo cambio propuesto por Cursor se revisa en el diff antes de aceptarlo.

### Ejercicio 1 · Chat contextual (preguntas sobre el código)

Objetivo: comprobar si Cursor entiende el proyecto sin cambiar nada.

| # | Prompt | Contexto añadido | Respuesta correcta | Observaciones |
|---|---|---|---|---|
| 1.1 | `¿Cómo funciona el filtrado de tareas en este proyecto? Indica qué funciones intervienen y en qué orden se llaman.` | `@app.js` | Sí, con un fallo en el diagrama (8 s) | Describe bien la cadena completa: listener → `cambiarFiltro` → `actualizarPantalla` → `renderizarTareas` → `obtenerTareasFiltradas` → `crearElementoTarea`. Añade detalles que no se pedían y son ciertos: el orden estable por prioridad, el `unshift` y que las estadísticas no dependen del filtro. **Error:** el diagrama Mermaid atribuye el segundo `obtenerTareasFiltradas()` y el `anunciar()` a `actualizarBotonesFiltro()`, cuando están en `cambiarFiltro()`. El texto sí lo explica bien, así que la respuesta se contradice a sí misma. |
| 1.2 | `¿Dónde se guardan las tareas y qué pasa si los datos guardados están corruptos?` | `@app.js` | Sí (8 s) | Correcta y completa. Cita el código con los números de línea exactos (7–8 y 55–78) y distingue bien los casos: JSON inválido, JSON que no es array y prioridad desconocida. Advierte de algo que no es evidente: el valor corrupto sigue en `localStorage` hasta el siguiente guardado, y si falla el guardado el usuario no ve ningún aviso. Imprecisión menor: dice que un elemento «no se puede copiar con el spread», pero `{...null}` no falla; lo que falla es leer `tarea.prioridad`. |
| 1.3 | `¿Qué clases de Tailwind se usan para los colores propios y dónde están definidos?` | `@index.html @input.css` | Sí (9 s) | Correcta. Lista los 9 colores de `@theme` con su valor y las clases donde se usan (comprobado en `index.html`), incluido el `outline` de foco que usa la variable fuera de una clase. Distingue además los colores propios de los de la paleta por defecto de Tailwind (insignias de prioridad, `hover:bg-red-100`). Detalle: cita las líneas 4–14 cuando `@theme` ocupa las 5–14. |
| 1.4 | `Resume la arquitectura del proyecto en 5 líneas.` | Ninguno (todo el proyecto) | Sí (7 s) | Correcta y ajustada a las 5 líneas: HTML + JavaScript sin frameworks, estado en memoria persistido en `localStorage`, repintado con plantilla, Tailwind v4 compilado con npm y despliegue en Vercel. Sin archivos de contexto encontró también la información del README. |

**Valoración del ejercicio 1:** las cuatro respuestas son correctas en lo esencial y rápidas (7–9 s). Al tener acceso al proyecto, Cursor cita el código real con su archivo y sus líneas, en lugar de suposiciones; es la gran diferencia con el chat de la fase 2, donde había que pegar el código. Aun así cometió dos errores pequeños (el diagrama y un rango de líneas), lo que confirma que hay que revisar también las explicaciones, no solo el código. Respuestas completas en [`anexos/fase-3/respuestas-ejercicio-1.md`](anexos/fase-3/respuestas-ejercicio-1.md).

### Ejercicio 2 · Edición inline (un cambio en un solo sitio)

Objetivo: modificar código concreto seleccionándolo en el editor.

| # | Qué seleccionar | Prompt | Resultado | ¿Aceptado? |
|---|---|---|---|---|
| 2.1 | La función `cargarTareas` en `js/app.js` | `Añade un comentario JSDoc a esta función, en español.` | Correcto (10 s). JSDoc en español que describe el comportamiento y el formato de cada tarea devuelta (`id`, `texto`, `completada`, `prioridad`, `fechaCreacion`), coherente con `crearTarea`. Revisó 2 archivos antes para imitar el estilo. No tocó el código. | Sí |
| 2.2 | La función `actualizarEstadisticas` | `Refactoriza para recorrer el array una sola vez en lugar de usar filter.` | Correcto y equivalente (12 s): cambia `filter(...).length` por un bucle `for...of`. **Pero la premisa del prompt era falsa**: el código original ya recorría el array una sola vez (`tareas.length` no recorre nada). El cambio solo evita un array intermedio y deja el código más largo. Cursor lo insinúa en su explicación, pero no cuestionó la petición. | Sí (se revisará en la fase 4) |
| 2.3 | Sin selección, con `@app.js` | `Al final del archivo, crea una función contarPorPrioridad(tareas) que devuelva un objeto { alta, media, baja } con el número de tareas pendientes de cada prioridad.` | Correcto (13 s), comprobado con Node.js: cuenta solo las pendientes, ignora prioridades desconocidas y funciona con una lista vacía. Pegas: la colocó literalmente al final, **detrás de la sección `ARRANQUE`**, en vez de junto a las funciones de filtrado, y de momento nadie la usa. | Sí |

**Observación sobre la versión instalada:** en esta versión de Cursor no existe la edición inline clásica. `Ctrl + K` no abre una caja sobre el código, sino que **añade la selección al chat** como referencia (`app.js (55-70)`), y en la paleta de comandos no aparece ninguna opción de edición inline con IA. El ejercicio se hizo seleccionando el código, añadiéndolo al chat con `Ctrl + K` y usando el modo **Agent**, que aplica el cambio en el archivo y lo muestra como diff con los botones *Undo* (`Ctrl + N`) y *Keep* (`Ctrl + Shift + Y`).

Capturas: [`ejercicio-2-1-jsdoc.png`](anexos/fase-3/ejercicio-2-1-jsdoc.png), [`ejercicio-2-2-refactorizacion.png`](anexos/fase-3/ejercicio-2-2-refactorizacion.png), [`ejercicio-2-3-funcion-nueva.png`](anexos/fase-3/ejercicio-2-3-funcion-nueva.png).

> Tras el ejercicio 2 se pueden descartar los cambios con `git restore js/app.js` si no se quieren conservar. La refactorización completa del código se hará en la fase 4.

### Ejercicio 3 · Cambios en varios archivos (modo Agent)

Objetivo: pedir una funcionalidad que obligue a tocar varios archivos a la vez.

Prompt:

```
Añade a TaskFlow un botón "Borrar completadas" que elimine de una vez todas las tareas completadas.

Requisitos:
- En index.html, colócalo en la sección de estadísticas, con type="button" y las mismas clases de Tailwind que los botones de filtro.
- En js/app.js, crea una función borrarCompletadas() siguiendo el estilo del archivo: guarda en LocalStorage, actualiza la pantalla y anuncia el resultado con anunciar().
- El botón debe estar desactivado (disabled) cuando no haya tareas completadas.
- Antes de borrar, pide confirmación con confirm().
- Añade la funcionalidad a la lista de características del README.md.
No modifiques css/output.css.
```

| Aspecto | Resultado |
|---|---|
| Archivos que modificó | `index.html` (+4: el botón), `js/app.js` (+22: referencia al botón, `borrarCompletadas()`, `disabled` en `actualizarEstadisticas()` y el listener) y `README.md` (+1). No tocó `css/output.css`. |
| ¿Respetó el estilo del código existente? | Sí. `borrarCompletadas()` sigue el mismo patrón que `eliminarTarea()`: filtra, `guardarTareas()`, `actualizarPantalla()` y `anunciar()`. Mensajes en español, con singular y plural. |
| ¿Cumplió todos los requisitos? | Sí, los seis: sección de estadísticas, `type="button"`, mismas clases que los filtros, `disabled` sin completadas (también al cargar), `confirm()` y línea en el README. |
| Errores o cosas que hubo que corregir | 1) El botón **no se ve distinto cuando está desactivado**: copió las clases de los filtros, pero ninguna tiene estilos `disabled:`, así que parece pulsable aunque no lo sea. 2) Copió también las clases `aria-pressed:*`, que no sirven en este botón: cumplió «las mismas clases» al pie de la letra. |
| Tiempo total (incluida la revisión) | 4 min 16 s del agente + revisión |

**Qué hizo el agente por su cuenta** (no se le pidió):

- Intentó levantar un servidor web con Python (no instalado) y con `py` (tampoco). Después creó uno con **Node.js en el puerto 8765**, lo que hizo saltar el **aviso del cortafuegos de Windows** pidiendo acceso a la red (no hace falta concederlo: la prueba funciona en local).
- Abrió la página en su navegador integrado y ejecutó 4 acciones para comprobar el botón.
- Creó un script temporal de verificación (`tmp-verificar-borrar.js`, 94 líneas), lo ejecutó (`ok`) y lo **borró** al terminar. También paró el servidor.
- Revisó su propio diff con `git` antes de dar el trabajo por terminado.

Es decir, el modo Agent no solo edita archivos: **ejecuta comandos en el equipo** (servidores, scripts, git) y se autoverifica. Es muy útil, pero obliga a vigilar lo que hace, sobre todo los comandos que abren puertos o instalan cosas.

Capturas: [`ejercicio-3-cambios.png`](anexos/fase-3/ejercicio-3-cambios.png), [`ejercicio-3-comandos.png`](anexos/fase-3/ejercicio-3-comandos.png), [`ejercicio-3-resumen.png`](anexos/fase-3/ejercicio-3-resumen.png).

Para probarlo: `npm run dev` en una terminal (para que Tailwind genere las clases nuevas) y abrir `index.html` en el navegador.

---

## Atajos de teclado

| Atajo | Acción | Comprobado |
|---|---|---|
| `Ctrl + K` | En esta versión: añadir la selección al chat (no abre edición inline) | Sí |
| `Ctrl + Shift + L` | Nuevo agente (chat nuevo) | Sí (pantalla de inicio) |
| `Ctrl + Shift + Y` | *Keep*: aceptar los cambios propuestos | Sí |
| `Ctrl + N` | *Undo*: deshacer los cambios propuestos | Sí |
| `Ctrl + J` | Mostrar la terminal | Sí (pantalla de inicio) |
| `Ctrl + P` | Buscar archivos | Sí (pantalla de inicio) |
| `Ctrl + Alt + E` | Maximizar el chat | Sí (pantalla de inicio) |
| `Ctrl + Shift + P` | Paleta de comandos | Sí |
| `@` en el chat | Añadir archivos como contexto (`@app.js`) | Sí |
| Selector de modo | *Ask* (solo responde) / *Agent* (modifica archivos y ejecuta comandos) | Sí |

> Los atajos pueden cambiar entre versiones de Cursor: la columna «Comprobado» indica si funcionan en la versión instalada.

## Ejemplos de mejora de productividad

| Tarea | Estimación sin Cursor | Tiempo con Cursor | Observaciones |
|---|---|---|---|
| Entender el filtrado (1.1) | 10–15 min leyendo `app.js` | 8 s de respuesta + 2 min revisándola | Hubo que revisar el diagrama, que tenía un error |
| JSDoc de una función (2.1) | 5 min | 10 s + revisión | Resultado directamente usable |
| Botón «Borrar completadas» (3) | 30–45 min (HTML, JS, pruebas y README) | 4 min 16 s + revisión | Quedó un detalle visual por corregir (estilo del botón desactivado) |

## Tarea pendiente (resuelta en la fase 4)

Quedó sin aplicar una corrección porque se **agotó el uso del plan gratuito** de Cursor (tras unos 8 prompts; el ejercicio 3, con 4 minutos de agente ejecutando comandos, consumió buena parte). Finalmente se corrigió en la fase 4, dentro de la refactorización (ver [refactorizacion-mcp.md](refactorizacion-mcp.md)). Prompt que se había preparado:

```
El botón "Borrar completadas" se ve igual cuando está desactivado. Añádele estilos disabled de Tailwind (opacidad reducida, cursor no permitido y sin efecto hover) y quita las clases aria-pressed, que en este botón no se usan.
```

## Conclusiones

1. **El contexto del proyecto es la gran ventaja frente al chat web.** En la fase 2 había que copiar y pegar el código; en Cursor la IA lee los archivos reales y cita archivo y línea. Las respuestas del ejercicio 1 fueron correctas en 7–9 segundos.
2. **La velocidad es real.** Un JSDoc en 10 s y una funcionalidad completa en tres archivos (botón «Borrar completadas») en algo más de 4 minutos, frente a una estimación de 30–45 minutos a mano.
3. **Pero hace exactamente lo que se le pide, aunque la petición sea mejorable.** Aceptó una refactorización basada en una premisa falsa (2.2), colocó una función «al final del archivo» aunque quedara fuera de su sección (2.3) y copió clases que no tenían sentido en el botón (3). La calidad del resultado depende mucho de la calidad del prompt.
4. **Los errores que quedan son sutiles.** Nada se rompió, pero el botón desactivado no se distingue visualmente. Son fallos que solo se ven revisando el diff con atención y probando la aplicación: la revisión humana sigue siendo imprescindible.
5. **El modo Agent actúa sobre el equipo, no solo sobre los archivos.** Levantó un servidor, provocó un aviso del cortafuegos, creó y borró un script y usó Git por su cuenta. Es potente para autoverificarse, pero conviene leer qué comandos ejecuta y trabajar siempre en una rama de Git para poder deshacer.
6. **Limitaciones prácticas:** la versión probada no tiene la edición inline clásica (`Ctrl + K` añade la selección al chat) y el plan gratuito se agota rápido con el modo Agent. Para un uso continuado haría falta un plan de pago.
