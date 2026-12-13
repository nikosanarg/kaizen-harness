# encabezado

Arma la línea con que empieza cada mensaje al usuario, regla de `dev-workflow.md`:

```
[13/12/2026, 12:19] OPUS 5.5 MEDIUM - SUBAG: OPUS 5.5 LOW ---
```

El modelo y el esfuerzo salen del registro de la sesión: lo que contestó de verdad la última vez. Por eso un cambio de
modelo se ve recién en el mensaje siguiente. `SUBAG` es con qué se lanzan los subagentes por defecto, haya o no
alguno trabajando: lo del último lanzado en la sesión o, si no hubo, lo que heredaría uno nuevo. Lo que no se puede leer
sale como `?`, y lo completa la sesión.

**¿El proyecto ya lo tiene?** Sí, si al empezar el turno llega una línea "Encabezado de este mensaje". Si no llega:

- **Con el plugin del harness:** no hay que hacer nada, viene en `hooks/hooks.json`.
- **Sesiones en la nube:** copiar `templates/claude-hook/kaizen-harness.mjs` a `.claude/hooks/` del repo y sumar a su
  `.claude/settings.json` el `UserPromptSubmit` de `templates/claude-hook/settings.json`.
- **Una máquina sin el plugin:** en la configuración del usuario, un `UserPromptSubmit` que corra
  `node <ruta al harness>/herramientas/encabezado/encabezado.mjs`.
- **Otro agente, o sin hooks:** alcanza con leer la regla; la sesión arma la línea a mano.

Un proyecto que ya inyectaba sólo la hora reemplaza ese hook por éste: con los dos llegan dos líneas distintas.
