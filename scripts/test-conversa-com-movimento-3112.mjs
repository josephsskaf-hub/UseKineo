// CONVERSA-COM-MOVIMENTO-3112. Transportes, perfis, recibos e respostas sintéticos.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const etapa = process.argv[2], roda = nome => !etapa || etapa === nome
const mundo = source => createOfflineLoader({ source, evaluationTimeoutMs: 90000, globals:{AbortController,setTimeout,clearTimeout} })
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
  ...(move?{place:'in the bakery',stays:['the pie tin']}:{}),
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
      i===3?'Make this the strongest reaction and hold it to the end of this same shot.':'Keep the reaction subtle.',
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
    assert.doesNotMatch(h,/Steady camera/)
    assert.match(h,/Keep these sides, looks and voices fixed.*Same location throughout.*Cut only between lines.*No on-screen text or subtitles/)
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
    assert.equal(limpa('[Pexels: '+cue+']'), '[Pexels: '+(menu.includes(x)?'Cat moves; listener '+x.replaceAll('_',' '):'Cat moves')+']')
    if(menu.includes(x)) assert.equal(separa('Cat moves; listener '+x.replaceAll('_',' ')).reacao,x)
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
    for(const campo of ['place','stays']) assert.ok(response_format.json_schema.schema.required.includes(campo))
    assert.equal(props.stays.maxItems,2)
    for(const shot of props.shots?[props.shots.items]:[props.shot1,props.shot2,props.shot3,props.shot4]) {
      assert.ok(shot.required.includes('reaction'))
      assert.equal(shot.properties.reaction.type,'string')
      assert.deepEqual([...shot.properties.reaction.enum],menu)
    }
    return r
  }
  const r=await escrever(gestos)
  for(const g of gestos) assert.ok(r.script.includes('; listener '+g.replaceAll('_',' ')),r.script)
  assert.doesNotMatch(r.script,/_/)
  const repetida=await escrever(Array(4).fill('recoil'))
  assert.deepEqual([...repetida.dialogo.secoes].map(s=>s.cue.split('; listener ')[1]),['recoil','lean back','lean in','fold arms'])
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
const C=mod('continuidade3112')
const [bolo,sofa]=[["You promised to save my birthday cake until I returned!","I guarded that cake all afternoon without a single break.","Why is there frosting on your whiskers, then?","Fine. Happy birthday. It was delicious."],["Why are you lying on my sofa again?","I was keeping your favorite spot warm for you.","Then why did you lock the front door from the inside?","I needed some quiet time."]]
const longo='That extraordinary misunderstanding was absolutely unforgettable. Honestly.'
const fixos={place:'in the kitchen', stays:['an empty white cake plate',"white frosting on the cat's whiskers"]}
const ataquesFixos=['the Nike store','a young child','a passing waiter','the glowing subtitle','a red sign','the name Mickey Mouse','the Coca Cola bottle']
function tempo(l){
  const {tempoDeFala3112:t,tempos3112:d}=l(C)
  for(const [s,n] of [['Yes you can.',0],['Yes. You can!',1],['Yes? You! Can.',2],['Yes... You… Can!',2]]) {
    for(const fim of [false,true]) assert.ok(Math.abs(t(s,fim)-(9/16.8+n*.35+.4+(fim?.9:0)))<1e-8)
  }
  assert.ok(Math.abs(t(bolo[3],true)-(31/16.8+.7+1.3))<1e-8)
  assert.deepEqual([...d(bolo)],[4,4,3,4])
  assert.deepEqual([...d(sofa)],[4,4,4,3])
  assert.equal(d([...bolo.slice(0,3),longo]),null)
  for(let n=1;n<=62;n++){
    const ds=d(['a'.repeat(80),'yes','hello','b'.repeat(n)])
    assert.ok(ds.every(x=>Number.isInteger(x)&&x>=3&&x<=5))
    assert.equal(ds.reduce((a,b)=>a+b),15)
    assert.ok(ds[3]>=t('b'.repeat(n),true))
  }
}
function continuidade(l){
  const {contraplano3112:camera,separarReacao3112:separa}=l(M)
  const {fixos3112:ler,gravarFixos3112:gravar,ambiente3112:ambiente,pose3112:pose}=l(C)
  for(const ligado of [true,false]) for(const casa of [true,false]) for(const campo of [undefined,true,'contraplano','outro'])
    assert.equal(camera(ligado,casa,campo),ligado&&casa&&campo==='contraplano')
  assert.equal(gravar(ler(fixos)),"; place in the kitchen; stays an empty white cake plate; stays white frosting on the cat's whiskers")
  for(const x of ataquesFixos){
    assert.equal(gravar(ler({place:x,stays:[x]})),'')
    assert.equal(gravar(separa('Cat moves; place '+x+'; stays '+x+'; listener point')),'')
  }
  assert.equal(ambiente([separa('Dog holds a white plate, in the kitchen')]),'Setting: in the kitchen, keep visible throughout: a white plate. ')
  assert.equal(ambiente([separa('Dog nods')]),'')
  assert.equal(pose('Cat sits down'),'seated')
  assert.equal(pose('Cat stands up'),'standing')
  assert.equal(pose('Cat lies on its back'),'lying on the back')
}
function modelo(l,contraplano=false,episodio=false){
  const f=l(F), c=l(C), nomes=episodio?['Mouse','Cat']:['Dog','Cat']
  const fichas=nomes.map((nome,i)=>({nome,tipo:'animal',canonica:nome+(i?', an orange cat with a green scarf':episodio?', a gray mouse with a red cap':', a brown dog with a blue collar')}))
  const atos=episodio?['points to the sofa','lies on its back','points at Cat','sits up on the sofa']:
    ['holds up the empty white cake plate','raises one paw in protest','points to the frosting','lowers one paw slowly']
  const marcas=episodio?{place:'on the sofa',stays:[]}:fixos
  const cenasDaDupla=atos.map((a,i)=>nomes[i%2]+' '+a+', 3D animated film'+(i?'':c.gravarFixos3112(marcas))+'; listener '+['wide_eyes','shake_head','shrug','recoil'][i])
  const linhas=(episodio?sofa:bolo).map((texto,i)=>[{ref:i%2,nome:nomes[i%2],texto}])
  const input={duration:15,resolution:'720p',aspect_ratio:'9:16',image_urls:['https://example.invalid/a','https://example.invalid/b'],
    multi_prompt:atos.map((a,i)=>({duration:i===3?3:4,prompt:'@Image1 @Image2. '+nomes[i%2]+' '+a+'.'+f.CAUDA_DA_BOCA_2511}))}
  return f.geminiFaladoDoKling4(input,nomes,linhas,f.vozesDaDupla2812(fichas),{dupla:true,movimento:true,contraplano,fichas,cenasDaDupla,tipos:['animal','animal']}).entrada.prompt
}
function direcao(l){
  for(const reverso of [false,true]){
    const p=modelo(l,reverso)
    assert.ok(p.length<20000)
    const [h,...planos]=p.split('\n')
    assert.equal(planos.length,4)
    assert.match(h,/Exactly four shots.*exact poses.*No cut after shot four.*final reaction happens within shot four/)
    assert.doesNotMatch(h,/Steady camera|fixed camera/i)
    assert.deepEqual(planos.map(x=>x.split(' s ')[0]),['0-4','4-8','8-11','11-15'])
    for(const x of planos){
      assert.ok(x.includes("Setting: in the kitchen, keep visible throughout: an empty white cake plate and white frosting on the cat's whiskers."))
      assert.match(x,/blinks and shifts weight naturally, mouth closed/)
    }
    if(reverso){
      assert.match(planos[0],/Wide full-body/)
      assert.match(planos[1],/Over-the-shoulder close-up of Cat.*blurred sliver of Dog/)
      assert.match(planos[2],/Reverse over-the-shoulder close-up of Dog.*blurred sliver of Cat/)
      assert.doesNotMatch(planos[1]+planos[2],/both characters in frame|faces the camera/)
      assert.match(planos[3],/table height/)
    } else assert.doesNotMatch(p,/over-the-shoulder/i)
    assert.match(planos[3],/Only after the last word.*same shot.*0.9 seconds/)
    const ep=modelo(l,reverso,true).split('\n')
    assert.match(ep[3],/Cat starts this shot lying on the back.*Mouse points at the door/)
    assert.doesNotMatch(ep[3],/points at Cat|gesture toward Cat/)
    if(reverso) assert.match(ep[4],/sofa height/)
  }
}
async function reescrita(l){
  const normal={...JSON.parse(resposta(true)),...fixos}
  const chamadas=[]
  const r=await l(E).escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla:true,movimento:true,agora:()=>0,
    chamar:async c=>{
      chamadas.push(c)
      return JSON.stringify(chamadas.length===1?{...normal,shot4:{...normal.shot4,text:longo}}:normal)
    }})
  assert.equal(chamadas.length,2)
  assert.match(chamadas[1].messages.at(-1).content,/one or two short sentences, at most six words/)
  assert.ok(r.script?.includes('; place in the kitchen; stays an empty white cake plate'),JSON.stringify(r.relato))
  const seg=bolo.map((v,i)=>({voiceover:(i%2?'Cat: ':'Dog: ')+v}))
  const final=l(mod('dialogoVira2412')).finalLongo3112
  assert.equal(final(seg),false)
  seg[3].voiceover='Cat: '+longo
  assert.equal(final(seg),true)
  assert.equal(seg[3].voiceover,'Cat: '+longo)
}
if(roda('terceira')){
  for(const reverso of [false,true]) console.log(reverso?'CONTRAPLANO':'PADRAO', '\n'+modelo(load,reverso)+'\nFIM')
  tempo(load); continuidade(load); direcao(load); await reescrita(load)
  console.log('PASS tempo, continuidade, direção, reescrita e roteiro editado')
}

if(roda('puro')){
  chave(load); motor(load); await escritor(load)
  console.log('PASS chave, gestos, fala, gente, objetos, bico, ordem B/A/A/B e escritor realista')
}
if(roda('mutantes')){
  chave(load); motor(load); await escritor(load)
  tempo(load); continuidade(load); direcao(load); await reescrita(load)
  const mutantes=[
    [C,'/ 16.8','/ 14',tempo],[C,'* 0.35','* 0',tempo],[C,'? 0.9','? 0',tempo],
    [C,'Math.ceil(alvo[3])','3',tempo],[C,'alvo[3] > 5','false',tempo],
    [C,'!palavras.every(p => apoio.has(p) || nomes.has(p))','false',continuidade],
    [C,'one or two short sentences','four sentences',reescrita],
    [M,'movimento && ensaio &&','movimento &&',continuidade],[M,"campo === 'contraplano'",'true',continuidade],
    [M,'blinks and shifts weight naturally','freezes',direcao],[M,'Reverse over-the-shoulder','Close shot',direcao],
    [F,'No cut after shot four','Cut again',direcao],[F,'if (pose) poses','if (false) poses',direcao],
    [F,'alvo: alvo3112(textos[k])',"alvo: ''",direcao],[F,'ambiente, poses, reverso:',"ambiente: '', poses, reverso:",direcao],
    [F,'movimento ? tempos3112(textos)','false ? tempos3112(textos)',direcao],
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
    [F,'Same location throughout. Exactly','Same location throughout. Steady camera. Exactly',motor],
  ]
  for(const [file,de,para,teste] of mutantes) {
    let trocou=false
    const l=mundo((p,t)=>{if(p!==file)return t;trocou=t.includes(de);return t.replaceAll(de,()=>para)})
    await assert.rejects(async()=>teste(l),{code:'ERR_ASSERTION'},de)
    assert.ok(trocou,de)
  }
  console.log('PASS mutantes',mutantes.length)
}

if(['rotas','cliente','ensaio','horizontal','alias','ataques','quadro','editado','desligada'].some(roda)) {
  const base=fonteGit('2820862d6')
  const corrida=fonteGit('00db4c8bf')
  const site=fonteGit('45b196690')
  assert.ok(base && corrida && site)
  const desligar=fonte=>(p,t)=>{
    const s=fonte?fonte(p,t):t
    return [M,mod('falasMelhores3112')].includes(p)?s.replace("Modo = 'internal'","Modo = 'off'"):s
  }
  const off=desligar(), antesOff=desligar(site.fonte)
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
    const corre=(!fonte || fonte===corrida.fonte) && email===casa && (!extra.como_cliente || extra.falas_melhores_3112===true)
    if(corre) assert.deepEqual(pedidos.map(c=>c.model),['gpt-4o','gpt-6.1-sol','gpt-6-luna'])
    else assert.equal(pedidos.length,1)
    const move=!fonte && email===casa && (!extra.como_cliente || extra.conversa_com_movimento_3112===true) &&
      (extra.aspect??'9:16')==='9:16' && (extra.aspect_ratio??'9:16')==='9:16'
    for(const c of pedidos){
      assert.equal(c.messages[0].content.includes('"reaction" code'),move)
      for(const campo of ['place','stays']) assert.equal(c.response_format.json_schema.schema.required.includes(campo),move)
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
    const reverso=await filmar(casa,undefined,novo.script,{dry_run:true,...simula,...flag,camera_3112:'contraplano'})
    assert.match(reverso[1],/Over-the-shoulder/)
    assert.match(reverso[2],/Reverse over-the-shoulder/)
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
  if(roda('editado')){
    const {script}=await pedir(casa,undefined,flag)
    const editado=script.replace(falas[3],longo)
    assert.notEqual(editado,script)
    const r=await pedirFilme({email:casa,script:editado,idea:ideia,corpo:{...flag,script_mode:'verbatim',look:'animated3d',look_source:'create_film'}})
    assert.equal(r.status,422,JSON.stringify(r.json).slice(0,300))
    assert.equal(r.json.dialogueUnavailable,'long')
    assert.equal(r.json.charged,false)
    assert.equal(r.credito.length,0)
    assert.equal(r.envios.length,0)
    console.log('PASS fala longa antes de cobrar')
  }
  if(roda('desligada')){
    const b=await pedir(casa,antesOff,flag), a=await pedir(casa,off,flag)
    assert.equal(a.bytes,b.bytes)
    assert.equal(JSON.stringify(a.pedidos),JSON.stringify(b.pedidos))
    const camera={...flag,camera_3112:'contraplano'}
    const antes=await filmar(casa,antesOff,b.script,camera), depois=await filmar(casa,off,a.script,camera)
    assert.equal(JSON.stringify(depois),JSON.stringify(antes))
    console.log('PASS ambas desligadas byte a byte contra '+site.sha)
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
