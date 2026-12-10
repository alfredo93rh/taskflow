# Reflexión final

## GitHub Copilot frente a Cursor

### Cómo se comparó

Con **GitHub Copilot** (extensión de VS Code, plan gratuito, modelo «Copilot Fusion») se repitieron los tres tipos de ejercicio hechos con Cursor en la fase 3, con permisos en modo manual (*Manual permissions*). Evidencias en [`anexos/fase-5`](anexos/fase-5/) (archivos `copilot-*`).

| Ejercicio | Copilot | Resultado |
|---|---|---|
| **C1 · Chat (modo Ask)** | «¿Cómo funciona el filtrado de tareas?» con `app.js` como contexto ([respuesta](anexos/fase-5/copilot-c1-respuesta.md)) | Correcta y completa: estado, prioridad y búsqueda en orden, ordenación y aviso diferido de 600 ms. Muestra qué busca y qué líneas lee antes de responder. Dos imprecisiones menores (atribuye la normalización del texto buscado a la función equivocada y omite un aviso). |
| **C2 · Edición sobre el código (`Ctrl + I`)** | Cambiar `generarId` para usar `crypto.randomUUID()` cuando esté disponible | Correcto en unos segundos. **Pero no actualizó el comentario JSDoc**, que quedó desfasado: solo se había seleccionado la función, y la edición trabaja únicamente sobre la selección. Al seleccionar también el comentario y pedírselo, lo corrigió en ~3 s ([captura](anexos/fase-5/copilot-c2-correccion-jsdoc.png)). |
| **C3 · Agente en varios archivos** | Mostrar en cada tarea cuánto hace que se creó, reutilizando `formatearFechaRelativa` del reto 5.2 | Cumplió los requisitos (función con JSDoc en la sección TEXTOS, `<time>` con `datetime` y `title`, fechas no válidas ocultas, README), pero **introdujo un fallo**: las tareas completadas dejaron de tacharse, porque envolvió el texto en un `<span>` y rompió el selector `peer-checked:` de Tailwind. Además dejó un error de tipos con `@ts-check` y la fecha dentro del nombre accesible de la casilla. Al describirle los tres problemas, **los corrigió todos** en 1 min 6 s (+5 −6 líneas) ([antes](anexos/fase-5/copilot-c3-fallo-tachado.png), [después](anexos/fase-5/copilot-c3-corregido.png)). |

**Comportamiento del agente (C3):**

- Pidió permiso **siete veces** antes de ejecutar algo: lecturas con `git diff`, búsquedas, `node --check`, abrir la página en el navegador integrado y un script de Playwright que tocaba `localStorage`. Cada aviso explicaba qué iba a hacer, lo que permitió decidir uno a uno.
- **Se obsesionó con un detalle irrelevante:** Git marcaba «espacio sobrante» en una línea del README, que era en realidad el fin de línea de Windows (CRLF). Lanzó tres comandos seguidos para investigarlo, uno de ellos con Python, que no está instalado. Hubo que omitir ese permiso e indicarle que lo ignorara. Al principio volvió a incluir esa comprobación; en el siguiente intento ya no.
- Escribió su propia prueba con Node; falló por los saltos de línea CRLF y **la corrigió él solo**.
- Respetó al pie de la letra «No modifiques `css/output.css`»: no ejecutó `npm run build`, aunque eso dejó sin generar las clases nuevas.
- Solo comprobó la sintaxis (`node --check`), no los tipos ni el aspecto visual: por eso no detectó el fallo del tachado.

### Tabla comparativa

| Aspecto | Cursor (fase 3) | GitHub Copilot (fase 5) |
|---|---|---|
| Instalación | Editor independiente (basado en VS Code) | Extensión dentro del VS Code que ya se usaba, con la cuenta de GitHub |
| Plan probado | Gratuito | Gratuito |
| Modelo | Grok 4.7, fijo | «Copilot Fusion» elige el modelo: GPT-6 Luna en el agente, MAI Code 2 Flash en la edición rápida |
| Límite del plan | **Se agotó** tras unos 8 prompts; una corrección quedó pendiente | No se alcanzó; muestra el coste de cada petición (0,9 créditos la corrección del C3) |
| Chat sobre el código | Correcto, cita archivo y líneas (7–9 s) | Correcto, enseña los pasos de búsqueda y lectura |
| Edición sobre el código | **No disponible** en la versión probada (`Ctrl + K` añadía la selección al chat) | **Disponible** con `Ctrl + I`, muy rápida; limitada a lo seleccionado |
| Agente en varios archivos | 4 min 16 s; todos los requisitos; 2 fallos sutiles (estilo de botón desactivado, clases sobrantes) | ~1 min; requisitos cumplidos, pero **rompió una funcionalidad existente**; corregida al señalarla |
| Permisos | Ejecutó comandos por su cuenta: levantó un servidor (aviso del cortafuegos de Windows) y creó y borró un script | Pidió permiso para cada comando, con explicación; modo manual configurable |
| Autoverificación | Probó en su navegador y revisó su diff | Probó con Node y Playwright, pero solo sintaxis y comportamiento, no tipos ni aspecto |
| Seguir instrucciones | Al pie de la letra («las mismas clases», «al final del archivo») | Al pie de la letra («no modifiques output.css», «edita la selección») |

**Conclusión de la comparativa:** las dos herramientas tienen un nivel parecido en el chat. Copilot gana en **integración** (dentro de VS Code), en la **edición rápida sobre el código** y en **control** (permisos uno a uno, coste visible, y el plan gratuito aguantó todos los ejercicios). Cursor dio un resultado algo más limpio en el ejercicio de varios archivos, aunque con un modelo y un momento distintos, así que no es una comparación exacta. En ambos casos el resultado dependió de **revisar y probar**: ninguno detectó por sí mismo sus fallos visuales.

---

## Beneficios observados

1. **Velocidad.** Una funcionalidad en tres archivos en 1–4 minutos frente a una estimación de 30–45 minutos a mano; una función con 16 casos de prueba en 18 segundos frente a más de 30 minutos sin resultado (fase 5, reto de la fecha).
2. **Accesible para quien no programa a diario.** El autor no es programador: con la IA pudo planificar, ampliar y documentar una aplicación real, algo que sin ella habría llevado semanas.
3. **Contexto real del proyecto.** Cursor, Copilot y el servidor MCP leen los archivos de verdad: se acabó copiar y pegar código, y las respuestas citan archivo y línea.
4. **Encuentra fallos que no se ven usando la aplicación.** La refactorización de la fase 4 detectó que una sola tarea dañada borraba todas y que una prioridad manipulada rompía la app; la consulta MCP encontró un `package.json` con un archivo inexistente; la revisión con rol de experto, un `aria-label` mal colocado.
5. **Mejor resultado con mejores prompts.** Dar ejemplos (*few-shot*) hizo que el mensaje de commit siguiera exactamente el formato del proyecto; dar un rol y criterios convirtió una revisión complaciente («8,5/10») en una que encontró el fallo real.
6. **Comparar asistentes mejora el resultado.** Enfrentar las respuestas de varias IA (fase 2) y probar varias herramientas sobre el mismo proyecto permitió detectar errores de unas con otras.

## Riesgos y limitaciones

1. **Errores convincentes.** ChatGPT inventó un método de una API que no existe y puso un ejemplo con una vulnerabilidad XSS justo al explicar buenas prácticas (fase 2). Sin conocimientos previos, esos errores pasan desapercibidos.
2. **Obedecen al pie de la letra.** Cursor ejecutó una refactorización basada en una premisa falsa sin cuestionarla; los dos agentes siguieron instrucciones literales aunque el resultado no tuviera sentido (clases inútiles, código fuera de su sitio, comentario desfasado).
3. **Rompen cosas que ya funcionaban.** Copilot estropeó el tachado de las tareas completadas al añadir otra funcionalidad. Fue una regresión silenciosa: ni sus comprobaciones ni las 59 pruebas automáticas del proyecto la detectaron, porque comprobaban el comportamiento y no el aspecto. Solo se vio mirando la página.
4. **Los agentes actúan sobre el equipo.** Ejecutan comandos, abren servidores y puertos (aviso del cortafuegos), crean y borran archivos e instalan herramientas. En modo automático (Claude Desktop) un servidor MCP pudo escribir archivos sin pedir permiso. Hay que limitar carpetas, usar permisos manuales y trabajar siempre en una rama de Git.
5. **Dependencia y aprendizaje.** El código del reto 5.2 se pegó sin leerlo: funciona, pero si hubiera que cambiar una regla, se volvería a depender de la IA. La facilidad con la que lo resuelven todo puede hacer descuidar los conocimientos básicos.
6. **Privacidad.** Todo lo que se escribe o se comparte con un asistente sale del ordenador hacia la empresa que lo ofrece, y no siempre se sabe cómo se usa ni quién puede acceder. No se deben compartir datos personales, credenciales ni código o información confidencial de una empresa.
7. **Coste y límites.** El plan gratuito de Cursor se agotó a mitad de un ejercicio; los modelos más capaces son de pago. Parte de la ventaja observada de Claude en la fase 2 se debió a comparar un plan de pago con uno gratuito.

## Buenas prácticas aprendidas

- Trabajar siempre en una **rama de Git** y hacer commit antes de dejar que un agente cambie archivos.
- Pedir primero un **plan o una propuesta** y aplicar solo lo aprobado.
- **Revisar cada diff** y **probar la aplicación de verdad**, también visualmente; las pruebas automáticas no lo ven todo.
- Usar **permisos manuales** y no aprobar en bloque («Permitir todo», «Autopilot»).
- Dar acceso solo a la **carpeta necesaria** (MCP).
- Escribir prompts concretos: **contexto, requisitos, ejemplos y lo que no debe hacer**.
- Indicar siempre **herramienta, plan y modelo** al documentar un resultado.

---

## Conclusión personal

*Redactada por el autor.*

**La herramienta con la que me he sentido más cómodo** ha sido Claude Desktop con el servidor MCP: al tener acceso a los archivos, tareas tan simples como crear carpetas o archivos me llevan mucho menos tiempo, y me ha servido de guía fácil de entender para alguien que no sabe programar. También me gusta su estética, sencilla y agradable. Aun así, tengo que reconocer que es la única herramienta que uso con un plan de pago, y eso influye mucho al elegir por todas las ventajas que supone. Cursor también me ha parecido agradable y funcional, pero no he podido sacarle todo el partido con el plan gratuito.

**Lo que más me ha sorprendido** es la rapidez y la facilidad con la que se puede ir paso a paso desde cero, sin conocimientos de programación, hasta levantar una aplicación, por ahora sencilla. También me ha sorprendido lo poco que conocía las posibilidades de los agentes de IA para ayudar en un proyecto, y cómo enfrentarlos entre sí ayuda a mejorarlo, incluso con la limitación de tener solo uno de pago y el resto en su versión gratuita.

**Sobre usar la IA y aprender a programar,** creo que, siguiendo una guía adecuada y teniendo claro lo que se quiere desarrollar, se puede levantar una aplicación sencilla sin saber programar. Pero también creo que es preferible entender al menos los conceptos básicos, para poder localizar problemas y ser concreto al pedir lo que quiero y cómo lo quiero. El reto de la fecha lo dejó claro: sin IA no conseguí resolverlo, y con IA lo resolví en segundos, pero sin entender el código que había pegado.

**En mis prácticas en empresa,** este mismo proyecto es una práctica para la empresa en la que estoy, y sin esta ayuda las tareas que me han llevado horas me habrían llevado, sin exagerar, semanas, porque habría tenido que aprender a programar desde cero y organizar mis conocimientos. Sin embargo, a ratos pienso que estoy poniendo demasiada responsabilidad en la IA y descuidando parte del conocimiento que debería tener, por la facilidad con la que los agentes lo solucionan todo. En cuanto a precauciones de ciberseguridad, no compartiría ninguna información que pueda comprometer mis datos o los de la empresa, porque no sabemos realmente qué hacen con ella las empresas propietarias de los agentes ni si un tercero podría acceder a ella.
