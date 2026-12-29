// KINEO-CRIAR-LEVE-2512 — quem abre Film ou Cartoon não baixa o editor de anúncios. As abas de /create são a mesma página e o Next põe num pacote só o que qualquer
// uma usa; o editor de anúncios leva 592 KB de textos em 16 línguas. Aqui: nenhum caminho direto da página de criar chega a ele; a tela de anúncios continua desenhada
// pelo servidor, com as mesmas entradas; e o pedido tardio aponta para o editor de verdade.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const R = process.cwd().replace(/\\/g, '/'), lf = (f) => fs.readFileSync(R + '/' + f, 'utf8').replace(/\r\n/g, '\n')
const PAGINA = 'app/create/[tab]/page.tsx', CASA = 'app/(dashboard)/ads/v2/AdsV2Workspace.tsx', TARDE = 'app/(dashboard)/ads/v2/AdsV2SobDemanda.tsx', EDITOR = 'app/(dashboard)/ads/v2/AdsV2Client.tsx', TEXTOS = 'lib/ads/v2Scene.ts'

/** Tudo que a página traz por import direto (o `import()` de uma peça de navegador vira pedaço à parte; o de uma peça do servidor, não). */
function pacote(raiz, troca = {}) {
  const existe = (p) => { for (const e of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) { const q = p + e; if (fs.existsSync(q) && fs.statSync(q).isFile()) return q.replace(/\\/g, '/') } return null }, rel = (f) => path.relative(R, f).replace(/\\/g, '/'), memo = new Map()
  const le = (f) => {
    if (memo.has(f)) return memo.get(f)
    const t = f.endsWith('.json') ? '' : (troca[rel(f)] ?? fs.readFileSync(f, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' '), cliente = /^\s*(['"])use client\1/.test(t), im = []
    for (const m of t.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) { const n = m[2].trim(); if (m[1] || (/^\{/.test(n) && n.replace(/[{}\n]/g, '').split(',').map((x) => x.trim()).filter(Boolean).every((x) => /^type\s/.test(x)))) continue; im.push(m[3]) }
    if (!cliente) for (const m of t.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) im.push(m[1])
    const r = { im }; memo.set(f, r); return r
  }
  const visto = new Set(), fila = [R + '/' + raiz]
  while (fila.length) { const f = fila.shift(); if (visto.has(f)) continue; visto.add(f); for (const s of le(f).im) { const r = s.startsWith('@/') ? existe(R + '/' + s.slice(2)) : s.startsWith('.') ? existe(path.resolve(path.dirname(f), s)) : null; if (r) fila.push(r) } }
  return new Set([...visto].map(rel))
}

function suite(troca = {}) {
  const f = (x) => troca[x] ?? lf(x), p = pacote(PAGINA, troca)
  // 1. o editor de anúncios e os textos dele não vêm com a página de criar; o filme, o desenho e a casa dos anúncios continuam nela
  assert.ok(!p.has(EDITOR), 'o editor de anúncios voltou ao pacote de criar'); assert.ok(!p.has(TEXTOS), 'os textos de anúncio voltaram ao pacote de criar')
  const editores = 'app/create/[tab]/Editores.tsx'
  assert.match(f(editores), /^'use client'/)
  assert.doesNotMatch(f(editores), /ssr:\s*false/)
  for (const nome of ['StudioNaMoldura', 'KidsCartoonNaCaixa']) {
    const modulo = 'components/create/' + nome
    assert.ok(f(editores).includes("export const " + nome + " = dynamic(() => import('@/" + modulo + "'), '" + nome + "', typeof window === 'undefined' ? () => require('@/" + modulo + "').default : undefined)"))
    assert.ok(!p.has(modulo + '.tsx'))
    const aba = pacote(modulo + '.tsx', troca)
    assert.ok(!aba.has(EDITOR) && !aba.has(TEXTOS), nome)
  }
  for (const x of [editores, CASA, TARDE]) assert.ok(p.has(x), 'sumiu da página de criar: ' + x)
  // 2. a casa dos anúncios monta a peça tardia, e a peça tardia é o editor de verdade, desenhado também no servidor
  assert.match(f(CASA), /import AdsV2Client from '\.\/AdsV2SobDemanda'/); assert.equal((f(CASA).match(/<AdsV2Client\b/g) ?? []).length, (lf(CASA).match(/<AdsV2Client\b/g) ?? []).length); assert.ok((f(CASA).match(/<AdsV2Client\b/g) ?? []).length >= 1)
  assert.match(f(TARDE), /^'use client'\n/); assert.doesNotMatch(f(TARDE).replace(/^\s*\/\/.*$/gm, ''), /ssr:\s*false/)
  assert.ok(f(TARDE).includes("import dynamic from '@/components/CargaLocal'"))
  assert.ok(f(TARDE).includes("export default dynamic(() => import('./AdsV2Client'), 'AdsV2Client', typeof window === 'undefined' ? () => require('./AdsV2Client').default : undefined)"))
}
suite()
const troca = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  troca(CASA, "import AdsV2Client from './AdsV2SobDemanda'", "import AdsV2Client from './AdsV2Client'"),
  troca(TARDE, "'use client'\n", "'use client'\nimport AdsV2Client from './AdsV2Client'\n"),
  troca(TARDE, "import('./AdsV2Client')", "import('./AdsV2Client'), { ssr: false }"),
  troca(TARDE, "typeof window === 'undefined'", "true"),
  troca(TARDE, "require('./AdsV2Client')", "require('./AdsV2Simple')"),
  troca(TARDE, "() => import('./AdsV2Client')", "() => import('./AdsV2Simple')"),
  troca('components/create/StudioNaMoldura.tsx', "'use client'\n", "'use client'\nimport '@/lib/ads/v2Scene'\nimport { DICT_ADS } from '@/lib/ads/v2Scene'\n"),
]
for (const [i, m] of MUTANTES.entries()) assert.throws(() => suite(m), 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: a tela de criar sem o editor de anúncios (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
