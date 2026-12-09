// =====================================================
// TASKFLOW - Lógica de la aplicación
// =====================================================

// ===== CONFIGURACIÓN =====

// Nombre con el que se guardan las tareas en el navegador
const CLAVE_STORAGE = 'taskflow-tareas';

// Mensaje que se muestra cuando la lista está vacía, según el filtro
const MENSAJES_VACIO = {
  todas: 'No hay tareas. Añade una nueva tarea.',
  pendientes: 'No hay tareas pendientes. ¡Buen trabajo!',
  completadas: 'Todavía no has completado ninguna tarea.',
};

// Prioridades: texto visible, orden en la lista y colores (clases de Tailwind)
const PRIORIDADES = {
  alta: { texto: 'Alta', orden: 0, clases: 'bg-red-100 text-red-700' },
  media: { texto: 'Media', orden: 1, clases: 'bg-amber-100 text-amber-800' },
  baja: { texto: 'Baja', orden: 2, clases: 'bg-green-100 text-green-800' },
};


// ===== ELEMENTOS DE LA PÁGINA =====

const formulario = document.getElementById('form-tarea');
const inputTarea = document.getElementById('input-tarea');
const selectPrioridad = document.getElementById('select-prioridad');
const lista = document.getElementById('lista-tareas');
const mensajeVacio = document.getElementById('mensaje-vacio');
const plantilla = document.getElementById('plantilla-tarea');
const anuncio = document.getElementById('anuncio');

const statTotal = document.getElementById('stat-total');
const statPendientes = document.getElementById('stat-pendientes');
const statCompletadas = document.getElementById('stat-completadas');

const botonesFiltro = {
  todas: document.getElementById('filtro-todas'),
  pendientes: document.getElementById('filtro-pendientes'),
  completadas: document.getElementById('filtro-completadas'),
};
const botonBorrarCompletadas = document.getElementById('borrar-completadas');


// ===== ESTADO DE LA APLICACIÓN =====

let tareas = cargarTareas();   // lista de todas las tareas
let filtroActual = 'todas';    // filtro seleccionado
let idTareaNueva = null;       // la última tarea añadida (para animarla)


// ===== PERSISTENCIA (LocalStorage) =====

/**
 * Lee las tareas guardadas en el navegador.
 * Las que no tienen una prioridad válida pasan a "media".
 * Si los datos no se pueden leer, devuelve una lista vacía.
 * @returns {Array<{
 *   id: string,
 *   texto: string,
 *   completada: boolean,
 *   prioridad: 'alta' | 'media' | 'baja',
 *   fechaCreacion: string
 * }>} Lista de tareas listas para usar.
 */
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


// ===== MODELO DE DATOS =====

function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function crearTarea(texto, prioridad) {
  return {
    id: generarId(),
    texto: texto,
    completada: false,
    prioridad: prioridad,
    fechaCreacion: new Date().toISOString(),
  };
}


// ===== ACCESIBILIDAD =====

// Escribe un mensaje en la zona invisible para que el lector de pantalla lo lea
function anunciar(mensaje) {
  anuncio.textContent = '';
  setTimeout(() => {
    anuncio.textContent = mensaje;
  }, 50);
}


// ===== FILTROS Y ORDEN =====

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


// ===== PINTAR EN LA PÁGINA (renderizado) =====

function crearElementoTarea(tarea) {
  const copia = plantilla.content.cloneNode(true);

  const elemento = copia.querySelector('.tarea');
  elemento.dataset.id = tarea.id;

  // Animar solo la tarea recién añadida (y solo si el usuario no ha pedido
  // reducir animaciones en su sistema: eso lo hace el prefijo motion-safe)
  if (tarea.id === idTareaNueva) {
    elemento.classList.add('motion-safe:animate-aparecer');
  }

  copia.querySelector('.tarea-check').checked = tarea.completada;

  // textContent para que el texto se muestre tal cual (protección contra XSS)
  copia.querySelector('.tarea-texto').textContent = tarea.texto;

  const datosPrioridad = PRIORIDADES[tarea.prioridad];
  const etiquetaPrioridad = copia.querySelector('.tarea-prioridad');
  etiquetaPrioridad.textContent = datosPrioridad.texto;
  etiquetaPrioridad.classList.add(...datosPrioridad.clases.split(' '));
  etiquetaPrioridad.setAttribute('aria-label', `Prioridad ${datosPrioridad.texto.toLowerCase()}`);

  copia
    .querySelector('.tarea-eliminar')
    .setAttribute('aria-label', `Eliminar la tarea "${tarea.texto}"`);

  return copia;
}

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

function actualizarEstadisticas() {
  let completadas = 0;

  for (const tarea of tareas) {
    if (tarea.completada) completadas++;
  }

  const total = tareas.length;
  statTotal.textContent = total;
  statPendientes.textContent = total - completadas;
  statCompletadas.textContent = completadas;
  botonBorrarCompletadas.disabled = completadas === 0;
}

function actualizarBotonesFiltro() {
  for (const [nombre, boton] of Object.entries(botonesFiltro)) {
    boton.setAttribute('aria-pressed', String(nombre === filtroActual));
  }
}

function actualizarPantalla() {
  renderizarTareas();
  actualizarEstadisticas();
  actualizarBotonesFiltro();
}


// ===== ACCIONES =====

function anadirTarea(texto, prioridad) {
  const nueva = crearTarea(texto, prioridad);
  tareas.unshift(nueva);
  idTareaNueva = nueva.id;
  guardarTareas();
  actualizarPantalla();
  anunciar(`Tarea añadida: ${texto}, prioridad ${PRIORIDADES[prioridad].texto.toLowerCase()}`);
}

function alternarTarea(id) {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea) return;

  tarea.completada = !tarea.completada;
  guardarTareas();
  actualizarPantalla();
  anunciar(`${tarea.texto}: ${tarea.completada ? 'completada' : 'pendiente'}`);

  lista.querySelector(`[data-id="${id}"] .tarea-check`)?.focus();
}

function eliminarTarea(id) {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea) return;

  tareas = tareas.filter((t) => t.id !== id);
  guardarTareas();
  actualizarPantalla();
  anunciar(`Tarea eliminada: ${tarea.texto}`);
  inputTarea.focus();
}

function borrarCompletadas() {
  const cantidad = tareas.filter((tarea) => tarea.completada).length;
  if (cantidad === 0) return;

  const mensaje = cantidad === 1
    ? '¿Seguro que quieres borrar la tarea completada?'
    : `¿Seguro que quieres borrar las ${cantidad} tareas completadas?`;
  if (!confirm(mensaje)) return;

  tareas = tareas.filter((tarea) => !tarea.completada);
  guardarTareas();
  actualizarPantalla();
  anunciar(
    cantidad === 1
      ? 'Se ha borrado 1 tarea completada'
      : `Se han borrado ${cantidad} tareas completadas`
  );
}

function cambiarFiltro(nombre) {
  filtroActual = nombre;
  actualizarPantalla();
  const cantidad = obtenerTareasFiltradas().length;
  anunciar(`Mostrando ${nombre}: ${cantidad} ${cantidad === 1 ? 'tarea' : 'tareas'}`);
}


// ===== EVENTOS =====

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const texto = inputTarea.value.trim();
  if (texto === '') {
    inputTarea.focus();
    return;
  }

  anadirTarea(texto, selectPrioridad.value);
  formulario.reset();   // vacía la caja y vuelve a poner la prioridad "Media"
  inputTarea.focus();
});

lista.addEventListener('change', (evento) => {
  if (!evento.target.matches('.tarea-check')) return;

  const id = evento.target.closest('.tarea').dataset.id;
  alternarTarea(id);
});

lista.addEventListener('click', (evento) => {
  const boton = evento.target.closest('.tarea-eliminar');
  if (!boton) return;

  const id = boton.closest('.tarea').dataset.id;
  eliminarTarea(id);
});

for (const [nombre, boton] of Object.entries(botonesFiltro)) {
  boton.addEventListener('click', () => cambiarFiltro(nombre));
}

botonBorrarCompletadas.addEventListener('click', borrarCompletadas);


// ===== ARRANQUE =====
actualizarPantalla();


// Cuenta las tareas pendientes de cada prioridad
function contarPorPrioridad(tareas) {
  const recuento = { alta: 0, media: 0, baja: 0 };

  for (const tarea of tareas) {
    if (!tarea.completada && recuento[tarea.prioridad] !== undefined) {
      recuento[tarea.prioridad]++;
    }
  }

  return recuento;
}