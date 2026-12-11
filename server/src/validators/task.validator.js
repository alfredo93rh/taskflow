/**
 * @file Validación de los datos que llegan por la red (frontera de red).
 *
 * Nunca hay que confiar en lo que envía el cliente: cualquiera puede mandar
 * una petición con Postman o curl saltándose el formulario del frontend.
 * Estas funciones comprueban tipos y contenido y devuelven, o bien un mensaje
 * de error, o bien los datos limpios que puede usar el servicio.
 *
 * Son funciones puras (no usan req ni res): el controlador las llama y decide
 * la respuesta HTTP. Las reglas son las mismas que valida el frontend.
 */

/** Longitud máxima del texto de una tarea (igual que en el frontend). */
const LONGITUD_MAXIMA = 100;

/** Prioridades permitidas. */
const PRIORIDADES = ['alta', 'media', 'baja'];

/** Prioridad que se asigna si al crear no se indica ninguna. */
const PRIORIDAD_POR_DEFECTO = 'media';

/** Campos que acepta cada operación. Cualquier otro se rechaza. */
const CAMPOS_CREAR = ['texto', 'prioridad'];
const CAMPOS_ACTUALIZAR = ['texto', 'completada', 'prioridad'];

/**
 * Resultado de una validación: `error` es null si todo es correcto.
 * @template T
 * @typedef {{ error: string, datos: null } | { error: null, datos: T }} Resultado
 */

/**
 * @param {string} mensaje
 * @returns {{ error: string, datos: null }}
 */
function fallo(mensaje) {
  return { error: mensaje, datos: null };
}

/**
 * Comprueba que el cuerpo es un objeto JSON (no un array, ni null, ni texto).
 * @param {unknown} body
 * @returns {body is Record<string, unknown>}
 */
function esObjeto(body) {
  return typeof body === 'object' && body !== null && !Array.isArray(body);
}

/**
 * Devuelve el primer campo que no está en la lista de permitidos, o null.
 * @param {Record<string, unknown>} body
 * @param {string[]} permitidos
 * @returns {string | null}
 */
function campoNoPermitido(body, permitidos) {
  return Object.keys(body).find((campo) => !permitidos.includes(campo)) ?? null;
}

/**
 * Valida y normaliza el texto: quita espacios del principio y del final,
 * reduce los espacios repetidos a uno y comprueba la longitud.
 * @param {unknown} texto
 * @returns {Resultado<string>}
 */
function validarTexto(texto) {
  if (typeof texto !== 'string') {
    return fallo('El campo "texto" es obligatorio y debe ser una cadena de texto.');
  }
  const valor = texto.trim().replace(/\s+/g, ' ');
  if (valor === '') {
    return fallo('El campo "texto" no puede estar vacío.');
  }
  // Array.from cuenta bien los emojis (un emoji = un carácter)
  if (Array.from(valor).length > LONGITUD_MAXIMA) {
    return fallo(`El campo "texto" no puede superar los ${LONGITUD_MAXIMA} caracteres.`);
  }
  return { error: null, datos: valor };
}

/**
 * @param {unknown} prioridad
 * @returns {Resultado<'alta' | 'media' | 'baja'>}
 */
function validarPrioridad(prioridad) {
  if (typeof prioridad !== 'string' || !PRIORIDADES.includes(prioridad)) {
    return fallo(`El campo "prioridad" debe ser uno de estos valores: ${PRIORIDADES.join(', ')}.`);
  }
  return { error: null, datos: /** @type {'alta' | 'media' | 'baja'} */ (prioridad) };
}

/**
 * Valida el cuerpo de POST /tasks.
 * - texto: obligatorio.
 * - prioridad: opcional ('media' si no se envía).
 * @param {unknown} body - req.body tal como llega.
 * @returns {Resultado<{ texto: string, prioridad: 'alta' | 'media' | 'baja' }>}
 */
function validarCreacion(body) {
  if (!esObjeto(body)) {
    return fallo('El cuerpo de la petición debe ser un objeto JSON.');
  }
  const sobrante = campoNoPermitido(body, CAMPOS_CREAR);
  if (sobrante) {
    return fallo(`El campo "${sobrante}" no está permitido. Campos válidos: ${CAMPOS_CREAR.join(', ')}.`);
  }

  const texto = validarTexto(body.texto);
  if (texto.error !== null) return fallo(texto.error);

  let prioridad = PRIORIDAD_POR_DEFECTO;
  if (body.prioridad !== undefined) {
    const resultado = validarPrioridad(body.prioridad);
    if (resultado.error !== null) return fallo(resultado.error);
    prioridad = resultado.datos;
  }

  return {
    error: null,
    datos: { texto: texto.datos, prioridad: /** @type {'alta' | 'media' | 'baja'} */ (prioridad) },
  };
}

/**
 * Valida el cuerpo de PATCH /tasks/:id. Todos los campos son opcionales,
 * pero tiene que venir al menos uno.
 * @param {unknown} body - req.body tal como llega.
 * @returns {Resultado<import('../services/task.service').CambiosTarea>}
 */
function validarActualizacion(body) {
  if (!esObjeto(body)) {
    return fallo('El cuerpo de la petición debe ser un objeto JSON.');
  }
  const sobrante = campoNoPermitido(body, CAMPOS_ACTUALIZAR);
  if (sobrante) {
    return fallo(`El campo "${sobrante}" no se puede modificar. Campos válidos: ${CAMPOS_ACTUALIZAR.join(', ')}.`);
  }
  if (Object.keys(body).length === 0) {
    return fallo(`Indica al menos un campo para modificar: ${CAMPOS_ACTUALIZAR.join(', ')}.`);
  }

  /** @type {import('../services/task.service').CambiosTarea} */
  const cambios = {};

  if (body.texto !== undefined) {
    const texto = validarTexto(body.texto);
    if (texto.error !== null) return fallo(texto.error);
    cambios.texto = texto.datos;
  }
  if (body.completada !== undefined) {
    if (typeof body.completada !== 'boolean') {
      return fallo('El campo "completada" debe ser true o false.');
    }
    cambios.completada = body.completada;
  }
  if (body.prioridad !== undefined) {
    const prioridad = validarPrioridad(body.prioridad);
    if (prioridad.error !== null) return fallo(prioridad.error);
    cambios.prioridad = prioridad.datos;
  }

  return { error: null, datos: cambios };
}

module.exports = {
  validarCreacion,
  validarActualizacion,
};
