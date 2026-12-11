/**
 * @file Punto de entrada del servidor de TaskFlow.
 *
 * La configuración se carga lo primero: si falta una variable de entorno
 * obligatoria, env.js lanza un error y el servidor no llega a arrancar.
 */

const config = require('./config/env');
const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares globales
app.use(cors()); // Cabeceras CORS: permite que el frontend (otro origen) consuma la API
app.use(express.json()); // Parsea los cuerpos JSON y los deja en req.body

// Comprobación rápida de que el servidor está vivo
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ estado: 'ok' });
});

app.listen(config.port, () => {
  console.log(`Servidor de TaskFlow escuchando en http://localhost:${config.port}`);
});
