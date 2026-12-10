function formatearFechaRelativa(fechaISO, ahora = new Date()) {
  const fecha = new Date(fechaISO);

  if (Number.isNaN(fecha.getTime())) {
    return "";
  }

  const diferencia = ahora.getTime() - fecha.getTime();

  if (diferencia < 0 || diferencia < 60_000) {
    return "hace un momento";
  }

  const minutos = Math.floor(diferencia / 60_000);

  if (minutos < 60) {
    return minutos === 1
      ? "hace 1 minuto"
      : `hace ${minutos} minutos`;
  }

  const horas = Math.floor(diferencia / 3_600_000);

  if (fecha.toDateString() === ahora.toDateString()) {
    return horas === 1
      ? "hace 1 hora"
      : `hace ${horas} horas`;
  }

  const inicioHoy = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate()
  );

  const inicioFecha = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate()
  );

  const dias = Math.round(
    (inicioHoy - inicioFecha) / 86_400_000
  );

  if (dias === 1) {
    return "ayer";
  }

  if (dias >= 2 && dias <= 6) {
    return `hace ${dias} días`;
  }

  const opciones = {
    day: "numeric",
    month: "long"
  };

  if (fecha.getFullYear() !== ahora.getFullYear()) {
    opciones.year = "numeric";
  }

  return `el ${new Intl.DateTimeFormat("es-ES", opciones).format(fecha)}`;
}