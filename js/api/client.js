// @ts-check
// =====================================================
// TASKFLOW - Capa de red (cliente de la API REST)
// =====================================================
//
// Único archivo del frontend que sabe que existe un servidor. Se encarga de
// hablar HTTP con la API y de convertir cualquier fallo (servidor apagado,
// respuesta lenta, error 400, 404 o 500) en un ErrorApi con un mensaje
// pensado para el usuario. El resto de la aplicación (app.js) solo llama a
// funciones como apiTareas.crear(...) y no sabe nada de fetch, URLs ni
// códigos HTTP.
//
// Es un script clásico (no un módulo ES) para que la página funcione también
// abriendo index.html directamente desde el disco. Se carga antes que app.js.


/**
 * Tarea tal como la devuelve la API.
 * @typedef {Object} TareaApi
 * @property {string} id
 * @property {string} texto
 * @property {boolean} completada
 * @property {'alta' | 'media' | 'baja'} prioridad
 * @property {string} fechaCreacion - Fecha en formato ISO.
 */

/**
 * Error de comunicación con la API.
 * `estado` es el código HTTP de la respuesta, o 0 si no hubo respuesta
 * (servidor apagado, sin red o tiempo de espera agotado).
 */
class ErrorApi extends Error {
  /**
   * @param {string} mensaje - Mensaje para mostrar al usuario.
   * @param {number} estado - Código HTTP, o 0 si no hubo respuesta.
   */
  constructor(mensaje, estado) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
  }
}

const apiTareas = (() => {
  // Dirección de la API. Si el servidor cambia de puerto o de máquina,
  // solo hay que tocar esta línea.
  const URL_BASE = 'http://localhost:3000/api/v1/tasks';

  // Tiempo máximo de espera de cada petición
  const TIEMPO_MAXIMO_MS = 8000;

  /**
   * Hace una petición a la API y devuelve el JSON de la respuesta
   * (o null si la respuesta no tiene cuerpo, como en el 204).
   * @param {string} ruta - Parte de la URL que va detrás de URL_BASE.
   * @param {{ metodo?: string, cuerpo?: unknown }} [opciones]
   * @returns {Promise<any>}
   * @throws {ErrorApi} Si no hay respuesta o el código no es 2xx.
   */
  async function peticion(ruta = '', { metodo = 'GET', cuerpo } = {}) {
    /** @type {RequestInit} */
    const init = {
      method: metodo,
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    };
    if (cuerpo !== undefined) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(cuerpo);
    }

    /** @type {Response} */
    let respuesta;
    try {
      respuesta = await fetch(URL_BASE + ruta, init);
    } catch (error) {
      // fetch solo lanza error si NO hay respuesta: servidor apagado,
      // sin red, CORS bloqueado o tiempo de espera agotado.
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        throw new ErrorApi('El servidor está tardando demasiado en responder. Inténtalo de nuevo.', 0);
      }
      throw new ErrorApi('No se puede conectar con el servidor. Comprueba que está arrancado e inténtalo de nuevo.', 0);
    }

    // Respuesta correcta sin cuerpo (204 No Content)
    if (respuesta.status === 204) {
      return null;
    }

    // Leemos el JSON con cuidado: si el servidor respondiera algo que no es
    // JSON, no queremos que la aplicación se rompa.
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }

    if (!respuesta.ok) {
      // 4xx: error del cliente. El servidor explica qué ha fallado.
      if (respuesta.status >= 400 && respuesta.status < 500 && typeof datos?.error === 'string') {
        throw new ErrorApi(datos.error, respuesta.status);
      }
      // 5xx u otra cosa: mensaje genérico (el detalle está en la consola del servidor)
      throw new ErrorApi('El servidor ha tenido un problema. Inténtalo de nuevo más tarde.', respuesta.status);
    }

    return datos;
  }

  return {
    /**
     * GET /tasks
     * @returns {Promise<TareaApi[]>}
     */
    async obtenerTodas() {
      const datos = await peticion();
      if (!Array.isArray(datos)) {
        throw new ErrorApi('El servidor ha enviado una respuesta inesperada.', 200);
      }
      return datos;
    },

    /**
     * POST /tasks
     * @param {{ texto: string, prioridad: 'alta' | 'media' | 'baja' }} datos
     * @returns {Promise<TareaApi>} La tarea creada (con id y fecha del servidor).
     */
    crear(datos) {
      return peticion('', { metodo: 'POST', cuerpo: datos });
    },

    /**
     * PATCH /tasks/:id
     * @param {string} id
     * @param {{ texto?: string, completada?: boolean, prioridad?: 'alta' | 'media' | 'baja' }} cambios
     * @returns {Promise<TareaApi>} La tarea actualizada.
     */
    actualizar(id, cambios) {
      return peticion(`/${encodeURIComponent(id)}`, { metodo: 'PATCH', cuerpo: cambios });
    },

    /**
     * DELETE /tasks/:id
     * @param {string} id
     * @returns {Promise<void>}
     */
    async eliminar(id) {
      await peticion(`/${encodeURIComponent(id)}`, { metodo: 'DELETE' });
    },

    /**
     * DELETE /tasks?completada=true
     * @returns {Promise<number>} Cuántas tareas se han borrado.
     */
    async eliminarCompletadas() {
      const datos = await peticion('?completada=true', { metodo: 'DELETE' });
      return typeof datos?.eliminadas === 'number' ? datos.eliminadas : 0;
    },
  };
})();
