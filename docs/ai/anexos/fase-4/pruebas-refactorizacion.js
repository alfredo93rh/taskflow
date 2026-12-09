// Pruebas automáticas de TaskFlow (fase 4) con Playwright.
// Uso: node pruebas-refactorizacion.js <ruta-a-la-carpeta-taskflow>
const { chromium } = require('playwright');
const url = 'file://' + process.argv[2] + '/index.html';
let ok = 0, fail = 0;
const check = (name, cond, extra = '') => { cond ? ok++ : fail++; console.log(`${cond ? 'OK   ' : 'FALLA'} ${name} ${extra}`); };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto(url);
  const n = () => page.locator('#lista-tareas .tarea').count();
  check('Inicio: lista vacía', await n() === 0);
  check('Inicio: botón Borrar desactivado', await page.isDisabled('#borrar-completadas'));

  await page.fill('#input-tarea', '    ');
  await page.click('button[type=submit]');
  check('Solo espacios: no añade', await n() === 0);
  check('Solo espacios: error visible', await page.isVisible('#error-tarea'), JSON.stringify(await page.textContent('#error-tarea')));
  check('Solo espacios: aria-invalid', await page.getAttribute('#input-tarea', 'aria-invalid') === 'true');
  await page.type('#input-tarea', 'a');
  check('Al escribir: error oculto', !(await page.isVisible('#error-tarea')) && (await page.getAttribute('#input-tarea', 'aria-invalid')) === null);

  await page.fill('#input-tarea', '');
  await page.click('button[type=submit]');
  check('Vacío: error propio (novalidate)', await page.isVisible('#error-tarea'));

  await page.fill('#input-tarea', '  Comprar   pan  ');
  await page.click('button[type=submit]');
  check('Normaliza espacios', (await page.textContent('.tarea-texto')) === 'Comprar pan');
  check('Formulario vacío tras añadir', (await page.inputValue('#input-tarea')) === '');

  await page.evaluate(() => { document.querySelector('#input-tarea').value = 'x'.repeat(101); });
  await page.click('button[type=submit]');
  check('101 caracteres: rechazado', await n() === 1, JSON.stringify(await page.textContent('#error-tarea')));
  await page.evaluate(() => { document.querySelector('#input-tarea').value = '😀'.repeat(100); });
  await page.click('button[type=submit]');
  check('100 emojis: aceptado', await n() === 2);

  await page.evaluate(() => { const s = document.querySelector('#select-prioridad'); const o = new Option('urgente', 'urgente'); s.add(o); s.value = 'urgente'; });
  await page.fill('#input-tarea', 'Prioridad manipulada');
  await page.click('button[type=submit]');
  const pri = await page.evaluate(() => JSON.parse(localStorage.getItem('taskflow-tareas')).find(t => t.texto === 'Prioridad manipulada').prioridad);
  check('Prioridad manipulada -> media', pri === 'media', pri);

  await page.evaluate(() => cambiarFiltro('inventado'));
  check('Filtro desconocido ignorado', await page.evaluate(() => filtroActual) === 'todas');

  await page.locator('.tarea-check').first().check();
  check('Completar: botón Borrar activo', !(await page.isDisabled('#borrar-completadas')));
  check('Estadísticas', (await page.textContent('#stat-total')) === '3' && (await page.textContent('#stat-completadas')) === '1' && (await page.textContent('#stat-pendientes')) === '2');

  await page.click('#filtro-completadas');
  check('Filtro completadas', await n() === 1 && (await page.getAttribute('#filtro-completadas', 'aria-pressed')) === 'true');
  await page.click('#filtro-todas');

  let msg = '';
  page.once('dialog', d => { msg = d.message(); d.dismiss(); });
  await page.click('#borrar-completadas');
  check('Confirmar cancelado: no borra', await n() === 3, JSON.stringify(msg));
  page.once('dialog', d => d.accept());
  await page.click('#borrar-completadas');
  check('Confirmar aceptado: borra solo completadas', await n() === 2 && await page.isDisabled('#borrar-completadas'));
  await page.waitForTimeout(100);
  check('Anuncio singular', (await page.textContent('#anuncio')) === 'Se ha borrado 1 tarea completada', JSON.stringify(await page.textContent('#anuncio')));

  await page.locator('.tarea-eliminar').first().click();
  check('Eliminar una tarea', await n() === 1);

  check('contarPorPrioridad', JSON.stringify(await page.evaluate(() => contarPorPrioridad([{prioridad:'alta',completada:false},{prioridad:'alta',completada:true},{prioridad:'toString',completada:false}]))) === '{"alta":1,"media":0,"baja":0}');

  // Datos guardados dañados
  await page.evaluate(() => localStorage.setItem('taskflow-tareas', JSON.stringify([
    { id: 'a', texto: 'Buena 1', completada: false, prioridad: 'alta', fechaCreacion: '' },
    null, { id: 'b', texto: '', completada: false }, { id: 'c', texto: 'Sin prioridad', completada: true },
    { texto: 'Sin id', completada: false }, 'texto suelto' ])));
  await page.reload();
  check('Datos dañados: conserva las 2 válidas', await n() === 2);
  check('Datos dañados: prioridad por defecto', (await page.evaluate(() => tareas.find(t => t.id === 'c').prioridad)) === 'media');
  await page.evaluate(() => localStorage.setItem('taskflow-tareas', '{"no":"es array"}'));
  await page.reload();
  check('No es array: lista vacía sin error', await n() === 0);
  await page.evaluate(() => localStorage.setItem('taskflow-tareas', '{roto'));
  await page.reload();
  check('JSON roto: lista vacía', await n() === 0);

  const reales = errores.filter(e => !e.startsWith('No se pudieron cargar'));
  check('Sin errores de JavaScript', reales.length === 0, reales.join(' | '));
  console.log(`\n${ok} correctas, ${fail} fallidas`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
