/**
 * @file Capa de enrutamiento de las tareas.
 *
 * Solo conecta cada verbo HTTP + ruta con su controlador. No toma ninguna
 * decisión ni contiene lógica. Las rutas son relativas al prefijo donde se
 * monta el router en index.js (/api/v1/tasks).
 */

const { Router } = require('express');
const taskController = require('../controllers/task.controller');

const router = Router();

router.get('/', taskController.listarTareas);
router.post('/', taskController.crearTarea);
router.delete('/', taskController.eliminarCompletadas); // ?completada=true

router.get('/:id', taskController.obtenerTarea);
router.patch('/:id', taskController.actualizarTarea);
router.delete('/:id', taskController.eliminarTarea);

module.exports = router;
