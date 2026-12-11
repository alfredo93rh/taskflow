# Herramientas del ecosistema de APIs: Axios, Postman, Sentry y Swagger

Este documento explica qué son cuatro herramientas muy usadas al trabajar con APIs REST, qué problema resuelve cada una y cómo encajarían en TaskFlow. Cada una cubre una etapa distinta de la vida de una API:

| Etapa | Pregunta | Herramienta |
|---|---|---|
| Diseñar y documentar | ¿Qué ofrece exactamente la API? | **Swagger / OpenAPI** |
| Consumir | ¿Cómo hablo con la API desde mi código? | **Axios** (o `fetch`) |
| Probar | ¿Responde lo que debe, también cuando algo va mal? | **Postman** |
| Vigilar en producción | ¿Qué está fallando ahora mismo a los usuarios? | **Sentry** |

Información revisada en diciembre de 2026.

---

## 1. Axios

### Qué es

[Axios](https://axios-http.com/) es una **librería de JavaScript para hacer peticiones HTTP**, basada en promesas. Funciona igual en el navegador y en Node.js, y es una de las dependencias más descargadas de npm.

Hace lo mismo que `fetch`, la API nativa que usa TaskFlow en `js/api/client.js`, pero resuelve automáticamente varias tareas que con `fetch` hay que programar a mano.

### Por qué se usa: diferencias con `fetch`

| Tarea | Con `fetch` (nativo) | Con Axios |
|---|---|---|
| Enviar JSON | `JSON.stringify(datos)` y cabecera `Content-Type` a mano | Automático: se pasa el objeto tal cual |
| Leer JSON | `await respuesta.json()` | Automático: la respuesta ya viene en `respuesta.data` |
| Errores HTTP (400, 404, 500) | **No** lanza error: hay que comprobar `respuesta.ok` | Lanza error con cualquier código fuera de 2xx |
| Tiempo máximo de espera | `AbortSignal.timeout(ms)` | Opción `timeout` |
| URL base común | Concatenar a mano | Instancia con `baseURL` |
| Lógica común a todas las peticiones (añadir un token, registrar errores) | Función envoltorio propia | **Interceptores** de petición y de respuesta |
| Progreso de subida de archivos | No disponible de forma sencilla | `onUploadProgress` |
| Instalación | Ninguna: viene con el navegador y con Node | `npm install axios` |

### Cómo quedaría el cliente de TaskFlow con Axios

Versión actual con `fetch` (resumida):

```js
const respuesta = await fetch(URL_BASE, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ texto, prioridad }),
  signal: AbortSignal.timeout(8000),
});
if (!respuesta.ok) {
  const datos = await respuesta.json();
  throw new ErrorApi(datos.error, respuesta.status);
}
return respuesta.json();
```

Equivalente con Axios:

```js
const api = axios.create({
  baseURL: 'http://localhost:3000/api/v1',
  timeout: 8000,
});

// Interceptor: convierte cualquier error en un ErrorApi, en un único sitio
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    if (!error.response) {
      throw new ErrorApi('No se puede conectar con el servidor.', 0);
    }
    throw new ErrorApi(error.response.data?.error ?? 'Error del servidor', error.response.status);
  },
);

const { data: tarea } = await api.post('/tasks', { texto, prioridad });
```

### Por qué TaskFlow usa `fetch` y no Axios

- **Sin dependencias**: el frontend de TaskFlow es JavaScript sin librerías y no tiene un paso de empaquetado (*bundler*). Usar Axios obligaría a cargarlo desde un CDN o a montar un empaquetador.
- **Es suficiente**: `client.js` ya resuelve en unas pocas líneas lo que aportaría Axios (JSON, `timeout`, errores HTTP), y además sirve para aprender qué hace la librería por debajo.
- **Menos superficie de ataque**: cada dependencia es código de terceros que se ejecuta en tu proyecto (ver el apartado siguiente).

En proyectos grandes, con muchas llamadas, autenticación por tokens o subida de archivos, Axios ahorra mucho código repetido y por eso es tan popular.

### A tener en cuenta: el ataque a Axios de marzo de 2026

Axios es un buen ejemplo de **ataque a la cadena de suministro** (*supply chain attack*). El 30 y 31 de marzo de 2026, un atacante robó las credenciales de npm de uno de sus mantenedores principales y publicó dos versiones maliciosas, **1.14.1** y **0.30.4**. Estas versiones añadían una dependencia falsa que, al ejecutar `npm install`, instalaba un troyano de acceso remoto (RAT) en Windows, macOS y Linux. Estuvieron publicadas unas horas antes de ser detectadas y retiradas.

Lecciones prácticas para cualquier proyecto con npm:

- Subir siempre al repositorio el **`package-lock.json`**, para instalar versiones exactas y conocidas, no "la última que haya".
- Revisar periódicamente con **`npm audit`**.
- Preferir `npm ci` en entornos automáticos: instala exactamente lo que dice el `package-lock.json`.
- No añadir dependencias que no aportan valor real. Cada una es confianza depositada en terceros.

---

## 2. Postman

### Qué es

[Postman](https://www.postman.com/) es una **aplicación para trabajar con APIs**: enviarles peticiones, organizarlas, automatizar pruebas y documentarlas. Es la herramienta de referencia en la industria para probar APIs REST.

### Por qué se usa

Un navegador, desde la barra de direcciones, solo sabe hacer peticiones **GET** sin cuerpo. Para probar un POST con JSON, un PATCH o un DELETE hace falta un **cliente HTTP**. Postman lo ofrece con interfaz gráfica y añade:

- **Peticiones configurables**: método, URL, cabeceras y cuerpo. Muestra el código de estado, el tiempo, el tamaño, las cabeceras y el cuerpo de la respuesta.
- **Colecciones**: peticiones guardadas y organizadas en carpetas. Se exportan como un archivo JSON que se puede versionar en Git y compartir.
- **Variables**: valores como `{{baseUrl}}` que se sustituyen al enviar. Permiten cambiar de entorno (local, pruebas, producción) sin tocar cada petición, y pasar datos de una petición a otra (por ejemplo, el `id` de una tarea recién creada).
- **Tests automáticos**: scripts en JavaScript que comprueban cada respuesta:
  ```js
  pm.test('Estado 201', () => pm.response.to.have.status(201));
  ```
- **Collection Runner**: ejecuta la colección completa en orden y muestra un resumen de tests superados y fallidos.
- **Ejecución desde la terminal** (Postman CLI o Newman): permite lanzar las mismas pruebas en un sistema de integración continua cada vez que se sube código.
- **Importar especificaciones OpenAPI**: genera automáticamente una colección a partir de un documento de Swagger/OpenAPI (ver apartado 4).

### Cómo se usa en TaskFlow

La colección [`docs/postman/TaskFlow-API.postman_collection.json`](postman/TaskFlow-API.postman_collection.json) contiene 25 peticiones con 57 tests, en tres carpetas: flujo principal, errores de validación (400) y recursos inexistentes (404). No solo comprueba que la API funciona cuando todo va bien, sino también que **falla como debe**: que un POST sin texto devuelve 400 o que borrar una tarea inexistente devuelve 404.

### Plan gratuito y alternativas

Con los planes de Postman de 2026, el plan gratuito está limitado a un único usuario, y la documentación oficial indica que las ejecuciones manuales del Collection Runner son ilimitadas. Para trabajar en equipo hace falta un plan de pago.

Alternativas: **Thunder Client** (extensión de VS Code), **Insomnia**, **Bruno** (guarda las colecciones como archivos de texto en el propio repositorio) o, desde la terminal, **curl**.

---

## 3. Sentry

### Qué es

[Sentry](https://sentry.io/) es una plataforma de **monitorización de errores y rendimiento** para aplicaciones en producción. Se integra en el código mediante un SDK y envía a un panel web cada error que ocurre, con todo el contexto necesario para corregirlo.

### Qué problema resuelve

El manejador global de errores de TaskFlow hace `console.error(err)` y responde 500 al cliente. En local funciona porque estás mirando la terminal. Pero en un servidor real:

- Nadie está mirando la consola. Un error puede repetirse miles de veces sin que te enteres.
- Los registros se pierden al reiniciar o se mezclan con miles de líneas más.
- Los errores del **frontend** ocurren en el navegador de cada usuario: el servidor ni siquiera llega a verlos.

Sentry centraliza todo eso:

- **Captura automática** de excepciones no controladas, en el backend y en el frontend.
- **Agrupación**: mil apariciones del mismo error se muestran como un único problema con un contador, no como mil avisos.
- **Contexto**: traza completa (*stack trace*), petición HTTP que lo causó, navegador o versión de Node, versión de la aplicación (*release*) y los pasos previos (*breadcrumbs*).
- **Alertas** por correo u otros canales cuando aparece un error nuevo o se dispara uno existente.
- **Rendimiento** (*tracing*): qué peticiones o funciones son lentas.

### Cómo encajaría en TaskFlow

1. Instalar el SDK en el servidor: `npm install @sentry/node`.
2. Guardar la clave del proyecto de Sentry (el **DSN**) en `server/.env`, nunca en el código, siguiendo el mismo criterio 12-Factor que `PORT`. Y añadir su validación a `config/env.js`.
3. Inicializar Sentry **lo antes posible**, antes de cargar Express, normalmente en un archivo `instrument.js` que se carga el primero:
   ```js
   // server/src/instrument.js (se carga el primero en index.js)
   const config = require('./config/env'); // carga y valida .env, incluido SENTRY_DSN
   const Sentry = require('@sentry/node');

   Sentry.init({ dsn: config.sentryDsn });
   ```
4. La integración con Express viene activada por defecto. En versiones anteriores del SDK se registraba un manejador con `Sentry.setupExpressErrorHandler(app)` después de las rutas; la documentación actual indica que ya no es necesario. Por defecto **solo informa de los errores 5xx** (y de los que no tienen código), no de los 4xx. Es lo correcto: un 400 es un error del cliente, no un fallo del programa.
5. Nuestro `manejadorErrores` seguiría igual: Sentry informa al equipo y el manejador responde al usuario.

En el frontend se haría lo mismo con el SDK del navegador, para enterarse de los errores de JavaScript que sufren los usuarios.

Precauciones: no enviar datos personales innecesarios (correos, contraseñas, tokens) en el contexto de los errores, y revisar qué recoge el SDK por defecto.

### Plan gratuito

Sentry tiene un plan gratuito para desarrolladores individuales (*Developer*): un usuario y un cupo mensual de errores (5.000 al mes en el momento de escribir esto), suficiente para proyectos personales.

Alternativas: **GlitchTip** y **Bugsink** (compatibles con los SDK de Sentry y autoalojables), **Rollbar**, **Datadog** o **New Relic**.

---

## 4. Swagger y OpenAPI

### Qué son (y en qué se diferencian)

Se confunden a menudo, pero no son lo mismo:

- **OpenAPI** es una **especificación estándar** para describir APIs REST en un archivo YAML o JSON: qué rutas hay, qué métodos aceptan, qué parámetros y cuerpos esperan, qué respuestas devuelven y con qué códigos. Antes se llamaba *Swagger Specification*. En 2015 se donó a la OpenAPI Initiative (Linux Foundation) y pasó a llamarse OpenAPI. La versión más reciente es la **3.2.0**; la 3.1 es la que tiene más soporte en las herramientas.
- **Swagger** es hoy el nombre de un **conjunto de herramientas** (de la empresa SmartBear) que trabajan con documentos OpenAPI:
  - **Swagger UI**: genera una página web de documentación **interactiva** a partir del documento. Permite probar cada endpoint desde el navegador con el botón *Try it out*.
  - **Swagger Editor**: editor con validación en tiempo real para escribir el documento.
  - **Swagger Codegen**: genera código de clientes y servidores a partir del documento.

En resumen: **OpenAPI es el contrato; Swagger, las herramientas que lo leen.**

### Por qué se usa

- **Una única fuente de verdad**: el documento OpenAPI es el contrato entre backend y frontend. Si el frontend sabe qué esperar, cada equipo puede trabajar por separado.
- **Documentación siempre accesible e interactiva**: en vez de un README que se queda desactualizado, una página donde se ve y se prueba cada endpoint.
- **Lo entienden las máquinas**: a partir del documento se pueden generar clientes en muchos lenguajes, servidores de prueba (*mocks*), validaciones automáticas de peticiones y respuestas, y colecciones de Postman.
- **Diseño primero** (*design-first*): se puede escribir el contrato antes de programar y revisarlo en equipo.

### Ejemplo: parte de la API de TaskFlow en OpenAPI

```yaml
openapi: 3.1.0
info:
  title: TaskFlow API
  version: 1.0.0
servers:
  - url: http://localhost:3000/api/v1
paths:
  /tasks:
    get:
      summary: Lista todas las tareas
      responses:
        '200':
          description: Lista de tareas, de la más reciente a la más antigua
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Tarea' }
    post:
      summary: Crea una tarea
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [texto]
              additionalProperties: false
              properties:
                texto: { type: string, minLength: 1, maxLength: 100 }
                prioridad: { type: string, enum: [alta, media, baja], default: media }
      responses:
        '201':
          description: Tarea creada
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Tarea' }
        '400':
          description: Datos no válidos
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Error' }
components:
  schemas:
    Tarea:
      type: object
      properties:
        id: { type: string, format: uuid }
        texto: { type: string }
        completada: { type: boolean }
        prioridad: { type: string, enum: [alta, media, baja] }
        fechaCreacion: { type: string, format: date-time }
    Error:
      type: object
      properties:
        error: { type: string }
```

Fíjate en que las reglas del validador de TaskFlow (texto obligatorio, máximo 100 caracteres, prioridad con tres valores, campos extra no permitidos) quedan escritas en el propio contrato.

### Cómo se integraría en TaskFlow

1. Escribir el documento completo en `server/openapi.yaml`.
2. Servir la documentación interactiva desde el propio servidor con el paquete `swagger-ui-express`, por ejemplo en `http://localhost:3000/api/docs`.
3. Importar el mismo documento en Postman para generar la colección automáticamente.

---

## Resumen

| | Axios | Postman | Sentry | Swagger / OpenAPI |
|---|---|---|---|---|
| **Qué es** | Librería de peticiones HTTP | Aplicación para probar APIs | Plataforma de monitorización de errores | Especificación (OpenAPI) y herramientas (Swagger) para describir APIs |
| **Dónde se usa** | En el código del cliente (frontend o Node) | En el equipo del desarrollador o en CI | En producción (backend y frontend) | En el diseño y la documentación |
| **Problema que resuelve** | Código repetitivo al hacer peticiones | Probar la API sin tener el frontend, y automatizar las pruebas | Enterarse de los errores reales de los usuarios | Saber exactamente qué ofrece la API, con un contrato común |
| **En TaskFlow** | No; se usa `fetch` (`js/api/client.js`) | Sí: `docs/postman/` | No (mejora futura) | No (mejora futura) |

## Fuentes

- Axios: documentación oficial, [axios-http.com](https://axios-http.com/docs/intro) y [repositorio en GitHub](https://github.com/axios/axios).
- Ataque a Axios de marzo de 2026: [Trend Micro](https://www.trendmicro.com/es_es/research/26/c/axios-npm-package-compromised.html), [Malwarebytes](https://www.malwarebytes.com/market-insights/news/2026/03/axios-supply-chain-attack-chops-away-at-npm-trust), [SANS Institute](https://sans.org/blog/axios-npm-supply-chain-compromise-malicious-packages-remote-access-trojan) y [Cyber Security Agency of Singapore](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-002/).
- Postman: [documentación de uso de recursos](https://learning.postman.com/docs/billing/resource-usage) y [planes](https://learning.postman.com/docs/billing/about-plans).
- Sentry: [integración con Express](https://docs.sentry.io/platforms/javascript/guides/node/configuration/integrations/express/), [guía de Express](https://docs.sentry.io/platforms/javascript/guides/express/) y [precios](https://sentry.io/pricing/).
- OpenAPI y Swagger: [especificación OpenAPI 3.2.0](https://spec.openapis.org/oas/v3.2.0.html), [anuncio de soporte de OpenAPI 3.2.0 en Swagger](https://swagger.io/blog/swagger-launches-support-for-openapi-3-2-0/) y [Swagger UI](https://github.com/swagger-api/swagger-ui).
