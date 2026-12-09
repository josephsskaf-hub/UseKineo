// KINEO-ESCRITOR-TETO-BLOCOS-0912 — gera o recibo EXATO desta entrega no ESCRITOR (desfaz-escritor-teto-blocos-0912-fontes.json): o hash de antes (commit-base),
// o de depois e os trechos trocados em app/api/generate-script/route.ts (com contexto até ficarem únicos), mais o hash do módulo novo do escritor.
// Só o escritor entra: a regra nova (condensarAoTetoNoEscritor0912 em lib/cinematic/reguaMultiBloco0912.ts) tem guardião próprio.
// Uso: node scripts/test-support/gerar-recibo-escritor-teto-blocos-0912.mjs [commit-base] (padrão: merge-base com origin/main)
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const BASE = process.argv[2] ?? execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim()
const base = execFileSync('git', ['rev-parse', BASE], { encoding: 'utf8' }).trim()
const MUDADOS = ['app/api/generate-script/route.ts']
const NOVOS = []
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
  for (const ctx of [1, 3, 6, 12, 24]) {
    const hs = trechos(file, ctx)
    let r = depois, bom = true
    for (const h of hs) { if (!h.after || r.split(h.after).length !== 2) { bom = false; break } r = r.replace(h.after, () => h.before) }
    if (bom && r === antes) { ok = hs; break }
  }
  if (!ok) throw Error('recibo: não consegui trechos únicos para ' + file)
  scope[file] = { beforeSha256: sha(antes), afterSha256: sha(depois), hunks: ok }
}
const addedSources = Object.fromEntries(NOVOS.map((f) => [f, sha(lf(readFileSync(f, 'utf8')))]))
writeFileSync(new URL('./desfaz-escritor-teto-blocos-0912-fontes.json', import.meta.url), JSON.stringify({ marca: 'KINEO-ESCRITOR-TETO-BLOCOS-0912', base, scope, addedSources }, null, 1) + '\n')
console.log('recibo gravado: base', base, Object.keys(scope).length, 'arquivo(s),', Object.values(scope).reduce((s, e) => s + e.hunks.length, 0), 'trechos')
