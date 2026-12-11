/**
 * @file Módulo de configuración del servidor (12-Factor App, factor III).
 *
 * Carga las variables de entorno desde server/.env y comprueba que existen
 * las imprescindibles antes de arrancar. Si falta alguna, lanza un error y
 * el servidor se niega a arrancar.
 *
 * El resto de la aplicación nunca lee process.env directamente: importa el
 * objeto `config` que exporta este módulo.
 */

const path = require('node:path');
const dotenv = require('dotenv');

// Ruta absoluta a server/.env, para que funcione aunque el proceso se lance
// desde otra carpeta (por ejemplo, desde la raíz del repositorio).
dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

if (!process.env.PORT) {
  throw new Error('El puerto no está definido');
}

const PORT = Number(process.env.PORT);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`El puerto "${process.env.PORT}" no es válido: debe ser un número entero entre 1 y 65535`);
}

/**
 * Configuración validada del servidor. Está congelada para que ningún
 * módulo pueda modificarla en tiempo de ejecución.
 * @type {Readonly<{ port: number }>}
 */
const config = Object.freeze({
  port: PORT,
});

module.exports = config;
