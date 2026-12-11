/**
 * @file Punto de entrada del servidor de TaskFlow.
 *
 * La configuración se carga lo primero: si falta una variable de entorno
 * obligatoria, env.js lanza un error y el servidor no llega a arrancar.
 *
 * El orden en que se registran los middlewares importa: cada petición los
 * recorre de arriba abajo, como una cadena (chain of responsibility).
 */

const config = require('./config/env');
const express = require('express');
const cors = require('cors');
const logger = require('./middlewares/logger.middleware');
const { rutaNoEncontrada, manejadorErrores } = require('./middlewares/error.middleware');
const taskRoutes = require('./routes/task.routes');

const app = express();

// 1. Middlewares globales: se ejecutan en todas las peticiones
app.use(logger); // Auditoría: registra método, URL, estado y duración
app.use(cors()); // Cabeceras CORS: permite que el frontend (otro origen) consuma la API
app.use(express.json()); // Parsea los cuerpos JSON y los deja en req.body

// 2. Rutas
// Comprobación rápida de que el servidor está vivo
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ estado: 'ok' });
});

// Rutas de la API, montadas bajo un prefijo versionado
app.use('/api/v1/tasks', taskRoutes);

// 3. Final de la cadena: siempre los últimos
app.use(rutaNoEncontrada); // Ninguna ruta ha atendido la petición → 404
app.use(manejadorErrores); // Manejador global de errores (4 parámetros)

app.listen(config.port, () => {
  console.log(`Servidor de TaskFlow escuchando en http://localhost:${config.port}`);
});
