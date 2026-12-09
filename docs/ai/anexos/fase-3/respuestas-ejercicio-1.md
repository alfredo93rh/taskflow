# Fase 3 · Respuestas del ejercicio 1 (chat contextual)

Herramienta: Cursor, modo Ask. Modelo: Grok 4.7. Fecha: 08/12/2026.

Texto copiado tal cual de Cursor.

---

1 Pregunta (8 segundos)

El filtrado no modifica la lista `tareas`. Solo decide qué elementos se pintan, según la variable `filtroActual` (`'todas'` al arrancar).

## Orden al pulsar un filtro

Los tres botones (`filtro-todas`, `filtro-pendientes`, `filtro-completadas`) comparten el mismo listener. Al hacer clic ocurre esto:

```mermaid
flowchart TD
  click["click en un botón de filtro"] --> cambiar["cambiarFiltro(nombre)"]
  cambiar --> estado["filtroActual = nombre"]
  estado --> pantalla["actualizarPantalla()"]
  pantalla --> render["renderizarTareas()"]
  pantalla --> stats["actualizarEstadisticas()"]
  pantalla --> botones["actualizarBotonesFiltro()"]
  render --> filtrar["obtenerTareasFiltradas()"]
  filtrar --> pintar["crearElementoTarea(tarea) por cada visible"]
  botones --> anuncioCount["obtenerTareasFiltradas() otra vez, solo para contar"]
  anuncioCount --> voz["anunciar(...)"]
```

1. **Listener del botón** (`js/app.js`, al final del bloque de eventos). Recorre `botonesFiltro` y, en el `click`, llama a `cambiarFiltro(nombre)` con `'todas'`, `'pendientes'` o `'completadas'`.

2. **`cambiarFiltro(nombre)`**. Guarda el filtro en `filtroActual` y llama a `actualizarPantalla()`. Después vuelve a llamar a `obtenerTareasFiltradas()` solo para leer `.length` y pasar ese número a `anunciar`, que lo lee el lector de pantalla.

3. **`actualizarPantalla()`**. Siempre hace las tres llamadas en este orden:
   - `renderizarTareas()`
   - `actualizarEstadisticas()`
   - `actualizarBotonesFiltro()`

4. **`renderizarTareas()`**. Vacía `#lista-tareas`, pide la lista visible con `obtenerTareasFiltradas()` y, por cada tarea, llama a `crearElementoTarea(tarea)` y la inserta. El mensaje vacío sale de `MENSAJES_VACIO[filtroActual]` y se oculta si hay alguna tarea visible.

5. **`obtenerTareasFiltradas()`**. Aquí está el criterio:
   - `'pendientes'`: `tareas.filter((tarea) => !tarea.completada)`
   - `'completadas'`: `tareas.filter((tarea) => tarea.completada)`
   - `'todas'`: se deja el array entero
   - Después copia el resultado y lo ordena por `PRIORIDADES[...].orden` (alta, media, baja). Dentro de la misma prioridad se conserva el orden previo, con las más nuevas arriba porque `anadirTarea` hace `unshift`.

6. **`actualizarBotonesFiltro()`**. Pone `aria-pressed="true"` solo en el botón cuyo nombre coincide con `filtroActual`.

El mismo camino de pintado se usa al cargar la página: la última línea llama a `actualizarPantalla()` con `filtroActual` en `'todas'`. Añadir, marcar o borrar una tarea también acaba en `actualizarPantalla()`, así que la lista se vuelve a filtrar con el filtro que ya estaba activo.

## Qué no forma parte del filtro de la vista

`actualizarEstadisticas()` recorre siempre el array completo `tareas`. Los contadores de total, pendientes y completadas no cambian al pulsar un filtro.

El `.filter` de `eliminarTarea` tampoco es el filtro de la vista: quita una tarea del array por `id` y luego guarda y repinta.





2 PREGUNTA (8 SEGUNDOS)

Las tareas se guardan en el `localStorage` del navegador, bajo la clave `taskflow-tareas`. Si esos datos no se pueden leer, la aplicación los descarta en memoria y arranca con la lista vacía.

## Dónde se guardan

La clave está definida al inicio de `js/app.js`:

```7:8:js/app.js
// Nombre con el que se guardan las tareas en el navegador
const CLAVE_STORAGE = 'taskflow-tareas';
```

Al cargar la página, `cargarTareas()` lee esa clave. Al crear, completar o borrar una tarea, `guardarTareas()` vuelve a escribir el array completo con `JSON.stringify`:

```55:78:js/app.js
function cargarTareas() {
  try {
    const datos = localStorage.getItem(CLAVE_STORAGE);
    const guardadas = datos ? JSON.parse(datos) : [];

    // Las tareas creadas antes de existir las prioridades no tienen prioridad:
    // les ponemos "media" para que todo siga funcionando.
    return guardadas.map((tarea) => ({
      ...tarea,
      prioridad: PRIORIDADES[tarea.prioridad] ? tarea.prioridad : 'media',
    }));
  } catch (error) {
    console.error('No se pudieron cargar las tareas:', error);
    return [];
  }
}

function guardarTareas() {
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(tareas));
  } catch (error) {
    console.error('No se pudieron guardar las tareas:', error);
  }
}
```

Es el almacenamiento del propio navegador para este origen. No hay servidor ni base de datos. Si no hay nada guardado (`getItem` devuelve `null`), la lista empieza vacía.

## Si los datos están corruptos

Cualquier fallo dentro del `try` cae en el `catch`: se escribe `No se pudieron cargar las tareas:` en la consola y la función devuelve `[]`. Eso cubre, entre otros casos:

- JSON inválido (`JSON.parse` lanza un error).
- JSON válido que no es un array (un objeto, un número, un texto), porque `.map` falla.
- Un elemento del array que no se puede copiar con el spread.

La clave `taskflow-tareas` no se borra. El valor corrupto sigue en `localStorage` hasta que alguna acción llame a `guardarTareas()` y lo sustituya por el array actual (que en ese momento está vacío, más lo que el usuario acabe de hacer).

Hay un caso aparte que no se trata como corrupción: si el JSON es un array válido pero alguna tarea no tiene una prioridad conocida (`alta`, `media` o `baja`), se le asigna `media` y se conserva.

Si el guardado falla (por ejemplo, cuota de `localStorage` llena), `guardarTareas()` solo registra `No se pudieron guardar las tareas:` en la consola. La lista en memoria no cambia y el usuario no ve ningún aviso en la página.




3 Pregunta (9 segundos)

Los colores propios están definidos en `src/input.css`, dentro de `@theme`. Tailwind v4 convierte cada variable `--color-*` en utilidades (`bg-`, `text-`, `border-`, `ring-`, `divide-`, `accent-`, y sus variantes `hover:`, `focus:`, `aria-pressed:` y `peer-checked:`).

```4:14:src/input.css
@theme {
  --color-primario: #4f46e5;
  --color-primario-hover: #4338ca;
  --color-fondo: #f5f5f7;
  --color-superficie: #ffffff;
  --color-texto: #1f2937;
  --color-texto-suave: #6b7280;
  --color-borde: #e5e7eb;
  --color-exito: #16a34a;
  --color-peligro: #dc2626;
```

En `index.html` se usan así:

| Token | Valor | Clases |
|---|---|---|
| `primario` | `#4f46e5` | `text-primario`, `bg-primario`, `border-primario`, `ring-primario/20` (también con `hover:`, `focus:` y `aria-pressed:`) |
| `primario-hover` | `#4338ca` | `hover:bg-primario-hover`, `aria-pressed:hover:bg-primario-hover` |
| `fondo` | `#f5f5f7` | `bg-fondo`, `hover:bg-fondo` |
| `superficie` | `#ffffff` | `bg-superficie`, `focus:bg-superficie` |
| `texto` | `#1f2937` | `text-texto` (en el `body`) |
| `texto-suave` | `#6b7280` | `text-texto-suave`, `peer-checked:text-texto-suave` |
| `borde` | `#e5e7eb` | `border-borde`, `divide-borde` |
| `exito` | `#16a34a` | `accent-exito` (el checkbox) |
| `peligro` | `#dc2626` | `text-peligro` (el botón Eliminar) |

El mismo `--color-primario` se usa fuera de las clases, en el contorno de foco por teclado:

```38:41:src/input.css
  button:focus-visible,
  input[type="checkbox"]:focus-visible {
    outline: 2px solid var(--color-primario);
    outline-offset: 2px;
```

Las insignias de prioridad en `js/app.js` (`bg-red-100 text-red-700`, `bg-amber-100 text-amber-800`, `bg-green-100 text-green-800`) y el `hover:bg-red-100` del botón Eliminar son colores de la paleta por defecto de Tailwind, no de este `@theme`.



4 Pregunta (7 segundos)

Taskflow es una aplicación web estática de una sola página: `index.html` define la interfaz (formulario, filtros, lista y estadísticas) y `js/app.js` concentra toda la lógica en JavaScript puro, sin frameworks.

El estado vive en memoria (array de tareas y filtro activo) y se persiste solo en `localStorage` del navegador; no hay servidor ni base de datos.

Cada cambio (añadir, completar, borrar o filtrar) vuelve a pintar la lista con una plantilla HTML y actualiza las estadísticas al momento.

Los estilos usan Tailwind CSS v4: se escriben como clases en el HTML y en el JS, se personalizan en `src/input.css` y se compilan a `css/output.css` con npm.

El despliegue es estático en Vercel: al subir a `main` se ejecutan `npm install` y `npm run build` y se publica el sitio.