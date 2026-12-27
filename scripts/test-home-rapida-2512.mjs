// KINEO-HOME-RAPIDA-2512 — a página aparece antes: a letra não segura a tela, a foto principal é pedida primeiro, e nenhuma biblioteca de servidor vai ao navegador.
// Medido em 25/12 num celular comum (processador 4x mais lento, 4G): tela vazia de 1,88 s para 1,11 s; foto principal de 2,11 s para 1,64 s.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url), React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const R = process.cwd().replace(/\\/g, '/'), lf = (f) => fs.readFileSync(R + '/' + f, 'utf8').replace(/\r\n/g, '\n')
const SERVIDOR = new Set(['crypto', 'fs', 'fs/promises', 'path', 'stream', 'http', 'https', 'zlib', 'os', 'child_process', 'util', 'net', 'tls', 'dns', 'vm', 'worker_threads'])

/** Segue os imports de toda tela do navegador e devolve por onde uma biblioteca do servidor chega a ela. O admin (só a casa abre) fica fora. */
function vazamentos(troca = {}) {
  const anda = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (!/^(node_modules|\..*|admin)$/.test(e.name)) anda(p, o) } else if (/\.tsx?$/.test(e.name) && !/\.d\.ts$/.test(e.name)) o.push(p) } return o }
  const existe = (p) => { for (const e of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) { const q = p + e; if (fs.existsSync(q) && fs.statSync(q).isFile()) return q.replace(/\\/g, '/') } return null }
  const memo = new Map(), rel = (f) => path.relative(R, f).replace(/\\/g, '/')
  const le = (f) => {
    if (memo.has(f)) return memo.get(f)
    const t = (troca[rel(f)] ?? fs.readFileSync(f, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' '), im = []
    for (const m of t.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
      const n = m[2].trim(); if (m[1] || (/^\{/.test(n) && n.replace(/[{}\n]/g, '').split(',').map((x) => x.trim()).filter(Boolean).every((x) => /^type\s/.test(x)))) continue
      im.push(m[3])
    }
    for (const m of t.matchAll(/(?:^|[\n;])\s*import\s*['"]([^'"]+)['"]/g)) im.push(m[1])
    const r = { cliente: /^\s*(['"])use client\1/.test(t), servidor: /^\s*(['"])use server\1/.test(t), im }; memo.set(f, r); return r
  }
  const raizes = [...anda(R + '/app'), ...anda(R + '/components')].filter((f) => le(f).cliente), pai = new Map(raizes.map((f) => [f, null])), fila = [...raizes], achou = []
  while (fila.length) {
    const f = fila.shift(), no = le(f); if (no.servidor) continue
    for (const s of no.im) {
      if (SERVIDOR.has(s.replace(/^node:/, ''))) { const v = []; for (let x = f; x; x = pai.get(x)) v.push(rel(x)); achou.push(s + ' ← ' + v.join(' ← ')) }
      const r = s.startsWith('@/') ? existe(R + '/' + s.slice(2)) : s.startsWith('.') ? existe(path.resolve(path.dirname(f), s)) : null
      if (r && !pai.has(r)) { pai.set(r, f); fila.push(r) }
    }
  }
  assert.ok(raizes.length > 300 && pai.size > 900, 'a varredura não achou as telas: ' + raizes.length + '/' + pai.size)
  return achou
}

/** As peças de navegador que uma tela do servidor usa direto. O Next guarda uma lista de arquivos por peça, a da última tela: peça repetida na home e no
 *  painel logado faz a home baixar o painel inteiro (KINEO-HOME-SEM-PAINEL-2512, 124 KB em 25/12). */
function pecasDaTela(raiz, troca = {}) {
  const existe = (p) => { for (const e of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) { const q = p + e; if (fs.existsSync(q) && fs.statSync(q).isFile()) return q.replace(/\\/g, '/') } return null }, rel = (f) => path.relative(R, f).replace(/\\/g, '/')
  const le = (f) => { const t = f.endsWith('.json') ? '' : (troca[rel(f)] ?? fs.readFileSync(f, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' '); return { cliente: /^\s*(['"])use client\1/.test(t), im: [...t.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)].filter((m) => !m[1]).map((m) => m[3]) } }
  const visto = new Set(), pecas = new Set(), fila = [R + '/' + raiz]
  while (fila.length) { const f = fila.shift(); if (visto.has(f)) continue; visto.add(f); for (const s of le(f).im) { const r = s.startsWith('@/') ? existe(R + '/' + s.slice(2)) : s.startsWith('.') ? existe(path.resolve(path.dirname(f), s)) : null; if (!r) continue; if (le(r).cliente) pecas.add(rel(r)); else fila.push(r) } }
  return pecas
}

/** A home, desenhada pelo servidor como o visitante recebe. */
function abertura(muda = null) {
  const load = loader({
    '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
    'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => (en) => en, useInterfaceLanguage: () => 'en' },
    '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
    '@/lib/analytics': { trackEvent: () => { throw Error('tracked during render') } },
  }, muda ? { [muda[0]]: lf(muda[0]).split(muda[1]).join(muda[2]) } : {})
  return renderToStaticMarkup(React.createElement(load('components/home/HomeTwoFormatShowcase').default, { signedIn: false }))
}

const LAYOUT = 'app/layout.tsx', LETRA = 'components/siteNovo/fonteCinema.ts', PALCO = 'components/homeZero/Palco.tsx', PUSH = 'lib/push.ts', CHAVE = 'lib/pushPublicKey.ts'
async function suite({ fontes = {}, palco = null, regras = null } = {}) {
  const f = (x) => fontes[x] ?? lf(x)
  // 1. nenhuma letra é pedida adiantada
  assert.doesNotMatch(f(LAYOUT).replace(/\{\/\*[\s\S]*?\*\/\}/g, ''), /rel="preload"[^>]*as="font"|as="font"[^>]*rel="preload"/); assert.match(f(LETRA), /^\s*preload: false,/m)
  // 2. a pasta das letras tem a versão no nome e fica guardada de vez
  const r = (regras ?? await require('../next.config.js').headers()).filter((x) => x.source === '/fonts/manrope-v23/:path*')
  assert.equal(r.length, 1); assert.deepEqual(r[0].headers, [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]); assert.deepEqual(fs.readdirSync(R + '/public/fonts'), ['manrope-v23'])
  // 3. a foto grande é pedida primeiro, uma por tamanho de tela; as miniaturas não passam na frente; o vídeo não entra no HTML
  const html = abertura(palco), pedidos = [...html.matchAll(/<link[^>]*rel="preload"[^>]*>/g)].map((m) => m[0])
  assert.equal(pedidos.length, 2, 'pedidos adiantados: ' + pedidos.length)
  assert.ok(pedidos.some((x) => /-p\.webp"/.test(x) && /max-width: 860px/.test(x)) && pedidos.some((x) => /-d\.webp"/.test(x) && /min-width: 860\.02px/.test(x)) && pedidos.every((x) => /as="image"/.test(x) && /fetchpriority="high"/i.test(x)))
  const mini = [...html.matchAll(/<img[^>]*-t\.webp"[^>]*>/g)].map((m) => m[0]); assert.equal(mini.length, 4); assert.ok(mini.every((x) => /fetchpriority="low"/i.test(x))); assert.doesNotMatch(html, /<video/)
  assert.equal([...html.matchAll(/<img[^>]*-d\.webp"[^>]*>/g)].length, [...html.matchAll(/<source[^>]*-p\.webp"/g)].length)
  // 4. a chave pública é a mesma dos dois lados e não puxa nada do servidor
  const chave = f(CHAVE).match(/VAPID_PUBLIC_KEY =\s*'([A-Za-z0-9_-]{87})'/); assert.ok(chave); assert.doesNotMatch(f(CHAVE), /^import/m); assert.match(f(PUSH), /import \{ VAPID_PUBLIC_KEY \} from '@\/lib\/pushPublicKey'/); assert.match(f(PUSH), /^export \{ VAPID_PUBLIC_KEY \}$/m)
  assert.deepEqual(vazamentos(fontes), [])
  // 5. nenhuma peça é da home e do painel logado ao mesmo tempo; a fachada da home não serve a mais ninguém
  const home = pecasDaTela('app/page.tsx', fontes), painel = pecasDaTela('app/(dashboard)/layout.tsx', fontes); assert.ok(home.size > 20 && painel.size > 8, 'a varredura não achou as peças')
  assert.deepEqual([...home].filter((x) => painel.has(x)), []); assert.ok(home.has('app/CascaDaHome.tsx')); assert.match(f('app/CascaDaHome.tsx'), /^'use client'\n[\s\S]*export \{ SiteNovoProvider as CascaDaHome \} from '@\/lib\/siteNovoContext'\n$/)
}
await suite()
const regras = await require('../next.config.js').headers(), troca = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { fontes: { [x]: t.replace(de, () => para) } } }
const noPalco = (de, para) => { assert.equal(lf(PALCO).split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { palco: [PALCO, de, para] } }
const MUTANTES = [
  troca(LAYOUT, '        <script id="kineo-appearance-boot"', '        <link rel="preload" as="font" type="font/woff2" href="/fonts/manrope-v23/latin.woff2" crossOrigin="anonymous" />\n        <script id="kineo-appearance-boot"'),
  troca(LETRA, '  preload: false,', '  preload: true,'),
  { regras: regras.filter((x) => !x.source.startsWith('/fonts')) },
  { regras: regras.map((x) => (x.source.startsWith('/fonts') ? { ...x, source: '/fonts/:path*' } : x)) },
  noPalco('{primeira && <><link rel="preload"', '{false && <><link rel="preload"'),
  noPalco(' media="(min-width: 860.02px)"', ''),
  noPalco('decoding="async" fetchPriority="low" />', 'decoding="async" />'),
  troca('app/page.tsx', "import { CascaDaHome } from './CascaDaHome'", "import { SiteNovoProvider as CascaDaHome } from '@/lib/siteNovoContext'"),
  troca('app/CascaDaHome.tsx', "'use client'\n", ''),
  troca('lib/inscricaoDoAviso2712.ts', "from '@/lib/pushPublicKey'", "from '@/lib/push'"), // AVISO-DE-PRONTO-2712 — a faixa usa esta inscrição
  troca(CHAVE, 'export const VAPID_PUBLIC_KEY =', "import crypto from 'crypto'\nexport const VAPID_PUBLIC_KEY ="),
]
for (const [i, m] of MUTANTES.entries()) await assert.rejects(suite(m), 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: a página aparece antes (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
