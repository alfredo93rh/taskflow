# Fase 5 · Respuestas de los experimentos de prompts

Herramienta: ChatGPT gratuito, sin el modo «Pensar». Una conversación nueva por prompt. Fecha: 10/12/2026.

Texto copiado tal cual de ChatGPT. La respuesta P2-B llegó con la tabla rota y cortada al final.

---

P1-A
style: mejora los estilos del botón «Borrar completadas»

- Elimina clases de tamaño y estilos de estado presionado.
- Añade estilos visuales para el estado deshabilitado.
- Evita efectos hover cuando el botón está deshabilitado.

P1-B
fix: estilos del botón Borrar completadas (fase 4)

P2-A
El código está bastante bien estructurado. Utiliza correctamente un `<template>` de HTML para generar tareas dinámicamente y `cloneNode(true)` para crear copias independientes.

Te hago una revisión teniendo en cuenta **funcionalidad, accesibilidad, seguridad, robustez y buenas prácticas de JavaScript**.

## **1. Revisión del HTML**

```
<template id="plantilla-tarea">
    <li class="tarea flex items-center justify-between gap-4 py-4 transition hover:bg-fondo">
        <label class="tarea-etiqueta flex flex-1 min-w-0 items-center gap-2 cursor-pointer">
            <input type="checkbox" class="tarea-check peer size-4.5 shrink-0 accent-exito cursor-pointer">
            <span class="tarea-texto break-words peer-checked:line-through peer-checked:text-texto-suave">Texto de la tarea</span>
        </label>
        <span class="tarea-prioridad shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold"></span>
        <button type="button" class="tarea-eliminar shrink-0 px-4 py-2 rounded-lg text-sm text-peligro transition hover:bg-red-100">
            Eliminar
        </button>
    </li>
</template>
```

**Lo que está bien:**

- `<template>` permite reutilizar la estructura sin duplicar HTML.
- `<li>` es apropiado si las tareas pertenecen a una lista `<ul>` u `<ol>`.
- `<label>` permite marcar la tarea haciendo clic también sobre su texto.
- `peer-checked:line-through` permite aplicar estilos cuando el checkbox está marcado.
- `min-w-0` y `break-words` ayudan a evitar desbordamientos de texto.
- `type="button"` evita que el botón envíe accidentalmente un formulario.

**Mejoras recomendadas:**

1. Añadir `aria-label` al checkbox si quieres que su nombre accesible sea más descriptivo.
2. Considerar un estado visual de foco para el botón y el checkbox (`focus-visible:ring-*`).
3. Añadir `aria-hidden="true"` al elemento de prioridad si su información ya se comunica de otra manera. Si no, es preferible mantenerlo accesible.

## **2. Revisión de JavaScript**

Tu función:

```
function crearElementoTarea(tarea) {
  const copia = plantilla.content.cloneNode(true);
  const elemento = copia.querySelector('.tarea');
  elemento.dataset.id = tarea.id;
  copia.querySelector('.tarea-check').checked = tarea.completada;
  copia.querySelector('.tarea-texto').textContent = tarea.texto;
  const datosPrioridad = PRIORIDADES[tarea.prioridad];
  const etiquetaPrioridad = copia.querySelector('.tarea-prioridad');
  etiquetaPrioridad.textContent = datosPrioridad.texto;
  etiquetaPrioridad.classList.add(...datosPrioridad.clases.split(' '));
  etiquetaPrioridad.setAttribute('aria-label', `Prioridad ${datosPrioridad.texto.toLowerCase()}`);
  copia.querySelector('.tarea-eliminar').setAttribute('aria-label', `Eliminar la tarea "${tarea.texto}"`);
  return copia;
}
```

### **Lo que haces correctamente**

**1. Clonación del template**

```
const copia = plantilla.content.cloneNode(true);
```

Correcto. `true` realiza una clonación profunda, incluyendo todos los elementos descendientes.

**2. Uso de dataset**

```
elemento.dataset.id = tarea.id;
```

Buena práctica para asociar cada elemento HTML con el identificador de su tarea.

**3. Uso de textContent**

```
copia.querySelector('.tarea-texto').textContent = tarea.texto;
```

Excelente elección. Evitas interpretar el texto como HTML, reduciendo el riesgo de ataques XSS.

**4. Uso de classList.add**

```
etiquetaPrioridad.classList.add(...datosPrioridad.clases.split(' '));
```

Es correcto si `datosPrioridad.clases` contiene nombres de clases separados por espacios.

### **Aspectos que mejoraría**

**A. Validar la prioridad**

Actualmente:

```
const datosPrioridad = PRIORIDADES[tarea.prioridad];
```

Si llega una prioridad inexistente, `datosPrioridad` será `undefined` y el código fallará al intentar acceder a `.texto`.

Puedes solucionarlo utilizando un valor predeterminado:

```
const datosPrioridad = PRIORIDADES[tarea.prioridad] ?? PRIORIDADES.media;
```

Esto presupone que existe una prioridad `media` en tu objeto `PRIORIDADES`.

**B. Evitar consultas DOM innecesarias**

Actualmente repites varias veces `querySelector()`.

Puedes guardar las referencias en constantes:

```
const checkbox = copia.querySelector('.tarea-check');
const texto = copia.querySelector('.tarea-texto');
const prioridad = copia.querySelector('.tarea-prioridad');
const botonEliminar = copia.querySelector('.tarea-eliminar');
```

Mejora la legibilidad y facilita el mantenimiento.

**C. Mejorar la accesibilidad del checkbox**

Podrías añadir un nombre accesible más descriptivo:

```
checkbox.setAttribute(
  'aria-label',
  `Marcar como completada la tarea "${tarea.texto}"`
);
```

Aunque el `<label>` ya proporciona un nombre accesible mediante el texto asociado, esta alternativa permite personalizarlo.

## **3. Versión mejorada de la función**

Esta sería mi propuesta:

```

function crearElementoTarea(tarea) {
  const copia = plantilla.content.cloneNode(true);

  const elemento = copia.querySelector('.tarea');
  const checkbox = copia.querySelector('.tarea-check');
  const texto = copia.querySelector('.tarea-texto');
  const prioridad = copia.querySelector('.tarea-prioridad');
  const botonEliminar = copia.querySelector('.tarea-eliminar');

  // Identificador de la tarea
  elemento.dataset.id = tarea.id;

  // Estado de la tarea
  checkbox.checked = Boolean(tarea.completada);
  checkbox.setAttribute(
    'aria-label',
    `Marcar como completada la tarea "${tarea.texto}"`
  );

  // Texto
  texto.textContent = tarea.texto;

  // Prioridad con valor predeterminado
  const datosPrioridad =
    PRIORIDADES[tarea.prioridad] ?? PRIORIDADES.media;

  prioridad.textContent = datosPrioridad.texto;
  prioridad.classList.add(...datosPrioridad.clases.split(' '));
  prioridad.setAttribute(
    'aria-label',
    `Prioridad ${datosPrioridad.texto.toLowerCase()}`
  );

  // Botón de eliminación
  botonEliminar.setAttribute(
    'aria-label',
    `Eliminar la tarea "${tarea.texto}"`
  );

  return copia;
}

```

## **4. Una consideración importante: el retorno de la función**

Hay un detalle interesante:

```
return copia;
```

Estás devolviendo un `DocumentFragment`, no directamente el elemento `<li>`.

Esto es perfectamente válido y tiene una ventaja: puedes insertar el fragmento directamente en el DOM.

Por ejemplo:

```
listaTareas.appendChild(crearElementoTarea(tarea));
```

El navegador trasladará el contenido del fragmento a la lista.

Ten en cuenta que, después de insertarlo, el fragmento queda vacío. Si necesitas acceder posteriormente al `<li>`, puedes devolver `elemento` en lugar de `copia`.

## **5. Valoración general**

**Calidad del código**

# **8,5/10**

| Aspecto                | Valoración |
| ---------------------- | ---------- |
| Estructura HTML        | Muy buena  |
| Uso de template        | Excelente  |
| Manipulación del DOM   | Muy buena  |
| Seguridad frente a XSS | Buena      |
| Accesibilidad          | Mejorable  |
| Gestión de errores     | Mejorable  |
| Legibilidad            | Muy buena  |

**Mi conclusión:** tu implementación es buena y utiliza patrones modernos de JavaScript. No necesitas reescribirla; bastaría con incorporar validación de datos y algunos pequeños ajustes de accesibilidad.

Un siguiente paso interesante sería revisar cómo gestionas los eventos de marcar como completada y eliminar tareas, especialmente si utilizas delegación de eventos sobre el `<ul>`.

P2-B
| Elemento afectado                                | Problema de accesibilidad                                                                                                                                                                                                                                                                     | Criterio WCAG / regla ARIA                                             | Gravedad            | Corrección concreta                                                                                                                                             |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<input type="checkbox">`                        | El checkbox no tiene un identificador explícito ni una asociación mediante `for`. Aunque está dentro de un `<label>`, la asociación implícita es válida y permite que los lectores de pantalla anuncien el texto de la tarea como nombre accesible. **No es un incumplimiento**.              | WCAG 1.3.1 (Información y relaciones), 4.1.2 (Nombre, función, valor). | —                   | No requiere cambios. La asociación mediante `<label>` está correctamente implementada.                                                                          |
| `.tarea-prioridad` (`<span>`)                    | `aria-label` en un `<span>` genérico no garantiza que el atributo proporcione un nombre accesible anunciado por los lectores de pantalla. El texto visible ya contiene la prioridad, pero no se garantiza que se interprete como información etiquetada.                                      | WCAG 1.3.1 (Información y relaciones), 4.1.2 (Nombre, función, valor). | Media               | Utilizar texto explícito que identifique la prioridad y eliminar el `aria-label` innecesario. Por ejemplo: `etiquetaPrioridad.textContent = \`Prioridad: $\`;\` |
| `.tarea-prioridad` (estilos Tailwind)            | No se puede verificar si los colores de texto y fondo de las etiquetas de prioridad tienen contraste suficiente porque las clases se generan dinámicamente mediante `datosPrioridad.clases`. Si el contraste es insuficiente, los usuarios con baja visión tendrán dificultades para leerlas. | WCAG 1.4.3 (Contraste mínimo).                                         | Media (condicional) | Comprobar todas las combinaciones de colores. Garantizar una relación de contraste mínima de **4,5:1** para texto normal y **3:1** para texto grande.           |
| `.tarea-texto` (`peer-checked:text-texto-suave`) | Al completar una tarea, el texto cambia de color y aparece tachado. Si el color suavizado reduce demasiado el contraste, la tarea puede resultar difícil de leer. El tachado por sí solo no constituye un incumplimiento, porque el checkbox también comunica el estado.                      | WCAG 1.4.3 (Contraste mínimo).                                         | Media (condicional) | Verificar que `text-texto-suave` mantenga al menos 4,5:1 de contraste respecto al fondo, también cuando el checkbox está marcado.                               |

\| `.tarea-eliminar` (\`) | El botón tiene un nombre accesible dinámico mediante aria-label, lo que permite distinguir qué tarea se eliminará. Sin embargo, no se define explícitamente un indicador de foco visible. Las clases mostradas no garantizan que el foco sea perceptible, especialmente si los estilos globales eliminan el outline. | WCAG 2.4.7 (Foco visible), 2.4.11 (Foco no oculto, mínimo). | Media (condicional) | Añadir estilos explícitos de foco: focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul. Aplicar también un indicador de foco visible al checkbox. | | .tarea (