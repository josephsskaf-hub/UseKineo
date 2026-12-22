// KINEO-TEXTO-CORTADO-2212 — nenhum pedaço de frase some quando o site é montado.
//
// O compactador do Next 14.2.5 (SWC) tem um defeito: quando duas crases com número fixo são somadas por "+" (na fonte, ou porque ele juntou
// uma função na outra), ele cola os números no texto e PERDE o resto do primeiro pedaço. A fonte está certa, os testes que leem a fonte
// passam, e o cliente vê a frase quebrada. Visto no ar em 22/12/2026: /partners e /agencies diziam "Commissions are released 30paid via
// PayPal…"; no Studio Ads, a cena com foto de produto ia para a IA sem "Use the attached photos only as the reference for the product itself."
// (48 de 48 pedidos com cena gravados no banco).
//
// Este teste etiqueta CADA pedaço de CADA frase montada de app/, lib/ e components/, monta todas as páginas e rotas com o webpack e o
// compactador do próprio Next, e reprova se uma frase chegar com pedaço faltando. Nada é gravado em disco e nada é executado.
// Conserto quando reprovar: a frase inteira numa crase só, ou uma lista com .join(' ').
//
//   npx tsx scripts/test-texto-cortado-2212.mjs                 (servidor, ~40 s, ~2 GB)
//   npx tsx scripts/test-texto-cortado-2212.mjs --navegador     (o mesmo, como o navegador recebe)
//   RAIZ_DO_SITE=C:/outra/copia npx tsx scripts/test-texto-cortado-2212.mjs
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(process.env.RAIZ_DO_SITE || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'))
const NAVEGADOR = process.argv.includes('--navegador')
const require = createRequire(path.join(RAIZ, 'package.json'))
const ts = require('typescript')
const swc = require('next/dist/build/swc')
const pacote = require('next/dist/compiled/webpack/webpack')
pacote.init?.()
const { webpack, sources } = pacote
const K = ts.SyntaxKind

// ── 1. etiquetas: @@frase_pedaço@@ no começo de cada pedaço de texto ────────────────────────────────────────────────────────────────
const arquivos = []
const anda = (p) => {
  if (!fs.existsSync(p)) return
  if (fs.statSync(p).isDirectory()) { for (const n of fs.readdirSync(p)) if (n !== 'node_modules' && !n.startsWith('.')) anda(path.join(p, n)) }
  else if (/\.tsx?$/.test(p) && !/\.d\.ts$/.test(p)) arquivos.push(p)
}
for (const d of ['app', 'lib', 'components', 'hooks', 'utils', 'contexts', 'config', 'data', 'middleware.ts']) anda(path.join(RAIZ, d))

const semParenteses = (n) => { while (ts.isParenthesizedExpression(n)) n = n.expression; return n }
const ehSoma = (n) => ts.isBinaryExpression(n) && n.operatorToken.kind === K.PlusToken
function pedacos(n, o) {
  const m = semParenteses(n)
  if (ehSoma(m)) { pedacos(m.left, o); pedacos(m.right, o) }
  else if (ts.isTemplateExpression(m)) { o.texto.push(m.head); for (const s of m.templateSpans) { o.dentro.push(s.expression); o.texto.push(s.literal) } }
  else if (ts.isStringLiteralLike(m)) o.texto.push(m)
  else o.dentro.push(m)
  return o
}
const frases = []
const etiquetados = new Map()
for (const f of arquivos) {
  let fonte = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
  const sf = ts.createSourceFile(f, fonte, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const marcas = []
  const visita = (n) => {
    if (ts.isTypeNode(n) || ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return
    if ((ehSoma(n) || ts.isTemplateExpression(n)) && !ts.isTaggedTemplateExpression(n.parent)) {
      const o = pedacos(n, { texto: [], dentro: [] })
      const uteis = o.texto.filter((x) => x.text.trim().length > 0)
      if (uteis.length >= 2) {
        const k = frases.length
        frases.push({ onde: `${path.relative(RAIZ, f).split(path.sep).join('/')}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`, texto: uteis.map((x) => x.text) })
        uteis.forEach((x, i) => marcas.push([x.getStart() + 1, `@@${k}_${i}@@`]))
      }
      o.dentro.forEach(visita)
      return
    }
    ts.forEachChild(n, visita)
  }
  visita(sf)
  if (!marcas.length) continue
  marcas.sort((a, b) => b[0] - a[0])
  for (const [p, t] of marcas) fonte = fonte.slice(0, p) + t + fonte.slice(p)
  etiquetados.set(path.normalize(f), fonte)
}

// ── 2. o controle: um texto com o defeito de propósito (número que só ele usa, como os termos de afiliado). Se ELE chegar inteiro,
//       este teste ficou cego ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const CONTROLE = 'const H = 30\nconst D = 15\nexport const T = `released ${H}@@C_0@@ days after the payment, ` + `@@C_1@@paid by the ${D}th.`\n'

// ── 3. a montagem: webpack e compactador do Next, sem gravar nada ──────────────────────────────────────────────────────────────────
const entrada = { 'controle-texto-cortado': `data:text/javascript,${encodeURIComponent(CONTROLE)}` }
for (const f of arquivos) {
  const rel = path.relative(RAIZ, f).split(path.sep).join('/')
  const rota = /\/route\.tsx?$/.test(rel) || rel === 'middleware.ts'
  if (NAVEGADOR && rota) continue
  if (rota || /^app\/(.*\/)?(page|layout|not-found|error|global-error|loading|template|sitemap|robots|manifest|opengraph-image|icon)\.tsx?$/.test(rel)) entrada[rel.replace(/\.tsx?$/, '')] = f
}
globalThis.__etiquetados2212 = etiquetados
const CARREGADOR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'test-support', 'texto-cortado-carregador-2212.cjs')
const chegou = new Map()
const naMontagem = {
  apply(c) {
    c.hooks.compilation.tap('texto-cortado', (k) => k.hooks.processAssets.tapPromise({ name: 'texto-cortado', stage: 400 }, async (saidas) => {
      for (const nome of Object.keys(saidas)) {
        if (!nome.endsWith('.js')) continue
        const { code } = await swc.minify(saidas[nome].source().toString(), { compress: true, mangle: true, output: { comments: false } })
        k.updateAsset(nome, new sources.RawSource(''))
        for (const m of code.matchAll(/@@(\d+|C)_(\d+)@@/g)) { if (!chegou.has(m[1])) chegou.set(m[1], new Set()); chegou.get(m[1]).add(Number(m[2])) }
      }
    }))
  },
}
await swc.loadBindings()
const montador = webpack({
  mode: 'production', target: NAVEGADOR ? 'web' : 'node18', context: RAIZ, entry: entrada, devtool: false, cache: false, parallelism: 20,
  output: { path: path.join(RAIZ, '.nao-grava'), filename: '[name].js', chunkFilename: 'chunks/[id].js', library: { type: 'commonjs2' } },
  externalsPresets: { node: true },
  externals: [({ request }, cb) => (/^[^.@/\\]|^@[^/]/.test(request) && !/^[A-Za-z]:/.test(request) && !request.startsWith('data:') ? cb(null, `commonjs ${request}`) : cb())],
  resolve: { extensions: ['.ts', '.tsx', '.mjs', '.js', '.json'], alias: { '@': RAIZ } },
  module: { rules: [{ test: /\.tsx?$/, use: [{ loader: CARREGADOR, options: { raiz: RAIZ } }] }, { test: /\.(css|svg|png|jpg|woff2?)$/, type: 'asset/source' }] },
  optimization: { runtimeChunk: { name: 'webpack-runtime' }, splitChunks: { filename: '[name].js', chunks: 'all', minSize: 1000 }, minimize: true, minimizer: [naMontagem] },
})
const naoExiste = (_p, cb) => cb(Object.assign(new Error('não grava'), { code: 'ENOENT' }))
montador.outputFileSystem = { mkdir: (_p, o, cb) => (cb ?? o)(null), stat: naoExiste, readFile: naoExiste, writeFile: (_p, _d, cb) => cb(null), join: path.join, relative: path.relative, dirname: path.dirname }
const estado = await new Promise((ok, erro) => montador.run((e, s) => (e ? erro(e) : ok(s))))
const problemas = estado.toJson({ all: false, errors: true }).errors

// ── 4. o veredito ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
let falhas = 0
const confere = (nome, ok, extra = '') => { console.log(`${ok ? '  ok  ' : '  FALHOU  '}${nome}${ok || !extra ? '' : ` — ${extra}`}`); if (!ok) falhas++ }
confere('o site inteiro montou', problemas.length === 0, problemas.slice(0, 2).map((e) => `${e.moduleName ?? ''} ${e.message.slice(0, 160)}`).join(' | '))
const c = chegou.get('C') ?? new Set()
confere('controle: o texto quebrado de propósito é acusado', c.has(1) && !c.has(0), c.has(0) ? 'o compactador não corta mais (o Next mudou?) ou a montagem deixou de imitar o site: reveja este teste' : 'o controle não chegou ao fim da montagem')
let inteiras = 0
const cortadas = []
frases.forEach((x, k) => { const s = chegou.get(String(k)); if (!s) return; if (s.size === x.texto.length) inteiras++; else cortadas.push({ ...x, some: x.texto.filter((_, i) => !s.has(i)) }) })
confere(`a varredura enxerga o site (${inteiras} frases inteiras de ${frases.length} etiquetadas)`, inteiras > (NAVEGADOR ? 1500 : 4000))
confere('nenhuma frase chega com pedaço faltando', cortadas.length === 0, `${cortadas.length} cortada(s)`)
for (const x of cortadas) console.log(`      ${x.onde}\n        some: ${x.some.map((t) => JSON.stringify(t).slice(0, 160)).join(' · ')}`)
console.log(falhas ? `\nFALHOU (${falhas})` : `\nPASS · ${NAVEGADOR ? 'navegador' : 'servidor'} · ${Object.keys(entrada).length - 1} páginas e rotas · ${inteiras} frases inteiras · 0 cortadas`)
process.exit(falhas ? 1 : 0)
