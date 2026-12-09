// Reproduce los fallos de la versión anterior a la fase 4.
// Uso: node pruebas-version-anterior.js <ruta-a-una-copia-de-la-versión-anterior>
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.argv[2] + '/index.html');
  const n = () => p.locator('#lista-tareas .tarea').count();
  await p.fill('#input-tarea', '   '); await p.click('button[type=submit]');
  console.log('Espacios -> tareas:', await n(), '| mensaje de error visible:', await p.locator('#error-tarea').count() > 0);
  await p.evaluate(() => { document.querySelector('#input-tarea').value = 'x'.repeat(101); }); await p.click('button[type=submit]');
  console.log('101 caracteres -> tareas:', await n());
  await p.evaluate(() => { const s = document.querySelector('#select-prioridad'); s.add(new Option('urgente','urgente')); s.value='urgente'; });
  await p.fill('#input-tarea', 'Manipulada'); await p.click('button[type=submit]');
  console.log('Prioridad manipulada -> errores JS:', errs.length ? errs[0] : 'ninguno');
  await p.evaluate(() => localStorage.setItem('taskflow-tareas', JSON.stringify([{id:'a',texto:'Buena',completada:false,prioridad:'alta'}, null])));
  await p.reload();
  console.log('1 tarea buena + 1 dañada -> tareas cargadas:', await n());
  await p.evaluate(() => cambiarFiltro('inventado'));
  console.log('Filtro inventado -> filtroActual:', await p.evaluate(() => filtroActual), '| mensaje vacío:', JSON.stringify(await p.textContent('#mensaje-vacio')));
  await b.close();
})();
