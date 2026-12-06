// KINEO-CI-ENTREGA-0612 — guardião offline de scripts/ci/classificar-faixa.mjs, entrega.sh e conferir-entrega.sh.
// Sem rede, sem banco, sem push. Verifica regras de faixa (1, 2, 3), executa os scripts reais e mata 6 mutantes.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { classificarArquivos, parseNameStatus } from './ci/classificar-faixa.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// 1. Classificação de Faixa 1 (admin, telemetria, docs, scripts)
assert.equal(classificarArquivos([
  { status: 'M', path: 'app/api/events/route.ts' },
  { status: 'M', path: 'lib/requestIdentity.ts' },
  { status: 'M', path: 'components/admin/GrowthNumbers.tsx' },
  { status: 'A', path: 'docs/semana-3/AGORA.md' },
  { status: 'A', path: 'scripts/ci/entrega.sh' },
]).faixa, 1, 'Admin/telemetria/docs/scripts devem ser Faixa 1')

// 2. Classificação de Faixa 2 (tela de cliente reversível fora de dinheiro/auth/filme)
assert.equal(classificarArquivos([
  { status: 'M', path: 'components/library/FilmShelf.tsx' },
  { status: 'M', path: 'lib/ads/cena/produtoSemEtiqueta.ts' },
]).faixa, 2, 'Tela de cliente fora de dinheiro/filme deve ser Faixa 2')

// 3. Classificação de Faixa 3 (dinheiro, migration, auth, grátis, caminho do filme, e-mail, MCP, página nova)
const faixa3Cases = [
  ['stripe/checkout', [{ status: 'M', path: 'app/api/stripe/checkout/route.ts' }]],
  ['creditos', [{ status: 'M', path: 'app/api/credits/route.ts' }]],
  ['migration', [{ status: 'A', path: 'supabase/migrations/20261206_test.sql' }]],
  ['auth', [{ status: 'M', path: 'app/(auth)/login/page.tsx' }]],
  ['filme', [{ status: 'M', path: 'app/api/generate-video-cinematic/route.ts' }]],
  ['email', [{ status: 'M', path: 'app/api/cron/send-recovery/route.ts' }]],
  ['mcp', [{ status: 'M', path: 'app/go/[token]/page.tsx' }]],
  ['pagina-nova', [{ status: 'A', path: 'app/script-to-vertical-short-film/page.tsx' }]],
  ['maximo-vence', [
    { status: 'M', path: 'docs/semana-3/AGORA.md' },
    { status: 'M', path: 'components/library/FilmShelf.tsx' },
    { status: 'M', path: 'lib/checkoutPricing.ts' },
  ]],
]
for (const [label, entries] of faixa3Cases) {
  assert.equal(classificarArquivos(entries).faixa, 3, `Caso ${label} deve ser Faixa 3`)
}

// Página existente editada (status M, não A) não cai em pagina-nova (cai em Faixa 2)
assert.equal(classificarArquivos([
  { status: 'M', path: 'app/best-ai-shorts-generators/page.tsx' },
]).faixa, 2, 'Edição de página existente fora de dinheiro/auth deve ser Faixa 2')

// 4. parseNameStatus
const parsed = parseNameStatus('A\tdocs/a.md\nM\tlib/stripe.ts\nR100\told.ts\tnew.ts\n')
assert.equal(parsed.length, 3)
assert.equal(parsed[1].path, 'lib/stripe.ts')
assert.equal(parsed[2].path, 'new.ts')

// 5. Conferir presença e contrato dos dois scripts bash
const entregaSh = fs.readFileSync(path.join(root, 'scripts/ci/entrega.sh'), 'utf8')
const conferirSh = fs.readFileSync(path.join(root, 'scripts/ci/conferir-entrega.sh'), 'utf8')
assert.ok(entregaSh.includes('classificar-faixa.mjs'), 'entrega.sh deve usar classificar-faixa.mjs')
assert.ok(entregaSh.includes('tsc --noEmit --incremental false'), 'entrega.sh deve rodar tsc')
assert.ok(entregaSh.includes('ENTREGUE'), 'entrega.sh deve imprimir linha ENTREGUE')
assert.ok(conferirSh.includes('classificar-faixa.mjs'), 'conferir-entrega.sh deve usar classificar-faixa.mjs')
assert.ok(conferirSh.includes('merge-base --is-ancestor'), 'conferir-entrega.sh deve conferir ancestralidade')
assert.ok(conferirSh.includes('CONTEM_ENTREGA_ATUAL'), 'conferir-entrega.sh deve conferir entrega-atual')

// 6. Executar CLI real de classificar-faixa.mjs contra git real
const cliOut = execFileSync(process.execPath, ['scripts/ci/classificar-faixa.mjs', 'origin/main', 'HEAD'], { cwd: root, encoding: 'utf8' })
assert.match(cliOut, /^FAIXA=[123]/m, 'CLI deve imprimir FAIXA=1|2|3')

// 7. 6 mutantes reais sobre a fonte de classificar-faixa.mjs
const src = fs.readFileSync(path.join(root, 'scripts/ci/classificar-faixa.mjs'), 'utf8')
const mutants = [
  ['M1 sem stripe/checkout na Faixa 3', 'stripe|checkout|', 'nope_stripe|', [{ status: 'M', path: 'app/api/stripe/checkout/route.ts' }], 3],
  ['M2 sem migration na Faixa 3', '^supabase\\/migrations\\/|migration', '^nope_mig\\/|nope_mig2', [{ status: 'A', path: 'supabase/migrations/20261206_x.sql' }], 3],
  ['M3 sem auth na Faixa 3', '\\(auth\\)', '\\(nope_auth\\)', [{ status: 'M', path: 'app/(auth)/login/page.tsx' }], 3],
  ['M4 sem generate-video na Faixa 3', 'generate-video|', 'nope_video|', [{ status: 'M', path: 'app/api/generate-video-cinematic/route.ts' }], 3],
  ['M5 sem pagina nova na Faixa 3', "status.startsWith('A')", "status.startsWith('Z')", [{ status: 'A', path: 'app/nova-rota/page.tsx' }], 3],
  ['M6 Faixa 1 engole components cliente', 'components\\/admin\\/', 'components\\/', [{ status: 'M', path: 'components/library/FilmShelf.tsx' }], 2],
]

for (const [name, from, to, entries, expected] of mutants) {
  assert.ok(src.includes(from), `Mutante ${name} não encontrou alvo`)
  const mutated = src
    .replace(/^#!.*$/m, '')
    .replace(from, to)
    .replace(/^import .*$/gm, '')
    .replace(/^if \(process\.argv\[1\][\s\S]*$/m, '')
    .replace(/export const /g, 'const ')
    .replace(/export function /g, 'function ')
  const fn = new Function(`${mutated}; return classificarArquivos`)()
  const actual = fn(entries).faixa
  assert.notEqual(actual, expected, `Mutante ${name} sobreviveu (deu faixa ${actual})`)
  console.log(`morto · ${name} (deu faixa ${actual} em vez de ${expected})`)
}

console.log('PASS · CI entrega/conferir-entrega + 6/6 mutantes mortos')
