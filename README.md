# Taskflow

Aplicación web para gestionar tareas: añadir, editar, completar, eliminar, buscar, filtrar por estado y por prioridad, y consultar estadísticas en tiempo real.

El proyecto tiene dos partes que se comunican por HTTP:

- **Frontend** (HTML, Tailwind CSS y JavaScript): la interfaz que se abre en el navegador.
- **Backend** (Node.js y Express): una API REST que guarda las tareas y valida todo lo que recibe.

**Demo en vivo:** [https://taskflow-alfredo93rh.vercel.app](https://taskflow-alfredo93rh.vercel.app) (solo el frontend; ver [Despliegue](#despliegue)).

> Estado del proyecto: Fase 3 (backend con Node.js y Express) terminada.

## Índice

- [Características](#características)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Cómo ejecutarlo en local](#cómo-ejecutarlo-en-local)
- [API REST](#api-rest)
- [Middlewares](#middlewares)
- [Arquitectura por capas del backend](#arquitectura-por-capas-del-backend)
- [Validación en la frontera de red](#validación-en-la-frontera-de-red)
- [Frontend: capa de red y estados de la interfaz](#frontend-capa-de-red-y-estados-de-la-interfaz)
- [Pruebas](#pruebas)
- [Despliegue](#despliegue)
- [Limitaciones](#limitaciones)

## Características

**Gestión de tareas**

- Añadir tareas mediante un formulario, con prioridad alta, media o baja.
- Consultar cuánto tiempo hace que se creó cada tarea.
- Tareas ordenadas automáticamente por prioridad.
- Marcar tareas como completadas (se muestran tachadas), volver a dejarlas pendientes y eliminarlas.
- Editar el texto de una tarea con el botón «Editar» (Enter guarda y Escape cancela).
- Borrar de una vez todas las tareas completadas, pidiendo confirmación antes.
- Filtrar por estado (todas, pendientes o completadas) y por prioridad, con el número de tareas pendientes de cada prioridad. Los dos filtros se combinan.
- Buscar tareas mientras se escribe, sin distinguir mayúsculas ni tildes.
- Panel de estadísticas actualizado en tiempo real.

**Comunicación con el servidor**

- Las tareas se guardan en el servidor a través de una API REST, no en el navegador.
- La interfaz muestra tres estados de red: **cargando** (indicador mientras viaja la petición), **éxito** (la lista de tareas) y **error** (mensaje claro y opción de reintentar).
- La pantalla solo cambia cuando el servidor confirma la operación: si algo falla, no se pierde ni se queda nada a medias.
- Si una tarea ya no existe en el servidor (por ejemplo, se borró desde otro cliente), la lista se resincroniza sola.

**Calidad**

- Validación doble: en el navegador, para dar respuesta inmediata, y en el servidor, por seguridad.
- Diseño adaptado a móvil y escritorio (responsive, *mobile first*).
- Accesible: uso completo con teclado, foco visible, atributos ARIA (incluido `aria-busy` durante las cargas) y avisos para lectores de pantalla.
- Animaciones suaves que respetan la preferencia del sistema de reducir movimiento.
- Protección contra inyección de código (XSS) al mostrar el texto de las tareas.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend | HTML5 semántico, Tailwind CSS v4, JavaScript sin librerías (API `fetch`), JSDoc y `// @ts-check` |
| Backend | Node.js, Express 5, `cors`, `dotenv`, `nodemon` (desarrollo) |
| Pruebas | Postman (colección con tests automáticos) |
| Herramientas | Git y GitHub (ramas y Pull Requests), npm, Vercel |

## Arquitectura

```
 NAVEGADOR                                    SERVIDOR (Node.js + Express)
┌──────────────────────────┐                 ┌──────────────────────────────────────────┐
│ index.html               │                 │ index.js: cadena de middlewares          │
│   │                      │                 │   logger → cors → express.json           │
│ js/app.js                │                 │     │                                    │
│ (interfaz y estados)     │                 │   routes/task.routes.js     (¿qué ruta?) │
│   │                      │   HTTP + JSON   │     │                                    │
│ js/api/client.js  ───────┼────────────────▶│   controllers/task.controller.js         │
│ (fetch, errores)  ◀──────┼─────────────────│     │   └─ validators/ (frontera de red) │
└──────────────────────────┘                 │   services/task.service.js  (lógica)     │
                                             │     │                                    │
                                             │   array en memoria (tasks)               │
                                             │                                          │
                                             │ rutaNoEncontrada → manejadorErrores      │
                                             └──────────────────────────────────────────┘
```

- El navegador nunca toca los datos directamente: todo pasa por la API.
- En el frontend, solo `js/api/client.js` sabe que existe un servidor. `app.js` llama a funciones como `apiTareas.crear(...)`.
- En el backend, cada capa solo habla con la de debajo (flujo unidireccional). Los errores suben hasta el manejador global, que decide la respuesta HTTP.

## Estructura del proyecto

```
taskflow/
├── index.html                  # Página principal (estructura y clases de Tailwind)
├── js/
│   ├── app.js                  # Lógica de la interfaz: estado, renderizado, eventos
│   └── api/
│       └── client.js           # Capa de red: único archivo que hace peticiones HTTP
├── src/
│   └── input.css               # Entrada de Tailwind: colores, animaciones y estilos base
├── css/
│   └── output.css              # CSS generado por Tailwind (no editar a mano)
├── server/                     # Backend: API REST con Node.js y Express
│   ├── src/
│   │   ├── index.js            # Punto de entrada: middlewares, rutas y arranque
│   │   ├── config/
│   │   │   └── env.js          # Carga y valida las variables de entorno
│   │   ├── routes/
│   │   │   └── task.routes.js  # Capa de enrutamiento: verbo + URL → controlador
│   │   ├── controllers/
│   │   │   └── task.controller.js  # Capa de controladores: petición → servicio → respuesta
│   │   ├── validators/
│   │   │   └── task.validator.js   # Validación de los datos que llegan por la red
│   │   ├── services/
│   │   │   └── task.service.js # Capa de servicios: lógica de negocio pura
│   │   └── middlewares/
│   │       ├── logger.middleware.js  # Auditoría de cada petición
│   │       └── error.middleware.js   # 404 de rutas y manejador global de errores
│   ├── .env.example            # Plantilla de variables de entorno (el .env real no se sube)
│   ├── package.json            # Dependencias y scripts del servidor
│   └── package-lock.json
├── docs/
│   ├── ai/                     # Documentación del uso de IA en el proyecto
│   ├── postman/                # Colección de Postman con las pruebas de la API
│   ├── backend/capturas/       # Capturas de las pruebas y de los estados de la interfaz
│   └── backend-api.md          # Axios, Postman, Sentry y Swagger: qué son y para qué se usan
├── jsconfig.json               # Permite a VS Code comprobar tipos entre los archivos de js/
├── package.json                # Dependencias del frontend (Tailwind)
├── package-lock.json
├── .gitignore
└── README.md
```

## Cómo ejecutarlo en local

Requisitos: [Node.js](https://nodejs.org) (versión LTS) y Git.

### 1. Clonar el repositorio

```bash
git clone https://github.com/alfredo93rh/taskflow.git
cd taskflow
```

### 2. Arrancar el backend

```bash
cd server
npm install
```

Crea el archivo de variables de entorno a partir de la plantilla:

```bash
# Linux, macOS o Git Bash
cp .env.example .env

# Windows (PowerShell o CMD)
copy .env.example .env
```

Y arranca el servidor en modo desarrollo (se reinicia solo al guardar cambios):

```bash
npm run dev
```

Verás `Servidor de TaskFlow escuchando en http://localhost:3000`. Deja esa terminal abierta.

![Servidor arrancado con nodemon y escuchando en el puerto 3000](docs/backend/capturas/01-servidor-arrancado.png)

Para comprobar que funciona, abre [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health): debe responder `{"estado":"ok"}`.

| Script | Qué hace |
|---|---|
| `npm run dev` | Arranca con `nodemon`, que reinicia el servidor al guardar cambios |
| `npm start` | Arranca con `node`, sin vigilancia (uso normal) |

### 3. Abrir el frontend

Abre `index.html` en el navegador (con doble clic o con una extensión como Live Server). La página pedirá las tareas al servidor.

Solo si vas a modificar estilos, instala las dependencias del frontend y arranca Tailwind en otra terminal, desde la raíz del proyecto:

```bash
npm install
npm run dev
```

> En Windows, si `npm` da un error de "ejecución de scripts deshabilitada", ejecuta una vez en PowerShell:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

### Variables de entorno

Siguiendo la metodología [12-Factor App](https://12factor.net/es/config), la configuración que cambia según el entorno no se escribe en el código: se lee de `server/.env`.

| Variable | Obligatoria | Ejemplo | Descripción |
|---|---|---|---|
| `PORT` | Sí | `3000` | Puerto en el que escucha el servidor |

`server/src/config/env.js` comprueba las variables **antes** de arrancar. Si falta `PORT`, lanza `El puerto no está definido` y el servidor se niega a arrancar (*fail fast*). Si no es un número entero entre 1 y 65535, también. El resto del código nunca lee `process.env`: importa un objeto `config` ya validado y congelado con `Object.freeze`.

![Sin el archivo .env, el servidor se niega a arrancar con el error "El puerto no está definido"](docs/backend/capturas/02-error-sin-puerto.png)

## API REST

URL base: `http://localhost:3000/api/v1`

El prefijo `/v1` versiona la API: si un día cambiara de forma incompatible, se publicaría una `/v2` sin romper los clientes que usan la `/v1`.

### Modelo de una tarea

```json
{
  "id": "0cf10135-6a5b-42e3-95f4-e9afc308c390",
  "texto": "Comprar pan",
  "completada": false,
  "prioridad": "alta",
  "fechaCreacion": "2026-12-11T11:49:14.316Z"
}
```

| Campo | Tipo | Quién lo pone | Reglas |
|---|---|---|---|
| `id` | string (UUID) | Servidor | Generado con `crypto.randomUUID()` |
| `texto` | string | Cliente | Obligatorio, 1 a 100 caracteres. Se recortan los espacios sobrantes |
| `completada` | boolean | Servidor al crear; cliente al modificar | `false` al crear |
| `prioridad` | string | Cliente | `alta`, `media` o `baja`. Si no se envía al crear: `media` |
| `fechaCreacion` | string (ISO 8601) | Servidor | Fecha y hora de creación |

### Endpoints

| Método | Ruta | Descripción | Éxito | Errores |
|---|---|---|---|---|
| `GET` | `/health` | Comprueba que el servidor está vivo | 200 | — |
| `GET` | `/tasks` | Lista todas las tareas (las más recientes primero) | 200 | — |
| `GET` | `/tasks/:id` | Devuelve una tarea | 200 | 404 |
| `POST` | `/tasks` | Crea una tarea | **201** | 400 |
| `PATCH` | `/tasks/:id` | Modifica `texto`, `completada` y/o `prioridad` | 200 | 400, 404 |
| `DELETE` | `/tasks/:id` | Elimina una tarea | **204** (sin cuerpo) | 404 |
| `DELETE` | `/tasks?completada=true` | Elimina todas las completadas | 200 | 400 |

Notas de diseño:

- **POST no es idempotente**: cada envío crea una tarea distinta. Por eso devuelve **201 Created** con la tarea creada.
- **PATCH es una modificación parcial**: solo cambian los campos enviados. Completar una tarea no toca su texto.
- **DELETE devuelve 204 No Content**: éxito sin cuerpo de respuesta.
- **El borrado en bloque exige `?completada=true`**: un `DELETE /tasks` sin parámetro responde 400, para que nadie pueda vaciar la lista por error.
- **No hay PUT** (reemplazo total): el frontend solo necesita cambios parciales, que es lo que hace PATCH.

### Formato de los errores

Todas las respuestas de error son JSON con un único campo `error`:

```json
{ "error": "El campo \"texto\" es obligatorio y debe ser una cadena de texto." }
```

| Código | Cuándo |
|---|---|
| 400 Bad Request | Datos no válidos, campos no permitidos o JSON mal formado |
| 404 Not Found | La tarea no existe o la ruta no existe |
| 413 Payload Too Large | El cuerpo de la petición es demasiado grande |
| 500 Internal Server Error | Fallo inesperado del servidor (sin detalles técnicos) |

### Ejemplos

Con **curl** (Linux, macOS o Git Bash; en PowerShell usa `curl.exe`):

```bash
# Listar las tareas
curl http://localhost:3000/api/v1/tasks

# Crear una tarea
curl -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"texto": "Comprar pan", "prioridad": "alta"}'

# Marcarla como completada (sustituye <id> por el id que devolvió el POST)
curl -X PATCH http://localhost:3000/api/v1/tasks/<id> \
  -H "Content-Type: application/json" \
  -d '{"completada": true}'

# Borrar todas las completadas
curl -X DELETE "http://localhost:3000/api/v1/tasks?completada=true"

# Borrar una tarea (responde 204, sin cuerpo)
curl -i -X DELETE http://localhost:3000/api/v1/tasks/<id>

# Forzar un error: POST sin texto → 400
curl -i -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"prioridad": "alta"}'
```

Con **PowerShell**:

```powershell
# Crear una tarea
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/v1/tasks `
  -ContentType 'application/json' -Body '{"texto":"Comprar pan","prioridad":"alta"}'

# Listar las tareas
Invoke-RestMethod http://localhost:3000/api/v1/tasks
```

Desde **JavaScript** (así lo hace `js/api/client.js`):

```js
const respuesta = await fetch('http://localhost:3000/api/v1/tasks', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ texto: 'Comprar pan', prioridad: 'alta' }),
});
const tarea = await respuesta.json(); // 201 → la tarea creada, con su id
```

## Middlewares

En Express, cada petición recorre una cadena de funciones llamadas **middlewares**, en el orden en que se registran con `app.use()`. Es el patrón de diseño **cadena de responsabilidad** (*chain of responsibility*): cada eslabón recibe la petición (`req`), la respuesta (`res`) y la función `next`, y decide si responde o si cede el control al siguiente con `next()`. Si un middleware no responde ni llama a `next()`, la petición se queda colgada.

Los middlewares permiten separar la **lógica transversal** (*cross-cutting concerns*), que afecta a todas las rutas, de la lógica de negocio de cada una.

Orden de la cadena en `server/src/index.js`:

| # | Middleware | Tipo | Qué hace |
|---|---|---|---|
| 1 | `logger` | Auditoría (propio) | Registra método, URL, código de estado y duración de cada petición |
| 2 | `cors()` | Seguridad | Añade las cabeceras CORS para que el navegador permita al frontend consumir la API |
| 3 | `express.json()` | Parseo | Convierte el cuerpo JSON de la petición en un objeto en `req.body` |
| 4 | Rutas | Enrutamiento | `/api/v1/health` y `/api/v1/tasks` |
| 5 | `rutaNoEncontrada` | Final de cadena (propio) | Si ninguna ruta ha respondido, devuelve un 404 en JSON |
| 6 | `manejadorErrores` | Manejo de errores (propio) | Traduce cualquier error lanzado a una respuesta HTTP |

### Logger de auditoría

```
[POST] /api/v1/tasks - Estado: 201 (1.84ms)
```

![Salida del logger en la terminal tras ejecutar la colección de Postman: una línea por petición con método, URL, código y duración](docs/backend/capturas/06-terminal-logger.png)

Al entrar la petición guarda el instante con `performance.now()` y se suscribe al evento `finish` del *stream* de respuesta nativo de Node. Ese evento se emite cuando la respuesta ya se ha enviado, así que en ese momento se conoce el código de estado final y la duración real. Después llama a `next()` para no bloquear la cadena.

### CORS

El navegador aplica la **política del mismo origen**: una página solo puede leer respuestas de su propio origen (esquema + dominio + puerto). El frontend y la API son orígenes distintos, así que el navegador bloquearía las respuestas si el servidor no lo autoriza. `cors()` añade la cabecera `Access-Control-Allow-Origin` y responde a las peticiones de comprobación previa (*preflight*, método `OPTIONS`) que el navegador envía antes de un POST, PATCH o DELETE con JSON. En desarrollo se permite cualquier origen; en producción se limitaría al dominio del frontend.

### Parseo del cuerpo

`express.json()` lee el flujo de datos de la petición cuando la cabecera es `Content-Type: application/json` y deja el objeto resultante en `req.body`. Si el JSON está mal formado, lanza un error que recoge el manejador global (→ 400).

### Ruta no encontrada

Se registra después de todas las rutas: si la petición llega hasta aquí, nadie la ha atendido. Responde `404 {"error": "No existe la ruta GET /api/v1/tareas"}`, en JSON, en lugar de la página HTML por defecto de Express.

### Manejador global de errores

Express lo reconoce porque recibe **cuatro parámetros** `(err, req, res, next)`. Cuando cualquier middleware o controlador lanza un error, Express se salta el resto de la cadena y salta directamente aquí. Express 5 hace esto también con las funciones `async`, sin necesidad de `try/catch` en cada controlador.

| Error capturado | Respuesta |
|---|---|
| `Error('NOT_FOUND')` lanzado por el servicio | `404` con `"La tarea no existe."` |
| JSON mal formado (`err.type === 'entity.parse.failed'`) | `400` |
| Cuerpo demasiado grande (`err.type === 'entity.too.large'`) | `413` |
| Cualquier otro error (un fallo del programa) | Traza completa con `console.error(err)` en el servidor y `500` con `"Error interno del servidor"` al cliente |

El último caso es una decisión de seguridad: la traza de un error revela rutas de archivos, nombres de funciones y versiones de librerías, información útil para un atacante. Se registra en el servidor para poder depurarlo, pero nunca se envía al cliente.

Si la respuesta ya había empezado a enviarse (`res.headersSent`), el error se delega al manejador por defecto de Express, porque una respuesta a medio enviar no se puede cambiar.

## Arquitectura por capas del backend

El código sigue el principio de **separación de responsabilidades** (*separation of concerns*). Cada capa tiene una única misión y solo llama a la de debajo:

| Capa | Archivo | Responsabilidad | Sabe de HTTP |
|---|---|---|---|
| Enrutamiento | `routes/task.routes.js` | Asociar verbo + URL a un controlador. No toma decisiones | Sí |
| Controladores | `controllers/task.controller.js` | Extraer datos de `req`, validarlos, llamar al servicio y responder con el código exacto | Sí |
| Validación | `validators/task.validator.js` | Comprobar tipos y contenido de los datos recibidos. Funciones puras | No |
| Servicios | `services/task.service.js` | Lógica de negocio y acceso a los datos | **No** |

Ventajas:

- **Testeable**: la capa de servicios no conoce `req`, `res` ni Express; son funciones de JavaScript que reciben datos y devuelven resultados o lanzan errores. Se pueden probar con tests unitarios sin arrancar el servidor.
- **Sustituible**: el array en memoria se puede cambiar por una base de datos tocando solo el servicio. Rutas y controladores no se enteran.
- **Controladores delgados**: cada controlador tiene pocas líneas; la lógica está en el servicio y las reglas de validación en su módulo.

Ejemplo del recorrido de `DELETE /api/v1/tasks/abc` cuando la tarea no existe:

1. El **router** asocia la petición a `eliminarTarea`.
2. El **controlador** llama a `taskService.eliminarTarea('abc')`.
3. El **servicio** no la encuentra y lanza `new Error('NOT_FOUND')`. No sabe qué es un 404.
4. Express lleva el error al **manejador global**, que lo traduce a `404 {"error": "La tarea no existe."}`.

## Validación en la frontera de red

Nunca se confía en los datos del cliente: cualquiera puede enviar peticiones con Postman o curl saltándose el formulario. Antes de llegar al servicio, el controlador pasa `req.body` por el validador, que comprueba:

- Que el cuerpo es un **objeto JSON** (no un array, ni `null`, ni texto).
- Que **no hay campos no permitidos**. Así un cliente no puede fijar `id`, `fechaCreacion` o, al crear, `completada`.
- **Tipos**: `texto` debe ser string, `completada` debe ser boolean, `prioridad` uno de los tres valores.
- **Contenido**: `texto` sin espacios sobrantes, no vacío y de 100 caracteres como máximo (los emojis cuentan como un carácter).
- En PATCH, que llega **al menos un campo**.

Si algo falla, el controlador responde **400** con un mensaje que explica el problema y la petición termina ahí. Si todo es correcto, el servicio recibe los datos **limpios y normalizados**.

El frontend aplica las mismas reglas para avisar al usuario sin esperar al servidor, pero esa validación es solo una comodidad: la que protege los datos es la del servidor.

## Frontend: capa de red y estados de la interfaz

### `js/api/client.js`

Es el único archivo del frontend que hace peticiones HTTP. Expone el objeto `apiTareas` con una función por operación (`obtenerTodas`, `crear`, `actualizar`, `eliminar`, `eliminarCompletadas`) y se encarga de:

- Añadir la cabecera `Content-Type` y convertir el cuerpo a JSON.
- Cortar las peticiones que tardan más de 8 segundos (`AbortSignal.timeout`).
- Convertir **cualquier** fallo en un `ErrorApi` con un mensaje para el usuario y el código HTTP (`estado`, o `0` si no hubo respuesta):
  - Servidor apagado o sin red: `fetch` lanza una excepción → "No se puede conectar con el servidor…".
  - 4xx: se usa el mensaje del campo `error` del servidor.
  - 5xx: mensaje genérico.

`fetch` no lanza error ante un 400 o un 500, solo cuando no hay respuesta. Por eso `client.js` comprueba `respuesta.ok` y convierte los códigos de error en excepciones.

Es un script clásico (no un módulo ES) para que la página funcione también abriendo `index.html` directamente desde el disco. Se carga antes que `app.js`.

### Estados de la interfaz

| Estado | Qué ve el usuario |
|---|---|
| **Cargando** | Indicador "Cargando tareas…" mientras llega la lista; botón "Añadiendo…" durante un POST; la tarea afectada atenuada y con sus botones desactivados mientras se guarda (evita dobles clics). Estadísticas con "–". |
| **Éxito** | La lista de tareas. La pantalla se actualiza con lo que devuelve el servidor. |
| **Error al cargar** | Mensaje en rojo y botón **Reintentar**. No se muestra "No hay tareas", que sería falso. |
| **Error en una acción** | Aviso arriba con el motivo y botón **Cerrar**. Un 400 al crear o editar se muestra junto al campo, conservando el texto escrito. Un 404 recarga la lista. |

Las actualizaciones son **pesimistas**: la interfaz cambia solo cuando el servidor confirma la operación. Es más sencillo y más honesto que cambiar la pantalla antes y deshacer si falla.

Para ver los estados de carga con calma: herramientas de desarrollador (F12) → pestaña *Network* → limitar la velocidad a "3G" y recargar. Para ver el estado de error: parar el servidor con `Ctrl+C` y recargar.

**Cargando.** Red limitada a 3G: la petición `fetch` a `/tasks` (lanzada desde `client.js`) sigue pendiente, la lista muestra el indicador y las estadísticas "–".

![Estado de carga: indicador "Cargando tareas…" mientras la petición fetch aparece como pendiente en las herramientas de desarrollador](docs/backend/capturas/07-ui-cargando.png)

**Éxito.** Las tareas llegan del servidor y se pintan con sus prioridades y estados.

![Estado de éxito: lista con cuatro tareas de distintas prioridades, una completada, y estadísticas actualizadas](docs/backend/capturas/08-ui-exito.png)

**Error.** Con el servidor parado, la interfaz lo explica y ofrece reintentar.

![Estado de error: mensaje "No se puede conectar con el servidor" y botón Reintentar](docs/backend/capturas/09-ui-error-carga.png)

## Pruebas

La carpeta [`docs/postman`](docs/postman/) contiene una colección de Postman con **25 peticiones y 57 tests automáticos**, organizada en tres carpetas:

1. **Flujo principal**: crear, listar, consultar, completar, editar y borrar tareas. Los `id` se guardan en variables de la colección para encadenar las peticiones.
2. **Errores de validación (400)**: POST sin texto, texto vacío, numérico o demasiado largo, prioridad no válida, campos no permitidos, JSON mal formado, PATCH vacío, etc.
3. **Recursos y rutas inexistentes (404)**: GET, PATCH y DELETE de una tarea que no existe, y una ruta mal escrita.

Para ejecutarla: con el servidor arrancado, importar `docs/postman/TaskFlow-API.postman_collection.json` en Postman y pulsar **Run collection**. Debe ejecutarse completa y en orden, porque el flujo principal crea las tareas que usan las demás peticiones.

Resultado de la ejecución completa: 57 tests superados y ningún fallo.

![Resumen del Collection Runner de Postman: 57 tests, 57 superados, 0 fallidos](docs/backend/capturas/03-postman-resumen.png)

### ¿Qué ocurre si se manda un POST sin texto?

El controlador detiene la petición antes de llegar al servicio y responde **400 Bad Request** explicando qué falta. La terminal registra `[POST] /api/v1/tasks - Estado: 400`.

![POST sin el campo texto: Postman muestra 400 Bad Request y el mensaje de error; la terminal registra la petición](docs/backend/capturas/04-postman-post-sin-texto.png)

### ¿Qué responde el servidor a un DELETE de una tarea que no existe?

El servicio lanza `Error('NOT_FOUND')` y el manejador global lo traduce a **404 Not Found** con un mensaje en JSON, sin detalles internos.

![DELETE de una tarea inexistente: Postman muestra 404 Not Found con el mensaje "La tarea no existe."](docs/backend/capturas/05-postman-delete-inexistente.png)

## Despliegue

El frontend está conectado a [Vercel](https://vercel.com). Cada vez que se suben cambios a la rama `main`, Vercel ejecuta `npm install` y `npm run build` y publica la nueva versión automáticamente. Los Pull Requests generan además una vista previa con su propia dirección.

Vercel publica **solo el frontend**. El backend se ejecuta en local, así que la demo muestra el aviso "No se puede conectar con el servidor" salvo que el servidor esté arrancado en el propio equipo de quien la visita.

## Limitaciones

- **Persistencia en memoria**: las tareas viven en un array del servidor y se pierden al reiniciarlo. El siguiente paso sería una base de datos; gracias a la arquitectura por capas, solo cambiaría `task.service.js`.
- **Sin usuarios ni autenticación**: todas las tareas son compartidas por cualquiera que acceda a la API.
- **URL de la API fija**: `js/api/client.js` apunta a `http://localhost:3000`. Para publicar el backend habría que hacerla configurable según el entorno.
- **CORS abierto**: en producción se debería limitar al dominio del frontend.

## Flujo de trabajo

Cada fase se ha desarrollado en una rama propia (`fase-3-css`, `fase-4-js`, `fase-5-extras`, `fase-3-backend`...) y se ha unido a `main` mediante un Pull Request. Los commits siguen el formato de [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `docs:`, `style:`, `chore:`).

## Progreso

- [x] **Fase 1: aplicación frontend**
  - [x] Entorno de trabajo (VS Code, Git y GitHub)
  - [x] Planificación y estructura HTML
  - [x] Diseño CSS, responsive y migración a Tailwind
  - [x] Lógica JavaScript y persistencia
  - [x] Accesibilidad, despliegue y extras
- [x] **Fase 2: integración de IA en el desarrollo**
- [x] **Fase 3: backend con Node.js y Express**
  - [x] A. Infraestructura y variables de entorno
  - [x] B. Arquitectura por capas (rutas, controladores, servicios)
  - [x] C. Manejo global de errores y pruebas de integración
  - [x] D. Consumo de la API desde el frontend

## Documentación adicional

- [`docs/backend-api.md`](docs/backend-api.md): qué son Axios, Postman, Sentry y Swagger, y por qué se usan.
- [`docs/ai`](docs/ai/README.md): cómo se han integrado herramientas de inteligencia artificial (ChatGPT, Claude, Cursor, GitHub Copilot y servidores MCP) en el desarrollo de TaskFlow: comparativas, flujos de trabajo, prompts y reflexiones.

## Autor

Alfredo Ramírez Herrero · [alfredo93rh](https://github.com/alfredo93rh)

Proyecto realizado como parte de mi formación en desarrollo web.
