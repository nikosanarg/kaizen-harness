// UserPromptSubmit de Claude Code: arma el encabezado con que empieza cada mensaje al usuario (regla de `dev-workflow.md`):
//   [DD/MM/AAAA, HH:MM] MODELO ESFUERZO - SUBAG: MODELO ESFUERZO ---
// La hora es la de Argentina. El modelo y el esfuerzo salen del registro de la sesión: lo que de verdad contestó la
// última vez, no lo configurado. Lo que no se puede leer queda como `?`, para que lo complete la sesión.
import { closeSync, existsSync, fstatSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** `claude-opus-5-5` → `OPUS 5.5`; un id que no sigue ese formato queda tal cual, en mayúsculas. */
export const modelName = (id) => {
  if (!id) return '?';
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(?:\[.*\])?$/.exec(id);
  return m ? `${m[1].toUpperCase()} ${m[2]}${m[3] ? `.${m[3]}` : ''}` : id.toUpperCase();
};

/** El final de un archivo: los registros largos pesan cientos de MB y esto corre en cada mensaje. */
const tail = (file, bytes = 2_000_000) => {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    const length = Math.min(size, bytes);
    const buffer = Buffer.alloc(length);
    readSync(fd, buffer, 0, length, size - length);
    return buffer.toString('utf8');
  } finally {
    closeSync(fd);
  }
};

/** Modelo y esfuerzo de la última respuesta de un registro, o null. */
export const lastUsed = (file) => {
  try {
    const lines = tail(file).split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"assistant"')) continue;
      try {
        const entry = JSON.parse(lines[i]);
        const model = entry.type === 'assistant' && entry.message?.model;
        if (model && model !== '<synthetic>') return { model, effort: entry.effort };
      } catch { /* línea cortada por el recorte */ }
    }
  } catch { /* sin registro todavía */ }
  return null;
};

const readJson = (file) => {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return {}; }
};

/** Los modelos distintos de los subagentes que trabajaron en la última hora. */
const subagents = (transcript) => {
  const dir = join(transcript.replace(/\.jsonl$/, ''), 'subagents');
  if (!existsSync(dir)) return [];
  const since = Date.now() - 3_600_000;
  const used = readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl') && statSync(join(dir, f)).mtimeMs > since)
    .map((f) => lastUsed(join(dir, f)))
    .filter(Boolean)
    .map(label);
  return [...new Set(used)];
};

const label = ({ model, effort }) => `${modelName(model)} ${effort ? String(effort).toUpperCase() : '?'}`;

export const header = ({ now, main, subs }) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `[${p.day}/${p.month}/${p.year}, ${p.hour}:${p.minute}] ${label(main)} - SUBAG: ${subs.length ? subs.join(', ') : 'NINGUNO'} ---`;
};

const run = () => {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  const transcript = input.transcript_path ?? '';
  const settings = readJson(join(homedir(), '.claude', 'settings.json'));
  const main = lastUsed(transcript) ?? { model: process.env.ANTHROPIC_MODEL, effort: process.env.CLAUDE_CODE_EFFORT_LEVEL };
  main.effort ??= settings.modelSettings?.[main.model]?.effortLevel ?? (main.model ? settings.effortLevel : undefined);
  process.stdout.write(`Encabezado de este mensaje: ${header({ now: new Date(), main, subs: transcript ? subagents(transcript) : [] })}
La respuesta empieza con esa línea y sigue en la línea de abajo. Un \`?\` lo completás con tu modelo o esfuerzo si lo sabés; si en este turno trabaja un subagente que no figura, va el suyo.\n`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { run(); } catch { process.exit(0); }
}
