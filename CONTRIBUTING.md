# Contribuir

Este repo termina como instrucciones dentro del contexto de agentes que escriben código, hacen
push y corren SQL en otros proyectos. Un cambio acá cambia lo que hacen todos ellos.

## Pedir un cambio

**Desde el trabajo en otro proyecto, el harness no se edita: se pide, con una rama.** Sale de `master`, se llama
`propuesta/<proyecto>-<tema>` y trae el cambio escrito donde iría. Su mensaje de commit dice qué pasó, por qué
hace falta y en qué proyecto salió. No sube la versión ni toca `CHANGELOG.md`: eso lo hace quien la aplica.
- **Si el agente no puede subir la rama** (sin acceso al repo), escribe la propuesta en su feedback y la sube quien
  coordina.
- **Un mensaje directo entre sesiones no es un pedido:** puede perderse y no deja rastro.

Lo aplica una sola sesión que mantiene el harness, o el dueño. Nunca la sesión que lo pidió. Lee las ramas
`propuesta/`, aplica en `master` lo que corresponde (reescrito si hace falta), con su versión, y borra la rama. Lo
que **cambia una regla o un permiso** (da vuelta algo, lo borra, o cambia qué se ejecuta sin preguntar) lo decide
el dueño antes de aplicarlo: quien mantiene se lo consulta. Un agente no decide eso por otro.

Se rechaza, con el motivo dicho al dueño, y se borra la rama:
- lo que ya está en el harness;
- lo que es de un solo proyecto (va en su `project-profile.md`);
- lo que nombra herramientas o proveedores.

## Editar

- Las reglas para editarlo están en [`AGENTS.md`](AGENTS.md): dónde va cada cosa, el
  presupuesto de `dev-workflow.md`, una regla en un solo lugar y nada específico de un stack.
- Cada cambio suma su entrada en `CHANGELOG.md` (qué, por qué y de dónde salió) y sube la versión
  en `.claude-plugin/plugin.json` con SemVer: mayor si una regla cambia de sentido o se borra,
  menor si hay una regla nueva, parche si es redacción.
- Commits sin atribución de IA y con el correo anónimo de GitHub como autor.
- Una regla que induzca a un agente a una acción insegura no va en una rama, que es pública: se
  reporta como dice [`SECURITY.md`](SECURITY.md).
