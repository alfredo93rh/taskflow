// =====================================================
// RETO 5.2 · formatearFechaRelativa (SIN IA)
// =====================================================
// Tiempo máximo: 30 minutos. Se puede consultar documentación (MDN, apuntes),
// pero NO ninguna IA (ni ChatGPT, ni Claude, ni Copilot, ni Cursor).
//
// Qué tiene que hacer la función: convertir la fecha de una tarea en un texto
// fácil de leer, comparándola con el momento actual ("ahora").
//
//   Menos de 60 segundos (o una fecha futura) -> "hace un momento"
//   Menos de 60 minutos                       -> "hace 1 minuto" / "hace 5 minutos"
//   El mismo día                              -> "hace 1 hora" / "hace 3 horas"
//   El día anterior                           -> "ayer"
//   De 2 a 6 días antes                       -> "hace 2 días" ... "hace 6 días"
//   Más antiguo, del mismo año                -> "el 2 de diciembre"
//   Más antiguo, de otro año                  -> "el 2 de diciembre de 2025"
//   Fecha no válida                           -> "" (texto vacío)
//
// Para comprobar tu solución, abre pruebas.html en el navegador (doble clic)
// y recarga la página (F5) cada vez que guardes este archivo.
// =====================================================

function formatearFechaRelativa(fechaISO, ahora = new Date()) {
  const fecha = new Date(fechaISO);

  // PASO 1: si la fecha no es válida, devuelve '' (texto vacío).
  // Pista: con una fecha no válida, fecha.getTime() da NaN.
  //        Para comprobarlo: Number.isNaN(fecha.getTime())
  // fecha.getTime())


  // PASO 2 (ya hecho): diferencia en segundos y minutos
  const segundos = Math.floor((ahora - fecha) / 1000);
  const minutos = Math.floor(segundos / 60);

  // PASO 3: menos de 60 segundos -> 'hace un momento'.
  // Pista: si la fecha es futura, "segundos" es negativo, y también es menor que 60.
  // ✏️ ESCRIBE AQUÍ


  // PASO 4: menos de 60 minutos -> 'hace 1 minuto' o 'hace N minutos'.
  // Pista: cuidado con el singular. Para unir texto y número: `hace ${minutos} minutos`
  // ✏️ ESCRIBE AQUÍ


  // PASO 5 (ya hecho): días de calendario de diferencia.
  // No son bloques de 24 horas: algo de ayer a las 23:30 visto hoy a las 08:00
  // es "ayer", aunque hayan pasado menos de 24 horas.
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const inicioDiaFecha = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const dias = Math.round((inicioHoy - inicioDiaFecha) / 86400000);

  // PASO 6: si es el mismo día (dias === 0) -> 'hace 1 hora' o 'hace N horas'.
  // Pista: las horas se calculan a partir de los minutos: Math.floor(minutos / 60)
  // ✏️ ESCRIBE AQUÍ


  // PASO 7: si dias === 1 -> 'ayer'
  // ✏️ ESCRIBE AQUÍ


  // PASO 8: si dias está entre 2 y 6 -> 'hace N días'
  // ✏️ ESCRIBE AQUÍ


  // PASO 9: en cualquier otro caso -> 'el 2 de diciembre'
  //         y si es de otro año -> 'el 2 de diciembre de 2025'
  // Pistas:
  //   const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  //                  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  //   fecha.getDate()      -> día del mes (1 a 31)
  //   fecha.getMonth()     -> mes de 0 (enero) a 11 (diciembre)
  //   fecha.getFullYear()  -> año
  // ✏️ ESCRIBE AQUÍ

}
