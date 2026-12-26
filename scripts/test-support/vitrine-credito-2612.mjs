// KINEO-CREDITO-VITRINE-2612 — desenha as páginas públicas de verdade, no servidor, num relógio parado. Rede, banco e navegador são dublês que não devolvem
// nada; o texto, os preços e os componentes são os do site. Quem usa: scripts/test-credito-vitrine-2612.mjs.
import { createRequire } from 'node:module'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url)
const ts = require('typescript'), React = require('react'), jsxReal = require('react/jsx-runtime'), { renderToString } = require('react-dom/server') // o HTML que sai do servidor, com as marcas que o React põe entre pedaços de texto
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../..')
export const lerDaArvore = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), 'utf8').replace(/\r\n/g, '\n')

// ── o relógio parado ──
const DataDeVerdade = Date
export function comRelogio(ms, fn) {
  class Parado extends DataDeVerdade { constructor(...a) { super(...(a.length ? a : [ms])) } static now() { return ms } }
  const antes = globalThis.Date; globalThis.Date = Parado
  const volta = () => { globalThis.Date = antes }
  try { const r = fn(); if (r && typeof r.then === 'function') return r.finally(volta); volta(); return r } catch (e) { volta(); throw e }
}

// ── o carregador: o mesmo texto compila uma vez só por processo ──
const compilados = new Map(), PASTA = process.env.KINEO_TS_CACHE
function compila(arquivo, fonte) {
  const chave = crypto.createHash('sha1').update(arquivo + '\0' + fonte).digest('hex')
  let js = compilados.get(chave)
  if (js === undefined && PASTA && fs.existsSync(path.join(PASTA, chave))) js = fs.readFileSync(path.join(PASTA, chave), 'utf8')
  if (js === undefined) {
    js = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: arquivo }).outputText
    if (PASTA) fs.writeFileSync(path.join(PASTA, chave), js)
  }
  compilados.set(chave, js)
  return js
}

// ── dublês ──
const nada = () => new Proxy(function () {}, { get: (_o, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : nada()), apply: () => nada() })
/** Um banco que responde vazio a qualquer pergunta. */
const consulta = () => { const r = { data: null, error: null, count: 0 }; const p = new Proxy({}, { get: (_o, k) => (k === 'then' ? (ok, ruim) => Promise.resolve(r).then(ok, ruim) : () => p) }); return p }
const banco = () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }), getSession: async () => ({ data: { session: null }, error: null }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, from: consulta, rpc: consulta, storage: { from: () => ({ getPublicUrl: (k) => ({ data: { publicUrl: 'https://exemplo.test/' + k } }), list: async () => ({ data: [], error: null }) }) } })
class Desvio extends Error {}
const mapaVazio = { get: () => null, getAll: () => [], has: () => false, set() {}, delete() {}, forEach() {}, entries: () => [][Symbol.iterator](), [Symbol.iterator]: () => [][Symbol.iterator]() }
const fonteDeLetra = () => new Proxy({}, { get: () => () => ({ className: 'f', variable: 'v', style: {} }) })
const passa = ({ children }) => React.createElement(React.Fragment, null, children)
function dubles() {
  return {
    'server-only': {}, 'client-only': {},
    'next/link': { __esModule: true, default: React.forwardRef(({ prefetch, scroll, replace, shallow, passHref, legacyBehavior, locale, ...p }, ref) => React.createElement('a', { ...p, href: typeof p.href === 'string' ? p.href : JSON.stringify(p.href), ref })) },
    'next/image': { __esModule: true, default: ({ priority, fill, quality, placeholder, blurDataURL, loader: _l, unoptimized, ...p }) => React.createElement('img', { ...p, src: typeof p.src === 'string' ? p.src : JSON.stringify(p.src) }), unstable_getImgProps: (p) => ({ props: p }), getImageProps: (p) => ({ props: p }) },
    'next/script': { __esModule: true, default: () => null },
    'next/dynamic': { __esModule: true, default: () => () => null },
    'next/navigation': { __esModule: true, useSearchParams: () => new URLSearchParams(''), useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {}, back() {} }), usePathname: () => '/', useParams: () => ({}), notFound: () => { throw new Desvio('notFound') }, redirect: (u) => { throw new Desvio('redirect ' + u) }, permanentRedirect: (u) => { throw new Desvio('redirect ' + u) } },
    'next/headers': { __esModule: true, cookies: () => mapaVazio, headers: () => mapaVazio, draftMode: () => ({ isEnabled: false }) },
    'next/cache': { __esModule: true, unstable_cache: (fn) => fn, unstable_noStore() {}, revalidatePath() {}, revalidateTag() {} },
    'next/font/google': fonteDeLetra(), 'next/font/local': { __esModule: true, default: () => ({ className: 'f', variable: 'v', style: {} }) },
    '@supabase/supabase-js': { __esModule: true, createClient: banco }, '@supabase/ssr': { __esModule: true, createServerClient: banco, createBrowserClient: banco },
    '@/lib/analytics': new Proxy({ __esModule: true }, { get: (o, k) => (k in o ? o[k] : async () => true), has: () => true }),
  }
}

/** Um mundo: a árvore de agora com `trocas` ({ arquivo: texto }) por cima, num relógio. */
export function mundo({ quando, trocas = {}, proprios = {} }) {
  const cache = new Map(), feitos = { ...dubles(), ...proprios }, prontos = new Map()
  let pendentes = []
  // o que um módulo guarda no processo fica neste mundo
  const guardado = {}, doMundo = new Proxy(globalThis, { get: (o, k) => (Object.hasOwn(guardado, k) ? guardado[k] : Reflect.get(o, k, o)), set: (_o, k, v) => { guardado[k] = v; return true } })
  const chaveDe = (p) => JSON.stringify(p, (_k, v) => (typeof v === 'function' ? 'fn:' + v.name : typeof v === 'bigint' ? String(v) : React.isValidElement(v) ? { t: typeof v.type === 'function' ? v.type.name : String(v.type), p: v.props } : v))
  // componente de servidor que espera alguma coisa: o desenho recomeça com a resposta dele no lugar
  const Espera = ({ tipo, p }) => {
    const m = prontos.get(tipo) ?? prontos.set(tipo, new Map()).get(tipo), chave = chaveDe(p)
    if (!m.has(chave)) { m.set(chave, null); pendentes.push(Promise.resolve(tipo(p)).then((v) => m.set(chave, v))) }
    return m.get(chave)
  }
  const jsx = (tipo, p, k) => (typeof tipo === 'function' && tipo.constructor.name === 'AsyncFunction' ? jsxReal.jsx(Espera, { tipo, p }, k) : jsxReal.jsx(tipo, p, k))
  const jsxs = (tipo, p, k) => (typeof tipo === 'function' && tipo.constructor.name === 'AsyncFunction' ? jsxReal.jsx(Espera, { tipo, p }, k) : jsxReal.jsxs(tipo, p, k))
  const acha = (p) => { for (const f of [p, p + '.ts', p + '.tsx', p + '.js', p + '.mjs', p + '/index.ts', p + '/index.tsx']) if (trocas[f] !== undefined || (fs.existsSync(path.join(RAIZ, f)) && fs.statSync(path.join(RAIZ, f)).isFile())) return f; throw new Error('módulo que não existe: ' + p) }
  const usados = new Set()
  function carrega(pedido) {
    if (Object.hasOwn(feitos, '@/' + pedido)) return feitos['@/' + pedido]
    if (/\.css$/.test(pedido)) return { __esModule: true, default: new Proxy({}, { get: (_o, k) => (typeof k === 'string' ? k : undefined) }) }
    if (/\.(png|jpe?g|webp|svg|avif|woff2?|mp4)$/.test(pedido)) return { __esModule: true, default: { src: '/' + pedido, width: 1, height: 1 } }
    const arquivo = acha(pedido); usados.add(arquivo)
    if (cache.has(arquivo)) return cache.get(arquivo).exports
    const fonte = trocas[arquivo] ?? lerDaArvore(arquivo)
    if (arquivo.endsWith('.json')) return JSON.parse(fonte)
    const mod = { exports: {} }; cache.set(arquivo, mod)
    const pede = (nome) => {
      if (nome === 'react') return { ...React, cache: (fn) => fn }
      if (nome === 'react/jsx-runtime') return { ...jsxReal, jsx, jsxs }
      if (Object.hasOwn(feitos, nome)) return feitos[nome]
      if (nome.startsWith('@/')) return carrega(nome.slice(2))
      if (nome.startsWith('.')) return carrega(path.posix.normalize(path.posix.join(path.posix.dirname(arquivo), nome)))
      return require(require.resolve(nome, { paths: [RAIZ] }))
    }
    try { new Function('require', 'module', 'exports', 'globalThis', compila(arquivo, fonte))(pede, mod, mod.exports, doMundo) } catch (e) { cache.delete(arquivo); throw e }
    return mod.exports
  }
  const noRelogio = (fn) => comRelogio(quando, fn)
  const desenha = async (elemento) => {
    for (let i = 0; i < 12; i++) { pendentes = []; const html = renderToString(elemento()); if (!pendentes.length) return html; await Promise.all(pendentes) }
    throw new Error('o desenho não termina')
  }
  return {
    usados,
    carrega: (arquivo) => noRelogio(() => carrega(arquivo)),
    /** A página inteira: o corpo e os dados que ela manda para a busca. */
    pagina: (arquivo, props = {}) => noRelogio(async () => {
      const m = carrega(arquivo), dados = m.generateMetadata ? await m.generateMetadata(props) : m.metadata
      const Pagina = m.default, corpo = Pagina.constructor.name === 'AsyncFunction' ? await Pagina(props) : null
      return { dados: JSON.stringify(dados ?? null), html: await desenha(() => corpo ?? React.createElement(Pagina, props)) }
    }),
    desenha: (elemento) => noRelogio(() => desenha(elemento)),
    noRelogio,
  }
}
export { Desvio, React, passa, RAIZ }

// ── o texto que a pessoa (ou o assistente) lê, frase por frase ──
export const textoDe = (html) => html.replace(/<!--.*?-->/g, '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, ' ').replace(/<\/?(?:b|strong|em|i|span|a|small|code|sup|time)\b[^>]*>/g, '').replace(/<[^>]+>/g, '\n')
  .replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
export const frasesDe = (texto) => texto.split(/\n|","|":"|(?<=[.!?])\s+(?=[A-ZÀ-Ý])/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean)

// ── o que era antes desta entrega ──
export const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28 })
export const MARCA = 'credito-vitrine-2612'
/** { base, fim }: o commit de antes do primeiro desta entrega e o último dela. Os dois saem da história, então valem depois de um rebase. */
export function entrega() {
  const l = git('log', '--format=%H', '--grep=Part of ' + MARCA, 'HEAD').split('\n').filter(Boolean)
  return l.length ? { base: git('rev-parse', l[l.length - 1] + '^').trim(), fim: l[0] } : null
}
let lida
/** Os arquivos do site como eram na base, lidos de uma vez. Arquivo que nasceu na entrega fica: ninguém do mundo antigo o importa. */
export function arvoreAntiga({ base, fim }) {
  if (lida) return lida
  const lista = (...a) => git(...a).split('\n').filter(Boolean)
  // --numstat lê o conteúdo: num clone parcial (GitHub) o git busca de uma vez tudo o que falta, em vez de um arquivo por vez
  const mudados = lista('diff', '--numstat', '--no-renames', base, fim, '--', 'app', 'components', 'lib').map((l) => l.split('\t')[2]), deAgora = new Set(lista('diff', '--name-only', fim, '--', 'app', 'components', 'lib')), trocas = {}
  const saida = execFileSync('git', ['cat-file', '--batch'], { cwd: RAIZ, input: mudados.map((f) => base + ':' + f).join('\n') + '\n', maxBuffer: 1 << 28 })
  for (let i = 0, n = 0; n < mudados.length; n++) {
    const fimDaLinha = saida.indexOf(10, i), cabeca = saida.toString('utf8', i, fimDaLinha), tamanho = / blob (\d+)$/.exec(cabeca); i = fimDaLinha + 1
    if (!tamanho) continue // nasceu na entrega
    trocas[mudados[n]] = saida.toString('utf8', i, i + Number(tamanho[1])).replace(/\r\n/g, '\n'); i += Number(tamanho[1]) + 1
  }
  return (lida = { mudados, depois: mudados.filter((f) => deAgora.has(f)), trocas })
}
