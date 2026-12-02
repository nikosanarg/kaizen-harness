# vigia

Escucha las líneas de trabajo de los frentes sin consumir contexto. Termina cuando **todos**
publicaron su cambio de cierre, es decir, cuando la punta de cada rama es un commit con asunto
`HANDOFF: ...`. Que el proceso termine es lo que despierta a quien coordina. La regla que
aplica está en `skills/parallelize` ("Esperar no es trabajo").

```bash
vigia.sh [-u] [-i SEGUNDOS] [-m MINUTOS] <repo>:<rama> [<repo>:<rama> ...]
```

- `-u` termina con el primer frente que cierra. Es para la excepción: un frente del que dependen
  los demás, o un arreglo urgente que no puede esperar a la tanda.

- `<repo>` es un clon con remoto `origin`: el repositorio donde el frente deja su feedback.
- `-i` es el intervalo entre vueltas. Por defecto, 90 segundos.
- `-m` es el tope de espera. Por defecto, 110 minutos.

Lo que imprime al terminar, con su código de salida:

| Código | Salida | Qué sigue |
|---|---|---|
| 0 | Una línea `LISTO <repo> <rama> <sha> <asunto>` por frente | Leer los feedbacks e integrar la tanda entera, con una sola corrida de la batería. Con `-u`, una sola línea: integrar ese frente y relanzar con los demás. |
| 3 | `SIN NOVEDAD ...`, con cuántos cerraron y cuáles siguen abiertos | Venció el tope. Mirar si los abiertos siguen vivos y relanzarlo con todos. |
| 2 | — | Uso incorrecto. |

En cada vuelta usa `git ls-remote`. Sólo hace un fetch cuando la punta de una rama cambió. Ese
fetch va a `refs/vigia/<rama>`, sin escribir `FETCH_HEAD`, así que no pisa lo que quien
coordina esté haciendo en el mismo clon. Funciona con bash 3, el de macOS.

## Con Claude Code

- **Dónde está el script.** En una sesión en la nube, el hook del harness lo clona al lado del
  repo, en `../kaizen-harness/herramientas/vigia/vigia.sh`. Con el plugin instalado, está en
  `$CLAUDE_PLUGIN_ROOT/herramientas/vigia/vigia.sh`.
- **Cómo se corre.** Con Bash en segundo plano y un timeout mayor que `-m`. La notificación de
  que la tarea terminó es lo que despierta a la sesión. No se usan recordatorios programados.
- **Cómo se lanza cada frente.** Como una sesión en la nube propia:
  - se parte del punto común validado, con `source_revision`;
  - la rama de salida, `outcome_branch`, es `frente/<tema>`;
  - el encargo pide cerrar con `HANDOFF: <tema>`, un commit que agrega sólo
    `.handoff/<tema>.md`.
