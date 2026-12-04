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


// ===== ELEMENTOS DE LA PÁGINA =====
// Buscamos una sola vez los elementos del HTML que vamos a usar.

const formulario = document.getElementById('form-tarea');
const inputTarea = document.getElementById('input-tarea');
const lista = document.getElementById('lista-tareas');
const mensajeVacio = document.getElementById('mensaje-vacio');
const plantilla = document.getElementById('plantilla-tarea');

const statTotal = document.getElementById('stat-total');
const statPendientes = document.getElementById('stat-pendientes');
const statCompletadas = document.getElementById('stat-completadas');

const botonesFiltro = {
  todas: document.getElementById('filtro-todas'),
  pendientes: document.getElementById('filtro-pendientes'),
  completadas: document.getElementById('filtro-completadas'),
};


// ===== ESTADO DE LA APLICACIÓN =====
// "Estado" = los datos que la app tiene en memoria en cada momento.

let tareas = cargarTareas();   // lista de todas las tareas
let filtroActual = 'todas';    // filtro seleccionado


// ===== PERSISTENCIA (LocalStorage) =====
// LocalStorage es un pequeño almacén del navegador que no se borra
// al cerrar la pestaña. Solo guarda texto, por eso usamos JSON.

function cargarTareas() {
  try {
    const datos = localStorage.getItem(CLAVE_STORAGE);
    return datos ? JSON.parse(datos) : [];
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
// Cada tarea es un objeto con estas propiedades.

function generarId() {
  // Identificador único: fecha actual + parte aleatoria
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function crearTarea(texto) {
  return {
    id: generarId(),
    texto: texto,
    completada: false,
    fechaCreacion: new Date().toISOString(),
  };
}


// ===== FILTROS =====

function obtenerTareasFiltradas() {
  if (filtroActual === 'pendientes') {
    return tareas.filter((tarea) => !tarea.completada);
  }
  if (filtroActual === 'completadas') {
    return tareas.filter((tarea) => tarea.completada);
  }
  return tareas;
}


// ===== PINTAR EN LA PÁGINA (renderizado) =====

// Crea el HTML de una tarea copiando la plantilla <template>
function crearElementoTarea(tarea) {
  const copia = plantilla.content.cloneNode(true);

  const elemento = copia.querySelector('.tarea');
  elemento.dataset.id = tarea.id;   // guarda el id en el HTML: data-id="..."

  copia.querySelector('.tarea-check').checked = tarea.completada;

  // textContent (y no innerHTML) para que el texto se muestre tal cual
  // y nadie pueda colar código HTML o JavaScript escribiendo una tarea.
  copia.querySelector('.tarea-texto').textContent = tarea.texto;

  copia
    .querySelector('.tarea-eliminar')
    .setAttribute('aria-label', `Eliminar la tarea "${tarea.texto}"`);

  return copia;
}

function renderizarTareas() {
  lista.innerHTML = '';   // vaciar la lista antes de volver a pintarla

  const visibles = obtenerTareasFiltradas();
  visibles.forEach((tarea) => {
    lista.appendChild(crearElementoTarea(tarea));
  });

  mensajeVacio.textContent = MENSAJES_VACIO[filtroActual];
  mensajeVacio.hidden = visibles.length > 0;   // ocultar si hay tareas
}

function actualizarEstadisticas() {
  const total = tareas.length;
  const completadas = tareas.filter((tarea) => tarea.completada).length;

  statTotal.textContent = total;
  statPendientes.textContent = total - completadas;
  statCompletadas.textContent = completadas;
}

function actualizarBotonesFiltro() {
  for (const [nombre, boton] of Object.entries(botonesFiltro)) {
    boton.setAttribute('aria-pressed', String(nombre === filtroActual));
  }
}

// Vuelve a dibujar todo lo que depende de los datos
function actualizarPantalla() {
  renderizarTareas();
  actualizarEstadisticas();
  actualizarBotonesFiltro();
}


// ===== ACCIONES =====
// Cada acción: 1) cambia los datos, 2) los guarda, 3) actualiza la pantalla.

function anadirTarea(texto) {
  tareas.unshift(crearTarea(texto));   // unshift = añadir al principio
  guardarTareas();
  actualizarPantalla();
}

function alternarTarea(id) {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea) return;

  tarea.completada = !tarea.completada;   // si era true pasa a false y viceversa
  guardarTareas();
  actualizarPantalla();

  // Devolver el foco a la casilla (para quien usa el teclado)
  lista.querySelector(`[data-id="${id}"] .tarea-check`)?.focus();
}

function eliminarTarea(id) {
  tareas = tareas.filter((t) => t.id !== id);   // quedarse con todas menos esa
  guardarTareas();
  actualizarPantalla();
  inputTarea.focus();
}

function cambiarFiltro(nombre) {
  filtroActual = nombre;
  actualizarPantalla();
}


// ===== EVENTOS =====
// Un "evento" es algo que hace el usuario: enviar, hacer clic, marcar...

// Enviar el formulario (botón Añadir o tecla Enter)
formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();   // evitar que la página se recargue

  const texto = inputTarea.value.trim();   // trim = quitar espacios sobrantes
  if (texto === '') {
    inputTarea.focus();
    return;
  }

  anadirTarea(texto);
  formulario.reset();   // vaciar la caja de texto
  inputTarea.focus();
});

// Marcar o desmarcar una casilla.
// Escuchamos en la lista entera (delegación de eventos) porque las tareas
// se crean y se borran constantemente.
lista.addEventListener('change', (evento) => {
  if (!evento.target.matches('.tarea-check')) return;

  const id = evento.target.closest('.tarea').dataset.id;
  alternarTarea(id);
});

// Pulsar "Eliminar"
lista.addEventListener('click', (evento) => {
  const boton = evento.target.closest('.tarea-eliminar');
  if (!boton) return;

  const id = boton.closest('.tarea').dataset.id;
  eliminarTarea(id);
});

// Botones de filtro
for (const [nombre, boton] of Object.entries(botonesFiltro)) {
  boton.addEventListener('click', () => cambiarFiltro(nombre));
}


// ===== ARRANQUE =====
// Al abrir la página, pintar las tareas guardadas.
actualizarPantalla();