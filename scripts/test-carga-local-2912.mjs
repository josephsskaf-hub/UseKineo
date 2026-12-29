// Sem navegador externo, vendedor ou banco. A mesma função usada pelo React
// roda em cada aba simulada, inclusive depois de descartar a memória do módulo.
import React from 'react'
import * as runtime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const origem = 'https://tela.invalid'
const erro = { name: 'ChunkLoadError', request: origem + '/_next/static/chunks/velho.js', message: 'texto privado' }
const tick = () => new Promise(resolve => setImmediate(resolve))
function aba(mudar, status = 404) {
  const dados = new Map(), eventos = [], quadros = [], livres = [], campos = []
  const location = { origin: origem, pathname: '/create/film', href: origem + '/create/film?texto=privado', vezes: 0, reload() { this.vezes++ } }
  const window = Object.assign(new EventTarget(), { requestIdleCallback: fn => livres.push(fn) })
  const navigator = { onLine: true, connection: { saveData: false } }
  const sessionStorage = { getItem: k => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, v) }
  const cabecas = []
  const pagina = () => createOfflineLoader({
    source: (_, fonte) => mudar(fonte),
    mocks: { '@/lib/analytics': { trackClosedEvent: (...args) => eventos.push(JSON.parse(JSON.stringify(args))) } },
    globals: {
      navigator, location, sessionStorage, window, Event, AbortSignal, HTMLInputElement: class {},
      document: { documentElement: { lang: 'de' }, querySelectorAll: () => campos, querySelector: () => null },
      requestAnimationFrame: f => quadros.push(f), setTimeout: f => livres.push(f),
      fetch: async (url, op) => { cabecas.push([url.href, op.method, op.credentials, op.referrerPolicy]); return { status } },
    },
  })('@/lib/ui/cargaLocal')
  return { pagina, location, navigator, eventos, quadros, livres, dados, campos, cabecas, window }
}
async function prova(mudar = s => s) {
  const a = aba(mudar), p = a.pagina()
  let pedidos = 0
  const pedir = p.pedidoLocal(async () => { if (++pedidos < 3) throw erro; return 'pronto' })
  const primeiro = pedir()
  assert.equal(pedir(), primeiro)
  await assert.rejects(primeiro)
  assert.equal(pedidos, 2)
  assert.equal(await pedir(), 'pronto')
  assert.equal(pedidos, 3)
  for (const modo of ['normal', 'reserva', 'economia', 'saiu']) {
    if (modo === 'reserva') Reflect.deleteProperty(a.window, 'requestIdleCallback')
    a.navigator.connection.saveData = modo === 'economia'
    let carga = 0
    const sair = p.preparar(async () => { carga++ }, 'Ideias', assert.fail)
    a.quadros.shift()()
    assert.equal(a.livres.length, 0)
    a.quadros.shift()()
    assert.equal(carga, 0)
    if (modo === 'saiu') sair()
    a.livres.shift()()
    assert.equal(carga, Number(['normal', 'reserva'].includes(modo)))
  }
  a.campos.push({ value: 'ideia privada' })
  a.dados.set('kineo:ideia-da-aba', JSON.stringify({ texto: a.campos[0].value }))
  const falha = () => p.proteger('Ideias', erro, () => true, 'Ideias')
  await Promise.all([falha(), falha()])
  assert.equal(a.location.vezes, 1)
  assert.deepEqual(a.cabecas[0], [erro.request, 'HEAD', 'omit', 'no-referrer'])
  let abriu = 0
  const voltou = a.pagina()
  for (let i = 0; i < 2; i++) voltou.preparar(pedir, 'Ideias', () => abriu++)
  assert.equal(abriu, 1)
  await voltou.proteger('Ideias', erro, () => true)
  assert.deepEqual(a.eventos, [['piece_load_failed', { piece: 'Ideias', reloaded: true }, '/']])
  await voltou.proteger('Recarga', erro, () => true)
  assert.equal(a.location.vezes, 1)
  for (const modo of ['desconectado', 'texto', 'servidor', 'outra origem', 'cancelado', 'render']) {
    const b = aba(mudar, modo === 'servidor' ? 503 : 404)
    if (modo === 'desconectado') b.navigator.onLine = false
    if (modo === 'texto') b.campos.push({ value: 'edição ainda em memória' })
    const e = modo === 'render' ? Error('render') : modo === 'outra origem' ? { ...erro, request: erro.request.replace('tela.', 'fora.') } : erro
    await b.pagina().proteger('Recarga', e, () => modo !== 'cancelado')
    if (modo === 'desconectado') {
      assert.equal(b.eventos.length, 0)
      b.window.dispatchEvent(new Event('online'))
    }
    if (['desconectado', 'outra origem', 'render'].includes(modo)) assert.equal(b.cabecas.length, 0)
    assert.equal(b.location.vezes, 0, modo)
    assert.deepEqual(b.eventos, [['piece_load_failed', { piece: 'Recarga', reloaded: false }, '/']])
  }
  const b = aba(mudar, 503), idioma = b.pagina()
  let dados = 0, aviso = ''
  const parar = idioma.ouvir('de', v => { aviso = v })
  const tabela = idioma.tabelaLocal('Criacao', 'de', async () => { if (++dados <= 2) throw erro; return 'Hallo' })
  await tick()
  assert.equal(aviso, 'erro')
  idioma.repetir('es')
  await tick()
  assert.equal(aviso, 'erro')
  assert.equal(dados, 2)
  idioma.repetir('de')
  assert.equal(aviso, 'carregando')
  assert.equal(await tabela, 'Hallo')
  assert.equal(aviso, null)
  parar()
}
// O aviso não depende do arquivo de idioma que acaba de falhar.
const ui = createOfflineLoader({ mocks: {
  react: { ...React, useState: inicial => [inicial === null ? 'erro' : inicial, () => {}] },
  'react/jsx-runtime': runtime, '@/lib/analytics': {},
} })
const { AvisoIdioma } = ui('@/components/CargaLocal')
// Um leitor sem JS só enxerga a primeira renderização. Trocar apenas import()
// evita que o adaptador da bancada resolva a peça antes do React.
for (const arquivo of [
  'app/create/[tab]/Editores.tsx', 'app/(dashboard)/ads/v2/AdsV2SobDemanda.tsx',
  'app/recreate/EditoresDoClip.tsx', 'components/pricing/ExtrasDosPlanos.tsx',
  'components/fluxoA/DepoisDoToque.tsx',
]) {
  const src = readFileSync(arquivo, 'utf8')
  const entradas = [...src.matchAll(/export (?:const (\w+) = |default )dynamic\(\(\) => import\('([^']+)'\)(?:\.then\(m => m\.(\w+)\))?/g)]
  assert.ok(entradas.length, arquivo)
  for (const navegador of [false, true]) {
    const pedidos = []
    const mocks = { react: React, 'react/jsx-runtime': runtime, '@/lib/analytics': {} }
    for (const [, nome, caminho, membro] of entradas) {
      mocks[caminho] ??= {}
      mocks[caminho][membro || 'default'] = () => React.createElement('p', null, nome || 'default')
    }
    const pecas = createOfflineLoader({
      mocks,
      globals: { window: navegador ? {} : undefined, baixar: async caminho => { pedidos.push(caminho); return mocks[caminho] } },
      source: (file, s) => file === arquivo ? s.replace(/^import '[^']+\.css'/gm, '').replaceAll('import(', 'baixar(') : s,
    })(arquivo)
    await tick()
    assert.deepEqual(pedidos, [])
    for (const [, nome = 'default', caminho] of entradas) {
      const html = renderToStaticMarkup(React.createElement(pecas[nome]))
      await tick()
      if (navegador) {
        assert.deepEqual(pedidos.splice(0), [caminho], nome)
      } else {
        assert.equal(html, '<p>' + nome + '</p>', nome)
        assert.deepEqual(pedidos, [])
      }
    }
  }
}
const nomes = { en: 'Try again', es: 'Intentar de nuevo', de: 'Erneut versuchen', fr: 'Réessayer', it: 'Riprova',
  ru: 'Повторить', he: 'לנסות שוב', nl: 'Opnieuw proberen', pl: 'Spróbuj ponownie' }
for (const { code } of ui('@/lib/ui/interfaceLanguage').menuLanguages()) {
  const html = renderToStaticMarkup(React.createElement(AvisoIdioma, { idioma: code }))
  assert.match(html, /role="alert"/)
  assert.ok(html.includes('>' + nomes[code] + '</button>'), code)
}

// Passe também pela porta real com o destino substituído por um vetor local.
const linhas = []
const { POST } = createOfflineLoader({
  env: { NEXT_PUBLIC_SUPABASE_URL: origem, SUPABASE_SERVICE_ROLE_KEY: 'simulado' },
  mocks: {
    'next/server': { NextResponse: { json: valor => valor } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'conta' } } }) } }) },
    '@supabase/supabase-js': { createClient: () => ({ from: nome => ({ insert: valor => { linhas.push([nome, valor]); return { error: null } } }) }) },
  },
})('@/app/api/events/route')
const evento = (piece, reloaded) => POST({
  nextUrl: new URL(origem), headers: new Headers(), cookies: { get: () => undefined },
  json: async () => ({ event_name: 'piece_load_failed', path: '/?texto=privado', session_id: 'aba',
    metadata: { piece, reloaded, url: erro.request, texto: 'privado' } }),
})
assert.equal((await evento('Ideias', true)).stored, true)
assert.equal((await evento('texto privado', true)).stored, false)
assert.equal((await evento('Ideias', 'true')).stored, false)
assert.deepEqual(JSON.parse(JSON.stringify(linhas)), [['events', { name: 'piece_load_failed', metadata: { piece: 'Ideias', reloaded: true } }]])
assert.equal((await evento('AdsV2Client', false)).stored, true)
await prova()
const mutantes = [
  ['.catch(fonte)', ''],
  ['!rede?.saveData', 'true'],
  ['!saiu &&', ''],
  ['!anterior &&', ''],
  ['&& salvo()', ''],
  ['status === 404', 'status === 503'],
  ['url.origin !== location.origin ||', ''],
  ['&& v.abrir === abrir', ''],
  ['reloaded: recarregou', 'reloaded: recarregou, erro'],
  ['if (alvo === idioma)', 'if (true)'],
]
for (const [alvo, troca] of mutantes) {
  const src = readFileSync('lib/ui/cargaLocal.ts', 'utf8')
  assert.equal(src.split(alvo).length, 2, alvo)
  await assert.rejects(prova(s => s.replace(alvo, troca)), { code: 'ERR_ASSERTION' }, alvo)
}
console.log('ok · carga, retomada, idioma e evento · %d contraprovas reprovadas', mutantes.length)
