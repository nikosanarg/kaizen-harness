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

/** Agentes de consulta que traen su propio modelo: no dicen con qué se lanzan los demás. */
const LOOKUPS = new Set(['Explore', 'web-fetch', 'claude-code-guide', 'statusline-setup']);

/** Con qué se lanzan los subagentes: lo del último lanzado en la sesión, o null si todavía no hubo. */
const lastSubagent = (transcript) => {
  const dir = join(transcript.replace(/\.jsonl$/, ''), 'subagents');
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl') && !LOOKUPS.has(readJson(join(dir, f.replace(/\.jsonl$/, '.meta.json'))).agentType))
    .map((f) => ({ file: join(dir, f), born: statSync(join(dir, f)).birthtimeMs }))
    .sort((a, b) => b.born - a.born);
  for (const { file } of files) {
    const used = lastUsed(file);
    if (used) return used;
  }
  return null;
};

const label = ({ model, effort }) => `${modelName(model)} ${effort ? String(effort).toUpperCase() : '?'}`;

export const header = ({ now, main, sub }) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `[${p.day}/${p.month}/${p.year}, ${p.hour}:${p.minute}] ${label(main)} - SUBAG: ${label(sub)} ---`;
};

const run = () => {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  const transcript = input.transcript_path ?? '';
  const settings = readJson(join(homedir(), '.claude', 'settings.json'));
  const main = lastUsed(transcript) ?? { model: process.env.ANTHROPIC_MODEL, effort: process.env.CLAUDE_CODE_EFFORT_LEVEL };
  main.effort ??= settings.modelSettings?.[main.model]?.effortLevel ?? (main.model ? settings.effortLevel : undefined);
  // Sin ninguno lanzado, el que se lanzaría: el modelo fijado para subagentes o, si no hay, el de la sesión.
  const fixed = process.env.CLAUDE_CODE_SUBAGENT_MODEL;
  const sub = (transcript && lastSubagent(transcript)) || (fixed && fixed !== 'inherit' ? { model: fixed, effort: main.effort } : main);
  process.stdout.write(`Encabezado de este mensaje: ${header({ now: new Date(), main, sub })}
La respuesta empieza con esa línea y sigue en la línea de abajo. Un \`?\` lo completás con tu modelo o esfuerzo si lo sabés. SUBAG es con qué se lanzan los subagentes por defecto, haya o no alguno trabajando: si se acordó otro, va ése.\n`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { run(); } catch { process.exit(0); }
}
