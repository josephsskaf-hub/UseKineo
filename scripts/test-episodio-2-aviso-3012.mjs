// Real Studio components with local hooks, storage and account. No browser or server.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { abrir } from './test-support/tela-viva-2312.mjs'

const studio='components/studio/StudioSimples.tsx', rule='lib/create/episodeDialogue3012.ts'
const notice='Up to two characters talk. Anyone else stays silent.'
const idea='Nori and Pip meet a wise old owl, and the owl warns them about the storm.'
const episode={series_parent:'33333333-3333-4333-8333-333333333333',series:'1',continuation_source:'next_episode_button'}
const read=f=>readFileSync(f,'utf8')
async function screen(fontes={},origin=episode,voice='characters',prompt=idea) {
  const t=abrir({fontes})
  const q={duration:'15',engine:'seedance',voice_mode:voice,prompt,language:'en',look:'animated3d',...origin}
  const entry=t.m('lib/create/publicEditor').filmEntry(q,false,true)
  Object.assign(entry,{origem:t.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q).origem,cartoonTalk:true,pairTalk:true})
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default,
    {entry,caixaNova:true,fluxoA:true,showFilmStyle:true,motor:'seedance',campanha:'create_film',ideiaInicial:entry.text,initialVoiceMode:voice}))
  const chip=t.um(p=>p['data-cx-chip']==='voz','Voice')
  const messages=t.achar(p=>p['data-sv-voz']!==undefined)
  return {t,chip,messages,voice:t.texto(chip),text:messages.map(t.texto).join('')}
}
const after=await screen()
assert.match(after.voice,/Characters talk/)
assert.equal(after.text,notice)
assert.equal(after.messages.length,1)
assert.equal(after.messages[0].props.className,'fa-suave')
assert.equal(after.messages[0].props.role,'status')
assert.equal((await screen({},{})).text,'')
assert.equal((await screen({},episode,'narrator')).text,'')
assert.match((await screen({},episode,'characters','Three characters talk about rent.')).text,/Narrator selected because only two/)
for(const [from,to,origin,voice] of [
  ['notice={episodeNotice}','notice={voiceNotice}',episode,'characters'],
  ['const episodeNotice = origem?.episodioDe &&','const episodeNotice =',{},'characters'],
  ["voiceMode === 'characters' && !voiceNotice","!voiceNotice",episode,'narrator'],
]){
  const src=read(studio)
  assert.equal(src.split(from).length,2)
  const mutant=await screen({[studio]:src.replace(from,to)},origin,voice)
  assert.equal(mutant.text,origin===episode && voice==='characters'?'':notice)
  console.log('KILLED',from)
}
const before=await screen(Object.fromEntries([studio,rule].map(f=>[f,execFileSync('git',['show','f1c07cfc6:'+f],{encoding:'utf8'})])))
assert.match(before.voice,/Narrator/)
assert.match(before.text,/only two characters/)
console.log('PASS inherited dialogue, narrator, explicit group and fresh film')

if(process.argv.includes('--preview')) {
  const html=(node,key=0)=>Array.isArray(node)?node.map(html):!node || typeof node!=='object'?node:
    React.createElement(node.type,{...node.props,key},html(node.props.children))
  const css=['fluxoA','studioVivo'].map(n=>read('components/fluxoA/'+n+'.css')).join('\n')
  const view=({t,messages})=>{
    const box=t.um(p=>p.className?.split?.(' ').includes('fa-caixa'),'box')
    return renderToStaticMarkup(React.createElement('div',{className:'fa fa-so-topo'},html(box),...messages.map(html)))
  }
  const pair=[view(before),view(after)]
  const frame=(width,i)=>{
    const doc='<style>'+css+'\nbody{margin:0;background:#0c1116;padding:16px}*{box-sizing:border-box}.fa.fa-so-topo{--luz:#bef5df;max-width:660px;margin:auto;display:grid;gap:18px}button{color:inherit}</style>'+pair[i]
    return '<h3>'+['Antes','Depois'][i]+'</h3><iframe sandbox title="Voz" width="'+width+'" height="540" srcdoc="'+doc.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>'
  }
  writeFileSync('docs/semana-3/EPISODIO-2-AVISO-3012.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Voz do episódio 2</title><style>body{background:#080b0f;color:white;font:16px system-ui;margin:24px}iframe{border:0}section{display:flex;gap:20px;flex-wrap:wrap}</style><h1>Voz do episódio 2</h1><p>Mesma ideia com a coruja · Recorte estático dos componentes do Studio</p>'+
    [1280,390].map(w=>'<h2>'+w+' px</h2><section>'+pair.map((_,i)=>'<div>'+frame(w,i)+'</div>').join('')+'</section>').join('')+'</html>')
}
