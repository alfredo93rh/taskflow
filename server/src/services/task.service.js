/**
 * @file Capa de servicios de las tareas: la lógica de negocio pura.
 *
 * Este módulo no sabe nada de Express ni de HTTP: no usa req, res ni códigos
 * de estado. Recibe datos ya validados, trabaja con ellos y devuelve
 * resultados o lanza errores estándar de JavaScript. Por eso se puede probar
 * con tests unitarios sin arrancar ningún servidor.
 *
 * Persistencia simulada: las tareas viven en un array en memoria, así que se
 * pierden al reiniciar el servidor. Más adelante se sustituirá por una base
 * de datos sin tocar los controladores ni las rutas.
 */

const { randomUUID } = require('node:crypto');

/**
 * Nivel de prioridad de una tarea.
 * @typedef {'alta' | 'media' | 'baja'} Prioridad
 */

/**
 * Tarea tal como la guarda el servidor. Mismo modelo que el frontend.
 * @typedef {Object} Tarea
 * @property {string} id - Identificador único (UUID).
 * @property {string} texto - Descripción de la tarea.
 * @property {boolean} completada - `true` si la tarea está hecha.
 * @property {Prioridad} prioridad - Prioridad de la tarea.
 * @property {string} fechaCreacion - Fecha de creación en formato ISO.
 */

/**
 * Cambios que se pueden aplicar a una tarea existente.
 * @typedef {Object} CambiosTarea
 * @property {string} [texto]
 * @property {boolean} [completada]
 * @property {Prioridad} [prioridad]
 */

/** @type {Tarea[]} */
let tasks = [];

/**
 * Devuelve una copia de la tarea, para que quien la reciba no pueda
 * modificar el array interno por accidente.
 * @param {Tarea} tarea
 * @returns {Tarea}
 */
function copiar(tarea) {
  return { ...tarea };
}

/**
 * Busca una tarea por id o lanza NOT_FOUND si no existe.
 * @param {string} id
 * @returns {Tarea} La tarea original (no una copia), para uso interno.
 */
function buscarOFallar(id) {
  const tarea = tasks.find((t) => t.id === id);
  if (!tarea) {
    throw new Error('NOT_FOUND');
  }
  return tarea;
}

/**
 * Devuelve todas las tareas, de la más reciente a la más antigua.
 * @returns {Tarea[]}
 */
function obtenerTodas() {
  return tasks.map(copiar);
}

/**
 * Devuelve una tarea por su id.
 * @param {string} id
 * @returns {Tarea}
 * @throws {Error} NOT_FOUND si no existe.
 */
function obtenerPorId(id) {
  return copiar(buscarOFallar(id));
}

/**
 * Crea una tarea nueva, pendiente y con la fecha actual.
 * @param {{ texto: string, prioridad: Prioridad }} data - Datos ya validados.
 * @returns {Tarea} La tarea creada.
 */
function crearTarea(data) {
  /** @type {Tarea} */
  const nueva = {
    id: randomUUID(),
    texto: data.texto,
    completada: false,
    prioridad: data.prioridad,
    fechaCreacion: new Date().toISOString(),
  };
  tasks.unshift(nueva); // Las nuevas van primero, como en el frontend
  return copiar(nueva);
}

/**
 * Aplica cambios parciales a una tarea (semántica PATCH): solo se modifican
 * los campos que vienen en `cambios`; el resto se queda como estaba.
 * @param {string} id
 * @param {CambiosTarea} cambios - Cambios ya validados.
 * @returns {Tarea} La tarea actualizada.
 * @throws {Error} NOT_FOUND si no existe.
 */
function actualizarTarea(id, cambios) {
  const tarea = buscarOFallar(id);
  if (cambios.texto !== undefined) tarea.texto = cambios.texto;
  if (cambios.completada !== undefined) tarea.completada = cambios.completada;
  if (cambios.prioridad !== undefined) tarea.prioridad = cambios.prioridad;
  return copiar(tarea);
}

/**
 * Elimina una tarea por su id.
 * @param {string} id
 * @returns {void}
 * @throws {Error} NOT_FOUND si no existe.
 */
function eliminarTarea(id) {
  buscarOFallar(id);
  tasks = tasks.filter((t) => t.id !== id);
}

/**
 * Elimina todas las tareas completadas.
 * @returns {number} Cuántas tareas se han eliminado.
 */
function eliminarCompletadas() {
  const antes = tasks.length;
  tasks = tasks.filter((t) => !t.completada);
  return antes - tasks.length;
}

module.exports = {
  obtenerTodas,
  obtenerPorId,
  crearTarea,
  actualizarTarea,
  eliminarTarea,
  eliminarCompletadas,
};
