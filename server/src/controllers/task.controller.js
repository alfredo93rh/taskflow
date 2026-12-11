/**
 * @file Capa de controladores de las tareas.
 *
 * Cada controlador hace siempre lo mismo, y nada más:
 *   1. Extrae los datos de la petición (req.params, req.body, req.query).
 *   2. Los valida; si no son correctos, responde 400 y termina.
 *   3. Llama al servicio con los datos limpios.
 *   4. Responde con el código HTTP exacto y el JSON.
 *
 * Si el servicio lanza un error (por ejemplo NOT_FOUND), el controlador no lo
 * captura: Express 5 lo pasa automáticamente al middleware global de errores,
 * que decide el código HTTP (404, 500...).
 */

const taskService = require('../services/task.service');
const { validarCreacion, validarActualizacion } = require('../validators/task.validator');

/**
 * GET /api/v1/tasks → 200 con la lista de tareas.
 * @type {import('express').RequestHandler}
 */
const listarTareas = (req, res) => {
  res.status(200).json(taskService.obtenerTodas());
};

/**
 * GET /api/v1/tasks/:id → 200 con la tarea (404 si no existe).
 * @type {import('express').RequestHandler}
 */
const obtenerTarea = (req, res) => {
  res.status(200).json(taskService.obtenerPorId(req.params.id));
};

/**
 * POST /api/v1/tasks → 201 con la tarea creada (400 si los datos no valen).
 * @type {import('express').RequestHandler}
 */
const crearTarea = (req, res) => {
  const { error, datos } = validarCreacion(req.body);
  if (error !== null) {
    return res.status(400).json({ error });
  }
  const nueva = taskService.crearTarea(datos);
  res.status(201).json(nueva);
};

/**
 * PATCH /api/v1/tasks/:id → 200 con la tarea actualizada
 * (400 si los datos no valen, 404 si no existe).
 * @type {import('express').RequestHandler}
 */
const actualizarTarea = (req, res) => {
  const { error, datos } = validarActualizacion(req.body);
  if (error !== null) {
    return res.status(400).json({ error });
  }
  const actualizada = taskService.actualizarTarea(req.params.id, datos);
  res.status(200).json(actualizada);
};

/**
 * DELETE /api/v1/tasks/:id → 204 sin cuerpo (404 si no existe).
 * @type {import('express').RequestHandler}
 */
const eliminarTarea = (req, res) => {
  taskService.eliminarTarea(req.params.id);
  res.status(204).end();
};

/**
 * DELETE /api/v1/tasks?completada=true → 200 con cuántas se han borrado.
 * Se exige el parámetro de forma explícita para que un DELETE /tasks
 * "a secas" no pueda borrar nada por error.
 * @type {import('express').RequestHandler}
 */
const eliminarCompletadas = (req, res) => {
  if (req.query.completada !== 'true') {
    return res.status(400).json({
      error: 'Para borrar en bloque indica qué tareas: DELETE /api/v1/tasks?completada=true',
    });
  }
  const eliminadas = taskService.eliminarCompletadas();
  res.status(200).json({ eliminadas });
};

module.exports = {
  listarTareas,
  obtenerTarea,
  crearTarea,
  actualizarTarea,
  eliminarTarea,
  eliminarCompletadas,
};
