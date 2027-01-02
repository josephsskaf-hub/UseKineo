// Componentes e diálogos reais, DOM, conta, tempo e respostas simulados. Nenhuma rede.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const arquivo = 'components/video/ReturnFilm2912.tsx'
const id = '11111111-2222-4333-8444-555555555555'
const conta = 'dona', outra = 'outra'
const t0 = Date.now()
const filme = { id, title: 'A cinema of paper', readyAt: t0-600000, src: 'https://local.invalid/film.mp4', poster: null }
const rotas = ['/create/film','/create/cartoon','/studio/create','/pricing','/library','/account']
const relogio = Date.now, agenda = globalThis.setTimeout, cancela = globalThis.clearTimeout

async function visita({ rota = '/account', quem = conta, owner = conta, film = filme, local = new Map(), falha, bloqueio, digita, pausa, fontes = {}, busca = '', idioma = 'en', recusa = false, coordenada = false } = {}) {
  let tempo = t0, ator = quem, caminho = rota, acordar, liberar, tocou = 0, foco = '', aberto = false, espera = (pausa || digita) && new Promise(r => liberar = r)
  const fila = new Map(), consultas = [], eventos = [], ouvintes = new Map()
  const elemento = tipo => ({
    open: false, showModal() { aberto = true; this.open = true },
    focus() { foco = tipo }, querySelector: () => ({focus: () => foco = 'Watch'}),
    play: async () => { tocou++ }, controls: false, tipo,
  })
  const a = abrir({ caminho, conta: () => ator, comoNoNavegador: true, elemento, local, fontes })
  if (coordenada) a.m('components/Maestro2912').useTelaCoordenada = () => true
  const nav = a.m('next/navigation')
  nav.usePathname = () => caminho
  nav.useSearchParams = () => new URLSearchParams(busca)
  a.m('components/video/Entrega3112').useEntrega3112 = () => ator
  const flow = JSON.parse(readFileSync('lib/ui/fluxoACopy.json','utf8'))
  a.m('lib/ui/useTextosCriacao').useTextosCriacao = l => ({ fluxo:flow[l] })
  globalThis.HTMLElement = class { isConnected = true; focus() { foco = 'texto' } matches() { return true } }
  globalThis.MutationObserver = class { constructor(fn) { acordar = fn } observe() {} disconnect() { acordar = null } }
  globalThis.getComputedStyle = () => ({ visibility:'visible' })
  globalThis.location = window.location
  location.search = busca
  Object.assign(document, {
    activeElement: new HTMLElement(), hidden: false, cookie: recusa ? 'kineo_consent=v1.denied' : '',
    addEventListener(n, f) { ouvintes.set(n, f) }, removeEventListener(n, f) { if (ouvintes.get(n) === f) ouvintes.delete(n) },
    querySelectorAll: s => bloqueio && s.includes(bloqueio) ? [{getClientRects: () => [1]}] : [],
    querySelector: s => bloqueio === 'filming' && s.includes('filming') ? {} : null,
  })
  const callbacks = new Map()
  Object.assign(window, {
    addEventListener(n,f) { callbacks.set(n,f) },
    removeEventListener(n,f) { if(callbacks.get(n)===f) callbacks.delete(n) },
    dispatchEvent(e) { callbacks.get(e.type)?.(e) }
  })
  globalThis.fetch = async url => {
    consultas.push(url)
    await espera
    if (falha) throw new Error('offline')
    return { ok:true, json:async()=>film ? {state:'completed', owner_id:owner, nao_visto:true,
      video_id:film.id, video_url:film.src, title:film.title, completed_at:new Date(film.readyAt).toISOString(), pendentes:[film]} : {state:'none'} }
  }
  Date.now = () => tempo
  globalThis.setTimeout = (fn,ms) => { fila.set(fn,tempo+ms); return fn }
  globalThis.clearTimeout = fn => fila.delete(fn)
  const r = a.m('react'), contexto = r.useContext
  const dict = await a.m('lib/ui/interfaceDictionaries').loadInterfaceDictionary(idioma)
  const reserva = a.m('lib/ui/interfaceReserva').RESERVA
  r.useContext = c => { const v = contexto(c); return v && 'choose' in v ? { ...v, language: idioma, dict, reserva } : v }
  a.m('@/lib/analytics').trackClosedEvent = (n,d,p) => eventos.push([n,d,p])
  const andar = async (ms=0) => {
    tempo += ms
    await a.assentar()
    for (const [f,ate] of fila) if (ate <= tempo) { fila.delete(f); f() }
    await a.assentar()
  }
  const escreve = () => ouvintes.get('input')?.({target: document.activeElement})
  const painel = () => a.achar(p => p.className === 'film-ready-notice')[0]
  const botoes = () => a.achar(p => ['film-ready-watch','film-ready-saved','film-ready-close','film-ready-download','film-ready-news'].includes(p.className))
  const card = () => a.achar(p=>p.className==='waiting-film')[0]
  const play = () => a.clicar(p=>p.className==='waiting-watch','Watch your film')
  const Page = () => React.createElement(React.Fragment,null,
    React.createElement(a.m(arquivo).default),
    ator && ['/library','/create/film','/create/cartoon'].includes(caminho) && React.createElement(a.m('components/ActiveRenderPill').default))
  await a.montar(React.createElement(Page))
  if (digita) { escreve(); liberar() }
  await andar()
  return { a, andar, card, play, painel, botoes, eventos, consultas, local, escreve, liberar,
    conta: async id => { ator = id; await andar() }, navegar: async p => { caminho = p; await andar() },
    desocupar: async () => { bloqueio = null; acordar?.(); await andar() },
    ocupar: async () => { bloqueio = 'stripe'; acordar?.(); await andar() },
    aberto: () => aberto, foco: () => foco, tocou: () => tocou,
    fechar: async () => { painel().props.onCancel({preventDefault(){}}); await andar() },
    fim: () => a.desmontar(),
  }
}

async function prova(fontes = {}) {
  for (const rota of rotas) {
    const t = await visita({rota,fontes})
    assert.ok(t.card(),rota)
    assert.equal(t.painel(),undefined)
    assert.equal(t.foco(),'')
    assert.deepEqual(t.consultas,['/api/compose/active?nao_visto=1'])
    assert.deepEqual(t.eventos,[['film_waiting_card_shown',{onde:rota,horas_depois:0},rota]])
    await t.a.clicar(p=>p.className==='waiting-close','Close')
    assert.equal(t.card(),undefined)
    assert.equal(t.foco(),'')
    await t.navegar('/account')
    assert.equal(t.card(),undefined)
    assert.deepEqual(t.eventos.map(e=>e[0]),['film_waiting_card_shown','film_waiting_card_closed'])
    await t.fim()
  }
  for (const o of [{owner:outra},{falha:true},{film:null},{film:{...filme,id:'invalid'}},{bloqueio:'filming'},{local:new Map([['kineo:film-return:'+conta,id]])}]) {
    const t = await visita({...o,fontes})
    assert.equal(t.card(),undefined,'nunca oferecer sem confirmação desta conta')
    await t.fim()
  }
  for (const opt of [{quem:null},{rota:'/login'},{rota:'/checkout/success'},{busca:'?door=2912'},{busca:'?auth=login'}]) {
    const t = await visita({...opt,fontes})
    assert.deepEqual(t.consultas,[])
    await t.fim()
  }
  const library = await visita({rota:'/library',busca:'?v='+id,fontes})
  assert.equal(library.card(),undefined)
  await library.fim()
  for (const bloqueio of ['stripe','[role="dialog"]','dialog[open]','[aria-modal','[data-checkout-stage]']) {
    const t = await visita({bloqueio,fontes})
    assert.equal(t.card(),undefined,bloqueio)
    await t.desocupar()
    assert.ok(t.card())
    await t.ocupar()
    assert.equal(t.card(),undefined,'cede ao pagamento tardio')
    assert.equal(t.eventos.length,1,'não atribui o fechamento à pessoa')
    await t.fim()
  }
  const u = await visita({digita:true,fontes})
  await u.andar(9999)
  assert.equal(u.card(),undefined,'não interrompe o texto')
  u.escreve()
  await u.andar(9999)
  assert.equal(u.card(),undefined)
  await u.andar(1)
  assert.ok(u.card())
  await u.fim()
}

try {
  assert.match(readFileSync('components/SiteClient.tsx','utf8'),/<AccountMenuScopeProvider><Maestro>[\s\S]*<ReturnFilm \/>[\s\S]*<\/Maestro><\/AccountMenuScopeProvider>/)
  await prova()
  const a = await visita({pausa:true})
  await a.conta(outra)
  a.liberar()
  await a.andar()
  assert.equal(a.card(),undefined)
  await a.fim()
  const b = await visita({local:new Map([['kineo:film-return:'+outra,id]])})
  assert.ok(b.card())
  assert.equal(b.tocou(),0)
  await b.play()
  assert.ok(b.aberto())
  assert.equal(b.foco(),'video')
  const player = b.a.um((_,tipo)=>tipo==='video','prévia')
  player.props.onPlaying({currentTarget:{controls:false}})
  assert.equal(b.tocou(),1)
  assert.equal(b.eventos.length,2,'clique e prévia não são reprodução')
  await b.andar(60000)
  const tocando = () => player.props.onPlaying({currentTarget:{controls:true}})
  document.hidden=true; tocando()
  assert.equal(b.eventos.length,2)
  document.hidden=false; tocando(); tocando()
  await b.fechar()
  assert.deepEqual(b.eventos.map(e=>e[0]),['film_waiting_card_shown','film_waiting_card_opened','video_ready_viewed'])
  assert.equal(b.eventos[2][1].video_id,id)
  assert.equal(b.foco(),'texto')
  assert.equal(b.card(),undefined)
  await b.fim()
  const tarde = await visita({film:{...filme,readyAt:t0-3700000}})
  assert.equal(tarde.eventos[0][1].horas_depois,1)
  await tarde.fim()
  const c = await visita({recusa:true})
  await c.play(); assert.ok(c.aberto()); await c.fechar(); assert.deepEqual(c.eventos,[]); await c.fim()
  assert.equal(existsSync('lib/ui/interface/mais/pt.ts'), false)
  assert.doesNotMatch(readFileSync('lib/ui/interfaceDictionaries.ts','utf8'), /interface\/mais\/pt/)
  for (const idioma of ['en','es','de','fr','it','ru','he','nl','pl']) {
    const t = await visita({idioma})
    const mensagem = t.a.um(p=>p.role==='status','aviso')
    assert.equal(mensagem.props['aria-live'],'polite')
    assert.equal(t.foco(),'')
    assert.equal(t.aberto(),false)
    await t.play()
    const termos = t.botoes().map(no=>no.props['aria-label'] || t.a.texto(no))
    assert.equal(termos.length,5)
    if(idioma!=='en') assert.ok(termos.every(s=>s&&!['Your film is ready','Watch','Close','Saved in your Library','Download'].includes(s)),idioma+': '+termos)
    await t.fim()
    const linha = await visita({rota:'/create/film',idioma, coordenada:true})
    assert.equal(linha.foco(),'')
    assert.equal(linha.aberto(),false)
    assert.equal(linha.a.texto(linha.a.um((_,tipo)=>tipo==='strong','título')), termos[1])
    assert.equal(linha.a.um(p=>p.className==='waiting-close','X').props['aria-label'], termos[0])
    const cta = linha.a.texto(linha.a.um(p=>p.className==='waiting-watch','ação'))
    if(idioma!=='en') assert.doesNotMatch(cta,/Watch your film/)
    await linha.fim()
  }
  for(const [de,para] of [['data.owner_id !== actor','false'],['iframe[src*="stripe" i]','iframe[src*="x" i]'],['lastEdit = Date.now()','lastEdit = 0']]){
    const real=readFileSync(arquivo,'utf8')
    assert.ok(real.includes(de))
    await assert.rejects(prova({[arquivo]:real.replace(de,para)}),assert.AssertionError)
  }
  console.log('OK · seis destinos, prévia, reprodução, tempo, Escape, foco, consentimento, conta, Stripe, editor, nove línguas, sem o novo português e três mutações')
} finally { Date.now=relogio; globalThis.setTimeout=agenda; globalThis.clearTimeout=cancela }
