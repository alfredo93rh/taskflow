// @ts-check
// =====================================================
// TASKFLOW - Lógica de la aplicación
// =====================================================

// ===== TIPOS (solo documentación JSDoc) =====

/**
 * Nivel de prioridad de una tarea.
 * @typedef {'alta' | 'media' | 'baja'} Prioridad
 */

/**
 * Filtro de la lista de tareas.
 * @typedef {'todas' | 'pendientes' | 'completadas'} Filtro
 */

/**
 * Tarea guardada en la aplicación.
 * @typedef {Object} Tarea
 * @property {string} id - Identificador único.
 * @property {string} texto - Descripción escrita por el usuario.
 * @property {boolean} completada - `true` si la tarea está hecha.
 * @property {Prioridad} prioridad - Prioridad de la tarea.
 * @property {string} fechaCreacion - Fecha de creación en formato ISO.
 */

/**
 * Resultado de validar el texto de una tarea.
 * @typedef {Object} ResultadoValidacion
 * @property {boolean} valido - `true` si el texto se puede usar.
 * @property {string | null} error - Mensaje para el usuario, o `null` si es válido.
 * @property {string} valor - Texto normalizado (sin espacios sobrantes).
 */


// ===== CONFIGURACIÓN =====

// Nombre con el que se guardan las tareas en el navegador
const CLAVE_STORAGE = 'taskflow-tareas';

// Longitud máxima del texto de una tarea (igual que el maxlength del HTML)
const LONGITUD_MAXIMA = 100;

// Mensaje que se muestra cuando la lista está vacía, según el filtro
/** @type {Record<Filtro, string>} */
const MENSAJES_VACIO = {
  todas: 'No hay tareas. Añade una nueva tarea.',
  pendientes: 'No hay tareas pendientes. ¡Buen trabajo!',
  completadas: 'Todavía no has completado ninguna tarea.',
};

// Prioridades: texto visible, orden en la lista y colores (clases de Tailwind)
/** @type {Record<Prioridad, { texto: string, orden: number, clases: string }>} */
const PRIORIDADES = {
  alta: { texto: 'Alta', orden: 0, clases: 'bg-red-100 text-red-700' },
  media: { texto: 'Media', orden: 1, clases: 'bg-amber-100 text-amber-800' },
  baja: { texto: 'Baja', orden: 2, clases: 'bg-green-100 text-green-800' },
};


// ===== ELEMENTOS DE LA PÁGINA =====

const formulario = /** @type {HTMLFormElement} */ (document.getElementById('form-tarea'));
const inputTarea = /** @type {HTMLInputElement} */ (document.getElementById('input-tarea'));
const errorTarea = /** @type {HTMLElement} */ (document.getElementById('error-tarea'));
const selectPrioridad = /** @type {HTMLSelectElement} */ (document.getElementById('select-prioridad'));
const lista = /** @type {HTMLUListElement} */ (document.getElementById('lista-tareas'));
const mensajeVacio = /** @type {HTMLElement} */ (document.getElementById('mensaje-vacio'));
const plantilla = /** @type {HTMLTemplateElement} */ (document.getElementById('plantilla-tarea'));
const anuncio = /** @type {HTMLElement} */ (document.getElementById('anuncio'));

const statTotal = /** @type {HTMLElement} */ (document.getElementById('stat-total'));
const statPendientes = /** @type {HTMLElement} */ (document.getElementById('stat-pendientes'));
const statCompletadas = /** @type {HTMLElement} */ (document.getElementById('stat-completadas'));

/** @type {Record<Filtro, HTMLButtonElement>} */
const botonesFiltro = {
  todas: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-todas')),
  pendientes: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-pendientes')),
  completadas: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-completadas')),
};
const botonBorrarCompletadas = /** @type {HTMLButtonElement} */ (document.getElementById('borrar-completadas'));


// ===== ESTADO DE LA APLICACIÓN =====

/** @type {Tarea[]} */
let tareas = cargarTareas();   // lista de todas las tareas
/** @type {Filtro} */
let filtroActual = 'todas';    // filtro seleccionado
/** @type {string | null} */
let idTareaNueva = null;       // la última tarea añadida (para animarla)


// ===== VALIDACIÓN =====

/**
 * Comprueba si un valor es una prioridad conocida.
 * @param {unknown} valor - Valor que se quiere comprobar.
 * @returns {valor is Prioridad} `true` si es `'alta'`, `'media'` o `'baja'`.
 */
function esPrioridad(valor) {
  return typeof valor === 'string' && Object.hasOwn(PRIORIDADES, valor);
}

/**
 * Comprueba si un valor es un filtro conocido.
 * @param {unknown} valor - Valor que se quiere comprobar.
 * @returns {valor is Filtro} `true` si es `'todas'`, `'pendientes'` o `'completadas'`.
 */
function esFiltro(valor) {
  return typeof valor === 'string' && Object.hasOwn(MENSAJES_VACIO, valor);
}

/**
 * Devuelve la prioridad recibida si es válida, o `'media'` si no lo es.
 * @param {unknown} valor - Prioridad recibida (del formulario o de datos guardados).
 * @returns {Prioridad} Una prioridad válida.
 */
function normalizarPrioridad(valor) {
  return esPrioridad(valor) ? valor : 'media';
}

/**
 * Valida y normaliza el texto de una tarea: quita los espacios del principio
 * y del final, reduce los espacios repetidos a uno y comprueba la longitud.
 * @param {string} texto - Texto escrito por el usuario.
 * @returns {ResultadoValidacion} Resultado de la validación.
 */
function validarTextoTarea(texto) {
  const valor = texto.trim().replace(/\s+/g, ' ');

  if (valor === '') {
    return { valido: false, error: 'Escribe el texto de la tarea.', valor };
  }

  // Array.from cuenta bien los emojis (un emoji = un carácter)
  if (Array.from(valor).length > LONGITUD_MAXIMA) {
    return {
      valido: false,
      error: `La tarea no puede superar los ${LONGITUD_MAXIMA} caracteres.`,
      valor,
    };
  }

  return { valido: true, error: null, valor };
}

/**
 * Comprueba si un dato leído del almacenamiento tiene forma de tarea válida.
 * @param {any} dato - Elemento leído de LocalStorage.
 * @returns {boolean} `true` si se puede usar como tarea.
 */
function esTareaGuardadaValida(dato) {
  return (
    typeof dato === 'object' &&
    dato !== null &&
    typeof dato.id === 'string' &&
    dato.id !== '' &&
    typeof dato.texto === 'string' &&
    dato.texto.trim() !== '' &&
    typeof dato.completada === 'boolean'
  );
}


// ===== PERSISTENCIA (LocalStorage) =====

/**
 * Lee las tareas guardadas en el navegador.
 * Descarta solo las tareas dañadas (sin perder las demás) y pone la
 * prioridad "media" a las que no tienen una prioridad válida.
 * @returns {Tarea[]} Lista de tareas lista para usar (vacía si no hay datos).
 */
function cargarTareas() {
  try {
    const datos = localStorage.getItem(CLAVE_STORAGE);
    const guardadas = datos ? JSON.parse(datos) : [];

    if (!Array.isArray(guardadas)) {
      console.warn('Los datos guardados no son una lista de tareas: se ignoran.');
      return [];
    }

    const validas = guardadas.filter(esTareaGuardadaValida);
    if (validas.length < guardadas.length) {
      console.warn(`Se han descartado ${guardadas.length - validas.length} tareas dañadas.`);
    }

    // Las tareas creadas antes de existir las prioridades no tienen prioridad:
    // les ponemos "media" para que todo siga funcionando.
    return validas.map((tarea) => ({
      ...tarea,
      prioridad: normalizarPrioridad(tarea.prioridad),
    }));
  } catch (error) {
    console.error('No se pudieron cargar las tareas:', error);
    return [];
  }
}

/**
 * Guarda la lista completa de tareas en el navegador.
 * Si el navegador no lo permite (por ejemplo, almacenamiento lleno), lo
 * registra en la consola sin interrumpir la aplicación.
 * @returns {void}
 */
function guardarTareas() {
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(tareas));
  } catch (error) {
    console.error('No se pudieron guardar las tareas:', error);
  }
}

/**
 * Guarda las tareas y vuelve a pintar la pantalla. Se usa después de
 * cualquier cambio en la lista.
 * @returns {void}
 */
function guardarYActualizar() {
  guardarTareas();
  actualizarPantalla();
}


// ===== MODELO DE DATOS =====

/**
 * Genera un identificador único a partir de la hora actual y un número aleatorio.
 * @returns {string} Identificador de la tarea.
 */
function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/**
 * Crea una tarea nueva, pendiente, con la fecha actual.
 * @param {string} texto - Texto ya validado.
 * @param {Prioridad} prioridad - Prioridad de la tarea.
 * @returns {Tarea} La tarea creada.
 */
function crearTarea(texto, prioridad) {
  return {
    id: generarId(),
    texto: texto,
    completada: false,
    prioridad: prioridad,
    fechaCreacion: new Date().toISOString(),
  };
}

/**
 * Busca una tarea por su identificador.
 * @param {string} id - Identificador de la tarea.
 * @returns {Tarea | undefined} La tarea, o `undefined` si no existe.
 */
function buscarTarea(id) {
  return tareas.find((tarea) => tarea.id === id);
}

/**
 * Cuenta las tareas completadas.
 * @returns {number} Número de tareas completadas.
 */
function contarCompletadas() {
  return tareas.filter((tarea) => tarea.completada).length;
}


// ===== TEXTOS =====

/**
 * Elige la forma singular o plural de un texto según una cantidad.
 * @param {number} cantidad - Número de elementos.
 * @param {string} singular - Texto si la cantidad es 1.
 * @param {string} plural - Texto en cualquier otro caso.
 * @returns {string} El texto adecuado.
 */
function pluralizar(cantidad, singular, plural) {
  return cantidad === 1 ? singular : plural;
}


// ===== ACCESIBILIDAD =====

/**
 * Escribe un mensaje en la zona invisible para que el lector de pantalla lo lea.
 * Se vacía primero para que el mismo mensaje se lea aunque se repita.
 * @param {string} mensaje - Texto que se leerá en voz alta.
 * @returns {void}
 */
function anunciar(mensaje) {
  anuncio.textContent = '';
  setTimeout(() => {
    anuncio.textContent = mensaje;
  }, 50);
}

/**
 * Muestra un error debajo del campo de texto y lo marca como no válido.
 * @param {string} mensaje - Error que verá el usuario.
 * @returns {void}
 */
function mostrarErrorTarea(mensaje) {
  errorTarea.textContent = mensaje;
  errorTarea.hidden = false;
  inputTarea.setAttribute('aria-invalid', 'true');
  anunciar(mensaje);
}

/**
 * Oculta el error del campo de texto.
 * @returns {void}
 */
function limpiarErrorTarea() {
  errorTarea.textContent = '';
  errorTarea.hidden = true;
  inputTarea.removeAttribute('aria-invalid');
}


// ===== FILTROS Y ORDEN =====

/**
 * Devuelve las tareas que corresponden al filtro activo, ordenadas por
 * prioridad. No modifica la lista original.
 * @returns {Tarea[]} Tareas visibles.
 */
function obtenerTareasFiltradas() {
  let resultado = tareas;

  if (filtroActual === 'pendientes') {
    resultado = tareas.filter((tarea) => !tarea.completada);
  } else if (filtroActual === 'completadas') {
    resultado = tareas.filter((tarea) => tarea.completada);
  }

  // Ordenar por prioridad: primero las altas, luego medias, luego bajas.
  // Dentro de la misma prioridad, se mantiene el orden (las más nuevas arriba).
  return [...resultado].sort(
    (a, b) => PRIORIDADES[a.prioridad].orden - PRIORIDADES[b.prioridad].orden
  );
}

/**
 * Cuenta las tareas pendientes de cada prioridad.
 * (Preparada para los filtros por prioridad de la fase 5.)
 * @param {Tarea[]} listaTareas - Tareas que se quieren contar.
 * @returns {Record<Prioridad, number>} Número de pendientes por prioridad.
 */
function contarPorPrioridad(listaTareas) {
  /** @type {Record<Prioridad, number>} */
  const recuento = { alta: 0, media: 0, baja: 0 };

  for (const tarea of listaTareas) {
    if (!tarea.completada && esPrioridad(tarea.prioridad)) {
      recuento[tarea.prioridad]++;
    }
  }

  return recuento;
}


// ===== PINTAR EN LA PÁGINA (renderizado) =====

/**
 * Crea el elemento HTML de una tarea a partir de la plantilla.
 * @param {Tarea} tarea - Tarea que se va a pintar.
 * @returns {DocumentFragment} Fragmento listo para insertar en la lista.
 */
function crearElementoTarea(tarea) {
  const copia = /** @type {DocumentFragment} */ (plantilla.content.cloneNode(true));

  const elemento = /** @type {HTMLElement} */ (copia.querySelector('.tarea'));
  elemento.dataset.id = tarea.id;

  // Animar solo la tarea recién añadida (y solo si el usuario no ha pedido
  // reducir animaciones en su sistema: eso lo hace el prefijo motion-safe)
  if (tarea.id === idTareaNueva) {
    elemento.classList.add('motion-safe:animate-aparecer');
  }

  const check = /** @type {HTMLInputElement} */ (copia.querySelector('.tarea-check'));
  check.checked = tarea.completada;

  // textContent para que el texto se muestre tal cual (protección contra XSS)
  const texto = /** @type {HTMLElement} */ (copia.querySelector('.tarea-texto'));
  texto.textContent = tarea.texto;

  const datosPrioridad = PRIORIDADES[tarea.prioridad];
  const etiquetaPrioridad = /** @type {HTMLElement} */ (copia.querySelector('.tarea-prioridad'));
  etiquetaPrioridad.textContent = datosPrioridad.texto;
  etiquetaPrioridad.classList.add(...datosPrioridad.clases.split(' '));
  etiquetaPrioridad.setAttribute('aria-label', `Prioridad ${datosPrioridad.texto.toLowerCase()}`);

  const botonEliminar = /** @type {HTMLButtonElement} */ (copia.querySelector('.tarea-eliminar'));
  botonEliminar.setAttribute('aria-label', `Eliminar la tarea "${tarea.texto}"`);

  return copia;
}

/**
 * Vacía la lista y vuelve a pintar las tareas visibles según el filtro.
 * Muestra el mensaje de lista vacía cuando no hay ninguna.
 * @returns {void}
 */
function renderizarTareas() {
  lista.innerHTML = '';

  const visibles = obtenerTareasFiltradas();
  visibles.forEach((tarea) => {
    lista.appendChild(crearElementoTarea(tarea));
  });

  mensajeVacio.textContent = MENSAJES_VACIO[filtroActual];
  mensajeVacio.hidden = visibles.length > 0;

  idTareaNueva = null;   // la animación solo se aplica una vez
}

/**
 * Actualiza los contadores y activa o desactiva el botón "Borrar completadas".
 * @returns {void}
 */
function actualizarEstadisticas() {
  const total = tareas.length;
  const completadas = contarCompletadas();

  statTotal.textContent = String(total);
  statPendientes.textContent = String(total - completadas);
  statCompletadas.textContent = String(completadas);
  botonBorrarCompletadas.disabled = completadas === 0;
}

/**
 * Marca como pulsado (aria-pressed) solo el botón del filtro activo.
 * @returns {void}
 */
function actualizarBotonesFiltro() {
  for (const [nombre, boton] of Object.entries(botonesFiltro)) {
    boton.setAttribute('aria-pressed', String(nombre === filtroActual));
  }
}

/**
 * Vuelve a pintar toda la pantalla: lista, estadísticas y filtros.
 * @returns {void}
 */
function actualizarPantalla() {
  renderizarTareas();
  actualizarEstadisticas();
  actualizarBotonesFiltro();
}


// ===== ACCIONES =====

/**
 * Añade una tarea al principio de la lista y la anuncia.
 * @param {string} texto - Texto ya validado.
 * @param {Prioridad} prioridad - Prioridad de la tarea.
 * @returns {void}
 */
function anadirTarea(texto, prioridad) {
  const nueva = crearTarea(texto, prioridad);
  tareas.unshift(nueva);
  idTareaNueva = nueva.id;
  guardarYActualizar();
  anunciar(`Tarea añadida: ${texto}, prioridad ${PRIORIDADES[prioridad].texto.toLowerCase()}`);
}

/**
 * Cambia una tarea entre pendiente y completada.
 * @param {string} id - Identificador de la tarea.
 * @returns {void}
 */
function alternarTarea(id) {
  const tarea = buscarTarea(id);
  if (!tarea) return;

  tarea.completada = !tarea.completada;
  guardarYActualizar();
  anunciar(`${tarea.texto}: ${tarea.completada ? 'completada' : 'pendiente'}`);

  /** @type {HTMLInputElement | null} */
  const check = lista.querySelector(`[data-id="${id}"] .tarea-check`);
  check?.focus();
}

/**
 * Elimina una tarea y devuelve el foco al campo de texto.
 * @param {string} id - Identificador de la tarea.
 * @returns {void}
 */
function eliminarTarea(id) {
  const tarea = buscarTarea(id);
  if (!tarea) return;

  tareas = tareas.filter((t) => t.id !== id);
  guardarYActualizar();
  anunciar(`Tarea eliminada: ${tarea.texto}`);
  inputTarea.focus();
}

/**
 * Elimina todas las tareas completadas, después de pedir confirmación.
 * @returns {void}
 */
function borrarCompletadas() {
  const cantidad = contarCompletadas();
  if (cantidad === 0) return;

  const mensaje = `¿Seguro que quieres borrar ${pluralizar(
    cantidad,
    'la tarea completada',
    `las ${cantidad} tareas completadas`
  )}?`;
  if (!confirm(mensaje)) return;

  tareas = tareas.filter((tarea) => !tarea.completada);
  guardarYActualizar();
  anunciar(
    pluralizar(
      cantidad,
      'Se ha borrado 1 tarea completada',
      `Se han borrado ${cantidad} tareas completadas`
    )
  );
}

/**
 * Cambia el filtro activo y anuncia cuántas tareas se muestran.
 * Ignora los nombres de filtro desconocidos.
 * @param {string} nombre - Nombre del filtro.
 * @returns {void}
 */
function cambiarFiltro(nombre) {
  if (!esFiltro(nombre)) return;

  filtroActual = nombre;
  actualizarPantalla();
  const cantidad = obtenerTareasFiltradas().length;
  anunciar(`Mostrando ${nombre}: ${cantidad} ${pluralizar(cantidad, 'tarea', 'tareas')}`);
}


// ===== EVENTOS =====

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const resultado = validarTextoTarea(inputTarea.value);
  if (!resultado.valido) {
    mostrarErrorTarea(/** @type {string} */ (resultado.error));
    inputTarea.focus();
    return;
  }

  limpiarErrorTarea();
  anadirTarea(resultado.valor, normalizarPrioridad(selectPrioridad.value));
  formulario.reset();   // vacía la caja y vuelve a poner la prioridad "Media"
  inputTarea.focus();
});

// El error desaparece en cuanto el usuario vuelve a escribir
inputTarea.addEventListener('input', limpiarErrorTarea);

lista.addEventListener('change', (evento) => {
  const objetivo = /** @type {HTMLElement} */ (evento.target);
  if (!objetivo.matches('.tarea-check')) return;

  const elemento = /** @type {HTMLElement} */ (objetivo.closest('.tarea'));
  alternarTarea(/** @type {string} */ (elemento.dataset.id));
});

lista.addEventListener('click', (evento) => {
  const objetivo = /** @type {HTMLElement} */ (evento.target);
  const boton = objetivo.closest('.tarea-eliminar');
  if (!boton) return;

  const elemento = /** @type {HTMLElement} */ (boton.closest('.tarea'));
  eliminarTarea(/** @type {string} */ (elemento.dataset.id));
});

for (const [nombre, boton] of Object.entries(botonesFiltro)) {
  boton.addEventListener('click', () => cambiarFiltro(nombre));
}

botonBorrarCompletadas.addEventListener('click', borrarCompletadas);


// ===== ARRANQUE =====
actualizarPantalla();
