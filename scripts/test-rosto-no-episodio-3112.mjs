// All external transports and the signed receipt lookup are in memory.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme, bancoFalso, pngDe } from './test-support/rota-do-filme-2412.mjs'
const user = '11111111-1111-4111-8111-111111111111', parent = '33333333-3333-4333-8333-333333333333'
const video = { id: parent, user_id: user, status: 'completed', published_via: null, render_id: 'film-one' }
const file = 'lib/cinematic/rostoNoEpisodio3112.ts'
const plain = obj => JSON.parse(JSON.stringify(obj))
const load = createOfflineLoader()
const email = load('lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const style = {look:'animated3d', suffix:', graphite textures', lookPhrase:'3D cartoon'}
const mara = {nome:'Mara', nucleo:'mara', tipo:'humano', origem:'autor', protagonista:true, genero:'woman',
  canonica:'Mara, an adult woman with long black hair, wearing a red coat'}
const pip = {nome:'Pip', nucleo:'mouse', tipo:'animal', origem:'autor', protagonista:false, canonica:'Pip, a gray mouse with a red cap'}
const nori = {...pip, nome:'Nori', nucleo:'cat', protagonista:true, canonica:'Nori, an orange cat with a green scarf'}
const fala = load('lib/cinematic/falaDosPersonagens2511')
const voice = 'speaks in a high, light, quick adult cartoon voice'
function receipt(characters = [mara, pip]) {
  return {userId:user,generationId:'gen-1',status:'settled',quality:'cinematic_ai',falModels:['google/gemini-omni-flash/v1.2/reference-to-video'],
    response:{ duration:15, aspect:'9:16', language:'en', kling4_trial:{motor_do_clipe:'gemini_omni_flash',
      fala_2511:{versao:fala.FALA_DOS_PERSONAGENS_2511_VERSAO,modo:'falado',falas:[[{ref:0}],[{ref:1}]]}},
      scene_fal_inputs:[{prompt:'REFERENCES: same. VOICES: Pip '+voice+'. Only the lines written below are spoken.'}],
      quality_snapshot:{version:'film_quality_2910_v1',sourceGenerationId:'gen-1',characters,style,
        characterReferences:characters.map(f=>({nome:f.nome,url:'https://fal.media/files/'+f.nome+'.png'}))}}}
}
function sourceFor(claim, mutant, base = false) {
  return (p,s) => {
    if (base && ['app/api/generate-video-cinematic/route.ts','lib/cinematic/episodeCast.ts','lib/cinematic/falaLonga30_2412.ts',
      'lib/cinematic/falaDosPersonagens2511.ts','lib/cinematic/omniMultiBloco0612.ts'].includes(p))
      s = execFileSync('git',['show','b48b4ad22:'+p],{encoding:'utf8',maxBuffer:5e6}).replace(/\r\n/g,'\n')
    if (p==='lib/cinematic/claim.ts') s=s.replace('if (!args.renderId) return { ok: true, claim: null }',
      "if(args.renderId==='film-one') return {ok:true,claim:"+JSON.stringify(claim)+"}; $&")
    if (mutant && p===mutant[0]) {
      assert.ok(s.includes(mutant[1]),mutant[1])
      s=s.replace(mutant[1],()=>mutant[2])
      if(mutant[3]) s=s.replace(mutant[3],()=>mutant[4])
    }
    return s
  }
}
async function render({dry=false,off=false,base=false,missing=false,expired=false,narrated=false,solo=false,guest=false,customer=false}={}) {
  const cast = solo ? [nori] : [nori,pip]
  const idea = solo ? 'Nori the cat finds a lost pie.' : 'Nori the cat and Pip the mouse argue about a missing pie in a bakery.'
  const actions=['points at a pie','looks away with a grin','steps closer to the table','shakes his head']
  const lines=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.',
    'Then why is your name written on the box over there?', 'Fine, you got me again.']
  const actor = i=>cast[i%cast.length]
  const words=i=>narrated ? actor(i).nome+' '+actions[i]+' in the bakery.' : actor(i).nome+': '+lines[i]
  const script=['HOOK','MICRO REWARD 1','MICRO REWARD 2','PAYOFF'].map((label,i)=>
    label+': [Pexels: '+(i<cast.length ? actor(i).canonica+',' : actor(i).nome)+' '+actions[i]+']\n'+words(i)).join('\n\n')
  const r=await pedirFilme({email:customer ? 'customer@example.invalid' : email,perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:150},idea,script,tabelas:{videos:[video]},
    source:sourceFor(receipt(guest ? [nori] : cast),off?[file,"'public' = 'internal'","'public' = 'off'"]:null,base),
    corpo:{look:'animated3d',look_source:'create_film',series_text_parent:parent,
      ...(narrated ? {voice_mode:'narrator', dialogue_or_ask:false, dialogue_idea:undefined} : {}),
      ...(dry ? {dry_run:true,como_cliente:true,...(!missing && {rosto_no_episodio_3112:true})} : {})},
    redeAntes:url=>expired && url.startsWith('https://fal.media/files/') ? new Response(null,{status:410}) : null,
    iaAntes:t=>{
      if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
      if (/You are the casting director/.test(t)) return JSON.stringify({characters:cast.map(f=>({name:f.nome,description:f.canonica}))})
      if (/these 9 fields/.test(t)) return JSON.stringify({scenes:lines.map((v,i)=>({
        description:actor(i).nome+' '+actions[i],searchKeywords:['pie'],stockSearchQuery:actions[i],negativeVisualPrompt:'text',
        scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'nature',
        voiceover:words(i),caption:v}))})
    }})
  const gem=r.pedidos.find(p=>p.url.includes('gemini-omni'))?.corpo
  const event=r.evento('rosto_no_episodio_3112')
  if (r.status!==200) console.log(JSON.stringify(r.json).slice(0,500))
  assert.equal(r.status,200)
  return {r,gem,event}
}

const prefix='https://banco.example/storage/'
let cached
function world({claim=receipt(),videos=[video],expired=false,mutant,store=new Map()}={}) {
  const calls=[]
  const db=bancoFalso({videos},{},{id:user},store)
  const fetch=async (url,init)=>{
    calls.push(url)
    const bytes=url.startsWith(prefix) ? store.get(url.slice(prefix.length)) :
      !expired && url.startsWith('https://fal.media/files/') && init.redirect==='error' ? pngDe(512,512) : null
    return bytes ? new Response(bytes) : new Response(null,{status:410})
  }
  // One module graph per mutant. Each fake DB owns its receipt, media and transport.
  if(!cached || cached.mutant!==mutant){
    const byDb=new WeakMap()
    const source=sourceFor(null,mutant)
    const ctx={mutant,byDb}
    ctx.load=createOfflineLoader({
      source:(p,s)=>p==='lib/cinematic/claim.ts' ? s.replace('if (!args.renderId) return { ok: true, claim: null }',
        "if(args.renderId==='film-one') return {ok:true,claim:offlineReceipt(args.db)}; $&") : source(p,s),
      globals:{fetch:(...args)=>ctx.fetch(...args),AbortSignal,offlineReceipt:db=>byDb.get(db)}
    })
    cached=ctx
  }
  const ctx=cached, load=ctx.load, m=load(file)
  ctx.byDb.set(db,claim)
  const read=(extra={})=>{
    ctx.fetch=fetch
    return m.carregarRosto3112({db,user,parent,secret:'offline',text:'Mara enters. Pip runs.',style,dry:false,sanitize:s=>s,...extra})
  }
  return {load,m,read,store,calls}
}

async function contracts(mutant) {
  const {m,read,store,load}=world({mutant})
  const b={series_text_parent:parent,characterReferences:[{nome:'Mara',url:'https://evil.invalid/'}]}
  assert.equal(m.origem3112(b,null,true),parent)
  assert.equal(m.origem3112({},parent,true),parent)
  assert.equal(m.origem3112({series_parent:parent},null,true),parent)
  assert.equal(m.origem3112(b,null,true,'off'),null)
  assert.equal(m.origem3112(b,null,false),null)
  assert.equal(m.origem3112({...b,como_cliente:true},null,true),null)
  assert.equal(m.origem3112({...b,como_cliente:true,rosto_no_episodio_3112:true},null,true),parent)
  assert.equal(m.origem3112(b,user,true),null)
  for (const videos of [[],[{...video,status:'processing'}],[{...video,published_via:'quarantine'}],[{...video,user_id:'other'}]]) {
    const w=world({videos,mutant})
    assert.equal(await w.read(),null)
    assert.equal(w.calls.length,0)
  }
  const foreign=world({claim:{...receipt(),userId:'other'},mutant})
  assert.equal(await foreign.read(),null)
  assert.equal(await world({claim:receipt([]),mutant}).read(),null)
  assert.equal(await read({style:{...style,look:'photoreal'}}),null)
  const rejected=receipt()
  rejected.response.kling4_juiz_da_folha={folhas:[{serve:false}]}
  assert.equal((await world({claim:rejected,mutant}).read()).folhas.length,0)
  const dry=await read({dry:true})
  assert.deepEqual(plain(m.relato3112(dry).contagens),{fichas:2,folhas:2,copiadas:0,existentes:0,previstas:2})
  assert.equal(store.size,0)
  const excluded=await read({text:'Mara leaves without Pip.',dry:true})
  assert.deepEqual(plain(excluded.heranca.fichas.map(f=>f.nome)),['Mara'])
  const solo=await read({text:'Mara wears a blue jacket. Iris enters.',speakers:[mara]})
  assert.deepEqual(plain(solo.folhas),[{nome:'Mara',copia:'feita'}])
  assert.match(solo.heranca.characterSheet,/long black hair, wearing a blue jacket/)
  assert.doesNotMatch(solo.heranca.characterSheet,/red coat|Pip/)
  assert.equal(store.size,1)
  const cast=m.elenco3112(solo,[{...mara,canonica:'wrong face'}, {...mara,nome:'Iris',protagonista:false}])
  assert.equal(cast[0].canonica,solo.heranca.characterSheet)
  assert.equal(cast[1].nome,'Iris')
  const request=await read({text:'Mara opens the door.',idea:'Mara usa uma jaqueta verde.'})
  assert.match(request.heranca.characterSheet,/jaqueta verde/)
  const refs=m.referencias3112(solo,[{nome:'Iris',url:'https://fal.media/files/new.png'}])
  assert.equal(refs.length,2)
  assert.equal(refs[1].url,'https://fal.media/files/new.png')
  const w=world({mutant,expired:true,store})
  const again=await w.read()
  assert.equal(again.folhas.length,1)
  assert.equal(again.folhas[0].copia,'existente')
  const lost=await world({expired:true,mutant}).read()
  assert.equal(lost.heranca.referencias.length,0)
  assert.equal(lost.heranca.fichas[0].canonica,mara.canonica)
  const pair=await read({speakers:[pip,mara]})
  assert.equal(pair.folhas.length,2)
  assert.equal(pair.heranca.fichas[0].canonica,mara.canonica)
  assert.equal(m.vozes3112(pair,[pip,mara],['wrong','usual'])[0],voice)
  assert.equal((await read({speakers:[{...pip,nucleo:'dog'},mara]})).folhas.length,1)

  const snap={characters:[solo.heranca.fichas[0]],characterReferences:solo.heranca.referencias,approvedStills:[]}
  const ref=load('lib/cinematic/referenciaUnica2411').referenciaUnicaDoFilme(snap)
  m.vestirReferencia3112(solo,ref)
  const wire=load('lib/kling4Trial').buildKling4ReferenciaUnicaInput([5,5,5].map(duration=>({prompt:'Mara turns to the window.',duration})),ref)
  const primary=load('lib/cinematic/geminiNaEsteira2511').geminiDoKling4(wire.input,['Mara'])
  assert.match(primary.prompt,/face and hair.*blue jacket/i)
  assert.deepEqual(plain(primary.image_urls),[refs[0].url])
  assert.deepEqual(plain(wire.input.image_urls),plain(primary.image_urls))
  const cenas=Array.from({length:9},(_,i)=>({prompt:i===0?'Mara opens the door.':'A wide shot of waves rolling over sand.',
    voiceover:'Waves roll over the shore.',seconds:5,semFoto2812:i?['Mara']:[]}))
  const longo=await load('lib/cinematic/omniMultiBlocoDespacho0612').despacharOmniMultiBloco0612({
    casaExata:true,ehStandard:true,estrelaAtiva:false,segundosAlvo:45,aspecto:'9:16',cenas,
    narracaoCompleta:cenas.map(c=>c.voiceover).join(' '),referencias:m.referencias3112(solo),
    reservar3112:load('lib/cinematic/reservaLongo3112').reservaLongo3112,
    submit:async (e,model)=>({requestId:'job',model,submittedAt:'now'})})
  assert.equal(longo?.inputs?.length,3)
  for (const [i,input] of longo.inputs.entries()) {
    assert.ok(input.image_urls)
    assert.ok(longo.reservas3112[i]?.input?.image_urls)
    assert.deepEqual(plain(input.image_urls),[refs[0].url])
    assert.match(input.prompt,/blue jacket/)
    assert.deepEqual(plain(longo.reservas3112[i].input.image_urls),plain(input.image_urls))
  }
}
await contracts()
console.log('PASS selection, copy, voices, clothing, three blocks and reserves')
const dry=await render({dry:true})
assert.equal(dry.r.json.charged,false)
assert.equal(dry.r.json.rosto_no_episodio_3112.folhas,2)
assert.deepEqual(dry.r.json.rosto_no_episodio_3112.nomes,['Nori','Pip'])
assert.equal(dry.r.json.rosto_no_episodio_3112.copiadas,0)
assert.equal(dry.gem,undefined)
assert.ok(dry.r.json.fala_2511.vozes.includes(voice))
assert.equal((await render({dry:true,missing:true})).r.json.rosto_no_episodio_3112,undefined)
for(const opts of [{},{guest:true},{solo:true},{solo:true,narrated:true},{solo:true,expired:true}]) {
  const {r,gem,event}=await render(opts)
  assert.equal(event.length,1)
  assert.ok(Object.values(event[0]).every(Number.isInteger))
  const n=opts.expired?0:opts.solo||opts.guest?1:2
  assert.equal(event[0].copiadas,n)
  if(!opts.narrated) assert.equal(r.fala,'falado')
  assert.equal(gem.image_urls.length,opts.solo?1:2)
  if(!opts.solo && !opts.guest) assert.ok(gem.prompt.includes('Pip '+voice),gem.prompt.slice(0,600))
  if(opts.expired) assert.doesNotMatch(gem.image_urls[0],/episodes\/|Nori\.png/)
  else for(const url of gem.image_urls.slice(0,n)) assert.match(url,/^https:\/\/banco\.example\/storage\/images\/.*\/episodes\//)
  const sheets=r.pedidos.filter(p=>/Character reference sheet/i.test(p.corpo?.prompt))
  if(!opts.expired && !opts.guest) assert.equal(sheets.length,0)
  if(opts.guest || opts.expired) assert.ok(sheets.length>0)
  if(opts.guest) assert.doesNotMatch(gem.image_urls[1],/episodes\//)
  const response=r.claim.map(c=>c.metadata?.response).find(c=>c?.quality_snapshot)
  assert.equal(response.quality_snapshot.style.suffix,style.suffix)
  assert.equal(response.quality_snapshot.characters[0].canonica,nori.canonica)
  assert.deepEqual(plain(response.kling4_trial.kling4_reserva.input.image_urls),plain(gem.image_urls))
  console.log('PASS route',opts)
}
const before=await render({base:true}), after=await render({off:true})
assert.deepEqual(plain(after.gem),plain(before.gem))
assert.equal(JSON.stringify(after.r.envios),JSON.stringify(before.r.envios))
assert.deepEqual(after.event,[])
console.log('PASS off vs b48b4ad22, identical requests')

// Exercise the full POST with a paying customer, including the legacy dialogue pair.
// A caught exception can still return 200, so check the actual references and the reserve.
assert.equal(load(file).ROSTO_NO_EPISODIO_3112,'internal')
const customerBase=await render({customer:true,base:true})
const customer=await render({customer:true})
for (const {r,gem,event} of [customerBase,customer]) {
  assert.equal(r.fala,'falado')
  assert.deepEqual(event,[])
  assert.ok(!r.mundo.registro.some(x=>x.tipo==='aviso' && /referência não montada|ReferenceError/i.test(x.texto)))
  assert.deepEqual(plain(gem.image_urls),['https://fal.media/files/Nori.png','https://fal.media/files/Pip.png'])
  const response=r.claim.map(c=>c.metadata?.response).find(c=>c?.quality_snapshot)
  assert.deepEqual(plain(response.kling4_trial.kling4_reserva.input.image_urls),plain(gem.image_urls))
}
assert.equal(JSON.stringify(customer.gem),JSON.stringify(customerBase.gem))
assert.equal(JSON.stringify(customer.r.envios),JSON.stringify(customerBase.r.envios))
console.log('PASS internal: customer retains both references and identical requests')

async function spoken30() {
  const elias={...mara,nome:'Elias',nucleo:'elias',genero:'man',canonica:'Elias, a 62-year-old man with a grey beard, wearing a wool coat'}
  const first=receipt([elias,{...mara,protagonista:false}])
  first.response.quality_snapshot.style={look:'photoreal',suffix:', soft light',lookPhrase:'photorealistic'}
  first.response.scene_fal_inputs=[{prompt:'REFERENCES: same. VOICES: Mara speaks in a low, deep, slow adult voice. Only the lines written below are spoken.'}]
  const lines=['Someone lit this lamp before I got here.', 'Nobody has climbed these stairs since last winter.',
    'Then tell me who left these footprints.', 'They are still wet, and they only go up.',
    'Above that ladder is a room we sealed.', 'Listen, somebody is winding the old clock.',
    'My father wound it every night before the storm.', 'Elias, there is a letter here with your name.']
  const cues=['Elias, a 62-year-old man with a grey beard and a wool coat, stands by an old lighthouse',
    'Mara, a 35-year-old woman with dark hair and a red coat, holds a lantern',
    'Elias points at wet footprints on the iron floor','Mara kneels and touches one footprint',
    'Elias raises the lantern toward a ladder','Mara listens under the hatch','Elias rests one hand on the ladder',
    'Mara opens the hatch and warm light falls in']
  const script=lines.map((l,i)=>(!i?'HOOK':i===7?'PAYOFF':'MICRO REWARD '+i)+': [Pexels: '+cues[i]+']\n'+(i%2?'Mara':'Elias')+': '+l).join('\n\n')
  const r=await pedirFilme({email,script,idea:'Two lighthouse keepers find wet footprints',tabelas:{videos:[video]},
    source:sourceFor(first),perfil:{video_credits:100},folha:{medium:'photo_or_realistic_render',characters:1,traits:[]},
    corpo:{duration:30,script_mode:'verbatim',series_text_parent:parent}})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,300))
  const jobs=r.pedidos.filter(x=>x.url.includes('gemini-omni')).map(x=>x.corpo)
  assert.equal(jobs.length,2)
  for(const job of jobs) {
    assert.equal(job.image_urls.length,2)
    assert.ok(job.image_urls.every(url=>url.includes('/episodes/')))
    assert.match(job.prompt,/Mara speaks in a low, deep, slow adult voice/)
  }
  assert.deepEqual(jobs[0].image_urls,jobs[1].image_urls)
  console.log('PASS 30 s, same two people and voice description')
}
await spoken30()

const mutants=[
  ['owner',file,'.eq(\'user_id\', a.user)', '', 'data.user_id !== a.user','false'],
  ['style',file,'snapshot.style.look !== a.style.look','false'],
  ['off',file,"modo === 'off'","false"],
  ['absent',file,'selected.fichas.map','source.fichas.map'],
  ['clothes',file,'figurino(f, a.text)','null'],
  ['voice',file,"r.vozes.get(chave(cast[i]?.nome ?? ''))","undefined"],
  ['animal','lib/cinematic/episodeCast.ts',"normalize(match.nucleo) !== normalize(c.nucleo)",'false'],
  ['new',file,'...atuais]',']'],
  ['expired',file,'return file && { ref:',"return !file ? {ref,copia:'feita'} : { ref:"],
  ['rejection',file,'f.serve !== true','false'],
  ['blocks','lib/cinematic/omniMultiBloco0612.ts','refs.some(r => r.episodio3112) ? refs','false ? refs'],
  ['reserve','lib/cinematic/reservaLongo3112.ts','[b.input.image_urls, usado.image_urls]','[]']
]
for(const [name,...mutant] of mutants) {
  await assert.rejects(()=>contracts(mutant),e=>e.code==='ERR_ASSERTION' && !e.message.includes('s.includes('),name)
  console.log('PASS mutant',name)
}
