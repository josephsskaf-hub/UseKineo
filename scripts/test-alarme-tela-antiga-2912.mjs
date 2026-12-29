import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const puro = v => JSON.parse(JSON.stringify(v))
const { telasAntigas, ehTelaAntiga, rotaAntiga } = createOfflineLoader()('lib/telasAntigas2912.ts')
const frase = /Choose a category|No card needed|watermarked Fast videos|Up to 3 \/ 24h|Welcome to Kineo/i
// Na base b6b5b4f0 há cópias de marketing, metadados e uma opção de categoria do Ads fora do mapa.
// A assinatura é das linhas exatas por arquivo. Uma repetição, mesmo na mesma página, muda a assinatura.
const outras = {
  "app/(dashboard)/ads/v2/AdsV2Escolha.tsx": "5557a03589285c9e",
  "app/ads/page.tsx": "9dc5be343c31a623",
  "app/ai-shorts-without-filming/page.tsx": "5a408d8c68fff328",
  "app/alternatives/[competitor]/QusoDecisionSections.tsx": "c5449797b0f86c04",
  "app/alternatives/[competitor]/page.tsx": "bbc05025dd4dd9e6",
  "app/alternatives/page.tsx": "41dc42ebe9ff9147",
  "app/best-ai-shorts-generators/page.tsx": "82d9f3ad6dbad7f3",
  "app/brainrot-video-generator/page.tsx": "e764f6afefac2306",
  "app/chatgpt-to-youtube-shorts/page.tsx": "1c244a2aa0825874",
  "app/chatgpt/page.tsx": "282b50f7d0b4af18",
  "app/examples/page.tsx": "89ec11c88fed3f09",
  "app/faceless-channel-ideas/page.tsx": "95e0ebffd2a0a2df",
  "app/faceless-video-generator/page.tsx": "c0b70e7093b659ed",
  "app/free-ai-shorts-generator/page.tsx": "757be51c87915f4e",
  "app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx": "78e9bb58c1d78535",
  "app/free-ai-shorts/[niche]/page.tsx": "602d128f98a74e1a",
  "app/free-ai-shorts/page.tsx": "b016c0393da46ef8",
  "app/from-saashub/SaaSHubBridgeClient.tsx": "9e19497a43ee4f3f",
  "app/from-youtube/YouTubeBridgeClient.tsx": "9e19497a43ee4f3f",
  "app/how-to-start-a-faceless-youtube-channel/page.tsx": "0b607397b4d9b915",
  "app/layout.tsx": "58fdf9d60324ba7b",
  "app/reddit-story-video-generator/page.tsx": "cb3aafaa594d8d16",
  "app/scripts/[vertical]/page.tsx": "28f927fc2b9a985a",
  "app/scripts/page.tsx": "1ff4fceff90ae428",
  "app/text-to-video-shorts/page.tsx": "df892942920b16ec",
  "app/v/[id]/page.tsx": "105bfce994201b2d",
  "app/vs/[pair]/page.tsx": "22d2939d562f0c4a",
  "app/vs/page.tsx": "30f13fec4eabdae3",
  "app/youtube-automation/page.tsx": "e764f6afefac2306",
  "app/youtube-shorts-from-topic/page.tsx": "7af076042fa90de4",
  "components/ExitIntentOffer.tsx": "cf7c7168b4728146",
  "components/Footer.tsx": "4ec6c6211aff265a",
  "components/StickyFreeShortCTA.tsx": "56a1c739251386b3",
  "components/seo/FirstFilmIdea1012.tsx": "ab3c4674bba6d98c"
}

function inventario(fontes, lista = telasAntigas) {
  const marcas = new Set()
  function marcar(codigo) {
    assert.ok(Object.hasOwn(lista, codigo), 'Marca sem código na lista: ' + codigo)
    marcas.add(codigo)
  }
  for (const [arquivo, texto] of fontes) {
    if (!texto.includes('data-legacy-block') && !frase.test(texto.replace(/\s+/g, ' '))) continue
    if (arquivo.endsWith('.ts')) {
      for (const m of texto.matchAll(/data-legacy-block\s*=\s*["']([^"']+)["']|setAttribute\(['"]data-legacy-block['"],\s*['"]([^'"]+)['"]\)/g)) marcar(m[1] || m[2])
      if (/text\/html/i.test(texto) || arquivo === 'lib/videoDownload.ts') {
        const fora = texto.replace(/<main\b[^>]*\bdata-legacy-block="\w+"[^>]*>[\s\S]*?<\/main>/gi, '')
        assert.doesNotMatch(fora.replace(/\s+/g, ' '), frase, arquivo + ' — frase antiga fora de bloco')
      }
      continue
    }
    const arvore = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const linhas = texto.split('\n'), fora = new Set()
    function visitar(no, dentro) {
      const abertura = ts.isJsxElement(no) ? no.openingElement : ts.isJsxSelfClosingElement(no) ? no : null
      const marca = abertura?.attributes.properties.find(p => p.name?.getText() === 'data-legacy-block')
      if (marca) {
        const valor = marca.initializer?.getText() ?? ''
        const codigo = /^"([^"]+)"$|^\{.*\?\s*undefined\s*:\s*"([^"]+)"\}$/.exec(valor)
        assert.ok(codigo, arquivo + ' — use código literal na raiz')
        marcar(codigo[1] ?? codigo[2])
        dentro = true
      }
      if (!dentro && (ts.isJsxText(no) || ts.isStringLiteralLike(no) || ts.isTemplateLiteralToken(no)) &&
          frase.test(no.text.replace(/\s+/g, ' '))) {
        const de = arvore.getLineAndCharacterOfPosition(no.getStart()).line
        const ate = arvore.getLineAndCharacterOfPosition(no.end).line
        const trechos = linhas.slice(de, ate + 1).filter(l => frase.test(l))
        assert.ok(trechos.length, arquivo + ':' + (de + 1) + ' — frase antiga fora de bloco')
        for (let i = de; i <= ate; i++) if (frase.test(linhas[i])) fora.add(i)
      }
      ts.forEachChild(no, filho => visitar(filho, dentro))
    }
    visitar(arvore, false)
    if (fora.size) {
      const copia = [...fora].map(i => linhas[i].trim()).join('\n')
      assert.equal(createHash('sha256').update(copia).digest('hex').slice(0, 16), outras[arquivo],
        arquivo + ':' + [...fora].map(i => i + 1).join(',') + ' — frase antiga fora de bloco')
    }
  }
  for (const codigo of Object.keys(lista)) assert.ok(marcas.has(codigo), 'Código sem marca: ' + codigo)
  return marcas.size
}
function* fontes() {
  for (const pasta of ['app', 'components', 'lib']) {
    for (const nome of fs.readdirSync(pasta, { recursive: true })) {
      const f = pasta + '/' + nome.replaceAll('\\', '/')
      if (/\.[jt]sx$/.test(f) || f.endsWith('/route.ts') || f === 'lib/videoDownload.ts') yield [f, ler(f)]
    }
  }
}
const tela = s => inventario([['app/page.tsx', s]], { form: true })
const marcado = '<div data-legacy-block="form"><span>Choose a category</span></div>'
assert.equal(tela(marcado), 1)
assert.throws(() => tela('<div />'), /Código sem marca/)
assert.throws(() => tela(marcado.replace('"form"', '"fora"')), /Marca sem código/)
for (const copia of ['Choose a category', 'No card needed', 'watermarked Fast videos', 'Up to 3 / 24h', 'Welcome to Kineo']) {
  assert.throws(() => tela('<>' + marcado + '<div>{' + JSON.stringify(copia) + '}</div></>'), /fora de bloco/)
  const html = '<main data-legacy-block="form">' + copia + '</main>'
  const rota = corpo => inventario([['app/api/rota/route.ts', 'const tipo = "text/html", corpo = ' + '`' + corpo + '`']], { form: true })
  assert.equal(rota(html), 1)
  assert.throws(() => rota(html + '<p>' + copia + '</p>'), /fora de bloco/)
}
assert.equal(ehTelaAntiga('constructor'), false)
assert.equal(rotaAntiga('/go/000?x=1'), '/go/…')
assert.equal(rotaAntiga('/library/123#x'), '/library/…')
assert.equal(rotaAntiga('/checkout/guest?x=1'), '/checkout/guest')
assert.equal(rotaAntiga('/abc/123'), '/…')
console.log('Códigos marcados', inventario(fontes()))
assert.match(ler('app/go/[token]/HandoffNotice.tsx'), /<main \{\.\.\.marca\}/)
assert.match(ler('app/(dashboard)/account/AccountClient.tsx'), /<div className="account-linha" \{\.\.\.marca\}/)

function mundo() {
  let agora = 0, timer = 0, io, mutacao, aba, leituras = 0
  const observados = new Set(), disparos = [], timers = new Map(), storage = new Map()
  class Element {
    constructor(codigo, pai = null) {
      this.codigo = codigo
      this.isConnected = true
      this.parentElement = pai
      this.estilo = { display: 'block', visibility: 'visible', opacity: '1' }
      this.filhos = []
      this.rect = { width: 100, height: 25, top: 0, bottom: 25, left: 0, right: 100 }
    }
    hasAttribute() { return !!this.codigo }
    getAttribute() { return this.codigo }
    querySelectorAll() { if (this === document.body) leituras++; return this.filhos }
    getBoundingClientRect() { return this.rect }
    contains(no) { return no === this }
    closest(seletor) { return seletor.includes('cortina') ? this.cortina : this.fechado }
  }
  const document = { body: new Element(), visibilityState: 'visible', querySelector: () => document.novo,
    elementFromPoint: () => document.frente,
    addEventListener: (_, f) => { aba = f }, removeEventListener: () => { aba = null } }
  const location = { pathname: '/go/123', search: '?utm_campaign=abc' }
  const window = { location, crypto: { randomUUID: () => '0000' },
    setTimeout(f, ms) { timers.set(++timer, { f, em: agora + ms }); return timer }, clearTimeout(id) { timers.delete(id) } }
  const globals = { document, location, window, Element, navigator: { userAgent: 'desktop' }, innerWidth: 390, innerHeight: 800,
    matchMedia: q => ({ matches: q.includes('width') && !!window.celular }), performance: { now: () => agora },
    sessionStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    getComputedStyle: n => n.estilo,
    fetch(url, op) { disparos.push({ url, ...JSON.parse(op.body), politica: op.referrerPolicy }); return Promise.resolve({ ok: false }) },
    IntersectionObserver: class {
      constructor(f) { io = f }
      observe(n) { observados.add(n) }
      unobserve(n) { observados.delete(n) }
      disconnect() { observados.clear() }
    },
    MutationObserver: class {
      constructor(f) { mutacao = f }
      observe() {}
      disconnect() { mutacao = null }
    } }
  function passar(ms) {
    const fim = agora + ms
    while (timers.size) {
      const [id, t] = [...timers].sort((a, b) => a[1].em - b[1].em)[0]
      if (t.em > fim) break
      timers.delete(id); agora = t.em; t.f()
    }
    agora = fim
  }
  const entrar = (target, ativo = true) => {
    assert(observados.has(target))
    document.frente = target
    io([{ target, isIntersecting: ativo, intersectionRect: target.rect }])
  }
  const montar = () => createOfflineLoader({ globals })('lib/alarmeTelasAntigas2912.ts').observarTelasAntigas()
  const inserir = (...addedNodes) => mutacao([{ addedNodes, removedNodes: [] }])
  return { globals, document, window, Element, disparos, observados, timers, storage, montar, inserir, entrar, passar,
    trocar: (target, codigo) => { target.codigo = codigo; mutacao([{ type: 'attributes', target }]) },
    leituras: () => leituras, esconder: v => { document.visibilityState = v ? 'hidden' : 'visible'; aba() } }
}
{
  const m = mundo(), { document, window, Element, passar, entrar, inserir, disparos } = m
  const parar = m.montar()
  assert.equal(m.timers.size, 0)
  assert.equal(m.observados.size, 0)
  const mais = new Element(), no = new Element('form', mais)
  mais.filhos.push(no); inserir(mais); no.fechado = true; entrar(no); passar(1500)
  no.fechado = false; passar(800); entrar(no, false); passar(1500); entrar(no)
  passar(800); m.esconder(true); passar(1000); m.esconder(false)
  for (const [alvo, chave, v] of [[mais.estilo, 'opacity', '0'], [no.estilo, 'display', 'none'], [mais.estilo, 'visibility', 'hidden'],
    [no.rect, 'height', 0], [no.rect, 'left', 401], [no, 'cortina', true], [document, 'frente', new Element()]]) {
    const antes = alvo[chave]; passar(400); alvo[chave] = v; passar(1200)
    assert.equal(disparos.length, 0, chave); alvo[chave] = antes
  }
  entrar(no, false); entrar(no); document.novo = true; window.celular = true
  m.storage.set('sfa_utms', '{"utm_campaign":"abc"}')
  passar(999); assert.equal(disparos.length, 0); passar(1)
  assert.equal(disparos.length, 1)
  assert.deepEqual(disparos[0], { url: '/api/events', name: 'legacy_block_seen', event_name: 'legacy_block_seen',
    metadata: { codigo: 'form', novo: true, aparelho: 'celular' }, path: '/go/…', session_id: '0000', politica: 'no-referrer' })
  assert.equal(m.timers.size, 0)
  window.location.pathname = '/studio/create'; window.celular = false; document.novo = false
  inserir(new Element('form')); assert.equal(m.observados.size, 0)
  const outro = new Element('conta'); inserir(outro); entrar(outro); passar(1000)
  assert.equal(disparos[1].metadata.aparelho, 'computador')
  assert.equal(disparos[1].path, '/studio/create'); assert.equal(disparos[1].metadata.novo, false)
  window.Capacitor = { isNativePlatform: () => true }
  const app = new Element('beta'); inserir(app); entrar(app); passar(1000)
  assert.equal(disparos[2].metadata.aparelho, 'app')
  const sumiu = new Element('saldo'); inserir(sumiu); entrar(sumiu); sumiu.isConnected = false; passar(1500)
  assert.equal(disparos.length, 3); assert.equal(m.leituras(), 1)
  parar(); document.body.filhos.push(no); m.montar()
  assert.equal(m.observados.size, 0)
}
{
  const m = mundo(), n = new m.Element('cota')
  m.montar(); m.inserir(n); m.entrar(n); m.passar(800)
  m.trocar(n, 'saldo'); m.entrar(n); m.passar(800)
  assert.equal(m.disparos.length, 0)
  m.passar(200)
  assert.deepEqual(m.disparos.map(e => e.metadata.codigo), ['saldo'])
  m.trocar(n, undefined)
  assert.equal(m.observados.size, 0)
}
{
  const m = mundo(), n = new m.Element('erro')
  m.document.body.filhos.push(n); m.montar(); m.entrar(n); m.passar(600)
  m.document.elementFromPoint = () => { throw Error() }
  assert.doesNotThrow(() => m.passar(900)); assert.equal(m.disparos.length, 0)
  m.globals.IntersectionObserver = undefined
  assert.doesNotThrow(m.montar)
}
console.log('Visibilidade, visita, rotas e envio fechado OK')

const mocks = { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} } }
{
  const salvos = [], { POST } = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'x' },
    globals: { Headers }, mocks: { ...mocks,
      'next/server': { NextResponse: { json: v => v } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } }) },
      '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert(row) { salvos.push(row); return {} } }) }) },
    },
  })('app/api/events/route.ts')
  const enviar = codigo => POST({ nextUrl: { hostname: 'example.invalid' }, headers: new Headers({ 'x-vercel-ip-country': 'US', 'user-agent': 'Mozilla/5.0 Chrome/130.0' }),
    json: async () => ({ name: 'legacy_block_seen', path: '/go/123?a=1', user_id: 'u9', metadata: { codigo, novo: true, aparelho: 'app', country: 'XX', extra: 1 } }) })
  assert.equal((await enviar('fora')).stored, false)
  assert.equal((await enviar('hist')).stored, true)
  assert.equal(salvos.length, 1)
  const [r] = salvos
  assert.equal(r.path, '/go/…'); assert.equal(r.user_id, 'u1'); assert.equal(r.metadata.country, 'US')
  assert.equal(r.metadata.extra, undefined); assert.equal(r.metadata.codigo, 'hist'); assert.equal(typeof r.metadata.is_bot, 'boolean')
}
console.log('Coletor real com banco simulado OK')

const agora = Date.parse('2026-12-29T15:00Z')
const iso = horas => new Date(agora - horas * 3600000).toISOString()
function banco() {
  const perfis = ['basic', 'free', 'starter', 'basic', 'basic', 'pro', 'pro', 'free'].map((plan, i) =>
    ({ id: String(i), plan, email: i + '@example.invalid', signup_country: 'IN' }))
  perfis[2].email = ' 0@EXAMPLE.INVALID '
  perfis[3].email = 'test0@example.invalid'
  perfis[4].email = '0@usekineo.com'
  perfis[5].plan_expires_at = iso(1)
  const eventos = []
  const ver = (id, codigo, h, country = 'IN', aparelho = 'app', is_bot = false) => eventos.push({
    id: eventos.length, user_id: id === null ? null : String(id), name: 'legacy_block_seen', created_at: iso(h), metadata: { codigo, country, aparelho, is_bot } })
  ver(1, 'conta', 1, 'US', 'celular')
  ver(7, 'conta', 1, 'GB')
  ver(0, 'form', 3, 'US', 'computador')
  ver(0, 'form', 10, 'US')
  ver(2, 'form', 4, 'US')
  ver(1, 'form', 6, 'IN', 'celular')
  ver(3, 'form', 0); ver(4, 'form', 0); ver(5, 'form', 0, 'US', 'app', true)
  ver(null, 'form', 0); ver(7, 'form', 168); ver(7, 'form', -2); ver(0, 'fora', 0)
  ver(5, 'saldo', 1); ver(6, 'saldo', 4)
  eventos.push({ user_id: '6', name: 'subscription_access_held_during_dunning', created_at: iso(5) })
  const tabelas = { events: eventos, profiles: perfis, courtesy_grants: [] }
  const valor = (r, k) => k.includes('->>') ? r.metadata?.[k.split('->>')[1]] : r[k]
  return { tabelas, rpc: async () => ({ data: { allowed: false, listed: false } }), from(t) {
    const filtros = []
    let colunas
    return {
      select(c) { colunas = c.split(',').map(x => x.trim()); return this },
      eq(k, v) { filtros.push(r => String(valor(r, k)) === v); return this },
      not(k) { filtros.push(r => r[k] != null); return this },
      in(k, v) { filtros.push(r => v.includes(r[k])); return this },
      gte(k, v) { filtros.push(r => r[k] >= v); return this },
      lte(k, v) { filtros.push(r => r[k] <= v); return this },
      order() { return this },
      range(de, ate) {
        return { data: tabelas[t].filter(r => filtros.every(f => f(r))).slice(de, ate + 1).map(r =>
          Object.fromEntries(colunas.map(k => { const [nome, campo = nome] = k.split(':'); return [nome, valor(r, campo)] }))) }
      },
    }
  } }
}
{
  const { lerAntigas, LEITORES } = createOfflineLoader({ mocks, globals: { performance } })('lib/admin/painel/leitura.ts')
  assert.equal(typeof LEITORES.antigas, 'function')
  const db = banco()
  const dados = puro(await lerAntigas(db, agora))
  assert.deepEqual(dados.map(t => [t.codigo, t.pessoas, t.pagam, t.pais]), [['form', 2, 1, 1], ['conta', 2, 0, 2], ['saldo', 2, 0, 0]])
  assert.equal(dados[0].ultima, Date.parse(iso(3)))
  assert.deepEqual(dados[0].aparelhos, ['1 no celular', '1 no computador'])
  assert.doesNotMatch(JSON.stringify(dados), /email|@|user_id/)
  db.tabelas.events = []
  assert.deepEqual(puro(await lerAntigas(db, agora)), [])
  db.tabelas.events = null
  await assert.rejects(lerAntigas(db, agora))
}
assert.match(ler('components/admin/painel/Painel.tsx'), /useBloco\('antigas'\)/)
assert.match(ler('components/VisitPageSignal.tsx'), /useEffect\(observarTelasAntigas, \[\]\)/)
console.log('Painel real, pessoas, janela, ordenação e exclusões OK')

