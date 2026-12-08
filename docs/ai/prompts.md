# Registro de prompts

Todos los prompts relevantes usados durante el proyecto, con su resultado.

## Plantilla de registro

```
### P-XX · Título breve
- Fase:
- Herramienta:
- Técnica: (directo, rol, few-shot, paso a paso…)
- Objetivo:
- Prompt:
- Resultado:
- Valoración:
```

## Técnicas de ingeniería de prompts

### Definición de roles

_Pendiente (fase 5)._

### Few-shot prompting

_Pendiente (fase 5)._

## Prompts utilizados

### P-01 · Crear la estructura de documentación
- **Fase:** 1
- **Herramienta:** Claude
- **Técnica:** petición directa con contexto del proyecto
- **Objetivo:** crear la carpeta `docs/ai` con los archivos base para documentar el uso de IA.
- **Prompt:** «Empezamos de cero por la fase 1: crea la carpeta docs/ai con archivos markdown para comparativas, flujos de trabajo, prompts y reflexiones.»
- **Resultado:** estructura inicial de seis archivos con plantillas por fase.
- **Valoración:** útil. La estructura se usó sin cambios y sirvió de guía para el resto de fases.

### P-02 a P-11 · Batería de la comparativa ChatGPT frente a Claude
- **Fase:** 2
- **Herramientas:** ChatGPT y Claude
- **Técnica:** petición directa, mismo prompt en ambos asistentes
- **Objetivo:** comparar explicaciones de conceptos (C1–C3), detección de errores (E1–E4) y generación de funciones (G1–G3).
- **Prompts:** recogidos literalmente en [comparativa-asistentes.md](comparativa-asistentes.md).
- **Resultado:** ambos asistentes detectaron los 8 errores introducidos y superaron los 14 casos de prueba obligatorios. Puntuación media: ChatGPT 4,22 y Claude 4,55.
- **Valoración:** los prompts con un contexto concreto («a un amigo que la abre por primera vez le sale la página en blanco») dieron diagnósticos muy precisos en ambos. Pedir «encuentra todos los errores» animó a los dos a buscar problemas adicionales (prioridades desconocidas). Detalle completo en la comparativa.
