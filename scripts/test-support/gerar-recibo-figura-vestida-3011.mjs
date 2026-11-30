// KINEO-FIGURA-VESTIDA-3011 — gera desfaz-figura-vestida-3011-fontes.json a partir do diff contra a base (rodar de novo se o código mudar).
// Uso: node scripts/test-support/gerar-recibo-figura-vestida-3011.mjs [base]   (base padrão: origin/main)
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const raiz = join(import.meta.dirname, '..', '..')
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 })
const BASE = process.argv[2] || 'origin/main'
const ESCOPO = ['lib/hollywood/anchors.ts'] // KINEO-FIGURA-VESTIDA-3011 — o único arquivo do motor de vídeo desta entrega

const scope = {}, addedSources = {}
for (const file of ESCOPO) {
  const now = lf(readFileSync(join(raiz, file), 'utf8'))
  const before = lf(git('show', `${BASE}:${file}`))
  // trechos por linhas: blocos contíguos diferentes, com 1 linha de contexto de cada lado (único no arquivo)
  const a = before.split('\n'), b = now.split('\n')
  let i = 0, j = 0; const hunks = []
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    let ii = -1, jj = -1
    outer: for (let d = 1; d < 400; d++) for (let x = 0; x <= d; x++) { const y = d - x; if (a[i + x] !== undefined && a[i + x] === b[j + y] && a[i + x + 1] === b[j + y + 1]) { ii = i + x; jj = j + y; break outer } }
    if (ii < 0) throw Error('diff grande demais em ' + file)
    hunks.push({ before: [a[i - 1], ...a.slice(i, ii), a[ii]].join('\n'), after: [b[j - 1], ...b.slice(j, jj), b[jj]].join('\n') })
    i = ii; j = jj
  }
  let r = now
  for (const h of hunks) { if (r.split(h.after).length !== 2) throw Error('trecho ambíguo em ' + file); r = r.replace(h.after, () => h.before) }
  if (r !== before) throw Error('desfazer não devolve a base em ' + file)
  scope[file] = { beforeSha256: sha(before), afterSha256: sha(now), hunks }
}
writeFileSync(join(raiz, 'scripts/test-support/desfaz-figura-vestida-3011-fontes.json'), JSON.stringify({ base: git('rev-parse', BASE).trim(), scope, addedSources }, null, 1) + '\n')
console.log('recibo:', Object.keys(scope).length, 'alterado(s),', Object.keys(addedSources).length, 'novo(s)')
