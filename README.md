# Taskflow

Aplicación web para gestionar tareas: añadir, completar, filtrar y consultar estadísticas en tiempo real.

> Estado del proyecto: en desarrollo.

## Características previstas

- Añadir tareas mediante un formulario.
- Marcar tareas como pendientes o completadas.
- Filtrar por todas, pendientes o completadas.
- Panel lateral con estadísticas en tiempo real.
- Datos guardados en el navegador (LocalStorage).
- Diseño adaptado a móvil (responsive).

## Tecnologías

- HTML5
- Tailwind CSS v4
- JavaScript
- Node.js y npm (para compilar Tailwind)
- Git y GitHub
- Vercel (despliegue)

## Estructura del proyecto

```
taskflow/
├── index.html          # Página principal (estructura y clases de Tailwind)
├── src/
│   └── input.css       # Entrada de Tailwind: colores propios y estilos base
├── css/
│   └── output.css      # CSS generado por Tailwind (no editar a mano)
├── js/                 # Lógica de la aplicación (fase 4)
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

Los estilos se escriben como clases de Tailwind directamente en `index.html`. Los colores propios están definidos en `src/input.css`. El archivo `css/output.css` se genera automáticamente cada vez que guardas: no se edita a mano.

> En Windows, si `npm` da un error de "ejecución de scripts deshabilitada", ejecuta una vez en PowerShell:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

## Progreso

- [x] Fase 1: entorno de trabajo (VS Code, Git y GitHub)
- [x] Fase 2: planificación y estructura HTML
- [x] Fase 3: diseño CSS, responsive y migración a Tailwind
- [ ] Fase 4: lógica JavaScript y persistencia
- [ ] Fase 5: accesibilidad, despliegue y extras

## Autor

Alfredo Ramírez Herrero · [alfredo93rh](https://github.com/alfredo93rh)

Proyecto realizado como parte de mi formación en desarrollo web.