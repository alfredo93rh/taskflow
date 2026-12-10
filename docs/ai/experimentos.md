# Experimentos: ingeniería de prompts, con IA y sin IA, y ampliaciones de TaskFlow

## Ingeniería de prompts

Se hicieron dos experimentos lanzando el mismo encargo con un prompt simple y con uno trabajado. Herramienta: **ChatGPT gratuito sin el modo «Pensar»**, porque con un modelo más modesto se nota más el efecto del prompt. Cada prompt se lanzó en una conversación nueva y se tomó la primera respuesta. Respuestas completas en [`respuestas-prompts.md`](anexos/fase-5/respuestas-prompts.md).

### P1 · Few-shot: mensaje de commit

**Encargo:** escribir el mensaje de commit de un cambio real de la fase 4 (los estilos de «desactivado» del botón «Borrar completadas»).

| | P1-A · Simple | P1-B · Few-shot (3 commits reales del repositorio como ejemplo) |
|---|---|---|
| Prompt | «Escribe el mensaje de commit para este cambio» + diff | Mismo diff + 3 ejemplos reales + «sigue exactamente el mismo formato» + «responde solo con el mensaje, en una línea» |
| Respuesta | `style: mejora los estilos del botón «Borrar completadas»` + 3 líneas de detalle | `fix: estilos del botón Borrar completadas (fase 4)` |
| ¿Sigue el formato del proyecto? | No: añade cuerpo de varias líneas, comillas angulares y no indica la fase | **Sí, exactamente**: tipo, descripción en español y fase entre paréntesis, en una línea |
| ¿Tipo correcto? | Discutible: en Conventional Commits `style` es para cambios de formato del código que no alteran su significado, no para cambios visuales de CSS | Sí: `fix` corrige un fallo (el botón desactivado no se distinguía) |
| Precisión | Dice que elimina «clases de tamaño», cuando eran clases de distribución (`flex-1`) | Correcta |

**Conclusión:** con tres ejemplos, el modelo copió el formato, el idioma, la longitud y hasta la convención de la fase, y además eligió mejor el tipo. El historial del proyecto mezcla dos estilos (`Fase 4: …` en los commits antiguos y `refactor: …` en los recientes): sin ejemplos, el modelo no podía saber cuál usar. Few-shot es la técnica adecuada cuando lo que importa es **seguir un formato concreto**.

### P2 · Rol y criterios: revisión de accesibilidad

**Encargo:** revisar el código que pinta cada tarea (`crearElementoTarea` y su plantilla HTML). Había un fallo real conocido: un `aria-label` puesto en un `<span>` sin rol, que muchos lectores de pantalla ignoran y que la especificación ARIA no permite en elementos genéricos.

| | P2-A · «Revisa este código» | P2-B · Rol de revisor experto en accesibilidad + criterios + formato de tabla |
|---|---|---|
| ¿Detecta el fallo del `aria-label` en el `<span>`? | **No.** Al contrario, lo copia tal cual en su «versión mejorada» | **Sí**, con gravedad media y los criterios WCAG 1.3.1 y 4.1.2 |
| Enfoque | General: estructura, rendimiento, validación de datos, legibilidad. Nota de «8,5/10» | Solo accesibilidad, como se pidió |
| Sugerencias dudosas | Añadir `aria-label` al checkbox, que **sustituiría** el nombre que ya le da el `<label>` y no aporta nada; plantea `aria-hidden` en la prioridad | Ninguna grave; afirma expresamente que el checkbox está bien etiquetado (contradice a P2-A) |
| Sugerencias útiles | Valor por defecto si la prioridad no existe (en el código real ya se valida en otro sitio, que no estaba en el fragmento) | Comprobar el contraste de las etiquetas de prioridad y del texto de las tareas completadas, y el foco visible |
| Problemas de la respuesta | — | El código de su corrección salió cortado (`Prioridad: $`) y la tabla se rompió al final de la respuesta |

**Comprobación de lo que P2-B dejó «condicional»:** se midió el contraste real en el navegador.

| Combinación | Contraste | WCAG AA (4,5:1) |
|---|---|---|
| Etiqueta «Alta» (rojo 700 sobre rojo 100) | 5,27:1 | Cumple |
| Etiqueta «Media» (ámbar 800 sobre ámbar 100) | 6,36:1 | Cumple |
| Etiqueta «Baja» (verde 800 sobre verde 100) | 6,48:1 | Cumple |
| Tarea completada (gris suave sobre blanco) | 4,83:1 | Cumple |
| Tarea completada **con el ratón encima** (gris suave sobre el fondo de hover) | 4,44:1 | Por muy poco no cumple, solo mientras el ratón está encima |

El foco visible ya estaba resuelto en `src/input.css` (contorno morado con `:focus-visible`), que no formaba parte del fragmento revisado.

**Conclusión:** el rol y los criterios convirtieron una revisión genérica y complaciente («8,5/10, no necesitas reescribirla») en una revisión centrada que **encontró el fallo real**. Pedir explícitamente «no inventes problemas» también ayudó: P2-B reconoció lo que estaba bien en vez de rellenar con sugerencias. Aun así, hubo que verificar sus avisos condicionales y su código de corrección venía incompleto.

**Corrección aplicada:** se quitó el `aria-label` del `<span>` y se añadió la palabra «Prioridad» como texto oculto a la vista (`sr-only`), de modo que el lector de pantalla lee «Prioridad Alta» y en pantalla se sigue viendo «Alta». Se añadió una prueba automática para ello.

## Problema complejo: con IA y sin IA

_Pendiente: función `formatearFechaRelativa`._

## Ampliaciones de TaskFlow asistidas por IA

### Cómo se hizo

- **Herramienta:** Claude (Opus 5.5), con acceso a la carpeta del proyecto.
- **Proceso:** igual que en la fase 4. Claude propuso las funcionalidades y el autor eligió el diseño (botón «Editar» en lugar de doble clic; filtro de prioridad con botones como los de estado). Después Claude programó, comprobó los tipos con TypeScript, revisó el diseño con capturas en escritorio y móvil, y ejecutó pruebas automáticas.
- **Rama:** `ia-fase-5-prompts`.

### Filtro por prioridad

- Nuevo grupo de botones **Todas / Alta / Media / Baja** debajo de los filtros de estado, con el mismo estilo y `aria-pressed`.
- Cada botón muestra entre paréntesis las **tareas pendientes** de esa prioridad. Por fin se usa `contarPorPrioridad()`, la función que Cursor creó en la fase 3.
- Se combina con el filtro de estado: por ejemplo, «Pendientes» + «Alta».
- Los dos grupos de botones tienen `role="group"` con un título visible («Estado» y «Prioridad»), para que el lector de pantalla distinga los dos botones «Todas».

### Búsqueda

- Campo **Buscar** que filtra la lista mientras se escribe.
- No distingue mayúsculas ni tildes: «cancion» encuentra «Canción» y «ARBOL» encuentra «árbol». Se normalizan los textos con `normalize('NFD')`.
- Se combina con los dos filtros.
- El aviso para lectores de pantalla («3 tareas encontradas») se retrasa 600 ms para no repetirlo con cada tecla.
- Si los filtros o la búsqueda no dan resultados, aparece un mensaje propio: «Ninguna tarea coincide con la búsqueda o el filtro de prioridad.»

### Edición de tareas

- Nuevo botón **Editar** en cada tarea, con `aria-label` que incluye el texto de la tarea.
- Al pulsarlo, la tarea se convierte en un pequeño formulario con el texto seleccionado y el foco ya puesto.
- **Enter** o **Guardar** guardan; **Escape** o **Cancelar** descartan los cambios. Después el foco vuelve al botón «Editar» de esa tarea.
- Usa la **misma validación** de la fase 4 (`validarTextoTarea`), con el mensaje de error junto al campo, enlazado con `aria-describedby` y `aria-invalid`.
- Si la lista se vuelve a pintar mientras se edita (por ejemplo, al completar otra tarea), **se conserva lo escrito**. Si la tarea que se edita se borra, se sale de la edición sin errores.

### Diseño adaptado a móvil

En la primera versión, en móvil, el texto de las tareas quedaba aplastado en una columna estrecha y el botón «Media (1)» se partía en dos líneas. Se detectó en una captura a 390 px de ancho y se corrigió: en pantallas pequeñas el texto ocupa toda la fila y la prioridad y los botones pasan debajo ([escritorio](anexos/fase-5/ampliaciones-escritorio.png), [móvil](anexos/fase-5/ampliaciones-movil.png)).

### Otras correcciones detectadas por MCP en la fase 4

- `README.md` actualizado con las nuevas funcionalidades, la validación, la carga robusta, el tipado con JSDoc y la carpeta `docs/ai` en la estructura.
- Eliminado `"main": "index.js"` de `package.json`, que apuntaba a un archivo inexistente.

### Verificación

| Comprobación | Resultado |
|---|---|
| Tipos con TypeScript en modo estricto | Sin errores |
| Pruebas de la fase 4, para comprobar que no se ha roto nada ([`pruebas-refactorizacion.js`](anexos/fase-4/pruebas-refactorizacion.js)) | **26 de 26** |
| Pruebas nuevas ([`pruebas-ampliaciones.js`](anexos/fase-5/pruebas-ampliaciones.js)): contadores, filtros combinados, búsqueda sin tildes, edición con Enter y Escape, validación, foco, borrador conservado, XSS al editar y etiqueta de prioridad accesible | **33 de 33** |
| Prueba manual del autor | _pendiente_ |
