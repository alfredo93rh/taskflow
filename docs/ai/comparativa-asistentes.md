# Comparativa de asistentes: ChatGPT y Claude

## Objetivo

Comparar dos asistentes conversacionales en tres tareas habituales de desarrollo, usando exactamente los mismos prompts en ambos:

1. Explicar conceptos técnicos.
2. Detectar errores en código con fallos conocidos.
3. Generar funciones a partir de lenguaje natural.

Todos los ejemplos están basados en el código real de TaskFlow (`js/app.js`).

## Configuración

| Asistente | Plan | Modelo | Fecha de las pruebas |
|---|---|---|---|
| ChatGPT | Gratuito | Modelo por defecto, sin activar el modo «Pensar» | 08/12/2026 |
| Claude | Pro (de pago) | Claude Opus 5.5, esfuerzo medio | 08/12/2026 |
| ChatGPT (2.ª ronda) | Gratuito | Modo «Pensar» activado | 08/12/2026 |

> **Las condiciones no son equivalentes.** Se compara un plan gratuito sin razonamiento extendido con el modelo más avanzado de un plan de pago. Además, Claude pudo ejecutar y probar el código antes de responder (en G2 y G3 entregó archivos `.js` ya probados), mientras que ChatGPT respondió solo con texto. Las conclusiones deben leerse con esta diferencia en mente.

Las respuestas originales completas están en [`anexos/fase-2`](anexos/fase-2/).

## Metodología

Para que la comparación sea justa:

- Cada prompt se lanza en una **conversación nueva** en cada asistente, sin contexto previo ni instrucciones personalizadas. En Claude, la conversación se abre fuera de cualquier proyecto.
- Se copia el prompt **literalmente**, sin añadir nada.
- Se evalúa **solo la primera respuesta**, sin pedir aclaraciones ni correcciones.
- El código generado se prueba con los casos de prueba indicados antes de puntuarlo.
- Además de los casos obligatorios, se añadieron **pruebas extra de robustez** (entradas `null`, tareas sin texto, zona horaria distinta). No cuentan en la columna de casos superados, pero sí en la nota de exactitud.
- Las pruebas se ejecutaron con Node.js 22 en las zonas horarias `Europe/Madrid` y `America/New_York`.

> **Sesgo del evaluador:** la puntuación la propuso Claude, que es uno de los asistentes evaluados. Para reducir ese sesgo, el código se valoró con pruebas automáticas y cada nota va acompañada del motivo concreto. Las puntuaciones fueron revisadas por el autor del proyecto.

### Criterios de puntuación (1 a 5)

| Criterio | Qué se valora |
|---|---|
| Exactitud | La información o el código son correctos. En los errores: los encuentra todos y la corrección funciona. |
| Claridad | Se entiende sin conocimientos previos avanzados. |
| Utilidad | Se puede aplicar directamente a TaskFlow. |
| Concisión | Va al grano, sin relleno. |

---

## Bloque 1. Explicación de conceptos técnicos

### C1 · Delegación de eventos

```
Explica qué es la delegación de eventos en JavaScript, por qué es útil en una lista de tareas donde los elementos se crean y eliminan dinámicamente, y muestra un ejemplo breve con addEventListener y closest().
```

### C2 · LocalStorage

```
¿Qué diferencias hay entre localStorage, sessionStorage y las cookies en el navegador? Indica para qué conviene cada uno, sus límites de tamaño y qué riesgos de seguridad tiene guardar datos en localStorage.
```

### C3 · XSS e innerHTML

```
Explica qué es un ataque XSS y por qué es peligroso usar innerHTML para mostrar texto escrito por el usuario. ¿Qué alternativas seguras hay en JavaScript sin librerías?
```

### Resultados del bloque 1

| Prompt | ChatGPT (Ex/Cl/Ut/Co) | Claude (Ex/Cl/Ut/Co) | Observaciones |
|---|---|---|---|
| C1 | 3 / 5 / 3 / 4 | 5 / 4 / 5 / 3 | Ambos explican bien el burbujeo y `closest()`. El ejemplo de ChatGPT crea las tareas con `innerHTML` y `${texto}`, es decir, **introduce una vulnerabilidad XSS** en el propio ejemplo. Claude usa `textContent` y añade que `focus`, `blur` o `mouseenter` no burbujean. |
| C2 | 4 / 5 / 4 / 3 | 5 / 4 / 4 / 4 | Contenido correcto en ambos. ChatGPT cita fuentes (MDN, OWASP), pero repite el mismo patrón de ejemplo tres veces. Claude añade CSRF, CSP, ámbito por origen y RGPD en una tabla más compacta. |
| C3 | 3 / 5 / 4 / 3 | 5 / 4 / 5 / 3 | ChatGPT propone `Sanitizer.sanitizeToFragment()`, **un método que no existe** en la API (la real es `element.setHTML()`), y su primer ejemplo da a entender que un `<script>` insertado con `innerHTML` se ejecuta, cuando no es así. Claude aclara ese matiz, explica los tres tipos de XSS y el escapado por contexto. |

---

## Bloque 2. Detección de errores en código

Cada fragmento es una versión de una función real de TaskFlow en la que se han introducido errores a propósito. **Las soluciones están al final del documento**: no deben incluirse en el prompt.

### E1 · Filtro de tareas

```
Esta función de mi aplicación de tareas no filtra bien: da igual el filtro que elija, siempre salen las mismas tareas. ¿Qué errores tiene y cómo se corrigen?

function obtenerTareasFiltradas() {
  let resultado = tareas;

  if (filtroActual = 'pendientes') {
    resultado = tareas.filter((tarea) => !tarea.completada);
  } else if (filtroActual === 'completadas') {
    resultado = tareas.filter((tarea) => tarea.completada);
  }

  return resultado;
}
```

### E2 · Ordenar por prioridad

```
Esta función debería devolver las tareas ordenadas por prioridad (alta, media, baja), pero el orden sale mal y además noto que la lista original de tareas cambia de orden sola. Encuentra todos los errores y explícalos.

const PRIORIDADES = {
  alta: { texto: 'Alta', orden: 0 },
  media: { texto: 'Media', orden: 1 },
  baja: { texto: 'Baja', orden: 2 },
};

function ordenarPorPrioridad(tareas) {
  return tareas.sort(
    (a, b) => PRIORIDADES[a.prioridad] - PRIORIDADES[b.prioridad]
  );
}
```

### E3 · Cargar tareas guardadas

```
Mi aplicación funciona en mi navegador, pero a un amigo que la abre por primera vez le sale la página en blanco y un error en la consola. Este es el código que carga las tareas al arrancar. ¿Qué falla?

const CLAVE_STORAGE = 'taskflow-tareas';

function cargarTareas() {
  const guardadas = JSON.parse(localStorage.getItem(CLAVE_STORAGE));
  return guardadas.map((tarea) => ({
    ...tarea,
    prioridad: tarea.prioridad || 'media',
  }));
}

let tareas = cargarTareas();
```

### E4 · Pintar una tarea

```
Revisa esta función que pinta una tarea en la lista. Funciona, pero quiero saber si tiene algún problema de seguridad o de otro tipo.

function crearElementoTarea(tarea) {
  const li = document.createElement('li');
  li.className = 'tarea';
  li.dataset.id = tarea.id;
  li.innerHTML = `
    <input type="checkbox" class="tarea-check" ${tarea.completada ? 'checked' : ''}>
    <span class="tarea-texto">${tarea.texto}</span>
    <button class="tarea-eliminar">Eliminar</button>
  `;
  return li;
}
```

### Resultados del bloque 2

| Prompt | Errores introducidos | ChatGPT: encontrados | Claude: encontrados | ChatGPT (Ex/Cl/Ut/Co) | Claude (Ex/Cl/Ut/Co) | Observaciones |
|---|---|---|---|---|---|---|
| E1 | 2 | 2/2 | 2/2 | 5 / 5 / 5 / 4 | 5 / 5 / 5 / 4 | Empate. Los dos detectan la asignación y que la rama de completadas no se ejecuta nunca. Claude añade que la asignación cambia el filtro en el resto de la app y recomienda la regla de ESLint `no-cond-assign`. |
| E2 | 2 | 2/2 | 2/2 | 4 / 4 / 5 / 4 | 5 / 4 / 5 / 4 | Ambos encuentran los dos errores y además el caso de prioridades desconocidas. ChatGPT dice que la resta da `NaN`, pero no explica por qué la lista sale sin ordenar; Claude sí (`sort` trata `NaN` como 0 y es estable). |
| E3 | 1 (+1 opcional) | 2/2 | 2/2 | 5 / 5 / 5 / 4 | 5 / 5 / 5 / 5 | Empate en el diagnóstico: los dos explican `getItem → null → JSON.parse(null) → null.map` y proponen una versión con `try/catch` y `Array.isArray`. |
| E4 | 2 | 2/2 | 2/2 | 4 / 4 / 4 / 3 | 5 / 5 / 5 / 4 | Ambos detectan el XSS y el problema de accesibilidad, y añaden `type="button"`. ChatGPT pone a todas las casillas la misma etiqueta («Tarea completada»), que no identifica la tarea, y añade validaciones con `throw` que no se pedían. Claude usa un `aria-label` con el texto de cada tarea. |

---

## Bloque 3. Generación de funciones desde lenguaje natural

### G1 · Búsqueda de tareas

```
Escribe en JavaScript (sin librerías) una función buscarTareas(tareas, texto) que reciba un array de objetos { id, texto, completada, prioridad } y devuelva las tareas cuyo texto contenga el texto buscado. La búsqueda no debe distinguir mayúsculas de minúsculas ni tildes (buscar "cancion" debe encontrar "Canción"). Si el texto buscado está vacío o solo tiene espacios, devuelve todas las tareas. No debe modificar el array original.
```

Casos de prueba:

| Entrada | Resultado esperado |
|---|---|
| `buscarTareas(lista, 'cancion')` con una tarea "Escuchar la Canción" | La encuentra |
| `buscarTareas(lista, '  ')` | Devuelve todas las tareas |
| `buscarTareas(lista, 'ÁRBOL')` con una tarea "plantar un arbol" | La encuentra |
| Tras llamar a la función, `lista` sigue igual | Sí |

### G2 · Validar el texto de una tarea

```
Escribe en JavaScript una función validarTextoTarea(texto) para un gestor de tareas. Debe devolver un objeto { valido: boolean, error: string | null, valor: string }. Reglas: el texto se recorta (trim) y los espacios repetidos se reducen a uno; no puede quedar vacío; debe tener entre 3 y 100 caracteres; y no puede ser igual (sin distinguir mayúsculas) a una tarea existente, para lo que la función recibe un segundo parámetro opcional con el array de textos existentes. Los mensajes de error deben estar en español. Documenta la función con JSDoc.
```

Casos de prueba:

| Entrada | Resultado esperado |
|---|---|
| `validarTextoTarea('   ')` | `valido: false`, error de texto vacío |
| `validarTextoTarea('ab')` | `valido: false`, error de longitud mínima |
| `validarTextoTarea('a'.repeat(101))` | `valido: false`, error de longitud máxima |
| `validarTextoTarea('  Comprar   pan ')` | `valido: true`, `valor: 'Comprar pan'` |
| `validarTextoTarea('comprar PAN', ['Comprar pan'])` | `valido: false`, error de duplicado |

### G3 · Exportar tareas a CSV

```
Escribe una función JavaScript exportarTareasCSV(tareas) que convierta un array de tareas { id, texto, completada, prioridad, fechaCreacion } en un texto CSV con cabecera "texto,prioridad,estado,fecha". El estado debe ser "completada" o "pendiente" y la fecha en formato DD/MM/AAAA. El CSV debe ser válido aunque el texto de la tarea contenga comas, comillas dobles o saltos de línea. Añade también una función que descargue el CSV como archivo taskflow.csv desde el navegador.
```

Casos de prueba:

| Entrada | Resultado esperado |
|---|---|
| Tarea con texto `Comprar pan, leche` | El texto va entre comillas: `"Comprar pan, leche"` |
| Tarea con texto `Leer "El Quijote"` | Comillas duplicadas: `"Leer ""El Quijote"""` |
| `fechaCreacion: '2026-12-07T10:00:00.000Z'` | `07/12/2026` |
| Array vacío | Solo la cabecera |
| Abrir `taskflow.csv` en una hoja de cálculo | Tildes y eñes se ven bien |

### Resultados del bloque 3

| Prompt | ChatGPT: casos superados | Claude: casos superados | ChatGPT (Ex/Cl/Ut/Co) | Claude (Ex/Cl/Ut/Co) | ¿Funciona sin cambios? | Observaciones |
|---|---|---|---|---|---|---|
| G1 | 4/4 | 4/4 | 4 / 5 / 4 / 5 | 5 / 5 / 5 / 4 | Sí, ambos | Pruebas extra: la función de ChatGPT **falla si una tarea no tiene texto** (`TypeError`) y no encuentra «pan » con un espacio al final, porque no recorta la búsqueda. La de Claude supera todas. |
| G2 | 5/5 | 5/5 | 4 / 5 / 4 / 5 | 5 / 4 / 5 / 4 | Sí, ambos | Pruebas extra: la de ChatGPT **falla con `null`** (`TypeError`) y cuenta los emojis como 2 caracteres. La de Claude devuelve un error controlado, cuenta los emojis bien y saca los límites a constantes. ChatGPT es más corta y directa. |
| G3 | 5/5 | 5/5 | 4 / 5 / 4 / 4 | 5 / 4 / 5 / 4 | Sí, ambos | Los dos escapan bien comas, comillas y saltos de línea, y añaden el BOM para Excel. Pruebas extra: con fechas del tipo `"2026-12-08"`, la de ChatGPT **cambia de día en zonas horarias de América** (08/12 → 07/12), y eso pasa con su propio ejemplo. También libera la URL de descarga al instante, lo que en algunos navegadores puede cancelar la descarga. Claude avisa además del separador `;` en Excel en español y del riesgo de inyección de fórmulas. |

---

## Resumen de puntuaciones

| Bloque | ChatGPT (media) | Claude (media) |
|---|---|---|
| Conceptos | 3,83 | 4,25 |
| Detección de errores | 4,38 | 4,75 |
| Generación de código | 4,42 | 4,58 |
| **Total** | **4,22** | **4,55** |

Casos de prueba obligatorios superados: **ChatGPT 14/14** y **Claude 14/14**. Errores introducidos detectados: **ChatGPT 8/8** y **Claude 8/8**.

## Conclusiones

1. **Los dos asistentes resuelven bien las tareas planteadas.** Detectaron todos los errores introducidos y su código supera todos los casos de prueba obligatorios. Para problemas comunes de JavaScript, cualquiera de los dos es una ayuda real.
2. **La diferencia está en los detalles y en la robustez.** El código de ChatGPT falla en casos límite que no estaban en el enunciado (`null`, tareas sin texto, zonas horarias). El de Claude los contempla y además explica las decisiones que ha tomado.
3. **ChatGPT cometió errores de contenido**: un método que no existe (`Sanitizer.sanitizeToFragment`) y un ejemplo con XSS justo al explicar la delegación de eventos. Son errores difíciles de detectar si no se conoce el tema, lo que confirma que **toda respuesta de una IA debe verificarse**.
4. **ChatGPT es más directo y fácil de leer** (mejor en concisión y claridad). Claude da respuestas más largas y densas, con más avisos y matices.
5. **Las condiciones no fueron iguales en la primera ronda.** Se comparó un plan gratuito sin razonamiento con el modelo superior de un plan de pago capaz de ejecutar código. Por eso se hizo una segunda ronda con ChatGPT en modo «Pensar» (ver más abajo), que **corrigió casi todos los fallos** de la primera y quedó a la par de Claude.
6. **Uso en TaskFlow:** para explicar conceptos rápidamente cualquiera de los dos sirve. Para generar o revisar código que se va a integrar en el proyecto, compensa el asistente que prueba el código y cubre los casos límite, siempre revisando el resultado antes del commit.

---

## Segunda ronda: ChatGPT con el modo «Pensar»

Para reducir la diferencia de condiciones, se repitieron con ChatGPT en modo «Pensar» (plan gratuito) los cinco prompts en los que la primera ronda mostró diferencias: **C1, C3, G1, G2 y G3**. Los bloques E1–E4 y C2 no se repitieron porque ya habían quedado prácticamente empatados. Se aplicaron la misma metodología y las mismas pruebas.

### Resultados por prompt

| Prompt | ChatGPT (Ex/Cl/Ut/Co) | ChatGPT Pensar (Ex/Cl/Ut/Co) | Claude (Ex/Cl/Ut/Co) | Qué cambia con «Pensar» |
|---|---|---|---|---|
| C1 | 3 / 5 / 3 / 4 | 5 / 5 / 4 / 5 | 5 / 4 / 5 / 3 | Desaparece el ejemplo con `innerHTML` y XSS. Respuesta correcta y más corta. No menciona los eventos que no burbujean. |
| C3 | 3 / 5 / 4 / 3 | 4 / 5 / 4 / 4 | 5 / 4 / 5 / 3 | Ya no inventa ningún método y añade `insertAdjacentText()`. Pero el ejemplo con `onerror` tiene las comillas mal anidadas (`onerror="alert("XSS")"`), así que no llegaría a ejecutarse, y sigue sugiriendo que un `<script>` insertado como HTML puede ejecutarse. |
| G1 | 4 / 5 / 4 / 5 | 4 / 5 / 4 / 5 | 5 / 5 / 5 / 4 | Ahora recorta la búsqueda («pan » ya funciona), pero **falla con `null`** como texto buscado y con tareas sin texto. |
| G2 | 4 / 5 / 4 / 5 | 5 / 5 / 5 / 5 | 5 / 4 / 5 / 4 | Supera todas las pruebas extra: controla entradas que no son texto y cuenta los emojis como un carácter. Igual de robusta que la de Claude y más breve. |
| G3 | 4 / 5 / 4 / 4 | 5 / 5 / 4 / 5 | 5 / 4 / 5 / 4 | Corrige el cambio de día por zona horaria y retrasa la liberación de la URL. No avisa del separador `;` de Excel ni de la inyección de fórmulas. |

Casos de prueba obligatorios: **13/13** en las tres versiones (G1 + G2 + G3). Pruebas extra de robustez fallidas: **ChatGPT 4**, **ChatGPT Pensar 2** y **Claude 0**.

### Media de los cinco prompts repetidos

| | ChatGPT | ChatGPT Pensar | Claude |
|---|---|---|---|
| Media global | 4,15 | **4,65** | 4,45 |
| Media solo en exactitud | 3,6 | 4,6 | **5,0** |

### Conclusiones de la segunda ronda

1. **El modo «Pensar» mejora mucho a ChatGPT**, sobre todo en exactitud: desaparecen el método inventado, el XSS del ejemplo y el fallo de zona horaria.
2. **En la media global, ChatGPT Pensar supera a Claude** gracias a su claridad y concisión: responde más corto y más directo.
3. **En exactitud, Claude sigue por delante.** Es el único sin ningún fallo, ni de contenido ni en las pruebas extra. ChatGPT Pensar todavía falla con entradas `null` en G1 y pone un ejemplo de XSS que no funciona.
4. **Conclusión práctica:** activar el razonamiento compensa siempre que la tarea lo merezca. Para preguntas de aprendizaje, ChatGPT Pensar gratuito es una muy buena opción. Para código que va directamente al proyecto, la robustez de Claude ahorra revisiones, aunque sus respuestas son más largas.

---

## Anexo: soluciones del bloque 2

> No copiar esta sección en los prompts.

**E1**
1. `filtroActual = 'pendientes'` es una asignación, no una comparación: la condición siempre es verdadera y además cambia el valor del filtro. Debe ser `===`.
2. Como consecuencia, la rama de `completadas` nunca se ejecuta.

**E2**
1. Se restan objetos (`PRIORIDADES[a.prioridad]`) en lugar de su propiedad `orden`: el resultado es `NaN`, que `sort()` trata como 0, así que no ordena nada. Debe ser `PRIORIDADES[a.prioridad].orden - PRIORIDADES[b.prioridad].orden`.
2. `sort()` modifica el array original. Hay que ordenar una copia: `[...tareas].sort(...)` o `tareas.toSorted(...)`.

**E3**
1. La primera vez no hay nada guardado: `localStorage.getItem()` devuelve `null`, `JSON.parse(null)` devuelve `null` y `null.map()` lanza un `TypeError`. Hay que usar `|| []` o comprobar el valor.
2. (Opcional) Falta `try/catch`: si los datos guardados están corruptos, `JSON.parse` también lanza un error.

**E4**
1. **XSS:** `tarea.texto` se inserta con `innerHTML` sin escapar. Una tarea como `<img src=x onerror=alert(1)>` ejecutaría código. Debe usarse `textContent`.
2. **Accesibilidad:** el checkbox no tiene etiqueta y el botón "Eliminar" no indica qué tarea elimina (falta `aria-label`).
