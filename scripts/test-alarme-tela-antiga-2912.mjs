import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const puro = v => JSON.parse(JSON.stringify(v))
const { telasAntigas, ehTelaAntiga, rotaAntiga } = createOfflineLoader()('lib/telasAntigas2912.ts')
const { detalhesDasTelas } = createOfflineLoader()('lib/admin/painel/telasAntigas2912.ts')
const contagens = Object.fromEntries(Object.entries(detalhesDasTelas).map(([k, [, , n]]) => [k, n]))
assert.deepEqual([...telasAntigas].sort(), Object.keys(contagens).sort())
assert(telasAntigas.every(c => typeof c === 'string' && ehTelaAntiga(c)))
for (const codigo of ['aviso', 'pagina', 'geral', 'avaliar', 'publicar', 'form', 'saldo', 'cota', 'pacote', 'postar', 'constructor', '__proto__']) assert.equal(ehTelaAntiga(codigo), false)
const semHasOwn = Object.assign(Object.create(Object), { hasOwn: undefined })
const antigo = createOfflineLoader({ globals: { Object: semHasOwn } })('lib/telasAntigas2912.ts')
assert.equal(antigo.ehTelaAntiga('abrir'), true)
assert.equal(antigo.ehTelaAntiga('constructor'), false)

function conferirNavegador(acrescimo = '') {
  const rotulos = Object.values(detalhesDasTelas).map(([nome]) => nome)
  const carregar = createOfflineLoader({ source(arquivo, fonte) {
    assert(!arquivo.startsWith('lib/admin/'), 'Importou o painel no navegador')
    if (arquivo === 'lib/telasAntigas2912.ts') fonte += acrescimo
    if (/^lib\/(alarmeTelasAntigas|telasAntigas)2912\.ts$/.test(arquivo)) {
      assert(!rotulos.some(nome => fonte.includes(nome)) && !/['"](Alta|Média|Baixa)['"]/.test(fonte), 'Rótulos no navegador')
    }
    return fonte
  } })
  carregar('lib/alarmeTelasAntigas2912.ts')
}
conferirNavegador()
assert.throws(() => conferirNavegador("\nimport './admin/painel/telasAntigas2912'"), /Importou o painel/)
assert.throws(() => conferirNavegador("\nexport const gravidade = 'Alta'"), /Rótulos no navegador/)

const frase = /Choose a category|No card needed|watermarked Fast videos|Up to 3 \/ 24h|Welcome to Kineo/i
const produto = f => /^app\/(\(dashboard\)|checkout|go)\//.test(f) ||
  (/^components\//.test(f) && !/^components\/((marketing|seo|landing|home)\/|(ExitIntentOffer|Footer|StickyFreeShortCTA)\.[jt]sx$)/.test(f))

function inventario(fontes, lista = contagens) {
  const marcas = new Map()
  function marcar(codigo) {
    assert.ok(Object.hasOwn(lista, codigo), 'Marca sem código na lista: ' + codigo)
    marcas.set(codigo, (marcas.get(codigo) ?? 0) + 1)
  }
  for (const [arquivo, texto] of fontes) {
    const verificar = produto(arquivo)
    if (!texto.includes('data-legacy-block') && !(verificar && frase.test(texto.replace(/\s+/g, ' ')))) continue
    if (arquivo.endsWith('.ts')) {
      for (const m of texto.matchAll(/data-legacy-block\s*=\s*["']([^"']+)["']|setAttribute\(['"]data-legacy-block['"],\s*['"]([^'"]+)['"]\)/g)) marcar(m[1] || m[2])
      continue
    }
    const arvore = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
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
      if (verificar && !dentro && (ts.isJsxText(no) || ts.isStringLiteralLike(no) || ts.isTemplateLiteralToken(no)) &&
          frase.test(no.text.replace(/\s+/g, ' '))) {
        // A opção de categoria do produto em Ads não faz parte do formulário de filme.
        const opcao = arquivo === 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx' &&
          no.parent.getText() === "t('Escolha a categoria', 'Choose a category')" && no.parent.parent.parent?.openingElement?.tagName.getText() === 'option'
        assert.ok(opcao, arquivo + ':' + (arvore.getLineAndCharacterOfPosition(no.getStart()).line + 1) + ' — frase antiga fora de bloco')
      }
      ts.forEachChild(no, filho => visitar(filho, dentro))
    }
    visitar(arvore, false)
  }
  for (const [codigo, quantidade] of Object.entries(lista)) {
    // Historical codes remain readable after the last legacy screen is removed.
    if (quantidade === 0) { assert.equal(marcas.has(codigo), false, codigo); continue }
    assert.ok(marcas.has(codigo), 'Código sem marca: ' + codigo)
    assert.equal(marcas.get(codigo), quantidade, 'Quantidade de marcas incorreta: ' + codigo)
  }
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
const tela = (s, f = 'app/(dashboard)/page.tsx') => inventario([[f, s]], { form: 1 })
const marcado = '<div data-legacy-block="form"><span>Choose a category</span></div>'
assert.equal(tela(marcado), 1)
assert.throws(() => tela('<div />'), /Código sem marca/)
assert.throws(() => tela(marcado.replace('"form"', '"fora"')), /Marca sem código/)
assert.throws(() => tela('<>' + marcado + marcado + '</>'), /Quantidade de marcas/)
const retirados = ['aviso', 'pagina', 'geral']
for (const codigo of retirados) {
  for (const valor of ['"' + codigo + '"', '{isRendering ? undefined : "' + codigo + '"}']) {
    const source = '<div data-legacy-block=' + valor + ' />'
    assert.throws(() => inventario([['components/ActiveRenderPill.tsx', source]]), /Marca sem código na lista/)
  }
}
for (const f of ['components/ActiveRenderPill.tsx', 'app/error.tsx', 'app/global-error.tsx', 'components/PageRecovery2912.tsx']) {
  assert.doesNotMatch(ler(f), /data-legacy-block|#2997ff|Cut!/)
}
for (const copia of ['Choose a category', 'No card needed', 'watermarked Fast videos', 'Up to 3 / 24h', 'Welcome to Kineo']) {
  const fora = '<>' + marcado + '<div>{' + JSON.stringify(copia) + '}</div></>'
  for (const f of ['app/(dashboard)/page.tsx', 'app/checkout/page.tsx', 'app/go/page.tsx', 'components/Editor.tsx', 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx'])
    assert.throws(() => tela(fora, f), /fora de bloco/)
  for (const f of ['app/page.tsx', 'app/ads/page.tsx', 'app/examples/page.tsx', 'components/marketing/Exemplo.tsx', 'components/seo/Exemplo.tsx', 'components/Footer.tsx'])
    assert.equal(tela(fora, f), 1)
}
assert.equal(rotaAntiga('/go/000?x=1'), '/go/…')
assert.equal(rotaAntiga('/library/123#x'), '/library/…')
assert.equal(rotaAntiga('/checkout/guest?x=1'), '/checkout/guest')
assert.equal(rotaAntiga('/abc/123'), '/…')
console.log('Códigos marcados', inventario(fontes()))
assert.deepEqual([contagens.abrir,contagens.expirou],[0,0])
assert.doesNotMatch(ler('app/go/[token]/HandoffNotice.tsx'), /data-legacy-block/)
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
  inserir(...retirados.map(c => new Element(c)))
  assert.equal(m.observados.size, 0)
  const mais = new Element(), no = new Element('falha', mais)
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
    metadata: { codigo: 'falha', novo: true, aparelho: 'celular' }, path: '/go/…', session_id: '0000', politica: 'no-referrer' })
  assert.equal(m.timers.size, 0)
  window.location.pathname = '/studio/create'; window.celular = false; document.novo = false
  const mesma = new Element('falha'); inserir(mesma); entrar(mesma); passar(1000)
  assert.equal(disparos[1].path, '/studio/create')
  assert.equal(disparos[1].metadata.codigo, 'falha')
  inserir(new Element('falha')); assert.equal(m.observados.size, 0)
  const outro = new Element('conta'); inserir(outro); entrar(outro); passar(1000)
  assert.equal(disparos[2].metadata.aparelho, 'computador')
  assert.equal(disparos[2].path, '/studio/create'); assert.equal(disparos[2].metadata.novo, false)
  window.Capacitor = { isNativePlatform: () => true }
  const app = new Element('beta'); inserir(app); entrar(app); passar(1000)
  assert.equal(disparos[3].metadata.aparelho, 'app')
  const sumiu = new Element('acervo'); inserir(sumiu); entrar(sumiu); sumiu.isConnected = false; passar(1500)
  assert.equal(disparos.length, 4); assert.equal(m.leituras(), 1)
  parar(); document.body.filhos.push(no); m.montar()
  assert.equal(m.observados.size, 0)
}
{
  const m = mundo(), n = new m.Element('renovar')
  m.montar(); m.inserir(n); m.entrar(n); m.passar(800)
  m.trocar(n, 'acervo'); m.entrar(n); m.passar(800)
  assert.equal(m.disparos.length, 0)
  m.passar(200)
  assert.deepEqual(m.disparos.map(e => e.metadata.codigo), ['acervo'])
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
{
  const m = mundo(), n = new m.Element('abrir')
  n.rect.height = n.rect.bottom = 0
  m.montar(); m.inserir(n); m.entrar(n); m.passar(1400)
  assert.equal(m.disparos.length, 0)
  n.rect.height = n.rect.bottom = 40
  m.passar(1199); assert.equal(m.disparos.length, 0)
  m.passar(1); assert.equal(m.disparos.length, 1)
  const fora = new m.Element('acervo')
  m.inserir(fora); m.entrar(fora, false)
  m.passar(1400); assert.equal(m.disparos.length, 1)
}
for (const yLivre of [20, 40, 60, null]) {
  const m = mundo(), n = new m.Element('falha'), tampa = new m.Element()
  n.rect = { left: -50, right: 100, width: 150, top: -40, bottom: 80, height: 120 }
  m.document.elementFromPoint = (x, y) => x === 50 && y === yLivre ? n : tampa
  m.montar(); m.inserir(n); m.entrar(n); m.passar(1000)
  assert.equal(m.disparos.length, yLivre === null ? 0 : 1, 'Trecho visível na altura ' + yLivre)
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
  for (const codigo of ['fora', ...retirados]) assert.equal((await enviar(codigo)).stored, false)
  assert.equal((await enviar('hist')).stored, true)
  assert.equal(salvos.length, 1)
  const [r] = salvos
  assert.equal(r.path, '/go/…'); assert.equal(r.user_id, 'u1'); assert.equal(r.metadata.country, 'US')
  assert.equal(r.metadata.extra, undefined); assert.equal(r.metadata.codigo, 'hist'); assert.equal(typeof r.metadata.is_bot, 'boolean')
}
console.log('Coletor real com banco simulado OK')

function montarBloco() {
  const tela = ler('components/admin/painel/Painel.tsx')
  const trecho = (de, ate) => tela.slice(tela.indexOf(de), tela.indexOf(ate, tela.indexOf(de)))
  const jsx = trecho('function Cartao(', 'const PLANO_DE_QUEM_SAI') +
    '\nfunction mostrar(antigas) {return (' + trecho('<div className="pn-geral"><Cartao id="antigas"', '<section className="pn-bl pn-quadro"') + ')}'
  const js = ts.transpileModule(jsx, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText
  const mostrar = Function('React', 'Atraso', 'quando', js + '\nreturn mostrar')(React, () => null, String)
  return dados => renderToStaticMarkup(mostrar({ dados, falhou: false })).replace(/<[^>]*>/g, '')
}
const exibir = montarBloco()
assert.doesNotMatch(exibir([]), /Nenhum cliente/) // Leitura antiga em cache, sem a coluna de visitas.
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
  ver(0, 'falha', 3, 'US', 'computador')
  ver(0, 'falha', 10, 'US')
  ver(2, 'falha', 4, 'US')
  ver(1, 'falha', 6, 'IN', 'celular')
  ver(3, 'falha', 0); ver(4, 'falha', 0); ver(5, 'falha', 0, 'US', 'app', true)
  ver(null, 'falha', 0); ver(7, 'falha', 168); ver(7, 'falha', -2); ver(0, 'fora', 0)
  ver(5, 'acervo', 1); ver(6, 'acervo', 4)
  eventos.push({ user_id: '6', name: 'subscription_access_held_during_dunning', created_at: iso(5) })
  const tabelas = { events: eventos, profiles: perfis, courtesy_grants: [] }
  const valor = (r, k) => k.includes('->>') ? r.metadata?.[k.split('->>')[1]] : r[k]
  return { tabelas, rpc: async () => ({ data: { allowed: false, listed: false } }), from(t) {
    const filtros = []
    let colunas
    return {
      select(c) { colunas = c.split(',').map(x => x.trim()); return this },
      eq(k, v) { filtros.push(r => String(valor(r, k)) === v); return this },
      is(k, v) { if (tabelas.falha === 'visitas') throw Error('visitas'); filtros.push(r => r[k] === v); return this },
      not(k) { filtros.push(r => r[k] != null); return this },
      in(k, v) { if (k === 'session_id' && tabelas.falha === 'sessoes') throw Error('sessoes'); filtros.push(r => v.includes(r[k])); return this },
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
  const lerPainel = async () => puro(await lerAntigas(db, agora))
  const { telas: dados } = await lerPainel()
  assert.deepEqual(dados.map(t => [t.codigo, t.pessoas, t.pagam, t.pais, t.semLogin]), [['falha', 2, 1, 1, 0], ['conta', 2, 0, 2, 0], ['acervo', 2, 0, 0, 0]])
  assert.equal(dados[0].ultima, Date.parse(iso(3)))
  assert.deepEqual(dados[0].aparelhos, ['1 no celular', '1 no computador'])
  db.tabelas.events = []
  assert.deepEqual(await lerPainel(), { telas: [], visitasDisponiveis: true })
  assert.match(exibir(await lerPainel()), /Nenhum cliente ou visitante sem login/)
  const visita = (s, codigo, h, uid = null, robo = false) => db.tabelas.events.push({
    id: db.tabelas.events.length, session_id: s, user_id: uid, created_at: iso(h), name: codigo ? 'legacy_block_seen' : 'visit_page_seen',
    metadata: { codigo, country: 'US', aparelho: 'app', is_bot: robo } })
  for (const s of ['s1', 's2', 's5']) db.tabelas.events.push({ id: 'a' + s, session_id: s, user_id: null,
    created_at: iso(8), name: 'landing_session_started', path: '/', metadata: { is_bot: false } })
  visita('sem-pouso', 'falha', 1)
  visita('s1', 'falha', 6); visita('s1', 'falha', 5); visita('s2', 'falha', 4)
  visita('s3', 'falha', 2, null, true); visita('s4', 'falha', 168); visita(null, 'falha', 2); visita('', 'falha', 2)
  visita('s2', null, 7, '0'); visita('s2', null, 1, '0', true)
  const soVisitas = await lerPainel()
  assert.equal(soVisitas.telas.length, 1)
  assert.match(exibir(soVisitas), /2 sem login/)
  assert.doesNotMatch(exibir(soVisitas), /Nenhum cliente/)
  const [t] = soVisitas.telas
  assert.deepEqual([t.pessoas, t.semLogin, t.pagam, t.pais, t.ultima], [0, 2, 0, 0, Date.parse(iso(4))])
  visita('s1', 'abrir', 3)
  visita('s1', null, 2, '0') // Entrou sem o alarme precisar tocar outra vez.
  visita('s1', 'abrir', 1, '0')
  visita('s5', 'falha', 3); visita('s5', null, 2, '4') // Conta interna.
  const completo = await lerPainel()
  assert.deepEqual(completo.telas.map(t => [t.codigo, t.pessoas, t.semLogin, t.pagam, t.pais]),
    [['abrir', 1, 0, 1, 1], ['falha', 1, 1, 1, 1]])
  assert.deepEqual(completo.telas[0].aparelhos, ['1 no app'])
  assert.doesNotMatch(JSON.stringify(completo), /email|@|user_id|session_id|s1/)
  for (const falha of ['visitas', 'sessoes']) {
    db.tabelas.falha = falha
    const parcial = await lerPainel()
    assert.equal(parcial.visitasDisponiveis, false)
    assert.match(exibir(parcial), /1 pessoa.*N\/D sem login.*Visitas sem login indisponíveis/)
    assert.deepEqual(parcial.telas.map(t => [t.codigo, t.pessoas, t.pagam, t.semLogin]), [['abrir', 1, 1, null]])
  }
  db.tabelas.falha = 'visitas'
  db.tabelas.events = []
  assert.deepEqual(await lerPainel(), { telas: [], visitasDisponiveis: false })
  assert.doesNotMatch(exibir(await lerPainel()), /Nenhum cliente/)
  db.tabelas.events = null
  await assert.rejects(lerPainel)
}
assert.match(ler('components/admin/painel/Painel.tsx'), /useBloco\('antigas'\)/)
assert.match(ler('components/VisitPageSignal.tsx'), /useEffect\(observarTelasAntigas, \[pathname\]\)/)
console.log('Painel real, pessoas, janela, ordenação e exclusões OK')
