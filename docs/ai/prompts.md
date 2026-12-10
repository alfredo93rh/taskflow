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

Consiste en indicar al asistente **qué papel debe adoptar** (por ejemplo, «revisor de código senior especializado en accesibilidad») junto con los **criterios** que debe seguir y el **formato** de la respuesta. Así se centra en lo que interesa y evita respuestas genéricas.

En el experimento P2 de la fase 5, el mismo código revisado con «Revisa este código» recibió un «8,5/10» sin detectar el fallo real, mientras que con el rol de experto en accesibilidad, criterios WCAG y formato de tabla se encontró el `aria-label` mal colocado. Detalle en [experimentos.md](experimentos.md).

### Few-shot prompting

Consiste en incluir en el prompt **algunos ejemplos** del resultado que se espera, para que el modelo imite su formato, tono y longitud. Es la técnica adecuada cuando importa seguir una convención concreta.

En el experimento P1 de la fase 5, sin ejemplos el mensaje de commit no seguía el formato del proyecto; con tres commits reales como ejemplo, la respuesta fue exactamente `fix: estilos del botón Borrar completadas (fase 4)`. Detalle en [experimentos.md](experimentos.md).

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

### P-12 a P-16 · Segunda ronda con ChatGPT en modo «Pensar»
- **Fase:** 2
- **Herramienta:** ChatGPT (plan gratuito, modo «Pensar»)
- **Técnica:** mismos prompts literales que en la primera ronda (C1, C3, G1, G2, G3)
- **Objetivo:** comprobar cuánto cambian los resultados al activar el razonamiento.
- **Resultado:** casos obligatorios 13/13. Media de los cinco prompts: 4,65, frente a 4,15 sin «Pensar» y 4,45 de Claude.
- **Valoración:** el mismo prompt da resultados muy distintos según el modo del modelo. Al documentar una comparativa hay que indicar siempre el plan y el modo usados.

### P-17 a P-24 · Ejercicios con Cursor
- **Fase:** 3
- **Herramienta:** Cursor (plan gratuito, modelo Grok 4.7)
- **Técnica:** preguntas con archivos como contexto (`@app.js`) en modo *Ask*; peticiones sobre código seleccionado y una funcionalidad con requisitos detallados en modo *Agent*.
- **Objetivo:** probar el chat contextual (1.1–1.4), la edición de código concreto (2.1–2.3) y los cambios en varios archivos (3).
- **Prompts:** recogidos literalmente en [flujo-trabajo-cursor.md](flujo-trabajo-cursor.md).
- **Resultado:** todas las respuestas y cambios fueron correctos en lo esencial. Los fallos vinieron de seguir el prompt al pie de la letra.
- **Valoración:** una lista de requisitos concretos (ejercicio 3) dio un resultado completo a la primera. En cambio, un prompt con una premisa falsa (2.2) se ejecutó sin cuestionarlo. Antes de pedir un cambio conviene comprobar que la petición tiene sentido.

### P-25 · Propuesta de refactorización antes de aplicar cambios
- **Fase:** 4
- **Herramienta:** Claude (Opus 5.5)
- **Técnica:** pedir primero un análisis y una lista de cambios, y aplicar solo los aprobados.
- **Objetivo:** refactorizar `app.js`, mejorar las validaciones y documentarlo con JSDoc.
- **Resultado:** 5 refactorizaciones, 4 validaciones que corrigen fallos reales y JSDoc en las 28 funciones. 26/26 pruebas automáticas correctas.
- **Valoración:** separar «proponer» de «aplicar» permitió decidir cada cambio, por ejemplo no rechazar tareas duplicadas. Se evita así el problema de la fase 3, donde la IA ejecutaba el prompt al pie de la letra.

### P-26 a P-30 · Consultas contextuales con el servidor MCP
- **Fase:** 4
- **Herramienta:** Claude Desktop con el servidor MCP `filesystem`
- **Técnica:** preguntas en lenguaje natural sin adjuntar ni pegar archivos; la IA los lee a través del servidor.
- **Prompts:** recogidos en [refactorizacion-mcp.md](refactorizacion-mcp.md).
- **Resultado:** 5 de 5 consultas correctas, con un error de interpretación en M3.
- **Valoración:** las preguntas que obligan a cruzar varios archivos («¿el README describe lo que hace el código?») son las que más aprovechan el acceso al proyecto.

### P-31 a P-34 · Experimentos de ingeniería de prompts
- **Fase:** 5
- **Herramienta:** ChatGPT (plan gratuito, sin «Pensar»)
- **Técnicas:** few-shot (P1) y rol con criterios y formato de salida (P2), cada uno comparado con un prompt simple.
- **Prompts y resultados:** en [experimentos.md](experimentos.md).
- **Valoración:** con ejemplos, el formato fue exacto; con rol y criterios, apareció el fallo real que la versión simple no vio.

### P-35 · Reto con IA: `formatearFechaRelativa`
- **Fase:** 5
- **Herramienta:** ChatGPT (plan gratuito, sin «Pensar»)
- **Técnica:** especificación detallada de las reglas, incluido el caso difícil («ayer» por días de calendario).
- **Resultado:** 16/16 pruebas a la primera en ~18 s, frente a 0/16 en más de 30 min sin IA.
- **Valoración:** describir bien el problema fue tan importante como la IA: la regla difícil estaba explicada en el prompt.

### P-36 a P-41 · Ejercicios con GitHub Copilot
- **Fase:** 5
- **Herramienta:** GitHub Copilot (plan gratuito, Copilot Fusion), permisos manuales.
- **Técnica:** los mismos tres tipos de ejercicio que con Cursor (pregunta en el chat, edición sobre una selección y tarea de agente con requisitos), más dos correcciones iterativas.
- **Prompts y resultados:** en [reflexion-final.md](reflexion-final.md).
- **Valoración:** las correcciones funcionaron mejor cuando el prompt **explicaba la causa del fallo** («el span rompe el selector peer-checked porque…»). En la edición sobre el código, lo que no se selecciona no se cambia.
