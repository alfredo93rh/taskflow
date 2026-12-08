/**
 * Longitud mínima permitida para el texto de una tarea (en caracteres).
 * @type {number}
 */
const LONGITUD_MINIMA = 3;

/**
 * Longitud máxima permitida para el texto de una tarea (en caracteres).
 * @type {number}
 */
const LONGITUD_MAXIMA = 100;

/**
 * Resultado de la validación del texto de una tarea.
 *
 * @typedef {Object} ResultadoValidacion
 * @property {boolean} valido - `true` si el texto cumple todas las reglas.
 * @property {string|null} error - Mensaje de error en español, o `null` si es válido.
 * @property {string} valor - Texto normalizado (recortado y con los espacios repetidos reducidos a uno).
 */

/**
 * Normaliza un texto: elimina los espacios del principio y del final
 * y reduce cualquier secuencia de espacios en blanco (espacios, tabuladores,
 * saltos de línea) a un único espacio.
 *
 * @param {string} texto - Texto que se va a normalizar.
 * @returns {string} Texto normalizado.
 */
function normalizarTexto(texto) {
  return texto.trim().replace(/\s+/g, ' ');
}

/**
 * Valida el texto de una tarea para un gestor de tareas.
 *
 * Reglas que se aplican, en este orden:
 * 1. El texto se normaliza: se recorta (trim) y los espacios repetidos se reducen a uno.
 * 2. No puede quedar vacío.
 * 3. Debe tener entre {@link LONGITUD_MINIMA} y {@link LONGITUD_MAXIMA} caracteres.
 * 4. No puede coincidir, sin distinguir mayúsculas y minúsculas, con ninguna tarea existente.
 *    Las tareas existentes también se normalizan antes de comparar.
 *
 * La longitud se cuenta en caracteres reales (puntos de código), de modo que un emoji
 * cuenta como un solo carácter.
 *
 * @param {string} texto - Texto de la tarea introducido por el usuario.
 * @param {string[]} [tareasExistentes=[]] - Textos de las tareas que ya existen.
 * @returns {ResultadoValidacion} Objeto con el resultado de la validación.
 *
 * @example
 * validarTextoTarea('  Comprar   pan  ');
 * // → { valido: true, error: null, valor: 'Comprar pan' }
 *
 * @example
 * validarTextoTarea('comprar PAN', ['Comprar pan']);
 * // → { valido: false, error: 'Ya existe una tarea con ese texto.', valor: 'comprar PAN' }
 */
function validarTextoTarea(texto, tareasExistentes = []) {
  if (typeof texto !== 'string') {
    return {
      valido: false,
      error: 'El texto de la tarea debe ser una cadena de texto.',
      valor: '',
    };
  }

  const valor = normalizarTexto(texto);
  const longitud = Array.from(valor).length;

  if (longitud === 0) {
    return { valido: false, error: 'La tarea no puede estar vacía.', valor };
  }

  if (longitud < LONGITUD_MINIMA) {
    return {
      valido: false,
      error: `La tarea debe tener al menos ${LONGITUD_MINIMA} caracteres.`,
      valor,
    };
  }

  if (longitud > LONGITUD_MAXIMA) {
    return {
      valido: false,
      error: `La tarea no puede superar los ${LONGITUD_MAXIMA} caracteres (tiene ${longitud}).`,
      valor,
    };
  }

  const existentes = Array.isArray(tareasExistentes) ? tareasExistentes : [];
  const valorComparable = valor.toLocaleLowerCase('es');

  const duplicada = existentes.some(
    (tarea) =>
      typeof tarea === 'string' &&
      normalizarTexto(tarea).toLocaleLowerCase('es') === valorComparable
  );

  if (duplicada) {
    return { valido: false, error: 'Ya existe una tarea con ese texto.', valor };
  }

  return { valido: true, error: null, valor };
}

// Exportación compatible con Node (CommonJS) sin romper su uso en el navegador.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validarTextoTarea, LONGITUD_MINIMA, LONGITUD_MAXIMA };
}
