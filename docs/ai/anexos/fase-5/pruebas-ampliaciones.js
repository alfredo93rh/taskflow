// Pruebas automáticas de las ampliaciones de TaskFlow (fase 5) con Playwright.
// Uso: node pruebas-ampliaciones.js <ruta-a-la-carpeta-taskflow>
const { chromium } = require('playwright');
const url = 'file://' + process.argv[2] + '/index.html';
let ok = 0, fail = 0;
const check = (name, cond, extra = '') => { cond ? ok++ : fail++; console.log(`${cond ? 'OK   ' : 'FALLA'} ${name} ${extra}`); };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext()).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('taskflow-tareas', JSON.stringify([
    { id: 't1', texto: 'Escuchar la Canción nueva', completada: false, prioridad: 'alta', fechaCreacion: '' },
    { id: 't2', texto: 'Plantar un árbol', completada: false, prioridad: 'media', fechaCreacion: '' },
    { id: 't3', texto: 'Comprar pan', completada: true, prioridad: 'alta', fechaCreacion: '' },
    { id: 't4', texto: 'Llamar al médico', completada: false, prioridad: 'baja', fechaCreacion: '' },
    { id: 't5', texto: 'Regar las plantas', completada: false, prioridad: 'alta', fechaCreacion: '' },
  ])));
  await page.reload();
  const textos = () => page.locator('#lista-tareas .tarea-texto').allTextContents();
  const n = () => page.locator('#lista-tareas .tarea').count();

  // Filtro por prioridad
  check('Contadores de pendientes', JSON.stringify(await page.locator('.contador-prioridad').allTextContents()) === '["(2)","(1)","(1)"]', JSON.stringify(await page.locator('.contador-prioridad').allTextContents()));
  await page.click('#filtro-prioridad-alta');
  check('Prioridad alta: 3 tareas', await n() === 3);
  check('aria-pressed prioridad', (await page.getAttribute('#filtro-prioridad-alta', 'aria-pressed')) === 'true' && (await page.getAttribute('#filtro-prioridad-todas', 'aria-pressed')) === 'false');
  await page.click('#filtro-pendientes');
  check('Combinado pendientes + alta: 2', await n() === 2);
  await page.waitForTimeout(100);
  await page.click('#filtro-prioridad-baja');
  await page.click('#filtro-completadas');
  check('Sin resultados: mensaje de filtros', (await page.isVisible('#mensaje-vacio')) && (await page.textContent('#mensaje-vacio')).includes('coincide'), JSON.stringify(await page.textContent('#mensaje-vacio')));
  await page.click('#filtro-todas'); await page.click('#filtro-prioridad-todas');
  check('Vuelta a todas: 5', await n() === 5);
  check('Prioridad inventada ignorada', await page.evaluate(() => { cambiarFiltroPrioridad('urgente'); return filtroPrioridad; }) === 'todas');

  // Búsqueda
  await page.fill('#buscar-tarea', 'cancion');
  check('Búsqueda sin tildes', JSON.stringify(await textos()) === '["Escuchar la Canción nueva"]');
  await page.fill('#buscar-tarea', 'ARBOL');
  check('Búsqueda sin mayúsculas', JSON.stringify(await textos()) === '["Plantar un árbol"]');
  await page.fill('#buscar-tarea', '  plant  ');
  check('Búsqueda recorta espacios', (await n()) === 2);
  await page.click('#filtro-prioridad-alta');
  check('Búsqueda + prioridad', JSON.stringify(await textos()) === '["Regar las plantas"]');
  await page.click('#filtro-prioridad-todas');
  await page.fill('#buscar-tarea', 'zzz');
  check('Búsqueda sin resultados', (await n()) === 0 && (await page.textContent('#mensaje-vacio')).includes('coincide'));
  await page.waitForTimeout(700);
  check('Aviso de búsqueda', (await page.textContent('#anuncio')) === '0 tareas encontradas', JSON.stringify(await page.textContent('#anuncio')));
  await page.fill('#buscar-tarea', '');
  check('Búsqueda vacía: todas', (await n()) === 5);
  check('Estadísticas no dependen de la búsqueda', (await page.textContent('#stat-total')) === '5');

  // Edición
  const fila = id => page.locator(`#lista-tareas [data-id="${id}"]`);
  await fila('t2').locator('.tarea-editar').click();
  check('Editar: aparece el campo con el texto', (await fila('t2').locator('.tarea-input-edicion').inputValue()) === 'Plantar un árbol');
  check('Editar: foco en el campo', await page.evaluate(() => document.activeElement?.classList.contains('tarea-input-edicion')));
  check('Editar: aria-label', (await fila('t2').locator('.tarea-input-edicion').getAttribute('aria-label')) === 'Nuevo texto de la tarea "Plantar un árbol"');
  await fila('t2').locator('.tarea-input-edicion').fill('  Plantar   dos árboles ');
  await page.keyboard.press('Enter');
  check('Enter guarda y normaliza', JSON.stringify(await page.evaluate(() => tareas.find(t => t.id === 't2').texto)) === '"Plantar dos árboles"');
  check('Guardado en LocalStorage', await page.evaluate(() => JSON.parse(localStorage.getItem('taskflow-tareas')).find(t => t.id === 't2').texto) === 'Plantar dos árboles');
  check('Foco vuelve al botón Editar', await page.evaluate(() => document.activeElement?.classList.contains('tarea-editar') && document.activeElement.closest('.tarea').dataset.id === 't2'));
  await page.waitForTimeout(100);
  check('Aviso de edición', (await page.textContent('#anuncio')) === 'Tarea editada: Plantar dos árboles');

  await fila('t4').locator('.tarea-editar').click();
  await fila('t4').locator('.tarea-input-edicion').fill('Algo distinto');
  await page.keyboard.press('Escape');
  check('Escape cancela sin guardar', await page.evaluate(() => tareas.find(t => t.id === 't4').texto) === 'Llamar al médico' && await fila('t4').locator('.tarea-input-edicion').count() === 0);

  await fila('t4').locator('.tarea-editar').click();
  await fila('t4').locator('.tarea-input-edicion').fill('   ');
  await fila('t4').locator('button[type=submit]').click();
  check('Texto vacío: error y sigue editando', (await fila('t4').locator('.tarea-error-edicion').isVisible()) && (await fila('t4').locator('.tarea-input-edicion').getAttribute('aria-invalid')) === 'true', JSON.stringify(await fila('t4').locator('.tarea-error-edicion').textContent()));
  check('Error enlazado con aria-describedby', (await fila('t4').locator('.tarea-input-edicion').getAttribute('aria-describedby')) === (await fila('t4').locator('.tarea-error-edicion').getAttribute('id')));
  await fila('t4').locator('.tarea-input-edicion').type('x');
  check('Al escribir desaparece el error', !(await fila('t4').locator('.tarea-error-edicion').isVisible()));
  await fila('t4').locator('.tarea-input-edicion').fill('Llamar al dentista');
  await fila('t1').locator('.tarea-check').check();
  check('Borrador se conserva al repintar', (await fila('t4').locator('.tarea-input-edicion').inputValue()) === 'Llamar al dentista');
  await fila('t4').locator('.tarea-cancelar-edicion').click();
  check('Botón Cancelar', await fila('t4').locator('.tarea-input-edicion').count() === 0 && await page.evaluate(() => tareas.find(t => t.id === 't4').texto) === 'Llamar al médico');

  await fila('t3').locator('.tarea-editar').click();
  page.once('dialog', d => d.accept());
  await page.click('#borrar-completadas');
  check('Borrar la tarea en edición sale de la edición', await page.evaluate(() => idTareaEditando) === null && await page.locator('.tarea-input-edicion').count() === 0);

  await fila('t5').locator('.tarea-editar').click();
  await fila('t5').locator('.tarea-input-edicion').evaluate(el => { el.value = 'y'.repeat(101); });
  await fila('t5').locator('button[type=submit]').click();
  check('Edición: 101 caracteres rechazados', await page.evaluate(() => tareas.find(t => t.id === 't5').texto) === 'Regar las plantas');
  await fila('t5').locator('.tarea-input-edicion').fill('<img src=x onerror=alert(1)>');
  await page.keyboard.press('Enter');
  check('Edición segura frente a XSS', (await fila('t5').locator('.tarea-texto').textContent()) === '<img src=x onerror=alert(1)>' && await page.locator('#lista-tareas img').count() === 0);

  const etiqueta = page.locator('#lista-tareas .tarea-prioridad').first();
  check('Prioridad accesible sin aria-label en span', (await etiqueta.getAttribute('aria-label')) === null && (await etiqueta.textContent()) === 'Prioridad Alta' && (await etiqueta.innerText()).trim() !== '', JSON.stringify(await etiqueta.textContent()));
  check('Sin errores de JavaScript', errores.length === 0, errores.join(' | '));
  console.log(`\n${ok} correctas, ${fail} fallidas`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
