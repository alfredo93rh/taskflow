# Taskflow

Aplicación web para gestionar tareas: añadir, editar, completar, eliminar, buscar, filtrar por estado y por prioridad, y consultar estadísticas en tiempo real.

**Demo en vivo:** [https://taskflow-alfredo93rh.vercel.app](https://taskflow-alfredo93rh.vercel.app)

> Estado del proyecto: terminado.

## Características

- Añadir tareas mediante un formulario, con prioridad alta, media o baja.
- Consultar cuánto tiempo hace que se creó cada tarea.
- Tareas ordenadas automáticamente por prioridad.
- Marcar tareas como completadas (se muestran tachadas), volver a dejarlas pendientes y eliminarlas.
- Editar el texto de una tarea con el botón «Editar» (Enter guarda y Escape cancela).
- Borrar de una vez todas las tareas completadas, pidiendo confirmación antes.
- Filtrar por estado (todas, pendientes o completadas) y por prioridad, con el número de tareas pendientes de cada prioridad. Los dos filtros se combinan.
- Buscar tareas mientras se escribe, sin distinguir mayúsculas ni tildes.
- Validación del texto (vacío, solo espacios o más de 100 caracteres) con mensajes de error accesibles, al añadir y al editar.
- Carga robusta de los datos guardados: si alguna tarea está dañada, se descarta solo esa.
- Panel de estadísticas actualizado en tiempo real.
- Datos guardados en el navegador con LocalStorage: no se pierden al cerrar la página.
- Diseño adaptado a móvil y escritorio (responsive, *mobile first*).
- Accesible: uso completo con teclado, foco visible, atributos ARIA y avisos para lectores de pantalla.
- Animaciones suaves que respetan la preferencia del sistema de reducir movimiento.
- Protección contra inyección de código (XSS) al mostrar el texto de las tareas.

## Tecnologías

- HTML5 semántico
- Tailwind CSS v4
- JavaScript (sin librerías), documentado con JSDoc y comprobado con `// @ts-check`
- Node.js y npm (para compilar Tailwind)
- Git y GitHub (control de versiones, ramas y Pull Requests)
- Vercel (despliegue automático)

## Estructura del proyecto

```
taskflow/
├── index.html          # Página principal (estructura y clases de Tailwind)
├── js/
│   └── app.js          # Lógica de la aplicación
├── src/
│   └── input.css       # Entrada de Tailwind: colores, animaciones y estilos base
├── css/
│   └── output.css      # CSS generado por Tailwind (no editar a mano)
├── docs/
│   └── ai/             # Documentación del uso de IA en el proyecto
├── package.json        # Dependencias y comandos del proyecto
├── package-lock.json   # Versiones exactas instaladas
├── .gitignore
└── README.md
```

## Cómo ejecutarlo en local

Requisitos: [Node.js](https://nodejs.org) (versión LTS) y Git.

1. Clona el repositorio:
   ```bash
   git clone https://github.com/alfredo93rh/taskflow.git
   ```
2. Entra en la carpeta:
   ```bash
   cd taskflow
   ```
3. Instala las dependencias (solo la primera vez, o tras un `git pull` que cambie `package.json`):
   ```bash
   npm install
   ```
4. Arranca Tailwind en modo vigilancia y deja la terminal abierta:
   ```bash
   npm run dev
   ```
5. Abre `index.html` en el navegador.

Los estilos se escriben como clases de Tailwind en `index.html` y `js/app.js`. Los colores propios y la animación están en `src/input.css`. El archivo `css/output.css` se genera automáticamente: no se edita a mano.

> En Windows, si `npm` da un error de "ejecución de scripts deshabilitada", ejecuta una vez en PowerShell:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

## Despliegue

El proyecto está conectado a [Vercel](https://vercel.com). Cada vez que se suben cambios a la rama `main`, Vercel ejecuta `npm install` y `npm run build` y publica la nueva versión automáticamente. Los Pull Requests generan además una vista previa con su propia dirección.

## Limitaciones

Las tareas se guardan en el LocalStorage del navegador de cada usuario: no se sincronizan entre dispositivos ni navegadores, y se pierden si se borran los datos del navegador. Compartirlas requeriría un servidor con base de datos y un sistema de usuarios.

## Flujo de trabajo

Cada fase se ha desarrollado en una rama propia (`fase-3-css`, `fase-4-js`, `fase-5-extras`) y se ha unido a `main` mediante un Pull Request.

## Progreso

- [x] Fase 1: entorno de trabajo (VS Code, Git y GitHub)
- [x] Fase 2: planificación y estructura HTML
- [x] Fase 3: diseño CSS, responsive y migración a Tailwind
- [x] Fase 4: lógica JavaScript y persistencia
- [x] Fase 5: accesibilidad, despliegue y extras

## Integración de IA en el desarrollo

La carpeta [`docs/ai`](docs/ai/README.md) documenta cómo se han integrado herramientas de inteligencia artificial (ChatGPT, Claude, Cursor, GitHub Copilot y servidores MCP) en el desarrollo de TaskFlow: comparativas, flujos de trabajo, prompts y reflexiones.

## Autor

Alfredo Ramírez Herrero · [alfredo93rh](https://github.com/alfredo93rh)

Proyecto realizado como parte de mi formación en desarrollo web.