// 31/12 — GET, pílula, fila, linha, cartão e entrega reais. Sem credenciais e sem rede.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as ReactDOM from 'react-dom'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import dom from './test-support/dom-filme-3112.cjs'

const { create, act, documentDouble, Element } = dom
const h = React.createElement
const actor = 'autor', id = '11111111-1111-4111-8111-111111111111', other = '22222222-2222-4222-8222-222222222222'
const now = Date.parse('2026-12-31T12:00:00Z')
class Clock extends Date { static now() { return now } }
const ago = s => new Date(now - s * 1000).toISOString()
const day = 86400
const film = (seconds, more) => ({ id, user_id: actor, render_id: 'r1', title: 'The paper boat', status: 'completed',
  video_url: 'https://example.invalid/movie.mp4', thumbnail_url: 'https://example.invalid/poster.jpg', created_at: ago(seconds), ...more })
const event = (name, meta = { video_id: id }, seconds = 10) => ({ user_id: actor, name, created_at: ago(seconds), metadata: meta })
const mode = 'lib/create/filmeProntoNaFrente3112.ts', rule = 'lib/create/filmeNaoVisto3112.ts', pill = 'components/ActiveRenderPill.tsx'
const card = 'components/video/WaitingFilm3112.tsx', notice = 'components/video/FilmReadyNotice1112.tsx'
const source = mutation => (file,s) => {
  if (file === mutation?.[0]) {
    assert.ok(s.includes(mutation[1]), 'alvo do mutante ' + mutation[1])
    s = s.replace(mutation[1],mutation[2])
  }
  return s.replace(/^import ['"][^'"]+\.css['"]$/gm,'')
}

function server(mutation) {
  const db = { events: [], videos: [] }
  let logged = true, internal = true, reads = 0
  function from(table) {
    reads++
    let rows = db[table], single = false
    const filter = f => { rows = rows.filter(f); return q }
    const q = {
      is(k,v) { return filter(x => x[k] === v) },
      select(fields) { if (fields.includes('metadata->>')) rows = rows.map(e => ({ ...e, ...e.metadata })); return q },
      eq(k,v) { return filter(x => x[k] === v) }, in(k,v) { return filter(x => v.includes(x[k])) },
      gte(k,v) { return filter(x => x[k] >= v) }, lte(k,v) { return filter(x => x[k] <= v) },
      or(expr) {
        const [k, v] = expr.split(',')[1].split('.neq.')
        return filter(x => x[k] !== v.replaceAll('"',''))
      },
      order(k, opts) {
        if (k === 'created_at') rows = [...rows].sort((a,b) => a[k].localeCompare(b[k]) * (opts?.ascending === false ? -1 : 1))
        return q
      },
      limit(n) { rows = rows.slice(0,n); return q }, range(a,b) { rows = rows.slice(a,b+1); return q },
      maybeSingle() { single = true; return q },
      then(ok) { ok({ data: single ? rows[0] || null : rows, error: null }) },
    }
    return q
  }
  const load = createOfflineLoader({ source: source(mutation), globals: { Date: Clock },
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'local' },
    mocks: {
      'next/server': { NextResponse: { json: (body, init) => ({ ...body, statusCode: init?.status ?? 200 }) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: () => ({ data: { user: logged ? { id: actor, email: 'test@example.invalid' } : null } }) } }) },
      '@supabase/supabase-js': { createClient: () => ({ from }) },
      '@/lib/internalAccounts': { contaDaCasaExata: () => internal },
      '@/lib/cinematic/claim': { CINEMATIC_CLAIM_EVENT: 'cinematic_submission_claim', CINEMATIC_CLAIM_PATH: '/api/generate-video-cinematic' },
      '@/lib/cinematic/qualityRejection': {}, '@/lib/cinematic/sceneRetry': {},
    },
  })
  const route = load('app/api/compose/active/route.ts')
  assert.equal(route.fetchCache,'force-no-store')
  return { db, read: (q = '?nao_visto=1') => route.GET({ url: 'https://example.invalid/api/compose/active' + q }),
    reads: () => reads, login: state => { logged = state }, internal: state => { internal = state } }
}
const signals = ['video_ready_viewed','premiere_ready_seen','film_reveal_played_5s','film15_free_film_watched',
  'video_ready_email_watched','library_cinema_action_clicked','video_downloaded','film_return_watched']
async function contract(mutation) {
  const s = server(mutation)
  s.login(false)
  assert.equal((await s.read()).statusCode,401)
  assert.equal(s.reads(),0)
  s.login(true)
  for (const age of [163, 16*60, day*6, day*7, day*8]) {
    s.db.videos = [film(age)]
    const old = await s.read('')
    assert.equal(old.state,age <= 900 ? 'completed' : 'none')
    assert.equal(old.nao_visto,undefined)
    for (const casa of [false, true]) {
      s.internal(casa)
      assert.equal((await s.read()).video_id,age <= 7*day ? id : undefined,'idade ' + age + (casa ? ' casa' : ' cliente'))
    }
  }
  for (const bad of [{ published_via:'quarantine' }, { user_id:'outra' }, { platform:'Studio Ads' }, { status:'failed' }, { video_url:null }]) {
    s.db.videos = [film(120,bad)]
    assert.equal((await s.read()).state,'none',JSON.stringify(bad))
  }
  s.db.videos = [film(163,{title:null, topic:'The lighthouse'})]
  assert.equal((await s.read()).title,'The lighthouse')
  s.db.videos = [film(day,{ id:other,render_id:'r2' }),film(163)]
  assert.equal((await s.read()).video_id,id)
  for (const name of signals) {
    s.db.events = [event(name)]
    assert.equal((await s.read()).video_id,other,'outro aparelho: ' + name)
    assert.equal((await s.read('')).video_id,id)
  }
  s.db.events = [event('premiere_ready_seen',{ surface:'film',kind:'video' })]
  assert.equal((await s.read()).video_id,other)
  s.db.events = [{ ...event('video_ready_email_watched'), user_id:null, session_id:id }]
  assert.equal((await s.read()).video_id,other,'link privado sem sessão')
  s.db.events[0].session_id = other
  assert.equal((await s.read()).video_id,id,'sessão do link não é este filme')
  s.db.events = [event('video_ready_viewed',{ attempt_id:'a' }), event('generate_completed',{ attempt_id:'a', render_id:'r1' },130)]
  assert.equal((await s.read()).video_id,other)
  s.db.events = [{...event('video_ready_viewed'), user_id:'outra'},event('video_ready_viewed',undefined,200),
    event('video_downloaded',{video_id:other}),event('film_return_closed'),event('premiere_ready_seen',{kind:'audio'})]
  assert.equal((await s.read()).video_id,id)
  s.db.events = [{...event('compose_submission_claim',{render_id:'novo',status:'done'}), path:'/api/compose', session_id:'geracao'}]
  assert.equal((await s.read()).state,'rendering')
  s.db.events = []
  return s
}

function storage() {
  const map = new Map()
  return { setItem: (k,v) => map.set(k,v), getItem: k => map.get(k) ?? null, removeItem: k => map.delete(k) }
}
async function screen(s, { path = '/create/film', guest = false, enabled = true, returning = false, mutation, session = storage(), local = storage(), accountId = actor, consent = 'accepted' } = {}) {
  const doc = documentDouble(), win = doc.defaultView, events = [], calls = [], timers = new Map()
  const account = { useAccountActor: () => guest ? null : accountId }
  const labels = { useUiCopy: () => s => s, useInterfaceLanguage: () => 'en', UiLabel: ({ children }) => children }
  const track = (name, meta) => { events.push([name,meta]) }
  const location = win.location = { search:'', pathname:path, hash:'' }
  const load = createOfflineLoader({
    source: source(mutation),
    mocks: {
      react:React, 'react-dom':ReactDOM, 'react/jsx-runtime':runtime,
      'next/navigation': { usePathname: () => path, useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() { throw Error('saiu da tela') } }) },
      './AccountActorContext':account, '@/components/AccountActorContext':account,
      './InterfaceLanguage':labels, '@/components/InterfaceLanguage':labels,
      '@/lib/analytics': { trackEvent:(name,meta)=>track(name,{...meta,utm_source:'private'}), trackClosedEvent:track },
      '@/lib/seriesDoorImpressions': { useSeriesDoorSeen: () => ({ registrarPorta: () => null }) },
      '@/lib/library/libraryReady1312': { announceLibraryReady() {} },
      '@/lib/navigation/studioSeriesReview':{ buildStudioSeriesReviewHref: () => '/studio' }, '@/lib/cinematic/qualityFailureUi':{},
      '@/lib/ui/useTextosCriacao': { useTextosCriacao() {} },
      '@/lib/create/useFilmeEmAndamento2812': { useGeracao2812() {} }, '@/lib/create/ideiaPorFilme2912': {},
      './OuveHistoria2912':{}, './Espera':{}, './DepoisDoToque':{}, './luz':{},
      '@/lib/consent': { parseConsentCookie: () => consent },
    },
    globals: {
      Date:Clock, navigator:{}, window:win, document:doc, location, AbortController, CustomEvent, HTMLElement:Element,
      MutationObserver: class { observe() {} disconnect() {} },
      sessionStorage:session, localStorage:local, Event,
      setTimeout(f,ms=0) { timers.set(f,ms); return f }, clearTimeout(f) { timers.delete(f) },
      fetch: async url => {
        calls.push(url)
        if (url === '/api/videos?view=return-ready') return { ok:true, json: async () => ({ owner:actor,
          film:{ id, src:film(163).video_url, readyAt:now-163000, title:'The paper boat' } }) }
        assert.ok(url.startsWith('/api/compose/active'))
        const answer = await s.read(url.slice('/api/compose/active'.length))
        return { ok:true, json:async () => answer }
      },
    },
  })
  const { default:Maestro, Mensagem } = load('components/Maestro2912')
  const ReturnFilm = load('components/video/ReturnFilm2912').default
  const Line = load('components/fluxoA/FilmeEmAndamento').default
  const Pill = load('components/ActiveRenderPill').default
  const Gate = load('components/video/Entrega3112').Entrega3112
  const Home = load('components/home/WaitingHome3112').default
  function Editor() {
    const [text,set] = React.useState('')
    return h(React.Fragment,null,h(Line),h('textarea',{value:text,onChange:e=>set(e.target.value)}))
  }
  const page = path === '/' ? !guest && h(Home,{actor}) : path === '/library' ? h(Pill) : h(Editor)
  let root
  const paint = busy => act(async () => {
    const tree = h(Maestro,null,returning && h(ReturnFilm),busy && h(Mensagem,{tipo:busy},h('i',null,'notice')),
      enabled && !guest && path !== '/' ? h(Gate,{actor},page) : page)
    if (!root) root = create(tree,doc)
    else root.update(tree)
  })
  const advance = async ms => act(async () => {
    for (const [f,delay] of [...timers]) {
      if (delay <= ms) { timers.delete(f); f() }
      else timers.set(f,delay-ms)
    }
  })
  await paint(returning ? null : 'retomada')
  await advance(0)
  return { doc, win, events, calls, paint, advance,
    element: sel => doc.body.querySelector(sel), click: el => act(async () => el.props.onClick()),
    unmount: () => act(async () => root.unmount()) }
}

const s = await contract()
s.db.videos = [film(163)]
// A janela aberta roda em outro processo: cada tela carrega os módulos de novo e a memória não cabe toda aqui.
if (process.argv[2] === 'janela') {
  for (const path of ['/create/film','/','/library']) await assistindo(undefined,path)
  for (const m of [[pill,'if (suppressed || assistindo.current) return','if (suppressed) return'],
    [card,'const film = playing ?? pending[0]', 'const film = pending[0]'],
    [card,'props.onOpen?.(value)', 'if (value) props.onOpen?.(value)'],
    [card,'props.onOpen?.(value)', '']]) {
    await assert.rejects(assistindo(m), e=>e instanceof assert.AssertionError && !e.message.includes('alvo do mutante'), m.join(' '))
  }
  console.log('OK: a janela do filme fica aberta até a pessoa fechar')
  process.exit(0)
}
const janela = spawnSync(process.execPath,[...process.execArgv,fileURLToPath(import.meta.url),'janela'],{ encoding:'utf8' })
assert.equal(janela.status,0,janela.stderr.slice(-1500))
const casa = server([mode, "= 'public'\n", "= 'internal'\n"])
casa.db.videos = [film(163)]
casa.internal(false)
assert.equal(JSON.stringify(await casa.read()),JSON.stringify(await casa.read('')),'internal: cliente sem cartão')
casa.internal(true)
assert.equal((await casa.read()).video_id,id)
const off = server([mode, "= 'public'\n", "= 'off'\n"])
off.db.videos = [film(163)]
assert.equal(JSON.stringify(await off.read()),JSON.stringify(await off.read('')))
const guest = await screen(s,{ guest:true })
assert.deepEqual(guest.calls,[])
await guest.unmount()
for (const accountId of [null, 'outra']) {
  const stale = await screen(s,{path:'/',accountId})
  assert.deepEqual(stale.calls,[],'a conta da página saiu antes da hidratação')
  await stale.unmount()
}

// A mesma resposta de 2min43, controle e fila ocupada por retorno verdadeiro.
const visible = t => t.events.filter(([n]) => n === 'active_render_pill_shown').length
for (const returning of [false,true]) {
  const old = await screen(s,{enabled:false,returning})
  assert.equal(visible(old),0)
  for (const sel of ['.fa-andando','.render-open','.waiting-film']) assert.equal(old.element(sel),null)
  await old.unmount()
}
const after = await screen(s,{returning:true})
assert.deepEqual(after.calls,['/api/compose/active?nao_visto=1'],'entrega substitui a leitura de retorno')
assert.ok(after.element('.waiting-film'))
assert.equal(after.element('.render-open'),null)
await after.paint('dinheiro')
assert.ok(after.element('i') && after.element('.waiting-film'), 'o dinheiro não esconde a entrega')
await after.paint('retomada')
assert.equal(after.element('i'),null,'a oferta cede ao filme')
await after.click(after.element('.waiting-close'))
for (const ms of [12000,7000,999,1]) {
  await after.advance(ms)
  assert.equal(visible(after),0)
  for (const sel of ['.fa-andando','.render-open','.waiting-film']) assert.equal(after.element(sel),null)
}
await after.unmount()

async function experience(mutation, path = '/create/film', consent = 'accepted') {
  const local = storage()
  const closed = await screen(s,{path,mutation,local,consent})
  await closed.click(closed.element('.waiting-close'))
  assert.ok(!closed.element('.waiting-film') && !closed.element('.render-open'))
  assert.deepEqual(closed.events.map(e=>e[0]), consent==='denied'?[]:['film_waiting_card_shown','film_waiting_card_closed'])
  await closed.unmount()
  const second = await screen(s,{path,mutation,local})
  assert.ok(!second.element('.waiting-film'), 'dispensa resiste a nova sessão')
  await second.unmount()
  const session = storage()
  const t = await screen(s,{path,mutation,session,consent})
  try {
    const el = t.element
    assert.deepEqual(t.calls,['/api/compose/active?nao_visto=1'])
    assert.equal(el('.waiting-film')?.textContent.includes('Watch your film'),true)
    assert.equal(el('img').props.src,film(163).thumbnail_url)
    assert.equal(visible(t),0)
    await t.paint('retorno')
    assert.ok(el('.waiting-film'),'retorno ocupado')
    assert.equal(el('i'),null,'aviso concorrente deve ceder')
    await t.paint(null)
    assert.ok(el('.waiting-film'),'durante a pausa')
    const box = el('textarea')
    if (box) await act(async () => box.props.onChange({ target:{ value:'Keep this idea' } }))
    await t.click(el('.waiting-film').findAllByType('button')[0])
    const player = el('video')
    assert.equal(player.sound,true,'play com som no gesto')
    assert.ok(el('dialog').open && el('a').props.download)
    assert.ok(el('.waiting-next'))
    assert.equal(t.events.some(([n])=>n==='video_ready_viewed'),false)
    await act(async () => player.props.onPlaying({currentTarget:player}))
    await act(async () => t.win.dispatchEvent(new Event('popstate')))
    assert.equal(el('.waiting-film'),null)
    if (box) {
      assert.equal(el('textarea')===box,true)
      assert.equal(box.props.value,'Keep this idea')
    }
    assert.deepEqual(JSON.parse(JSON.stringify(t.events)),[
      ...(consent === 'denied' ? [] : ['shown','opened'].map(k=>['film_waiting_card_'+k,{onde:path,horas_depois:0}])),
      ['video_ready_viewed',{video_id:id,surface:'film_waiting_card'}],
    ])
  } finally { await t.unmount() }
}
for (const path of ['/create/film','/create/cartoon','/','/library']) await experience(undefined,path)
// Quem recusou a medição: nenhum evento do cartão, mas o "já assistiu" da conta continua valendo.
await experience(undefined,'/create/film','denied')
for (const m of [[card,"void trackClosedEvent('video_ready_viewed'","record('video_ready_viewed'"],
  [card,"parseConsentCookie(document.cookie) === 'denied'",'false']]) {
  await assert.rejects(experience(m,'/create/film','denied'), e=>e instanceof assert.AssertionError && !e.message.includes('alvo do mutante'), m.join(' '))
}
// Assistir já marca o filme como visto no servidor. Trocar de aplicativo e voltar relê a conta:
// a janela aberta não pode fechar no meio do filme, nem por outra aba que terminou de ver.
async function assistindo(mutation, path = '/create/film') {
  const antes = s.db.events, videos = s.db.videos
  s.db.videos = [film(163)]
  const t = await screen(s,{ mutation, path })
  try {
    await t.click(t.element('.waiting-film').findAllByType('button')[0])
    const player = t.element('video')
    await act(async () => player.props.onPlaying({ currentTarget: player }))
    s.db.events = [event('video_ready_viewed')]
    const lidas = t.calls.length
    await act(async () => t.doc.dispatchEvent(new Event('visibilitychange')))
    await act(async () => {})
    assert.ok(t.element('dialog')?.open,'a janela fechou sozinha ao voltar para a aba')
    assert.equal(t.element('video') === player,true,'o filme recomeçou')
    assert.equal(t.calls.length,lidas,'releu com a janela aberta')
    const outra = new Event('storage')
    Object.assign(outra,{ key:'kineo:first-film-ready-viewed:1012:' + actor, newValue:id })
    await act(async () => t.win.dispatchEvent(outra))
    assert.ok(t.element('dialog')?.open,'outra aba fechou a janela')
    await act(async () => t.win.dispatchEvent(new Event('popstate')))
    // comparação solta de propósito: imprimir a árvore inteira na falha não termina
    assert.ok(t.element('dialog') === null,'fechar não fechou')
    assert.ok(t.element('.waiting-film') === null,'o cartão ficou depois de visto')
    await act(async () => t.doc.dispatchEvent(new Event('visibilitychange')))
    await act(async () => {})
    assert.ok(t.calls.length > lidas,'depois de fechar, volta a ler')
  } finally { s.db.events = antes; s.db.videos = videos; await t.unmount() }
}
const mutants = [
  ['app/api/compose/active/route.ts','if (!user) {','if (false) {'],
  ['app/api/compose/active/route.ts','if (activeClaim &&','if (false &&'],
  [rule,".is('user_id', null)",".is('user_id', 'sem-sessao')"],
  [rule,'7 * 24','1 * 24'], [rule,'7 * 24','10 * 24'], [rule,".eq('user_id', actor)",''],
  [rule,".or('published_via.is.null,published_via.neq.quarantine')",''],
  [rule,".or('platform.is.null,platform.neq.\"Studio Ads\"')",''],
  [rule,".order('created_at', { ascending: false })",".order('created_at')"],
  [rule,".eq('user_id', actor).in('name', sinais)",".in('name', sinais)"],
  ...signals.map(n=>[rule,"'"+n+"'","'missing'"]),
  [card,"useMensagem('entrega', eligible)","useMensagem('pilula', eligible)"],
  ['lib/create/avisoUnico0201.ts',"localStorage.getItem(key)","null"],[notice,'player.muted = false','player.muted = true'],
  [card,"    measure('opened')","    measure('opened'); document.querySelector('textarea').props.onChange({target:{value:''}})"],
]
for (const mutant of mutants) {
  const check = mutant[0] === rule || mutant[0].startsWith('app/api/') ? contract : experience
  await assert.rejects(check(mutant), e=>e instanceof assert.AssertionError && !e.message.includes('alvo do mutante'), mutant.join(' '))
}

// Os dois editores reais, com a resposta da sonda retida at? depois da digita??o.
// Aqui a bancada emula o Provider e o flush de React DOM, exercitados acima.
async function editor(tab) {
  const { tela, pessoa, DESENHO } = await import('./test-support/pessoa-na-tela-2712.mjs')
  const cartoon = tab === 'cartoon'
  let release
  const pending = new Promise(resolve => { release = resolve })
  const requests = []
  const answer = await s.read()
  const view = await tela(pessoa(150), cartoon ? DESENHO : 'components/create/StudioNaMoldura.tsx',
    cartoon ? { fluxoA:true, showRecreate:false, showClip:false, visitante:false, accountId:actor, personagemInicial:'fynn' }
      : { fluxoA:true, caixaNova:true, showFilmStyle:true, showRecreate:false, showClip:false, motor:'seedance',
        campanha:'create_film', ideiaInicial:'', entry:{ visitor:false, confirmedCountry:false, verbatim:false,
          adjustment:'', text:'', language:'auto', aspect:'9:16', resumed:false } },
    '/create/'+tab, async (route,body,url) => {
      if (route === '/api/compose/active') { requests.push(url); await pending; return [answer] }
      if (route === '/api/kids-venda/status') return [{ cartoon_plan:false,free_film:false }]
      return null
    }, ['conta fornecida pelo servidor','components/video/Entrega3112.tsx','return useContext(Conta)',"return 'autor'"],[],{quem:actor})
  view.fala()
  await view.assenta(6)
  view.aba.m('react-dom').flushSync = fn => fn()
  const input = () => view.acha(p=>p.id==='cx-ideia')[0]
  const text = 'The astronaut learns to fly'
  input().props.onChange({target:{value:text},currentTarget:{value:text}})
  await view.assenta()
  release()
  await view.assenta()
  assert.deepEqual(requests,['/api/compose/active?nao_visto=1'])
  await view.clica(view.botao(/Watch your film/))
  await view.clica(view.classe('film-ready-close'))
  assert.deepEqual([input().props.value,view.idas,view.aba.log.pushes],[text,[],[]])
  assert.equal(view.acha(p => p.className === 'waiting-film' || p['data-filme'] === 'pronto').length,0)
  await view.aba.desmontar()
}
await editor('film')
await editor('cartoon')
console.log('OK: GET, conta, janela, fila, quatro páginas, entrega, som e texto;',mutants.length,'mutantes.')
