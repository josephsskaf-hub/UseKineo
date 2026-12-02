// KINEO-FILME-15S-SEM-H3-0212 — gera o recibo EXATO desta entrega (desfaz-filme-15s-sem-h3-0212-fontes.json): para cada arquivo tocado, o hash de antes
// (no commit-base), o de depois e os trechos trocados (com contexto até ficarem únicos). Rodar de novo se o código da entrega mudar.
// Uso: node scripts/test-support/gerar-recibo-filme-15s-sem-h3-0212.mjs [commit-base]
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const BASE = process.argv[2] ?? '1f210d7059b8491d9062f7afcdd1600bb547d7be'
const base = execFileSync('git', ['rev-parse', BASE], { encoding: 'utf8' }).trim()
const MUDADOS = ['app/api/generate-video-cinematic/route.ts', 'app/api/compose/route.ts', 'lib/cinematic/geminiNaEsteiraAsync2511.ts', 'lib/free15GateServer.ts', /* etapa 2: o reenvio de cena da reserva tardia */ 'app/api/cinematic-clip-status/route.ts', 'lib/cinematic/sceneRecovery.ts', 'app/api/retry-hollywood-scene/route.ts', 'app/api/cron/finish-stranded-renders/route.ts', /* etapa 4: o par do piso */ 'lib/cinematic/sceneFailureFinalizer.ts']
const NOVOS = ['lib/cinematic/filme15sSemH30212.ts', 'lib/cinematic/filme15sSemH30212Server.ts']
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')

function trechos(file, ctx) {
  const diff = lf(execFileSync('git', ['diff', `-U${ctx}`, '--no-color', base, '--', file], { encoding: 'utf8', maxBuffer: 64 << 20 }))
  const hunks = []
  let cur = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('@@')) { cur = { before: [], after: [] }; hunks.push(cur); continue }
    if (!cur || line.startsWith(String.fromCharCode(92))) continue
    if (line.startsWith(' ')) { cur.before.push(line.slice(1)); cur.after.push(line.slice(1)) }
    else if (line.startsWith('-')) cur.before.push(line.slice(1))
    else if (line.startsWith('+')) cur.after.push(line.slice(1))
  }
  return hunks.map((h) => ({ before: h.before.join('\n'), after: h.after.join('\n') }))
}

const scope = {}
for (const file of MUDADOS) {
  const antes = lf(execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8', maxBuffer: 64 << 20 }))
  const depois = lf(readFileSync(file, 'utf8'))
  let ok = null
  for (const ctx of [3, 6, 12, 24]) {
    const hs = trechos(file, ctx)
    let r = depois, bom = true
    for (const h of hs) { if (!h.after || r.split(h.after).length !== 2) { bom = false; break } r = r.replace(h.after, () => h.before) }
    if (bom && r === antes) { ok = hs; break }
  }
  if (!ok) throw Error('recibo: não consegui trechos únicos para ' + file)
  scope[file] = { beforeSha256: sha(antes), afterSha256: sha(depois), hunks: ok }
}
const addedSources = Object.fromEntries(NOVOS.map((f) => [f, sha(lf(readFileSync(f, 'utf8')))]))
writeFileSync(new URL('./desfaz-filme-15s-sem-h3-0212-fontes.json', import.meta.url), JSON.stringify({ base, scope, addedSources }, null, 1) + '\n')
console.log('recibo gravado: base', base, Object.keys(scope).length, 'arquivos,', Object.values(scope).reduce((s, e) => s + e.hunks.length, 0), 'trechos')
