// Exercita trackEvent, coletor, leitura paginada e apresentação sem rede.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

module.exports = async function provaDoPainel() {
  const { createOfflineLoader } = await import('./test-support/offline-ts-loader.mjs')
  const ler = arquivo => fs.readFileSync(arquivo, 'utf8')
  const id = '12341234-0000-4000-a000-000000000001'
  const outro = '12341234-0000-4000-a000-000000000002'
  const pedido = '12341234-0000-4000-a000-000000000003'
  const agora = Date.parse('2026-12-29T10:00:00Z')
  const atras = s => new Date(agora - s * 1000).toISOString()
  const salvos = []
  const casa = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
  const cliente = { id: 'a', email: 'creator@example.invalid' }
  let usuario = cliente, modo = 'casa'
  const headers = new Headers({ 'user-agent': 'Mozilla/5.0 Chrome/130.0', 'x-vercel-ip-country': 'US' })
  const banco = { from(t) {
    const filtros = {}
    return {
      select() { return this },
      eq(k, v) { filtros[k] = v; return this },
      maybeSingle() {
        return { data: t === 'videos' && filtros.id === id && filtros.user_id === 'a' ? { id } : null }
      },
      insert(row) {
        assert.equal(t, 'events')
        salvos.push({ ...row, created_at: atras(30) })
        return { error: null }
      },
    }
  } }
  const chave = createOfflineLoader()('lib/growth/portaDoFilme2912.ts')
  const coletor = source => createOfflineLoader({
    source,
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fake' },
    globals: { Headers },
    mocks: {
      'next/server': { NextResponse: { json: v => v } },
      '@/lib/growth/portaDoFilme2912': { portaDoFilmeAtiva: daCasa => chave.portaDoFilmeAtiva(daCasa, modo) },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: usuario } }) } }) },
      '@supabase/supabase-js': { createClient: () => banco },
    },
  })('app/api/events/route.ts').POST
  let POST = coletor()
  const { trackEvent } = createOfflineLoader({ globals: { fetch: async (url, init) => {
    assert.equal(url, '/api/events')
    assert.equal(init.keepalive, true)
    const r = await POST({ nextUrl: { hostname: 'example.invalid' }, headers, json: async () => JSON.parse(init.body) })
    return { ok: true, json: async () => r }
  } } })('lib/analytics.ts')
  const enviar = (nome, extra) => trackEvent(nome, { door: true, video_id: id, source_video_id: id,
    photo_count: 1, photos_ready: true, after_checkout: true, title: 'sigilo', ...extra }, '/library?private=sigilo')
  const abriu = 'film15_door_viewed', fechou = 'film15_door_closed'
  assert.equal(await enviar(abriu), false, 'casa fecha para conta externa')
  usuario = { ...cliente, email: casa }
  assert.equal(await enviar(abriu), true)
  modo = 'off'
  assert.equal(await enviar(abriu), false, 'off fecha inclusive para a casa')
  salvos.length = 0
  modo = 'all'
  usuario = null
  assert.equal(await enviar(abriu), false)
  usuario = cliente
  assert.equal(await enviar(abriu, { video_id: outro, source_video_id: outro }), false, 'outro filme')
  assert.equal(await enviar(abriu, { photo_count: 4 }), false)
  assert.equal(await enviar(fechou, { seconds: -1 }), false)
  const clique = 'film15_full_offer_clicked'
  const eventosDaPorta = [clique, abriu, 'film15_door_pay_clicked', fechou]
  const comparacao = ['film15_plans_viewed', 'checkout_cancelled']
  const aceitou = 'kineo_consent=v1.granted'
  for (const [gpc, cookie] of [['1', null], ['1', aceitou], [null, 'kineo_consent=v1.denied']]) {
    if (gpc) headers.set('sec-gpc', gpc)
    if (cookie) headers.set('cookie', cookie)
    for (const nome of [...eventosDaPorta, ...comparacao]) {
      assert.equal(await enviar(nome, { seconds: 7 }), false, nome + ' bloqueado')
      assert.equal(salvos.length, 0, nome + ' sem gravação')
    }
    assert.equal(await enviar(clique, { door: undefined }), false, 'omitir a marca não contorna a recusa')
    assert.equal(salvos.length, 0)
    headers.delete('sec-gpc')
    headers.delete('cookie')
  }
  // Mesmo titular, filme e cabeçalhos. Sem GPC no servidor, cada evento passa a ser gravado.
  const original = POST
  const alvo = "req.headers?.get('sec-gpc') === '1' || parseConsentCookie(consentCookie) === 'denied'"
  POST = coletor((file, code) => {
    if (file !== 'app/api/events/route.ts') return code
    assert.equal(code.split(alvo).length, 2, 'guarda GPC única')
    return code.replace(alvo, "parseConsentCookie(consentCookie) === 'denied'")
  })
  headers.set('sec-gpc', '1')
  for (const nome of eventosDaPorta) assert.equal(await enviar(nome, { seconds: 7 }), true, nome)
  assert.deepEqual(salvos.map(r => r.name), eventosDaPorta)
  salvos.length = 0
  POST = original
  headers.delete('sec-gpc')
  for (const nome of comparacao) {
    assert.equal(await enviar(nome, { source_screen: '/studio/film-ready' }), true)
    assert.equal(salvos.at(-1).metadata.source_screen, '/studio/film-ready')
    assert.equal(await enviar(nome, { source_screen: '/library?private=sigilo' }), true)
    assert.doesNotMatch(JSON.stringify(salvos), /sigilo/)
  }
  salvos.length = 0
  console.log('Porta · GPC, recusa e origem da comparação e da volta conferidos.')
  for (const nome of ['checkout_started', 'payment_success', 'film15_door_photo_set', 'film15_door_photo_slot']) {
    assert.equal(await enviar(nome), false)
  }
  assert.equal(salvos.length, 0)
  for (const nome of eventosDaPorta) {
    assert.equal(await enviar(nome, { seconds: 7 }), true, nome)
  }
  assert.equal(salvos.length, 4)
  assert.equal(salvos[1].metadata.photos_ready, false)
  assert.equal(salvos[3].metadata.seconds, 7)
  assert.doesNotMatch(JSON.stringify(salvos), /sigilo/)

  const load = createOfflineLoader()
  const { lerPorta, contarPorta } = load('lib/admin/painel/porta2912.ts')
  const { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_VERSION } = load('lib/growth/filmComplete.ts')
  const compra = { stripe_session_id: 'cs_live_ABCD', film_complete_id: pedido, film_complete_source_video_id: id,
    film_complete_version: FILM_COMPLETE_VERSION, intent_campaign: FILM_COMPLETE_CAMPAIGN }
  const caixa = { user_id: 'a', name: 'checkout_started', created_at: atras(20), metadata: { ...compra, film_door_2912: true } }
  const pago = { user_id: 'a', name: 'payment_success', created_at: atras(10), metadata: { ...compra, source: 'stripe_webhook',
    stripe_livemode: true, stripe_payment_status: 'paid', checkout_mode: 'subscription', amount_total: 100 } }
  const trocar = (e, m) => ({ ...e, metadata: { ...e.metadata, ...m } })
  const confere = (inicio, fim) => contarPorta([salvos[1]], [fim, inicio], [cliente]).pagaram
  assert.equal(confere(caixa, pago), 1, 'planos também contam sem o clique no botão principal')
  for (const m of [{ stripe_session_id: 'cs_live_EFGH' }, { film_complete_id: outro }, { film_complete_source_video_id: outro },
    { intent_campaign: 'outra' }, { source: 'browser' }, { amount_total: 0 }, { card_trial: true }, { intro: true },
    { stripe_livemode: false }, { stripe_payment_status: 'unpaid' }]) assert.equal(confere(caixa, trocar(pago, m)), 0)
  assert.equal(confere(trocar(caixa, { film_door_2912: false }), pago), 0)
  assert.equal(confere({ ...caixa, created_at: atras(60) }, pago), 0)
  assert.equal(confere(caixa, { ...pago, user_id: 'b' }), 0)
  assert.equal(confere(trocar(caixa, { film_complete_source_video_id: outro }), trocar(pago, { film_complete_source_video_id: outro })), 0)
  const perfis = [cliente, { id: 'b', email: ' Creator@Example.invalid ' }, { id: 'c', email: casa }, { id: 'd', email: 'person@example.invalid' }]
  const eventos = [...Array(1002).fill(salvos[0]), ...salvos, pago, pago, caixa,
    trocar(salvos[1], { photos_ready: true }), ...['b', 'c', 'missing'].map(user_id => ({ ...salvos[1], user_id })),
    { ...salvos[1], user_id: 'd', created_at: atras(46 * 86400) }, { ...trocar(salvos[1], { is_bot: true }), user_id: 'd' }]
  const db = { from(t) {
    let rows = t === 'events' ? eventos : perfis
    return {
      select() { return this }, order() { return this },
      eq(k, v) { rows = rows.filter(r => String(r.metadata[k.split('->>')[1]]) === v); return this },
      gte(k, v) { rows = rows.filter(r => r[k] >= v); return this },
      lte(k, v) { rows = rows.filter(r => r[k] <= v); return this },
      in(k, vs) { rows = rows.filter(r => vs.includes(r[k])); return this },
      range(i, j) { return { data: rows.slice(i, j + 1) } },
    }
  } }
  const dados = await lerPorta(db, agora)
  assert.deepEqual({ ...dados }, { de: atras(45 * 86400), ate: atras(0), cliques: 1, portas: 1, pagar: 1, pagaram: 1, comFotos: 1, voltaram: 1, fecharam: 1 })
  const code = ts.transpileModule(ler('components/admin/painel/Porta2912.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const tela = {}
  const mocks = { 'react/jsx-runtime': require('react/jsx-runtime'), './useBloco': { useBloco: () => ({ dados }) },
    '@/lib/growth/portaDoFilme2912': chave }
  Function('exports', 'require', code)(tela, k => mocks[k])
  const html = renderToStaticMarkup(React.createElement(tela.default))
  assert.match(html, /Viram o painel/)
  assert.match(html, /Últimos 45 dias/)
  assert.doesNotMatch(html, /há 7 dias|pn-dif|semana anterior|ontem/, 'sem leitura de 52 dias a porta não inventa uma comparação')
  assert.match(html, /Pagaram pelo filme/)
  assert.doesNotMatch(html, /@|sigilo|cs_live/)
  for (const arq of ['app/(dashboard)/admin/ceo/CeoClient.tsx', 'components/admin/painel/Painel.tsx']) {
    assert.match(ler(arq), /<Porta2912\s*\/>/)
  }
  assert.match(ler('lib/admin/painel/leitura.ts'), /porta: db => lerPorta\(db\)/)
  assert.match(ler('app/api/stripe/checkout/route.ts'), /film_door_2912:\s*true/)
  console.log('Porta CEO · coletor, dono, fotos, pagamentos do mesmo pedido, repetição, janela e painel OK')
}
