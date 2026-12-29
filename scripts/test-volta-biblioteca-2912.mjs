// Sala real montada. Só há vídeo, usuário, relógio e fronteiras externas simulados.
import assert from 'node:assert/strict'
import React from 'react'
import { tela } from './test-support/pessoa-na-tela-2712.mjs'

const source = 'components/library/LibraryCinema0912.tsx'
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
function film(id, title, extra = {}) {
  return { id, title, video_url:'https://local.invalid/'+id+'.mp4', thumbnail_url:null, status:'completed',
    created_at:'2026-12-29T12:15:00Z', cartoon:null, ...extra }
}
const films = [film(A,'Paper'),film(B,'Orbit')]
const read = url => url === '/api/renders/in-flight' ? [{films:[]}] : null

async function room({ownerId = 'u1', list = films, who = 'u1', change} = {}) {
  const props = {films:list,ownerId,episode2:null}
  const t = await tela({perfil:{plan:'basic'}},source,props,'/library?v='+list[0].id,read,change,[],{quem:who})
  t.fala()
  t.aba.m('react-dom').flushSync = f => f()
  const player = () => t.classe('klib0912-stage-video').props
  const views = () => t.aba.log.events.filter(([n]) => n === 'video_ready_viewed').map(([,data]) => data)
  const play = async () => { player().onPlaying(); await t.assenta() }
  const close = async () => { window.dispatchEvent({type:'popstate'}); await t.assenta() }
  const open = async title => t.clica(t.acha(p=>p.className==='la-abrir' && p['aria-label'].endsWith(title))[0],title)
  const finish = async () => t.aba.desmontar()
  return {t,player,views,play,close,open,finish,props}
}

async function exercise(change) {
  const {t, player,views,play,close,open,finish,props} = await room({change})
  try {
    const recorded = id => ({video_id:id,surface:'library'})
    assert.deepEqual(views(),[],'abrir a sala parada')
    player().onPlay()
    await t.assenta()
    assert.deepEqual(views(),[],'o clique sozinho')
    document.visibilityState='hidden'; document.hidden=true
    await play()
    assert.deepEqual(views(),[],'aba oculta')
    document.visibilityState='visible'; document.hidden=false
    await play()
    player().onPause()
    await play()
    assert.deepEqual(views(),[recorded(A)],'pausa e retorno ao mesmo filme')
    const key = t.aba.m('lib/growth/firstFilmReadyGate1012').firstFilmReadyKey('u1')
    assert.equal(localStorage.getItem(key),null,'não libera a porta sobre o vídeo')
    await close()
    assert.equal(localStorage.getItem(key),A,'recibo local só após fechar')
    await open('Orbit')
    assert.match(player().src,new RegExp(B))
    await play()
    await close()
    await open('Paper')
    await play()
    assert.deepEqual(views(),[recorded(A),recorded(B)],'A, B, A na mesma visita')
    const downloads = []
    t.aba.m('lib/videoDownload').downloadVideoFile = async options => downloads.push(options)
    await t.clica(t.acha(p=>p['aria-label']==='Download')[0],'download')
    assert.equal(downloads[0].videoId,A,'o download precisa identificar o próprio filme')
    assert.equal(downloads[0].surface,'library')
    assert.equal(views().length,2)
    await finish()
    // A rota sai e volta no mesmo documento. A instância de React é nova.
    window.location.href = 'https://www.usekineo.com/library?v='+A
    await t.aba.montar(React.createElement(t.aba.m('components/library/LibraryCinema0912').default, props))
    await t.assenta()
    await play()
    assert.equal(views().length,2,'remontagem não cria uma visita')
  } finally { await finish() }
}

await exercise()
for (const config of [
  {who:'u2'}, {who:null}, {ownerId:null}, {list:[film(A,'Failed',{status:'failed'})]},
  {list:[film(A,'Waiting',{status:'rendering'})]}, {list:[film(A,'Ad',{platform:'Studio Ads'})]},
  {list:[film('invalid','Invalid')]}, {denied:true}, {},
]) {
  const t = await room(config)
  try {
    if (config.denied) document.cookie='kineo_consent=v1.denied'
    await t.play()
    assert.equal(t.views().length, Object.keys(config).length ? 0 : 1, 'somente o titular na visita nova')
  } finally { await t.finish() }
}
for (const [from,to] of [
  ["document.visibilityState !== 'visible'",'false'],
  ['playedInLibrary.has(key)','false'],
  ['videoId: own && estaPronto(f) ? f.id : undefined','videoId: undefined'],
]) {
  await assert.rejects(exercise(['controle da sala',source,from,to]),assert.AssertionError)
}
console.log('OK · sala montada, titular, confirmação de reprodução, visibilidade, A/B/A, nova visita, download, consentimento e três mutações')
