/**
 * @file Middlewares del final de la cadena: ruta no encontrada y manejo
 * global de errores. Se registran los últimos en index.js.
 */

/**
 * Errores que se conocen y se pueden contar al cliente tal cual.
 * Cada clave es el mensaje que lanza el servicio (throw new Error('...')).
 * @type {Record<string, { estado: number, mensaje: string }>}
 */
const ERRORES_CONOCIDOS = {
  NOT_FOUND: { estado: 404, mensaje: 'La tarea no existe.' },
};

/**
 * Se ejecuta cuando ninguna ruta ha atendido la petición
 * (por ejemplo, GET /api/v1/tareas, con la URL mal escrita).
 * Sin él, Express respondería con una página HTML en lugar de JSON.
 * @type {import('express').RequestHandler}
 */
const rutaNoEncontrada = (req, res) => {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.originalUrl}` });
};

/**
 * Manejador global de errores. Express lo reconoce como tal porque recibe
 * CUATRO parámetros (err, req, res, next): cuando cualquier middleware o
 * controlador lanza un error, Express se salta el resto de la cadena y salta
 * directamente aquí.
 *
 * Traduce cada error a un código HTTP con significado:
 *   - Errores del cliente (4xx): se devuelve un mensaje claro.
 *   - Cualquier otro (500): se registra la traza completa en la consola del
 *     servidor, pero al cliente solo le llega un mensaje genérico, sin
 *     detalles técnicos (rutas de archivos, nombres de funciones...).
 *
 * @type {import('express').ErrorRequestHandler}
 */
// eslint-disable-next-line no-unused-vars
const manejadorErrores = (err, req, res, next) => {
  // Si la respuesta ya había empezado a enviarse, no se puede cambiar:
  // se lo dejamos al manejador por defecto de Express, que corta la conexión.
  if (res.headersSent) {
    return next(err);
  }

  // Errores lanzados por nuestros servicios
  const conocido = ERRORES_CONOCIDOS[err.message];
  if (conocido) {
    return res.status(conocido.estado).json({ error: conocido.mensaje });
  }

  // Errores de express.json(): el cliente envió un JSON mal formado o enorme
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande.' });
  }

  // Cualquier otro error es un fallo nuestro (un bug): 500
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
};

module.exports = { rutaNoEncontrada, manejadorErrores };
