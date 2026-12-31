// CONVERSA-COM-MOVIMENTO-3112. Transportes, perfis, recibos e respostas sintéticos.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const etapa = process.argv[2], roda = nome => !etapa || etapa === nome
const mundo = source => createOfflineLoader({ source, evaluationTimeoutMs: 90000 })
const load = mundo(), mod = nome => 'lib/cinematic/' + nome + '.ts'
const F = mod('falaDosPersonagens2511'), M = mod('conversaComMovimento3112'), E = mod('escritorDeDialogo2511')
const casa = load('lib/internalAccounts').INTERNAL_EXACT_EMAILS[0], fora = 'test@example.invalid'
const ideia = 'A cat and a mouse argue over a missing pie in a bakery in a 3D cartoon.'
const falas = ['You said this pie was safe inside the locked oven!', 'It was, until you gave me the only key.', 'Then why did you leave the whole crust behind?', 'That was the spare key.']
const acoes = ['steps forward carrying the pie tin','swings the brass key overhead','thrusts the empty tin forward','holds up the curved crust']
const gestos = ['hugs the key tightly','leans toward the key','steps back in surprise','drops the pie tin']
const resposta = (move, reacoes = gestos) => JSON.stringify({
  A:{quem_fala:'original'}, B:{quem_fala:'original'},
  ...Object.fromEntries(falas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',action:acoes[i],text,...(move?{reaction:reacoes[i]}:{})}]))
})
const quadro = ['Medium-wide full-body two-shot','Closer medium two-shot','Low-angle two-shot','Tightest two-shot']
function verifica(linhas, nomes, ordem, reacoes = gestos) {
  assert.equal(linhas.length,4)
  linhas.forEach((p,i)=>{
    const r = ordem[i], fala = nomes[r], ouve = nomes[1-r]
    for (const regra of [quadro[i], 'both characters in frame throughout', 'On the left, '+nomes[0], 'on the right, '+nomes[1],
      fala+' faces the camera while speaking.', 'Only '+fala+' speaks, with the ', 'in sync with the words; '+ouve+' stays silent with the ',
      'No readable text, letters, numbers, labels or signage anywhere in the frame.', fala+' says: '+falas[i],
      (i===3?'Only after the last word, ':'')+ouve+' '+reacoes[i]+', mouth closed.',
      [fala+' moves forward on the same side while speaking','Slowly push in toward '+fala,fala+' makes a sweeping whole-body gesture toward '+ouve,'both faces and upper bodies clear'][i]
    ]) assert.ok(p.includes(regra),regra+' / '+p)
    assert.equal(p.split(' says: ').length,2)
    assert.doesNotMatch(p,/; listener |single shot|close-up|shaky|aerial/i)
  })
}
function motor(l) {
  const f = l(F), ordem = [1,0,0,1]
  for (const [nomes,tipos] of [[['Mira','Nilo'],['human','human']],[['Cat','Owl'],['cat','owl']],[['Robot','Clock'],['robot','clock']]]) {
    const fichas = nomes.map((nome,i)=>({nome,tipo:tipos[i]==='human'?'humano':'animal',canonica:nome+', a '+tipos[i]+' with a red scarf'}))
    const input = {duration:15,resolution:'720p',aspect_ratio:'9:16',image_urls:['https://example.invalid/a','https://example.invalid/b'],
      multi_prompt:ordem.map((r,i)=>({duration:[4,4,4,3][i],prompt:'@Image1 @Image2. Place: a bakery. '+nomes[r]+' '+acoes[i]+'.'+f.CAUDA_DA_BOCA_2511}))}
    const cenasDaDupla = ordem.map((r,i)=>nomes[r]+' '+acoes[i]+', in the bakery'+(tipos[0]==='human'?'':', animated film')+'; listener '+gestos[i])
    const linhas = ordem.map((ref,i)=>[{ref,nome:nomes[ref],texto:falas[i]}])
    const gerar = (fs, cenas = cenasDaDupla) => f.geminiFaladoDoKling4(input,nomes,fs,['speaks softly','speaks slowly'],{dupla:true,movimento:true,realista:tipos[0]==='human',fichas,cenasDaDupla:cenas})
    const {entrada} = gerar(linhas)
    assert.ok(entrada && entrada.prompt.length < 20000)
    const [h,...planos] = entrada.prompt.split('\n')
    assert.match(h,/Keep these sides, looks and voices fixed.*Same location throughout. Steady camera. Cut only between lines. No on-screen text or subtitles/)
    verifica(planos,nomes,ordem)
    for (const [i,p] of planos.entries()) {
      if(tipos[0]==='human') assert.match(p,/Photorealistic live action.*face and outfit of the person in the first reference image.*face and outfit of the person in the second reference image/)
      for(const ficha of fichas) assert.ok(p.includes(ficha.canonica))
      assert.ok(p.includes(acoes[i]) && p.includes('bakery'))
      assert.ok(p.includes(['mouth moving','beak moving','mouth or face moving'][tipos[0]==='robot'?2:tipos[ordem[i]]==='owl'?1:0]))
    }
    assert.equal(gerar(linhas,Array(4).fill('z'.repeat(5000))).motivo,'sem_gemini')
    assert.equal(gerar([[...linhas[0],...linhas[1]],...linhas.slice(1)]).motivo,'fala_fora_do_formato')
    assert.match(gerar(linhas,cenasDaDupla.map(x=>x.replace(/listener .*/,'listener opens its mouth'))).entrada.prompt,/leans back slightly, mouth closed/)
  }
}
function chave(l) {
  const {conversaComMovimento3112:liga,CONVERSA_COM_MOVIMENTO_3112:modo} = l(M)
  assert.equal(modo,'internal')
  for(const email of [casa,fora,null]) for(const como of [true,false,undefined]) for(const campo of [true,false,undefined,'true',1]) {
    assert.equal(liga(email,como,campo),email===casa&&(como!==true||campo===true))
    assert.equal(liga(email,como,campo,'off'),false)
    assert.equal(liga(email,como,campo,'public'),true)
  }
}
async function escritor(l) {
  const escrever = async (reacoes,extra={},raw=resposta(true,reacoes))=>{
    const chamadas=[]
    const r=await l(E).escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla:true,movimento:true,agora:()=>0,
      chamar:async c=>{chamadas.push(c);return raw},...extra})
    assert.ok(r.script,JSON.stringify(r.relato))
    assert.equal(chamadas.length,1)
    const {messages,response_format} = chamadas[0]
    assert.match(messages[0].content,/whole-body gesture with a story prop.*"reaction": 3 to 6 English words/)
    const props=response_format.json_schema.schema.properties
    for(const shot of props.shots?[props.shots.items]:[props.shot1,props.shot2,props.shot3,props.shot4]) {
      assert.ok(shot.required.includes('reaction'))
      assert.equal(shot.properties.reaction.type,'string')
    }
    return r
  }
  const r=await escrever(gestos)
  for(const g of gestos) assert.ok(r.script.includes('; listener '+g),r.script)
  for(const x of [undefined,1,{},'thinks about pie','leans back','steps very slowly toward the empty pie tin','opens its mouth','leans back laughing','raises a baby','raises Mickey Mouse','leans toward camera','raises a subtitle','shouts at the cat']) {
    const y=await escrever([x,...gestos.slice(1)])
    assert.ok(!y.dialogo.secoes[0].cue.includes('; listener '),String(x))
    assert.ok(y.script.includes(gestos[3]))
  }
  const speakers=['Mira','Nilo']
  const curtas=['Did you leave the oven unlocked again?', 'You gave me the only brass key.', 'Where did that whole pie crust go?', 'That was the spare key.']
  const raw=JSON.stringify({speakers,shots:curtas.map((line,i)=>({cue:speakers[i%2]+' '+acoes[i],reaction:gestos[i],words:line.split(' ').length,lines:[{speaker:speakers[i%2],line}]}))})
  const foto=await escrever([], {ideia:'A chef and a waiter argue over the pie in a bakery.',umPersonagem:false,dupla:false,realisticEpisode:true},raw)
  assert.ok(foto.script.includes(gestos[3]))
}
if(roda('puro')){
  chave(load); motor(load); await escritor(load)
  console.log('PASS chave, gestos, fala, gente, objetos, bico, ordem B/A/A/B e escritor realista')
}
if(roda('mutantes')){
  chave(load); motor(load); await escritor(load)
  const mutantes=[
    [M,'contaDaCasaExata(email)','true',chave],[M,'pedido === true','!!pedido',chave],
    [M,'Medium-wide full-body','Empty',motor],[M,'Slowly push in','Zoom out',motor],
    [M,'Low-angle','High-angle',motor],[M,'Only after the last word','Before the last word',motor],
    [M,'both characters in frame throughout','one alone',motor],[M,'mouth closed.','mouth open.',motor],
    [F,'nomes[r], nomes[1 - r], reacao','nomes[r], nomes[r], reacao',motor],
    [F,'Only $'+'{quem[r]} speaks','Only $'+'{quem[1-r]} speaks',motor],
    [F,'on the right,','on the left,',motor],[F,'$'+'{semTexto}.','',motor],
    [M,'{2,5}','{1,8}',escritor],[E,'travas.menor(t) || travas.figura(t)','false',escritor],
  ]
  for(const [file,de,para,teste] of mutantes) {
    let trocou=false
    const l=mundo((p,t)=>{if(p!==file)return t;trocou=t.includes(de);return t.replaceAll(de,()=>para)})
    await assert.rejects(async()=>teste(l),{code:'ERR_ASSERTION'},de)
    assert.ok(trocou,de)
  }
  console.log('PASS mutantes',mutantes.length)
}

if(roda('rotas') || roda('cliente') || roda('ensaio')) {
  const base=fonteGit('aec1ab098')
  assert.ok(base)
  const uid='11111111-1111-4111-8111-111111111111', parent='33333333-3333-4333-8333-333333333333'
  const cards=[['Nori','cat','orange','green scarf'],['Pip','mouse','gray','red cap']].map(([nome,nucleo,color,look],i)=>
    ({nome,nucleo,canonica:nome+(i?', a ':', an ')+color+' '+nucleo+' with a '+look,tipo:'animal',origem:'autor',protagonista:i===0}))
  const claim={userId:uid,generationId:'gen-1',status:'settled',quality:'cinematic_ai',falModels:['google/gemini-omni-flash/v1.2/reference-to-video'],
    response:{duration:15,aspect:'9:16',language:'en',kling4_trial:{motor_do_clipe:'gemini_omni_flash',fala_2511:{
      versao:load(F).FALA_DOS_PERSONAGENS_2511_VERSAO,modo:'falado',
      falas:[[{ref:0,nome:'Nori',texto:'I locked the oven.'}],[{ref:1,nome:'Pip',texto:'We will need a key.'}]]}},
      quality_snapshot:{version:'film_quality_2910_v1',sourceGenerationId:'gen-1',characters:cards,
        characterReferences:cards.map(f=>({nome:f.nome,url:'https://fal.media/files/'+f.nome+'.png'})),
        style:{look:'animated3d',suffix:'3D',lookPhrase:'3D cartoon'}}}}
  const flag={conversa_com_movimento_3112:true}, simula={como_cliente:true}
  async function pedir(email,fonte,extra={}) {
    const pedidos=[]
    const w=mundoDaRota({usuario:{id:uid,email},tabelas:{profiles:[{id:uid,email,plan:'creator',has_paid:true,video_credits:150}],
      videos:[{id:parent,user_id:uid,status:'completed',render_id:'film-one'}]},rpc:{},rede:async()=>null,
      source:(p,t)=>p==='lib/cinematic/claim.ts'?t.replace('if (!args.renderId) return { ok: true, claim: null }',
        "if(args.renderId==='film-one') return {ok:true,claim:"+JSON.stringify(claim)+"}; $&"):fonte?fonte(p,t):t,
      ia:async c=>{pedidos.push(c);return resposta(!!c.response_format?.json_schema?.schema.properties.shot1?.properties.reaction)}})
    const body={topic:ideia,engine:'seedance',look:'animated3d',look_source:'create_film',targetSeconds:15,language:'en',voice_mode:'characters',dialogue_or_ask:true,series_text_parent:parent,...extra}
    const r=await w.load('@/app/api/generate-script/route').POST(new w.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}))
    const bytes=await r.text(), {script}=JSON.parse(bytes)
    assert.ok(script && script.includes('Nori') && script.includes('Pip'),bytes)
    assert.equal(pedidos.length,1)
    return {script,bytes,pedidos}
  }
  async function filmar(email,fonte,script,extra={}) {
    const corpo={look:'animated3d',look_source:'create_film',...extra}
    const r=await pedirFilme({email,source:fonte,script,idea:ideia,corpo,iaAntes:t=>{
      if(/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
      if(/You are the casting director/.test(t)) return JSON.stringify({characters:cards.map(f=>({name:f.nome,description:f.canonica}))})
      if(/these 9 fields/.test(t)) return JSON.stringify({scenes:falas.map((v,i)=>({
        description:cards[i%2].nome+' '+acoes[i],searchKeywords:['pie'],stockSearchQuery:acoes[i],negativeVisualPrompt:'text',
        scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'nature',
        voiceover:cards[i%2].nome+': '+v,caption:v}))})
    }})
    assert.equal(r.status,200,JSON.stringify(r.json).slice(0,400))
    if(corpo.dry_run) {
      assert.equal(r.json.charged,false)
      assert.equal(r.json.fala_2511?.veredito,'PASS',JSON.stringify(r.json).slice(0,400))
      return r.json.fala_2511.planos
    }
    const calls=r.pedidos.filter(x=>/gemini-omni/.test(x.url)&&x.corpo?.prompt)
    assert.equal(calls.length,1,JSON.stringify(r.json).slice(0,400))
    return calls[0].corpo
  }
  const nomes=cards.map(f=>f.nome), ordem=[0,1,0,1]
  if(roda('rotas')) {
    for(const [label,fonte] of [['ANTES',base.fonte],['DEPOIS',undefined]]) {
      const {script}=await pedir(casa,fonte)
      const {prompt,image_urls}=await filmar(casa,fonte,script)
      console.log(label,prompt.length,'\n'+prompt+'\nFIM')
      assert.equal(new Set(image_urls).size,2)
      assert.ok(prompt.length<20000)
      const [h,...planos]=prompt.split('\n')
      if(fonte) assert.equal(prompt.split('Medium shot with both characters').length,5)
      else {
        assert.match(h,/Steady camera/)
        verifica(planos,nomes,ordem)
        for(const [i,p] of planos.entries()) for(const x of ['green scarf','red cap','bakery',acoes[i]]) assert.ok(p.includes(x),p)
      }
    }
    console.log('PASS episódio 2, escritor e transporte')
  }
  if(roda('ensaio')){
    const velho=await pedir(casa,undefined,simula), novo=await pedir(casa,undefined,{...simula,...flag})
    const antes=await filmar(casa,undefined,velho.script,{dry_run:true,...simula})
    assert.ok(antes.every(p=>p.includes('Medium shot with both characters')))
    verifica(await filmar(casa,undefined,novo.script,{dry_run:true,...simula,...flag}),nomes,ordem)
    console.log('PASS como_cliente com e sem campo')
  }
  if(roda('cliente')){
    const b=await pedir(fora,base.fonte,flag), a=await pedir(fora,undefined,flag)
    assert.equal(a.bytes,b.bytes)
    assert.equal(JSON.stringify(a.pedidos),JSON.stringify(b.pedidos))
    const antes=await filmar(fora,base.fonte,b.script,flag), depois=await filmar(fora,undefined,a.script,flag)
    assert.equal(JSON.stringify(depois),JSON.stringify(antes))
    console.log('PASS cliente byte a byte contra '+base.sha)
  }
}
