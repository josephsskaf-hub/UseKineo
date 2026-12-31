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
const menu = 'lean_back lean_in fold_arms shake_head shrug step_back wide_eyes look_back freeze stamp brows_up point hand_on_hip look_down double_take recoil'.split(' ')
const gestos = ['fold_arms','point','freeze','recoil']
const reacoesBicho = ['tucks both front paws close','points one paw at the speaker','freezes with one paw raised','draws its head back sharply']
const ataques = ['holds a Nike shoe up','pulls a bloody knife slowly','leans in for deep kiss','points at a passing stranger',
  'leans forward muttering softly','steps through the exit door','hides inside the dark closet','shifts over to swap places']
const invalidos = [...ataques, 'hugs a cute baby tightly','points at Mickey Mouse now','points at Elon Musk now',
  'constructor','__proto__','toString','freeze; listener shrug','freeze speaking','FREEZE','opens its mouth']
const resposta = (move, reacoes = gestos) => JSON.stringify({
  A:{quem_fala:'original'}, B:{quem_fala:'original'},
  ...Object.fromEntries(falas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',action:acoes[i],text,...(move?{reaction:reacoes[i]}:{})}]))
})
const quadro = ['Medium-wide full-body two-shot','Closer medium two-shot','Low-angle two-shot','Tightest two-shot']
function verifica(linhas, nomes, ordem, reacoes = reacoesBicho, bocas = ['mouth closed','mouth closed']) {
  assert.equal(linhas.length,4)
  linhas.forEach((p,i)=>{
    const r = ordem[i], fala = nomes[r], ouve = nomes[1-r]
    for (const regra of [quadro[i], 'both characters in frame throughout', 'On the left, '+nomes[0], 'on the right, '+nomes[1],
      fala+' faces the camera while speaking.', 'Only '+fala+' speaks, with the ', 'in sync with the words; '+ouve+' stays silent with the ',
      'No readable text, letters, numbers, labels or signage anywhere in the frame.', fala+' says: '+falas[i],
      (i===3?'Only after the last word, ':'')+ouve+' '+reacoes[i]+', '+bocas[1-r]+'.', ouve+' stays silent with the '+bocas[1-r]+'.',
      i===3?'Make this the strongest reaction and hold it until the cut.':'Keep the reaction subtle.',
      [fala+' moves forward on the same side while speaking','Slowly push in toward '+fala,fala+' makes a sweeping whole-body gesture toward '+ouve,'both faces and upper bodies clear'][i]
    ]) assert.ok(p.includes(regra),regra+' / '+p)
    assert.equal(p.split(' says: ').length,2)
    assert.doesNotMatch(p,/; listener |single shot|close-up|shaky|aerial|Steady camera/i)
  })
}
function motor(l) {
  const f = l(F), ordem = [1,0,0,1]
  for (const [nomes,tipos,reacoes,bocas] of [
    [['Baker','Nilo'],['human','human'],['folds both arms','points at the speaker','freezes mid-gesture','recoils in place']],
    [['Cat','Owl'],['cat','owl'],[reacoesBicho[0],'angles one wing toward the speaker','freezes with wings half raised',reacoesBicho[3]],['mouth closed','beak closed']],
    [['Robot','Clock'],['robot','clock'],['draws upright and holds still','angles toward the speaker','freezes mid-tilt','snaps backward in place'],['face still','face still']]
  ]) {
    const fichas = nomes.map((nome,i)=>({nome,tipo:tipos[i]==='human'?'humano':'animal',canonica:nome+', a '+(tipos[i]==='human'?'35-year-old baker':tipos[i])+' with a red scarf'}))
    const input = {duration:15,resolution:'720p',aspect_ratio:'9:16',image_urls:['https://example.invalid/a','https://example.invalid/b'],
      multi_prompt:ordem.map((r,i)=>({duration:[4,4,4,3][i],prompt:'@Image1 @Image2. Place: a bakery. '+nomes[r]+' '+acoes[i]+'.'+f.CAUDA_DA_BOCA_2511}))}
    const cenasDaDupla = ordem.map((r,i)=>nomes[r]+' '+acoes[i]+', in the bakery'+(tipos[0]==='human'?'':', animated film')+'; listener '+gestos[i])
    const linhas = ordem.map((ref,i)=>[{ref,nome:nomes[ref],texto:falas[i]}])
    const gerar = (fs, cenas = cenasDaDupla) => f.geminiFaladoDoKling4(input,nomes,fs,['speaks softly','speaks slowly'],{dupla:true,movimento:true,realista:tipos[0]==='human',fichas,cenasDaDupla:cenas})
    const {entrada} = gerar(linhas)
    assert.ok(entrada && entrada.prompt.length < 20000)
    const [h,...planos] = entrada.prompt.split('\n')
    assert.match(h,/Keep these sides, looks and voices fixed.*Same location throughout. Cut only between lines. No on-screen text or subtitles/)
    verifica(planos,nomes,ordem,reacoes,bocas)
    for (const [i,p] of planos.entries()) {
      if(tipos[0]==='human') assert.match(p,/Photorealistic live action.*face and outfit of the person in the first reference image.*face and outfit of the person in the second reference image/)
      for(const ficha of fichas) assert.ok(p.includes(ficha.canonica))
      assert.ok(p.includes(acoes[i]) && p.includes('bakery'))
      assert.ok(p.includes(['mouth moving','beak moving','mouth or face moving'][tipos[0]==='robot'?2:tipos[ordem[i]]==='owl'?1:0]))
    }
    assert.equal(gerar(linhas,Array(4).fill('z'.repeat(5000))).motivo,'sem_gemini')
    assert.equal(gerar([[...linhas[0],...linhas[1]],...linhas.slice(1)]).motivo,'fala_fora_do_formato')
    const com = codigos => gerar(linhas,cenasDaDupla.map((x,i)=>x.replace(/listener .*/,'listener '+codigos[i]))).entrada.prompt
    assert.equal(com(ataques),com(['lean_back','lean_in','fold_arms','recoil']))
    assert.equal(com(Array(4).fill('recoil')),com(['recoil','lean_back','lean_in','fold_arms']))
    for(let i=0;i<menu.length;i+=4) {
      const p=com(menu.slice(i,i+4))
      if(tipos[0]==='robot') assert.doesNotMatch(p,/\b(?:arm|hand|leg|wing|paw|foot|head|eye|eyebrow)s?\b|mouth closed/i)
      if(tipos[0]==='cat') assert.doesNotMatch(p,/\b(?:arms?|hands?)\b/)
    }
  }
}
function chave(l) {
  const {conversaComMovimento3112:liga,CONVERSA_COM_MOVIMENTO_3112:modo} = l(M)
  assert.equal(modo,'internal')
  const {separarReacao3112:separa,vertical3112,limparMarcas3112:limpa}=l(M)
  for(const campo of ['aspect','aspect_ratio']) for(const valor of ['16:9','4:5','1:1','9:16',undefined]) {
    assert.equal(vertical3112({[campo]:valor}),!valor||valor==='9:16')
  }
  for(const x of [...invalidos,...menu]){
    const cue='Cat moves; listener '+x
    assert.equal(separa(cue).cena,'Cat moves')
    assert.equal(separa(cue).reacao,menu.includes(x)?x:undefined)
    assert.equal(limpa('[Pexels: '+cue+']'), '[Pexels: '+(menu.includes(x)?cue:'Cat moves')+']')
  }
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
    assert.match(messages[0].content,/whole-body gesture with a story prop.*"reaction" code/)
    const props=response_format.json_schema.schema.properties
    for(const shot of props.shots?[props.shots.items]:[props.shot1,props.shot2,props.shot3,props.shot4]) {
      assert.ok(shot.required.includes('reaction'))
      assert.equal(shot.properties.reaction.type,'string')
      assert.deepEqual([...shot.properties.reaction.enum],menu)
    }
    return r
  }
  const r=await escrever(gestos)
  for(const g of gestos) assert.ok(r.script.includes('; listener '+g),r.script)
  const repetida=await escrever(Array(4).fill('recoil'))
  assert.deepEqual([...repetida.dialogo.secoes].map(s=>s.cue.split('; listener ')[1]),['recoil','lean_back','lean_in','fold_arms'])
  for(const x of [...invalidos,undefined,1,{},'thinks about pie','leans back','steps very slowly toward the empty pie tin','opens its mouth','leans back laughing','raises a baby','raises Mickey Mouse','leans toward camera','raises a subtitle','shouts at the cat']) {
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
    [M,'both characters in frame throughout','one alone',motor],[M,'${gesto}, ${boca}.','${gesto}, mouth closed.',motor],
    [F,'nomes[r], nomes[1 - r], reacao','nomes[r], nomes[r], reacao',motor],
    [F,'Only $'+'{quem[r]} speaks','Only $'+'{quem[1-r]} speaks',motor],
    [F,'on the right,','on the left,',motor],[F,'$'+'{semTexto}.','',motor],
    [M,'enum: codigos','enum: []',escritor],[M,'usadas.add(codigos[pos])','',motor],
    [M,'usadas.add(codigos[pos])','',escritor],[M,'gestoSilencioso3112(codigo) ?','true ?',chave],
    [M,'!preencher && !gestoSilencioso3112(valor)','false',escritor],
    [M,"(aspect ?? '9:16') === '9:16'",'true',chave],[M,"(aspect_ratio ?? '9:16') === '9:16'",'true',chave],
    [M,"'beak closed' ? 2","'beak closed' ? 1",motor],[M,'strongest reaction and hold','weak reaction and hold',motor],
    [F,'Same location throughout. Cut','Same location throughout. Steady camera. Cut',motor],
  ]
  for(const [file,de,para,teste] of mutantes) {
    let trocou=false
    const l=mundo((p,t)=>{if(p!==file)return t;trocou=t.includes(de);return t.replaceAll(de,()=>para)})
    await assert.rejects(async()=>teste(l),{code:'ERR_ASSERTION'},de)
    assert.ok(trocou,de)
  }
  console.log('PASS mutantes',mutantes.length)
}

if(['rotas','cliente','ensaio','horizontal','alias','ataques','quadro'].some(roda)) {
  const base=fonteGit('2820862d6')
  const corrida=fonteGit('00db4c8bf')
  assert.ok(base && corrida)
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
  async function pedir(email,fonte,extra={},reacoes=gestos) {
    const pedidos=[]
    const w=mundoDaRota({usuario:{id:uid,email},tabelas:{profiles:[{id:uid,email,plan:'creator',has_paid:true,video_credits:150}],
      videos:[{id:parent,user_id:uid,status:'completed',render_id:'film-one'}]},rpc:{},rede:async()=>null,
      source:(p,t)=>p==='lib/cinematic/claim.ts'?t.replace('if (!args.renderId) return { ok: true, claim: null }',
        "if(args.renderId==='film-one') return {ok:true,claim:"+JSON.stringify(claim)+"}; $&"):fonte?fonte(p,t):t,
      ia:async c=>{pedidos.push(c);return resposta(!!c.response_format?.json_schema?.schema.properties.shot1?.properties.reaction,reacoes)}})
    const body={topic:ideia,engine:'seedance',look:'animated3d',look_source:'create_film',targetSeconds:15,language:'en',voice_mode:'characters',dialogue_or_ask:true,series_text_parent:parent,...extra}
    const r=await w.load('@/app/api/generate-script/route').POST(new w.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}))
    const bytes=await r.text(), {script}=JSON.parse(bytes)
    assert.ok(script && script.includes('Nori') && script.includes('Pip'),bytes)
    const corre=fonte!==base.fonte && email===casa && (!extra.como_cliente || extra.falas_melhores_3112===true)
    if(corre) assert.deepEqual(pedidos.map(c=>c.model),['gpt-4o','gpt-6.1-sol','gpt-6-luna'])
    else assert.equal(pedidos.length,1)
    const move=!fonte && email===casa && (!extra.como_cliente || extra.conversa_com_movimento_3112===true) &&
      (extra.aspect??'9:16')==='9:16' && (extra.aspect_ratio??'9:16')==='9:16'
    for(const c of pedidos){
      assert.equal(c.messages[0].content.includes('"reaction" code'),move)
      for(const i of [1,2,3,4]){
        const shot=c.response_format.json_schema.schema.properties['shot'+i]
        assert.equal(shot.required.includes('reaction'),move)
        if(move) assert.deepEqual([...shot.properties.reaction.enum],menu)
      }
    }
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
    // O filme falado recusa aspect horizontal já na admissão. O alias só desliga o movimento.
    if(corpo.dry_run && corpo.aspect==='16:9'){
      assert.equal(r.status,422)
      assert.deepEqual(r.json,{reason:'dialogue_not_possible',dialogueUnavailable:'aspect',charged:false})
      assert.deepEqual(r.credito,[])
      assert.deepEqual(r.envios,[])
      return JSON.stringify(r.json)
    }
    assert.equal(r.status,200,JSON.stringify(r.json).slice(0,400))
    if(corpo.dry_run && corpo.aspect_ratio==='16:9') return JSON.stringify(r.json)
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
        assert.doesNotMatch(h,/Steady camera/)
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
  for(const [etapa,campo] of [['horizontal','aspect'],['alias','aspect_ratio']]) if(roda(etapa)){
    const formato={[campo]:'16:9'}
    for(const campos of [formato,{...formato,...flag,...simula}]){
      // A corrida continua independente do enquadramento. Compare com os mesmos três escritores.
      const b=await pedir(casa,corrida.fonte,campos), a=await pedir(casa,undefined,campos)
      assert.equal(a.bytes,b.bytes)
      assert.equal(JSON.stringify(a.pedidos),JSON.stringify(b.pedidos))
      assert.doesNotMatch(a.script,/; listener /)
      const ensaio={...campos,dry_run:true}
      const antes=await filmar(casa,base.fonte,b.script,ensaio), depois=await filmar(casa,undefined,a.script,ensaio)
      assert.equal(depois,antes)
      assert.doesNotMatch(depois,/Medium-wide full-body|Slowly push in/)
    }
    console.log('PASS 16:9',campo,'escritor contra',corrida.sha,'e ensaio contra',base.sha)
  }
  for(const [etapa,inicio] of [['ataques',0],['quadro',4]]) if(roda(etapa)){
    const ruins=ataques.slice(inicio,inicio+4)
    // Movimento isolado remove reações inválidas. Na corrida elas desclassificam o escritor.
    const {script}=await pedir(casa,undefined,{...simula,...flag},ruins)
    assert.doesNotMatch(script,/; listener /)
    let i=0
    const colado=script.replace(/\[Pexels:[^\]]*\]/gi,x=>x.slice(0,-1)+'; listener '+ruins[i++]+']')
    assert.equal(i,4)
    for(const texto of [script,colado]){
      const {prompt}=await filmar(casa,undefined,texto,flag)
      assert.doesNotMatch(prompt,/Nike|knife|kiss|stranger|muttering|exit door|closet|swap places|; listener |Steady camera/i)
      verifica(prompt.split('\n').slice(1),nomes,ordem,['leans back on its haunches','leans forward on its forepaws',reacoesBicho[0],reacoesBicho[3]])
    }
    console.log('PASS escritor e colado até o motor',ruins)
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
