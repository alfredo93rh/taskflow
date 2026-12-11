/**
 * @file Middleware de auditoría: registra cada petición HTTP en la consola.
 *
 * Es un ejemplo de lógica transversal (cross-cutting concern): afecta a todas
 * las rutas, pero no pertenece a ninguna. Por eso va en un middleware global y
 * no repetido dentro de cada controlador.
 *
 * Ejemplo de salida:
 *   [POST] /api/v1/tasks - Estado: 201 (1.84ms)
 */

/**
 * @type {import('express').RequestHandler}
 */
const logger = (req, res, next) => {
  const inicio = performance.now();

  // 'finish' es un evento del stream de respuesta nativo de Node: se emite
  // cuando la respuesta ya se ha enviado, así que ya conocemos el estado final.
  res.on('finish', () => {
    const duracion = performance.now() - inicio;
    console.log(`[${req.method}] ${req.originalUrl} - Estado: ${res.statusCode} (${duracion.toFixed(2)}ms)`);
  });

  next(); // Obligatorio: si no se llama, la petición se queda colgada
};

module.exports = logger;
