# Integración de herramientas de IA en TaskFlow

Esta carpeta documenta cómo he incorporado asistentes de inteligencia artificial a mi flujo de desarrollo, usando TaskFlow como proyecto de prácticas.

## Contexto del proyecto

TaskFlow es una aplicación web de gestión de tareas hecha con HTML5, Tailwind CSS v4 y JavaScript sin librerías. Guarda los datos en LocalStorage y se despliega en Vercel. La lógica está en `js/app.js`.

## Índice

| Archivo | Contenido | Fase |
|---|---|---|
| [comparativa-asistentes.md](comparativa-asistentes.md) | ChatGPT frente a Claude: explicaciones, detección de errores y generación de código | 2 |
| [flujo-trabajo-cursor.md](flujo-trabajo-cursor.md) | Uso de Cursor: chat contextual, edición inline, Composer y atajos | 3 |
| [refactorizacion-mcp.md](refactorizacion-mcp.md) | Refactorización de TaskFlow, validaciones, JSDoc y servidores MCP | 4 |
| [anexos/fase-2](anexos/fase-2/) | Respuestas originales de ChatGPT y Claude y archivos generados | 2 |
| [anexos/fase-3](anexos/fase-3/) | Respuestas del chat de Cursor y capturas de los ejercicios | 3 |
| [anexos/fase-4](anexos/fase-4/) | Pruebas automáticas, respuestas de las consultas MCP y capturas | 4 |
| [anexos/fase-5](anexos/fase-5/) | Respuestas de los experimentos de prompts, reto de la fecha, pruebas, capturas de las ampliaciones y de Copilot | 5 |
| [prompts.md](prompts.md) | Registro de prompts y técnicas de ingeniería de prompts (roles, few-shot) | 2–5 |
| [experimentos.md](experimentos.md) | Problemas resueltos con y sin IA, y nuevas funciones de TaskFlow | 5 |
| [reflexion-final.md](reflexion-final.md) | Riesgos, beneficios y comparativa GitHub Copilot frente a Cursor | 5 |

## Progreso

- [x] Fase 1: espacio de documentación
- [x] Fase 2: comparativa de asistentes
- [x] Fase 3: flujo de trabajo con Cursor
- [x] Fase 4: refactorización y servidores MCP
- [x] Fase 5: ingeniería de prompts, experimentos y reflexión final

## Herramientas utilizadas

| Herramienta | Uso | Estado |
|---|---|---|
| ChatGPT | Comparativa de asistentes | Usado (plan gratuito, con y sin modo «Pensar») |
| Claude | Comparativa de asistentes y apoyo en el desarrollo | En uso (Pro, Opus 5.5) |
| Cursor | Editor con IA integrada | Usado (plan gratuito, modelo Grok 4.7) |
| GitHub Copilot | Comparativa con Cursor | Usado (plan gratuito, Copilot Fusion) |
| Servidor MCP (sistema de archivos) | Consultas contextuales sobre el repositorio | Usado (Claude Desktop) |

## Criterios de documentación

- Cada prompt se registra en `prompts.md` con su objetivo, la herramienta usada y el resultado.
- Se indica siempre qué parte del código ha sido generada o modificada con ayuda de IA.
- Todo el código propuesto por una IA se revisa y se prueba antes de integrarlo.
