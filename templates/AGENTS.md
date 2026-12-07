# AGENTS.md — <NOMBRE DEL REPO>

<Plantilla. Copiala a la raíz del repo como `AGENTS.md`, completala y creá al lado un
`CLAUDE.md` que diga sólo `@AGENTS.md`. Una línea: qué es este repo y con qué otros habla.>

## Harness de ingeniería

> El harness llega como plugin de Claude Code (`kaizen-harness@kaizen`, declarado en `.claude/settings.json`) y, en las sesiones en la nube, por el hook `.claude/hooks/kaizen-harness.mjs`. Si `dev-workflow.md` ya está en tu contexto, no lo vuelvas a leer.

Antes de trabajar, leé en este orden:

1. `../kaizen-harness/dev-workflow.md` — invariantes de trabajo y routing por tipo de tarea.
2. `./project-profile.md` — stack, comandos y zonas sensibles de este repo.
3. <Si el producto tiene `.product/`: su `estado.md` y, antes de proponer algo visible, su
   `decisiones.md`. Si vive en otro repo, la ruta relativa a ese repo.>

Cargá **sólo** las skills del harness (con el plugin, `kaizen-harness:<nombre>`; sin él, `../kaizen-harness/skills/<nombre>/SKILL.md`) que el
routing indique. Ninguna más.

**Si el harness no está disponible** —la ruta no existe o no tenés acceso— no lo busques ni
lo reconstruyas. Seguí `project-profile.md` y las buenas prácticas estándar de la
industria: entender antes de modificar, alcance mínimo, reutilizar antes de crear,
respetar la arquitectura existente, y verificar con lint y build antes de dar algo por
terminado.

## Reglas de este repo

<Sólo lo que un agente competente haría distinto si no lo leyera: decisiones del dueño que
el código no muestra, lo que está prohibido aunque parezca razonable, qué va junto.
Numeradas. Una regla que contradice lo que dijo el dueño se corrige en el mismo cambio en
que se descubre: un archivo de reglas desactualizado hace construir sobre algo que ya no
existe.>
