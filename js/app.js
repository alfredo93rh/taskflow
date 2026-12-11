// @ts-check
// =====================================================
// TASKFLOW - Lógica de la aplicación
// =====================================================
//
// Las tareas viven en el servidor (API REST de server/). Este archivo no hace
// peticiones HTTP directamente: usa apiTareas, definido en js/api/client.js,
// que se carga antes que este archivo.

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
 * Filtro de prioridad: todas o una prioridad concreta.
 * @typedef {'todas' | Prioridad} FiltroPrioridad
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
/** @type {Record<FiltroPrioridad, HTMLButtonElement>} */
const botonesFiltroPrioridad = {
  todas: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-prioridad-todas')),
  alta: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-prioridad-alta')),
  media: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-prioridad-media')),
  baja: /** @type {HTMLButtonElement} */ (document.getElementById('filtro-prioridad-baja')),
};
const contadoresPrioridad = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.contador-prioridad'));
const buscador = /** @type {HTMLInputElement} */ (document.getElementById('buscar-tarea'));
const plantillaEdicion = /** @type {HTMLTemplateElement} */ (document.getElementById('plantilla-edicion'));
const botonBorrarCompletadas = /** @type {HTMLButtonElement} */ (document.getElementById('borrar-completadas'));
const botonAnadir = /** @type {HTMLButtonElement} */ (document.getElementById('boton-anadir'));

// Estados de red de la lista: cargando, error y aviso de error de una acción
const estadoCargando = /** @type {HTMLElement} */ (document.getElementById('estado-cargando'));
const estadoErrorCarga = /** @type {HTMLElement} */ (document.getElementById('estado-error-carga'));
const estadoErrorCargaTexto = /** @type {HTMLElement} */ (document.getElementById('estado-error-carga-texto'));
const botonReintentar = /** @type {HTMLButtonElement} */ (document.getElementById('boton-reintentar'));
const avisoError = /** @type {HTMLElement} */ (document.getElementById('aviso-error'));
const avisoErrorTexto = /** @type {HTMLElement} */ (document.getElementById('aviso-error-texto'));
const avisoErrorCerrar = /** @type {HTMLButtonElement} */ (document.getElementById('aviso-error-cerrar'));


// ===== ESTADO DE LA APLICACIÓN =====

/** @type {Tarea[]} */
let tareas = [];               // copia local de las tareas del servidor
/** @type {'cargando' | 'listo' | 'error'} */
let estadoCarga = 'cargando';  // estado de la petición inicial de tareas
/** @type {Set<string>} */
const idsOcupados = new Set(); // tareas con una petición en curso
let creandoTarea = false;      // hay un POST en curso
let borrandoCompletadas = false; // hay un DELETE en bloque en curso
/** @type {Filtro} */
let filtroActual = 'todas';    // filtro seleccionado
/** @type {FiltroPrioridad} */
let filtroPrioridad = 'todas'; // filtro de prioridad seleccionado
let textoBusqueda = '';        // texto del buscador, ya normalizado
/** @type {string | null} */
let idTareaNueva = null;       // la última tarea añadida (para animarla)
/** @type {string | null} */
let idTareaEditando = null;    // la tarea que se está editando, si hay alguna
let textoEdicion = '';         // lo que el usuario lleva escrito al editar
let enfocarEdicion = false;    // poner el foco en el campo de edición al pintar
/** @type {ReturnType<typeof setTimeout> | undefined} */
let temporizadorBusqueda;      // retrasa el aviso de resultados de búsqueda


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
 * Comprueba si un valor es un filtro de prioridad conocido.
 * @param {unknown} valor - Valor que se quiere comprobar.
 * @returns {valor is FiltroPrioridad} `true` si es `'todas'` o una prioridad.
 */
function esFiltroPrioridad(valor) {
  return valor === 'todas' || esPrioridad(valor);
}

/**
 * Devuelve la prioridad recibida si es válida, o `'media'` si no lo es.
 * @param {unknown} valor - Prioridad recibida del formulario.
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

// ===== MODELO DE DATOS =====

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


// ===== COMUNICACIÓN CON EL SERVIDOR =====

/**
 * Devuelve el mensaje que verá el usuario para un error. Los ErrorApi ya
 * traen un mensaje pensado para el usuario; cualquier otro error es un fallo
 * de programación, así que se registra en la consola.
 * @param {unknown} error - Error capturado.
 * @returns {string} Mensaje para el usuario.
 */
function mensajeDeError(error) {
  if (error instanceof ErrorApi) {
    return error.message;
  }
  console.error(error);
  return 'Ha ocurrido un error inesperado. Recarga la página e inténtalo de nuevo.';
}

/**
 * Pide las tareas al servidor y gestiona los tres estados de la lista:
 * cargando → listo (éxito) o cargando → error.
 * @returns {Promise<void>}
 */
async function cargarTareas() {
  estadoCarga = 'cargando';
  actualizarPantalla();

  try {
    tareas = await apiTareas.obtenerTodas();
    estadoCarga = 'listo';
    anunciar(`Tareas cargadas: ${tareas.length} ${pluralizar(tareas.length, 'tarea', 'tareas')}`);
  } catch (error) {
    tareas = [];
    estadoCarga = 'error';
    estadoErrorCargaTexto.textContent = mensajeDeError(error);
  }

  actualizarPantalla();
}

/**
 * Muestra el aviso de error de una acción (crear, completar, editar o borrar).
 * Si el servidor dice que la tarea ya no existe (404), vuelve a cargar la
 * lista para ponerse al día.
 * @param {unknown} error - Error capturado.
 * @returns {void}
 */
function mostrarErrorAccion(error) {
  avisoError.hidden = false;
  // El texto se escribe después de mostrar el aviso para que el lector de
  // pantalla lo lea (role="alert")
  avisoErrorTexto.textContent = mensajeDeError(error);

  if (error instanceof ErrorApi && error.estado === 404) {
    cargarTareas();
  }
}

/**
 * Oculta el aviso de error de las acciones.
 * @returns {void}
 */
function ocultarAvisoError() {
  avisoError.hidden = true;
  avisoErrorTexto.textContent = '';
}

/**
 * Sustituye en la lista local una tarea por la versión que devuelve el servidor.
 * @param {Tarea} actualizada - Tarea tal como la devuelve la API.
 * @returns {void}
 */
function reemplazarTarea(actualizada) {
  tareas = tareas.map((tarea) => (tarea.id === actualizada.id ? actualizada : tarea));
}

/**
 * Marca una tarea como "ocupada" mientras su petición viaja al servidor:
 * desactiva sus controles para evitar dobles clics y la atenúa.
 * @param {HTMLElement} elemento - Elemento `.tarea` de la lista.
 * @param {boolean} ocupada - `true` al empezar la petición, `false` al terminar.
 * @returns {void}
 */
function aplicarEstadoOcupado(elemento, ocupada) {
  elemento.setAttribute('aria-busy', String(ocupada));
  elemento.classList.toggle('opacity-60', ocupada);
  for (const control of elemento.querySelectorAll('input, button')) {
    /** @type {HTMLInputElement | HTMLButtonElement} */ (control).disabled = ocupada;
  }
  const botonGuardar = elemento.querySelector('.tarea-guardar-edicion');
  if (botonGuardar) {
    botonGuardar.textContent = ocupada ? 'Guardando…' : 'Guardar';
  }
}

/**
 * Aplica el estado ocupado a una tarea que ya está pintada en la lista.
 * @param {string} id - Identificador de la tarea.
 * @param {boolean} ocupada - Si está ocupada o no.
 * @returns {void}
 */
function marcarTareaOcupada(id, ocupada) {
  if (ocupada) {
    idsOcupados.add(id);
  } else {
    idsOcupados.delete(id);
  }
  /** @type {HTMLElement | null} */
  const elemento = lista.querySelector(`[data-id="${id}"]`);
  if (elemento) {
    aplicarEstadoOcupado(elemento, ocupada);
  }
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


/**
 * Convierte una fecha ISO en un texto relativo (por ejemplo, "hace 5 minutos").
 * @param {string} fechaISO - Fecha que se quiere formatear.
 * @param {Date} [ahora] - Fecha de referencia (por defecto, el momento actual).
 * @returns {string} Fecha relativa, o un texto vacío si la fecha no es válida.
 */
function formatearFechaRelativa(fechaISO, ahora = new Date()) {
  const fecha = new Date(fechaISO);

  if (Number.isNaN(fecha.getTime())) {
    return '';
  }

  const diferencia = ahora.getTime() - fecha.getTime();

  if (diferencia < 0 || diferencia < 60_000) {
    return 'hace un momento';
  }

  const minutos = Math.floor(diferencia / 60_000);

  if (minutos < 60) {
    return minutos === 1
      ? 'hace 1 minuto'
      : `hace ${minutos} minutos`;
  }

  const horas = Math.floor(diferencia / 3_600_000);

  if (fecha.toDateString() === ahora.toDateString()) {
    return horas === 1
      ? 'hace 1 hora'
      : `hace ${horas} horas`;
  }

  const inicioHoy = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate()
  );

  const inicioFecha = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate()
  );

  const dias = Math.round(
    (inicioHoy.getTime() - inicioFecha.getTime()) / 86_400_000
  );

  if (dias === 1) {
    return 'ayer';
  }

  if (dias >= 2 && dias <= 6) {
    return `hace ${dias} días`;
  }

  /** @type {Intl.DateTimeFormatOptions} */
  const opciones = {
    day: 'numeric',
    month: 'long',
  };

  if (fecha.getFullYear() !== ahora.getFullYear()) {
    opciones.year = 'numeric';
  }

  return `el ${new Intl.DateTimeFormat('es-ES', opciones).format(fecha)}`;
}


/**
 * Prepara un texto para compararlo en la búsqueda: minúsculas, sin tildes
 * ni diéresis y sin espacios sobrantes.
 * @param {string} texto - Texto original.
 * @returns {string} Texto normalizado.
 */
function normalizarParaBusqueda(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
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
 * Devuelve las tareas que corresponden a los filtros activos (estado,
 * prioridad y búsqueda), ordenadas por prioridad. No modifica la lista original.
 * @returns {Tarea[]} Tareas visibles.
 */
function obtenerTareasFiltradas() {
  let resultado = tareas;

  if (filtroActual === 'pendientes') {
    resultado = resultado.filter((tarea) => !tarea.completada);
  } else if (filtroActual === 'completadas') {
    resultado = resultado.filter((tarea) => tarea.completada);
  }

  if (filtroPrioridad !== 'todas') {
    resultado = resultado.filter((tarea) => tarea.prioridad === filtroPrioridad);
  }

  if (textoBusqueda !== '') {
    resultado = resultado.filter((tarea) =>
      normalizarParaBusqueda(tarea.texto).includes(textoBusqueda)
    );
  }

  // Ordenar por prioridad: primero las altas, luego medias, luego bajas.
  // Dentro de la misma prioridad, se mantiene el orden (las más nuevas arriba).
  return [...resultado].sort(
    (a, b) => PRIORIDADES[a.prioridad].orden - PRIORIDADES[b.prioridad].orden
  );
}

/**
 * Cuenta las tareas pendientes de cada prioridad.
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

/**
 * Indica si hay activo algún filtro además del de estado.
 * @returns {boolean} `true` si hay búsqueda o filtro de prioridad.
 */
function hayFiltrosAdicionales() {
  return filtroPrioridad !== 'todas' || textoBusqueda !== '';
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
  check.setAttribute('aria-label', tarea.texto);

  // textContent para que el texto se muestre tal cual (protección contra XSS)
  const texto = /** @type {HTMLElement} */ (copia.querySelector('.tarea-texto'));
  texto.textContent = tarea.texto;

  const fechaCreacion = new Date(tarea.fechaCreacion);
  const textoFecha = /** @type {HTMLTimeElement} */ (copia.querySelector('.tarea-fecha'));
  if (!Number.isNaN(fechaCreacion.getTime())) {
    textoFecha.textContent = formatearFechaRelativa(tarea.fechaCreacion);
    textoFecha.dateTime = tarea.fechaCreacion;
    textoFecha.title = fechaCreacion.toLocaleString('es-ES', {
      dateStyle: 'full',
      timeStyle: 'short',
    });
    textoFecha.hidden = false;
  }

  const datosPrioridad = PRIORIDADES[tarea.prioridad];
  const etiquetaPrioridad = /** @type {HTMLElement} */ (copia.querySelector('.tarea-prioridad'));
  etiquetaPrioridad.classList.add(...datosPrioridad.clases.split(' '));

  // El lector de pantalla lee "Prioridad alta": la palabra "Prioridad" está
  // oculta a la vista (sr-only). Un aria-label en un <span> no sirve, porque
  // muchos lectores de pantalla lo ignoran en elementos sin función (rol).
  const textoOculto = document.createElement('span');
  textoOculto.className = 'sr-only';
  textoOculto.textContent = 'Prioridad ';
  etiquetaPrioridad.replaceChildren(textoOculto, datosPrioridad.texto);

  const botonEditar = /** @type {HTMLButtonElement} */ (copia.querySelector('.tarea-editar'));
  botonEditar.setAttribute('aria-label', `Editar la tarea "${tarea.texto}"`);

  const botonEliminar = /** @type {HTMLButtonElement} */ (copia.querySelector('.tarea-eliminar'));
  botonEliminar.setAttribute('aria-label', `Eliminar la tarea "${tarea.texto}"`);

  if (idsOcupados.has(tarea.id)) {
    aplicarEstadoOcupado(elemento, true);
  }

  return copia;
}

/**
 * Crea el formulario de edición de una tarea a partir de su plantilla.
 * Conserva lo que el usuario llevaba escrito si la lista se vuelve a pintar.
 * @param {Tarea} tarea - Tarea que se está editando.
 * @returns {DocumentFragment} Fragmento listo para insertar en la lista.
 */
function crearElementoEdicion(tarea) {
  const copia = /** @type {DocumentFragment} */ (plantillaEdicion.content.cloneNode(true));

  const elemento = /** @type {HTMLElement} */ (copia.querySelector('.tarea'));
  elemento.dataset.id = tarea.id;

  const idError = `error-edicion-${tarea.id}`;
  const error = /** @type {HTMLElement} */ (copia.querySelector('.tarea-error-edicion'));
  error.id = idError;

  const input = /** @type {HTMLInputElement} */ (copia.querySelector('.tarea-input-edicion'));
  input.value = textoEdicion;
  input.setAttribute('aria-label', `Nuevo texto de la tarea "${tarea.texto}"`);
  input.setAttribute('aria-describedby', idError);

  return copia;
}

/**
 * Vacía la lista y vuelve a pintar las tareas visibles según el filtro.
 * Muestra el mensaje de lista vacía cuando no hay ninguna.
 * @returns {void}
 */
function renderizarTareas() {
  // Si la tarea que se editaba ya no existe (por ejemplo, se borró), se sale de la edición
  if (idTareaEditando !== null && !buscarTarea(idTareaEditando)) {
    idTareaEditando = null;
  }

  lista.innerHTML = '';

  // Estados de red: solo uno de los tres bloques es visible a la vez
  estadoCargando.hidden = estadoCarga !== 'cargando';
  estadoErrorCarga.hidden = estadoCarga !== 'error';
  lista.setAttribute('aria-busy', String(estadoCarga === 'cargando'));

  if (estadoCarga !== 'listo') {
    mensajeVacio.hidden = true;
    return;
  }

  const visibles = obtenerTareasFiltradas();
  visibles.forEach((tarea) => {
    const elemento = tarea.id === idTareaEditando
      ? crearElementoEdicion(tarea)
      : crearElementoTarea(tarea);
    lista.appendChild(elemento);
  });

  mensajeVacio.textContent = visibles.length === 0 && tareas.length > 0 && hayFiltrosAdicionales()
    ? 'Ninguna tarea coincide con la búsqueda o el filtro de prioridad.'
    : MENSAJES_VACIO[filtroActual];
  mensajeVacio.hidden = visibles.length > 0;

  if (enfocarEdicion) {
    /** @type {HTMLInputElement | null} */
    const input = lista.querySelector('.tarea-input-edicion');
    input?.focus();
    input?.select();
    enfocarEdicion = false;
  }

  idTareaNueva = null;   // la animación solo se aplica una vez
}

/**
 * Actualiza los contadores y activa o desactiva el botón "Borrar completadas".
 * Mientras se cargan las tareas, o si la carga ha fallado, muestra "–".
 * @returns {void}
 */
function actualizarEstadisticas() {
  const total = tareas.length;
  const completadas = contarCompletadas();
  // Sin datos del servidor no sabemos cuántas hay: "0" sería engañoso
  const sinDatos = estadoCarga !== 'listo';

  statTotal.textContent = sinDatos ? '–' : String(total);
  statPendientes.textContent = sinDatos ? '–' : String(total - completadas);
  statCompletadas.textContent = sinDatos ? '–' : String(completadas);
  botonBorrarCompletadas.disabled = completadas === 0 || estadoCarga !== 'listo' || borrandoCompletadas;
  botonBorrarCompletadas.textContent = borrandoCompletadas ? 'Borrando…' : 'Borrar completadas';
}

/**
 * Activa o desactiva el botón "Añadir" según el estado de la red.
 * No se puede añadir mientras se cargan las tareas, si la carga ha fallado
 * o mientras ya se está creando otra tarea.
 * @returns {void}
 */
function actualizarFormulario() {
  botonAnadir.disabled = estadoCarga !== 'listo' || creandoTarea;
  botonAnadir.textContent = creandoTarea ? 'Añadiendo…' : 'Añadir';
}

/**
 * Marca como pulsados (aria-pressed) los botones de los filtros activos y
 * actualiza el número de pendientes de cada prioridad.
 * @returns {void}
 */
function actualizarBotonesFiltro() {
  for (const [nombre, boton] of Object.entries(botonesFiltro)) {
    boton.setAttribute('aria-pressed', String(nombre === filtroActual));
  }

  for (const [nombre, boton] of Object.entries(botonesFiltroPrioridad)) {
    boton.setAttribute('aria-pressed', String(nombre === filtroPrioridad));
  }

  const pendientes = contarPorPrioridad(tareas);
  for (const contador of contadoresPrioridad) {
    const prioridad = contador.dataset.prioridad;
    if (esPrioridad(prioridad)) {
      contador.textContent = estadoCarga === 'listo' ? `(${pendientes[prioridad]})` : '';
    }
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
  actualizarFormulario();
}


// ===== ACCIONES =====

/**
 * Crea una tarea en el servidor y, cuando el servidor la confirma, la añade
 * al principio de la lista. Si falla, el texto escrito no se pierde.
 * @param {string} texto - Texto ya validado.
 * @param {Prioridad} prioridad - Prioridad de la tarea.
 * @returns {Promise<void>}
 */
async function anadirTarea(texto, prioridad) {
  creandoTarea = true;
  actualizarFormulario();

  try {
    const nueva = await apiTareas.crear({ texto, prioridad });
    tareas.unshift(nueva);
    idTareaNueva = nueva.id;
    ocultarAvisoError();
    formulario.reset();   // vacía la caja y vuelve a poner la prioridad "Media"
    actualizarPantalla();
    anunciar(`Tarea añadida: ${nueva.texto}, prioridad ${PRIORIDADES[nueva.prioridad].texto.toLowerCase()}`);
  } catch (error) {
    // 400: el servidor rechaza los datos → el error va junto al campo de texto
    if (error instanceof ErrorApi && error.estado === 400) {
      mostrarErrorTarea(error.message);
    } else {
      mostrarErrorAccion(error);
    }
  } finally {
    creandoTarea = false;
    actualizarFormulario();
    inputTarea.focus();
  }
}

/**
 * Cambia una tarea entre pendiente y completada en el servidor.
 * @param {string} id - Identificador de la tarea.
 * @returns {Promise<void>}
 */
async function alternarTarea(id) {
  const tarea = buscarTarea(id);
  if (!tarea || idsOcupados.has(id)) return;

  marcarTareaOcupada(id, true);
  try {
    const actualizada = await apiTareas.actualizar(id, { completada: !tarea.completada });
    reemplazarTarea(actualizada);
    ocultarAvisoError();
    anunciar(`${actualizada.texto}: ${actualizada.completada ? 'completada' : 'pendiente'}`);
  } catch (error) {
    mostrarErrorAccion(error);
  } finally {
    idsOcupados.delete(id);
    // Si ha fallado, al repintar la casilla vuelve a su estado real
    actualizarPantalla();
  }

  /** @type {HTMLInputElement | null} */
  const check = lista.querySelector(`[data-id="${id}"] .tarea-check`);
  check?.focus();
}

/**
 * Elimina una tarea en el servidor y, si va bien, la quita de la lista.
 * @param {string} id - Identificador de la tarea.
 * @returns {Promise<void>}
 */
async function eliminarTarea(id) {
  const tarea = buscarTarea(id);
  if (!tarea || idsOcupados.has(id)) return;

  marcarTareaOcupada(id, true);
  let eliminada = false;
  try {
    await apiTareas.eliminar(id);
    tareas = tareas.filter((t) => t.id !== id);
    eliminada = true;
    ocultarAvisoError();
    anunciar(`Tarea eliminada: ${tarea.texto}`);
  } catch (error) {
    mostrarErrorAccion(error);
  } finally {
    idsOcupados.delete(id);
    actualizarPantalla();
  }

  if (eliminada) {
    inputTarea.focus();
  } else {
    /** @type {HTMLButtonElement | null} */
    const boton = lista.querySelector(`[data-id="${id}"] .tarea-eliminar`);
    boton?.focus();
  }
}

/**
 * Elimina todas las tareas completadas, después de pedir confirmación.
 * @returns {Promise<void>}
 */
async function borrarCompletadas() {
  const cantidad = contarCompletadas();
  if (cantidad === 0 || borrandoCompletadas) return;

  const mensaje = `¿Seguro que quieres borrar ${pluralizar(
    cantidad,
    'la tarea completada',
    `las ${cantidad} tareas completadas`
  )}?`;
  if (!confirm(mensaje)) return;

  borrandoCompletadas = true;
  actualizarEstadisticas();
  try {
    const eliminadas = await apiTareas.eliminarCompletadas();
    tareas = tareas.filter((tarea) => !tarea.completada);
    ocultarAvisoError();
    anunciar(
      pluralizar(
        eliminadas,
        'Se ha borrado 1 tarea completada',
        `Se han borrado ${eliminadas} tareas completadas`
      )
    );
  } catch (error) {
    mostrarErrorAccion(error);
  } finally {
    borrandoCompletadas = false;
    actualizarPantalla();
  }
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


/**
 * Cambia el filtro de prioridad y anuncia cuántas tareas se muestran.
 * Ignora los valores desconocidos.
 * @param {string} nombre - `'todas'`, `'alta'`, `'media'` o `'baja'`.
 * @returns {void}
 */
function cambiarFiltroPrioridad(nombre) {
  if (!esFiltroPrioridad(nombre)) return;

  filtroPrioridad = nombre;
  actualizarPantalla();
  const cantidad = obtenerTareasFiltradas().length;
  const descripcion = nombre === 'todas' ? 'todas las prioridades' : `prioridad ${nombre}`;
  anunciar(`Mostrando ${descripcion}: ${cantidad} ${pluralizar(cantidad, 'tarea', 'tareas')}`);
}

/**
 * Filtra la lista mientras el usuario escribe en el buscador. El aviso para
 * lectores de pantalla se retrasa para no repetirlo en cada tecla.
 * @param {string} texto - Texto escrito en el buscador.
 * @returns {void}
 */
function buscarTareas(texto) {
  textoBusqueda = normalizarParaBusqueda(texto);
  renderizarTareas();

  clearTimeout(temporizadorBusqueda);
  temporizadorBusqueda = setTimeout(() => {
    if (textoBusqueda === '') {
      anunciar('Búsqueda borrada');
      return;
    }
    const cantidad = obtenerTareasFiltradas().length;
    anunciar(`${cantidad} ${pluralizar(cantidad, 'tarea encontrada', 'tareas encontradas')}`);
  }, 600);
}

/**
 * Pone una tarea en modo edición y lleva el foco al campo de texto.
 * @param {string} id - Identificador de la tarea.
 * @returns {void}
 */
function empezarEdicion(id) {
  const tarea = buscarTarea(id);
  if (!tarea) return;

  idTareaEditando = id;
  textoEdicion = tarea.texto;
  enfocarEdicion = true;
  renderizarTareas();
}

/**
 * Devuelve el foco al botón "Editar" de una tarea, si está en pantalla.
 * @param {string} id - Identificador de la tarea.
 * @returns {void}
 */
function enfocarBotonEditar(id) {
  /** @type {HTMLButtonElement | null} */
  const boton = lista.querySelector(`[data-id="${id}"] .tarea-editar`);
  boton?.focus();
}

/**
 * Sale del modo edición sin guardar cambios.
 * @returns {void}
 */
function cancelarEdicion() {
  const id = idTareaEditando;
  if (id === null) return;

  idTareaEditando = null;
  renderizarTareas();
  enfocarBotonEditar(id);
  anunciar('Edición cancelada');
}

/**
 * Muestra un error junto al campo de edición de una tarea.
 * @param {string} id - Identificador de la tarea.
 * @param {string} mensaje - Error que verá el usuario.
 * @returns {void}
 */
function mostrarErrorEdicion(id, mensaje) {
  const elemento = lista.querySelector(`[data-id="${id}"]`);
  const error = /** @type {HTMLElement | null} */ (elemento?.querySelector('.tarea-error-edicion') ?? null);
  const input = /** @type {HTMLInputElement | null} */ (elemento?.querySelector('.tarea-input-edicion') ?? null);
  if (error && input) {
    error.textContent = mensaje;
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }
  anunciar(mensaje);
}

/**
 * Valida el nuevo texto y, si es correcto, lo guarda en el servidor. Si no lo
 * es (o el servidor lo rechaza), muestra el error junto al campo de edición
 * sin salir del modo edición.
 * @param {string} id - Identificador de la tarea.
 * @param {string} texto - Texto escrito por el usuario.
 * @returns {Promise<void>}
 */
async function guardarEdicion(id, texto) {
  const tarea = buscarTarea(id);
  if (!tarea || idsOcupados.has(id)) return;

  const resultado = validarTextoTarea(texto);
  if (!resultado.valido) {
    mostrarErrorEdicion(id, /** @type {string} */ (resultado.error));
    return;
  }

  if (resultado.valor === tarea.texto) {
    idTareaEditando = null;
    renderizarTareas();
    enfocarBotonEditar(id);
    anunciar('Sin cambios');
    return;
  }

  marcarTareaOcupada(id, true);
  try {
    const actualizada = await apiTareas.actualizar(id, { texto: resultado.valor });
    reemplazarTarea(actualizada);
    idTareaEditando = null;
    ocultarAvisoError();
    idsOcupados.delete(id);
    actualizarPantalla();
    enfocarBotonEditar(id);
    anunciar(`Tarea editada: ${actualizada.texto}`);
  } catch (error) {
    marcarTareaOcupada(id, false);
    if (error instanceof ErrorApi && error.estado === 400) {
      mostrarErrorEdicion(id, error.message);
    } else {
      mostrarErrorAccion(error);
    }
  }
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

  if (estadoCarga !== 'listo' || creandoTarea) return;

  limpiarErrorTarea();
  anadirTarea(resultado.valor, normalizarPrioridad(selectPrioridad.value));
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
  const elemento = /** @type {HTMLElement | null} */ (objetivo.closest('.tarea'));
  if (!elemento) return;
  const id = /** @type {string} */ (elemento.dataset.id);

  if (objetivo.closest('.tarea-eliminar')) {
    eliminarTarea(id);
  } else if (objetivo.closest('.tarea-editar')) {
    empezarEdicion(id);
  } else if (objetivo.closest('.tarea-cancelar-edicion')) {
    cancelarEdicion();
  }
});

// Guardar la edición (botón "Guardar" o tecla Enter)
lista.addEventListener('submit', (evento) => {
  const formEdicion = /** @type {HTMLFormElement} */ (evento.target);
  if (!formEdicion.matches('.tarea-form-edicion')) return;

  evento.preventDefault();
  const elemento = /** @type {HTMLElement} */ (formEdicion.closest('.tarea'));
  const input = /** @type {HTMLInputElement} */ (formEdicion.querySelector('.tarea-input-edicion'));
  guardarEdicion(/** @type {string} */ (elemento.dataset.id), input.value);
});

// Recordar lo que se escribe al editar y quitar el error al volver a escribir
lista.addEventListener('input', (evento) => {
  const objetivo = /** @type {HTMLInputElement} */ (evento.target);
  if (!objetivo.matches('.tarea-input-edicion')) return;

  textoEdicion = objetivo.value;
  objetivo.removeAttribute('aria-invalid');
  const error = objetivo.form?.querySelector('.tarea-error-edicion');
  if (error instanceof HTMLElement) error.hidden = true;
});

// Escape cancela la edición
lista.addEventListener('keydown', (evento) => {
  const objetivo = /** @type {HTMLElement} */ (evento.target);
  if (evento.key === 'Escape' && objetivo.matches('.tarea-input-edicion')) {
    evento.preventDefault();
    cancelarEdicion();
  }
});

for (const [nombre, boton] of Object.entries(botonesFiltro)) {
  boton.addEventListener('click', () => cambiarFiltro(nombre));
}

for (const [nombre, boton] of Object.entries(botonesFiltroPrioridad)) {
  boton.addEventListener('click', () => cambiarFiltroPrioridad(nombre));
}

buscador.addEventListener('input', () => buscarTareas(buscador.value));

botonBorrarCompletadas.addEventListener('click', borrarCompletadas);

botonReintentar.addEventListener('click', cargarTareas);

avisoErrorCerrar.addEventListener('click', () => {
  ocultarAvisoError();
  inputTarea.focus();
});


// ===== ARRANQUE =====
// Pide las tareas al servidor (muestra "Cargando tareas…" mientras tanto)
cargarTareas();
