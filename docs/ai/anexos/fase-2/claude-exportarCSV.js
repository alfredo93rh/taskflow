/**
 * Exportación de tareas de Taskflow a CSV.
 *
 * Formato generado (RFC 4180):
 *   - Separador: coma.
 *   - Fin de línea: CRLF (\r\n).
 *   - Un campo va entre comillas dobles si contiene coma, comilla doble,
 *     salto de línea (\n o \r) o espacios al principio o al final.
 *   - Las comillas dobles dentro de un campo se duplican ("" ).
 */

const CABECERA = ['texto', 'prioridad', 'estado', 'fecha'];

/**
 * Escapa un valor para que sea un campo CSV válido.
 * @param {*} valor
 * @returns {string}
 */
function escaparCampoCSV(valor) {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  const necesitaComillas = /[",\r\n]/.test(texto) || texto !== texto.trim();
  return necesitaComillas ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/**
 * Convierte una fecha (Date, cadena ISO o timestamp en ms) a DD/MM/AAAA.
 * Devuelve cadena vacía si la fecha no es válida.
 * @param {Date|string|number} fecha
 * @returns {string}
 */
function formatearFecha(fecha) {
  if (fecha === null || fecha === undefined || fecha === '') return '';

  let d;
  // "AAAA-MM-DD" sin hora: se interpreta como fecha local, no UTC,
  // para que no cambie de día según la zona horaria.
  if (typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    const [a, m, dia] = fecha.split('-').map(Number);
    d = new Date(a, m - 1, dia);
  } else {
    d = fecha instanceof Date ? fecha : new Date(fecha);
  }

  if (Number.isNaN(d.getTime())) return '';

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const aaaa = d.getFullYear();
  return `${dd}/${mm}/${aaaa}`;
}

/**
 * Convierte un array de tareas en texto CSV.
 * @param {Array<{id:*, texto:string, completada:boolean, prioridad:string, fechaCreacion:(Date|string|number)}>} tareas
 * @returns {string}
 */
export function exportarTareasCSV(tareas) {
  if (!Array.isArray(tareas)) {
    throw new TypeError('exportarTareasCSV: se esperaba un array de tareas');
  }

  const filas = [CABECERA.join(',')];

  for (const tarea of tareas) {
    filas.push(
      [
        tarea.texto,
        tarea.prioridad,
        tarea.completada ? 'completada' : 'pendiente',
        formatearFecha(tarea.fechaCreacion),
      ]
        .map(escaparCampoCSV)
        .join(',')
    );
  }

  return filas.join('\r\n') + '\r\n';
}

/**
 * Descarga las tareas como archivo CSV desde el navegador.
 * Añade BOM UTF-8 para que Excel muestre bien tildes y eñes.
 * @param {Array} tareas
 * @param {string} [nombreArchivo='taskflow.csv']
 */
export function descargarTareasCSV(tareas, nombreArchivo = 'taskflow.csv') {
  const csv = exportarTareasCSV(tareas);
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.style.display = 'none';
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);

  // Se libera la URL después de que el navegador haya iniciado la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* Ejemplo de uso:
 *
 *   import { descargarTareasCSV } from './exportarCSV.js';
 *
 *   document.querySelector('#btn-exportar')
 *     .addEventListener('click', () => descargarTareasCSV(tareas));
 */
