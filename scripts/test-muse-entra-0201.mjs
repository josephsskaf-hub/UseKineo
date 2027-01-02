import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import vm from 'node:vm'
import { syncBuiltinESMExports } from 'node:module'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso, ENV_FALSO, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { B, filmar } from './test-support/filme-com-ficha-2712.mjs'
import { ideia, gato, ceia } from './test-support/ceia-0201.mjs'

// Libera os contextos da rota antes de simular o outro grupo de filmes.
if (process.argv.length===2)
  for(const args of [['--exclusoes'],['--revisao'],['--revisao','--publico']])
    execFileSync(process.execPath,[fileURLToPath(import.meta.url),...args],{stdio:'inherit',windowsHide:true})
const regra = 'lib/cinematic/museEntra0201.ts', rota = 'app/api/generate-video-cinematic/route.ts'
const load = createOfflineLoader()
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente = 'writer@example.org'
const id = '11111111-1111-4111-8111-111111111111'
const arquivos = new Map(), armazenamento = { env: ENV_FALSO, db: bancoFalso({}, null, {id}, arquivos) }
const events = ['jumps onto the dinner table','steals a ham','races between the chairs']
const historia = {...gato,l2:'We looked away for a moment and the whole ham was gone before we could eat.',
  coverage:events.map((_,i)=>({voice:[i+1],shot:[i+1]}))}
const escrever = salaHistoria({armazenamento, casa, ideia, ligado:{historia_3112:true}, velho:'',
  texto:JSON.stringify(historia),
  okIdeia:JSON.stringify({kind:'story',minor:false,events}), okHistoria:'{"minor":false}'})
const conferirHistoria = r => assert.deepEqual({...r.meta?.historia?.acontecimentos},{pedidos:3,narrados:3,mostrados:3})
const semEventos = await escrever({}, {user:{id,email:casa},leituraIdeia:'{"kind":"story","minor":false}'})
assert.throws(()=>conferirHistoria(semEventos),assert.AssertionError)
const obra = await escrever({}, {user:{id,email:casa}})
conferirHistoria(obra)
assert.equal(obra.prova.mapa_0201.motivo,'ok')
assert.equal(obra.prova.idade_0201.menor_saida,false)
const antigo = ['HOOK','MICRO REWARD 1','PAYOFF'].map((k,i)=> k+': [Pexels: '+gato['s'+(i+1)]+'] '+gato['l'+(i+1)]).join('\n\n')
function trocar(s,a,b) { assert.ok(s.includes(a),'mutação sem alvo '+a); return s.replace(a,b) }
const bloqueios = [
  ['falado',{pedido:{voice_mode:'characters'}},"b.voice_mode === 'characters'"],
  ['voz_propria',{pedido:{own_voiceover:true}},'b.own_voiceover === true'],
  ['voz_propria',{pedido:{use_cloned_voice:true}},'b.use_cloned_voice === true'],
  ['menor',{pedido:{language:'en'},textos:['A young boy blinked just once and ran.']},'p.textos.some(idade)'],
  ['menor',{pedido:{language:'es'},textos:['Tiene once años.']},'p.textos.some(idade)'],
  ['menor',{elenco:[{canonica:'a 12-year-old girl'}]},'pareceMenor2511(semMedidaDeEstilo2412(c))'],
  ['serie',{pedido:{series_parent_video_id:'episode'}},'b.series_parent_video_id'],
  ['serie',{serie:true},'p.serie'],
  ['completar',{completar:true},'p.completar'],
  ['infantil',{infantil:true},'p.infantil'],
  ['1080p',{hd:true},'p.hd'],
  ['duracao',{segundos:30},'p.segundos !== 15'],
  ['foto_cliente',{foto:true},'p.foto'],
  ['foto_cliente',{pedido:{characterId:'f'}},'b.characterId'],
  ['padrao',{motor:'gemini'},"p.motor !== 'muse2'"],
  ['escolha',{motor:'gemini',pedido:{motor_0201:'gemini',language:'en'}},'b.motor_0201'],
]
for(const [motivo,extra,alvo] of bloqueios) {
  const p={motor:'muse2',pedido:{},segundos:15,textos:[],elenco:[],...extra}
  const conferir = fn=>assert.equal(fn(regra).motivoSemMuse0201(p),motivo,'exclusão '+alvo)
  conferir(load)
  const mocks={'./referenciaUnica2411':load('lib/cinematic/referenciaUnica2411.ts')}
  assert.throws(()=>conferir(createOfflineLoader({mocks,source:(f,s)=>f===regra?trocar(s,alvo,'false'):s})),/exclusão/)
}
console.log('Exclusões e padrão com',bloqueios.length,'mutantes')
const mapa=load('lib/mapaDoCenario0201.ts').conferirMapa0201(ceia,[],[],true)
const ler=()=>mapa.aplicar('foto',[gato.s1,gato.s2,gato.s3]).relato
mapa.falhou('foto','timeout')
assert.equal(ler().causa,'prazo')
mapa.ler('foto','{"set_read":[{}]}')
assert.equal(ler().causa,'formato')
mapa.ler('foto',JSON.stringify({set_read:['dining table','platter','ham','chairs','cat','family'].map((identity,i)=>({
  itemIndex:String(i),visibleCount:i===3?'4':'1',identity,position:'center',relativeToItemIndex:-1,issue:'ok'}))}),true)
assert.equal(ler().motivo,'lida')

// A referência é o resultado simulado da seleção do Gemini. Foto, crítico,
// escritores, marcação, fila e reserva passam pela rota real.
const ancora = '\n      const e = kling4PorSecao({ prompts: kling4Prompts'
function simular(f,s) {
  if(f!==rota)return s
  return trocar(s,ancora,`
    if(body.simularRef) {
      const ficha = body.simularRef === 'ficha'
      const imageUrl = body.simularRef === 'chave' ? sceneStills[0] :
        'https://v3.fal.media/files/'+(ficha?'retrato':'anterior')+'.jpg'
      kling4Timing.referenciaUnica = {imageUrl,origem:ficha?'ficha':'imagem_chave',tipo:'animal',
        frase:'Keep the cat from @Image1.', nomes:['cat']}
    }
  `+ancora)
}
async function filme(n, {email=casa, source=simular, reprovar=false, corpo={}, livre=false, idade, prova=obra.prova, ideiaTeste=ideia}={}) {
  const novo=n>6, ref=n===12?'qwen':n<=3||n>=7&&n<=9?'chave':'ficha'
  const fotos=new Map(), videos=[], reservas=[], leitor=[]
  const r=await pedirFilme({arquivos,source,email,jobId:'22222222-2222-4222-8222-'+String(n).padStart(12,'0'),
    perfil:n%2?{}:{plan:'creator',has_paid:true,trial_status:null,video_credits:150},
    tabelas:{events:novo?[{name:'script_proof_2212',user_id:id,metadata:prova}]:[]},
    script:novo?obra.res.body.script:antigo,idea:ideiaTeste,segundosDaVoz:14,
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',
      look_source:'create_film',historia_3112:novo,...(!livre&&{simularRef:ref}),...corpo},
    bancoDoCredito:()=>({motor_filme_0201:args=>{reservas.push(args.p_acao);return {data:{code:'ok'}}}}),
    redeAntes:(url,op)=>{
      if(op.method==='POST' && /queue\.fal\.run\/(meta\/muse-video-2|google\/gemini)/.test(url))
        videos.push({motor:url.includes('meta/')?'Muse':'Gemini',bytes:op.body})
      if(!url.startsWith('https://queue.fal.run/')||!url.includes('/requests/')||url.endsWith('/status'))return
      if(!fotos.has(url)) fotos.set(url,'https://v3.fal.media/files/'+(url.includes('qwen-image')?'qwen':'flux')+fotos.size+'.png')
      return Response.json({images:[{url:fotos.get(url),width:720,height:1280}]})
    },
    iaAntes:(t,p)=>{
      if(p.response_format?.json_schema?.name==='idade_texto_0201')return idade?.('texto',t)??'{"minor":false}'
      if(t.includes('fal.media/files/')){
        const url=t.match(/https:\/\/v3.fal.media\/files\/[\w.-]+/)?.[0]
        leitor.push(url)
        if(t.includes('required boolean minor'))return idade?.(p.model,t)??JSON.stringify({medium:'photo',turned:'no',minor:false,...(reprovar&&{loose_limb:'extra paws'})})
        return JSON.stringify(reprovar?{verdict:'FAIL',issues:['anatomy'],reason:'extra paws',score:10}:{verdict:'PASS',issues:[],reason:'clear',score:95})
      }
      if(p.response_format?.json_schema?.name==='abertura_3112')return '{"main":"The small gray tabby cat","kind":"animal","gender":"unknown"}'
      if(t.includes('return its CAST'))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(t.includes('props master of a short film'))return '{"object":null}'
      if(t.includes('continuity supervisor'))return '{"scenes":[]}'
      if(t.includes('You are the casting director'))return '{"characters":[]}'
    }})
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,160))
  assert.equal(videos.length,1,'envio único '+n)
  const salvo=r.claim[0].metadata.response
  const entrada=JSON.parse(videos[0].bytes)
  const motivo=r.evento('motor_filme_0201').find(e=>e.etapa==='escolha')?.motivo
  return {n,ref,novo,r,salvo,entrada,reservas,leitor,motivo,...videos[0]}
}
const maiores=[0,0]
async function prova(n,source) {
  const {ref,novo,salvo,entrada,reservas,leitor,motivo,motor,r}=await filme(n,{source})
  assert.equal(motor,'Muse','motor '+n+' '+motivo)
  maiores[+novo]=Math.max(maiores[+novo],Array.from(entrada.prompt).length)
  assert.ok(maiores[+novo]<=3900)
  assert.equal(!!salvo.cena_do_roteirista?.entrou,novo,'escritor '+n)
  assert.equal(salvo.kling4_trial.engine_used,'muse2')
  assert.equal(salvo.kling4_trial.motor_2912?.rascunho_0101,undefined)
  assert.equal(salvo.kling4_trial.cost_usd,1.2)
  assert.equal(entrada.resolution,'720p')
  assert.ok(entrada.prompt && Array.from(entrada.prompt).length<=3900)
  assert.equal(entrada.image_urls,undefined)
  assert.equal(entrada.image_url,salvo.abertura_3112.url)
  assert.ok(leitor.includes(entrada.image_url),'abertura julgada')
  assert.match(entrada.image_url,/\/(qwen|flux)\d+\.png$/)
  if(ref!=='chave') {
    const reserva=salvo.kling4_trial.motor_0201.entrada
    assert.match(reserva.image_urls[0],ref==='ficha'?/retrato\.jpg$/:/anterior\.jpg$/)
  }
  if(n===12){
    assert.match(entrada.image_url,/\/qwen/)
    assert.equal(salvo.cena_do_roteirista.mapa_foto.motivo,'sem_leitura')
  }
  assert.equal(motivo,undefined)
  if(n%2)assert.deepEqual(reservas,['reservar'])
  return [n,novo?'novo':'antigo',n%2?'grátis':'pago',ref,motor,entrada.image_url.split('/').pop(),'PASS',r.json.espera2912?.ate_envio_ms].join(' | ')
}
if(process.argv.includes('--limite') || process.argv.length===2){
  const privado=load('lib/mapaPrivado0201.ts').reservarMapa0201(ceia,'a'.repeat(64))
  const original=load('lib/mapaDoCenario0201.ts')
  for(const padrao of ['gemini','muse2'])for(const antigo of [true,false]){
    const linhas=['The door opens.','The cat appears.','The cat takes the ham.'].map((t,i)=>
      '\n'+5*i+'-'+(i+1)*5+' s'+(antigo?' (shot '+(i+1)+', hard cut)':'')+': '+t+' Story beat (visual context only): "Keep line '+i+'."')
    const bruto='15-second '+(antigo?'film, 3 shots with hard cuts.':'film in ONE single continuous shot.')+'R'.repeat(4200)+linhas.join('')
    assert.equal(original.montarMapa0201(bruto,privado),bruto)
    const verificar=mut=>{
      const api=createOfflineLoader({source:(f,s)=>{
        if(f==='lib/cinematic/nomeMotor0201.ts')return trocar(s,"padrao: 'gemini'","padrao: '"+padrao+"'")
        if(mut&&f==='lib/cinematic/filaMotor0201.ts')return trocar(s,'if (mapaPrivado &&','if (false &&')
        return s
      }})('lib/cinematic/filaMotor0201.ts')
      const final=privado.expandir(api.textoMuse0201(bruto,privado.expandir,privado))
      for(const parte of original.trechosMapa0201(ceia))assert.ok(final.includes(parte),'mapa inteiro')
      for(const [i,l] of linhas.entries())assert.ok(final.includes(l.split(' Story')[0]) && final.includes('Keep line '+i+'.'))
      assert.ok(final.length<=3900)
      assert.equal(api.textoMuse0201(bruto+'x'.repeat(3900),privado.expandir,privado),null)
    }
    verificar(false)
    assert.throws(()=>verificar(true),/mapa inteiro/)
  }
  console.log('OK mapa acima de 4500, os dois formatos e mutantes')
  for(const padrao of ['gemini','muse2']){
    const x=await filme(1,{email:padrao==='gemini'?casa:cliente,livre:true,source:(f,s)=>{
      if(f==='lib/cinematic/nomeMotor0201.ts')return trocar(s,"padrao: 'gemini'","padrao: '"+padrao+"'")
      if(f===rota)return trocar(s,'entrada as EntradaGeminiSimples, !porta0212',
        "{...entrada, prompt:entrada.prompt + ' Last shot.'.repeat(400)}, !porta0212")
      return s
    }})
    assert.equal(x.motor,'Gemini')
    assert.equal(x.motivo,'tamanho')
    assert.deepEqual(x.reservas,[])
    assert.ok(!x.entrada.prompt.includes(' Last shot.'.repeat(400)))
  }
  if(process.argv.includes('--limite'))process.exit(0)
}
if(process.argv.includes('--idade') || process.argv.length===2){
  const fila='lib/cinematic/filaMotor0201.ts'
  const idade=api=>{
    const r=api(regra).iniciarIdade0201(Promise.resolve(null),'',null,'')
    const url='oficina'
    r.foto(url,'a',null)
    r.foto(url,'b',{figures:[{kind:'human',age:'old'}]})
    assert.equal(r.recusaFoto(url)?.motivo,'idade_foto_sem_resposta')
    r.foto(url,'a',{minor:false,figures:['cat','dog','toy_or_doll','monster','other'].map(kind=>({kind,age:'baby'}))})
    assert.equal(r.recusaFoto(url),null)
    r.foto(url,'b',{minor:true})
    r.foto(url,'b',{minor:false})
    assert.equal(r.recusaFoto(url)?.motivo,'idade_foto')
    assert.deepEqual([...r.recusaFoto(url).leitores],['b'])
    for(const age of ['baby','child','teen',17]){
      const outra=String(age)
      r.foto(outra,'a',{minor:false,who:[{kind:'human',age}]})
      assert.equal(r.recusaFoto(outra)?.motivo,'idade_foto')
    }
    r.foto('adulta','a',{minor:false,figures:[{kind:'human',age:18}]})
    assert.equal(r.recusaFoto('adulta'),null)
  }
  const lugar=api=>{
    const {textoMuse0201}=api(fila)
    const local='Dining room, chairs behind the table, warm ceiling light'
    const fim='. No speech.\n0-5 s: A cat sleeps.\n5-15 s: The cat walks away.'
    for(const prefixo of ['Keep the same setting and light throughout: ','Opening setting and light: ']){
      assert.equal(textoMuse0201(prefixo+local+', '+local.toLowerCase()+fim),prefixo+local+fim)
      const outra=prefixo+local+', '+local.replace('warm','cold')+fim
      assert.equal(textoMuse0201(outra),outra)
    }
  }
  idade(load)
  lugar(load)
  for(const [f,de,para,teste] of [
    [regra,'/^(human|person)$/i.test(String(x?.kind).trim())','true',idade],
    [regra,"todos.some(([,p]) => p === 'adulto')","todos.every(([,p]) => p === 'adulto')",idade],
    [regra,'if (vetos.length)','if (vetos.length > 1)',idade],
    [regra,"motivo: 'idade_foto_sem_resposta'","motivo: 'idade_foto'",idade],
    [fila,'Number.isInteger(meio) &&','false &&',lugar],
    [fila,'inicio.toLowerCase() === partes.slice(meio).join(\', \').toLowerCase()','true',lugar],
  ]){
    const mut=createOfflineLoader({source:(p,s)=>p===f?trocar(s,de,para):s})
    assert.throws(()=>teste(mut),err=>err instanceof assert.AssertionError && !err.message.includes('mutação sem alvo'),de)
  }
  const erro=await filme(9,{idade:l=>l==='texto'?undefined:'Result '+JSON.stringify({minor:false,medium:'photo',turned:'no',
    set_read:[[0,1,'dining table','invented location',-1,'ok']]})+' End'})
  const relato=erro.salvo.cena_do_roteirista.mapa_foto
  assert.equal(relato.causa,'formato')
  assert.equal(relato.parte,'position')
  assert.equal(relato.linha,1)
  assert.doesNotMatch(JSON.stringify(relato),/invented|dining/)
  console.log('OK oficina, menor, ausência, lugar único, diagnóstico e seis mutantes')
  if(process.argv.includes('--idade'))process.exit(0)
}
if(process.argv.includes('--revisao')){
  const fila='lib/cinematic/filaMotor0201.ts'
  for(const padrao of [process.argv.includes('--publico')?'muse2':'gemini']){
    const email=padrao==='gemini'?casa:cliente
    const fonte=(mut=[])=>(f,s)=>{
      if(f==='lib/cinematic/nomeMotor0201.ts')s=trocar(s,"padrao: 'gemini'","padrao: '"+padrao+"'")
      return f===mut[0]?trocar(s,mut[1],mut[2]):s
    }
    const pedir=(n,op={},mut)=>filme(n,{email,source:fonte(mut),livre:true,...op})
    const adulto=JSON.stringify({medium:'photo',turned:'no',minor:false})
    const mia={ideiaTeste:'Mia celebrates her eighth birthday',idade:(l,t)=>l==='texto'&&t.includes('eighth birthday')?'{"minor":true}':undefined}
    const testar=async(n,op,motivo,mut,leitores)=>{
      const x=await pedir(n,op,mut)
      assert.equal(x.motor,'Gemini','entrada proibida '+motivo)
      assert.equal(x.motivo,motivo)
      assert.deepEqual(x.reservas,[])
      if(leitores){
        const evento=x.r.evento('motor_filme_0201').find(e=>e.etapa==='escolha')
        assert.deepEqual([...evento.leitores],leitores)
        assert.doesNotMatch(JSON.stringify(evento),/old mechanic|gray cat|figures|child|human/i)
      }
    }
    await testar(1,mia,'idade_texto')
    await assert.rejects(()=>testar(1,mia,'idade_texto',[regra,"?.minor === false","?.minor !== false"]),/entrada proibida/)
    await testar(1,{idade:l=>l==='texto'?'{}':undefined},'idade_texto')
    for(const campo of ['menor_ideia','menor_saida']){
      const prova={...obra.prova,idade_0201:{...obra.prova.idade_0201,[campo]:true}}
      await testar(9,{prova},'idade_texto')
      delete prova.idade_0201[campo]
      await testar(9,{prova},'idade_texto')
    }
    const leitores=['google/gemini-3.5-flash-lite','openai/gpt-6-luna']
    const oficina={ideiaTeste:'An old mechanic in blue overalls opens the hood of a red car. A gray cat is sleeping on the engine.'}
    for(const leitor of leitores){
      for(const extra of [{minor:true},{figures:[{kind:'human',age:'child'}]}]){
        const op={idade:l=>l===leitor?JSON.stringify({...JSON.parse(adulto),...extra}):undefined}
        await testar(1,op,'idade_foto',undefined,[leitor])
        if(extra.figures)await assert.rejects(()=>testar(1,op,'idade_foto',[regra,'[resposta, ...figuras].some','[resposta].some']),/entrada proibida/)
      }
      const x=await pedir(1,{...oficina,idade:l=>l==='texto'?undefined:'Result: '+JSON.stringify({
        medium:'real_photo',turned:'no',...(l===leitor && {minor:false}),
        figures:[{kind:'human',age:'old'},{kind:'cat',age:'child'}]})+' End.'})
      assert.equal(x.motor,'Muse','uma resposta válida '+leitor)
    }
    await testar(1,{...oficina,idade:l=>l==='texto'?undefined:'{"medium":"real_photo","turned":"no"}'},'idade_foto_sem_resposta',undefined,leitores)
    for(const n of [1,9]){
      const x=await pedir(n)
      assert.equal(x.motor,'Muse')
      assert.ok(!x.r.envios.some(e=>/Character reference sheet|Studio photograph of one real living/.test(e)))
      console.log('Pedido',padrao,n===1?'antigo':'novo',Array.from(x.entrada.prompt).length)
    }
    const extra='end of the last shot'
    const api=(mut=[])=>createOfflineLoader({env:ENV_FALSO,globals:{AbortSignal},source:fonte(mut)})(fila)
    const cabeca='15-second film in ONE single continuous shot. '
    const final='\n0-4 s: The door opens. Story beat (visual context only): "Someone arrives."\n4-9 s: The cat enters.\n9-15 s: '+extra
    const mapa='THE SET: '+ 'm'.repeat(700)+' Total: one cat.'
    const expandir=t=>t.replace('{{set:0}}',mapa)
    const pedido=cabeca+'R'.repeat(4204-cabeca.length-mapa.length-final.length)+'{{set:0}}'+final
    assert.equal(expandir(pedido).length,4204)
    const medir=m=>{
      const inteiro=expandir(m.textoMuse0201(pedido,expandir))
      assert.ok(inteiro.length<=3900 && inteiro.includes(mapa) && inteiro.endsWith(final),'mapa e desfecho')
      assert.equal(m.textoMuse0201(pedido+'x'.repeat(3900),expandir),null)
      console.log('Mapa expandido',padrao,4204,inteiro.length)
    }
    medir(api())
    assert.throws(()=>medir(api([fila,'<= 3900','<= 4500'])),/mapa e desfecho/)
    console.log('OK idade dos dois textos, dois leitores e tamanho',padrao)
  }
  process.exit(0)
}
if (process.argv.includes('--exclusoes')) {
  // Simula os sinais apurados pela rota, sem precisar de uma conta infantil,
  // uma foto particular ou um episódio já gravado.
  const sinais=(f,s)=>f===rota?trocar(s,'prompt], elenco: elencoDoAjuste,','prompt], elenco: elencoDoAjuste, ...body.sinais,'):s
  const vistos=new Set()
  for(const [motivo,extra] of bloqueios) {
    if(vistos.has(motivo)||motivo==='padrao')continue
    vistos.add(motivo)
    const x=await filme(1,{source:sinais,livre:true,corpo:{sinais:extra}})
    assert.equal(x.motor,'Gemini',motivo)
    assert.equal(x.motivo,motivo)
    console.log(motivo,x.motor)
  }
  const ruim=await filme(1,{reprovar:true,livre:true})
  assert.equal(ruim.motor,'Gemini')
  assert.equal(ruim.motivo,'reprovada')
  const parecer=ruim.r.evento('cinematic_still_critic').find(e=>e.cena===1&&e.path_kind==='classico')
  assert.deepEqual(Array.from(parecer.tentativas,t=>t.veredito),['FAIL','FAIL'])
  console.log('Duas reprovações',ruim.motor)
  process.exit(0)
}
if (!process.argv.includes('--cliente') && !process.argv.includes('--ficha')) {
  for(let n=1;n<=12;n++)console.log(await prova(n))
  console.log('Máximos nos 12 pedidos (antigo, novo)',maiores)
  for(const [a,b,n] of [
    ['if (!muse && (!tentativa0101','if ((!tentativa0101',4],
    ['muse ? abertura : null','null',12],
    ['&& stillFoiAprovado(r, foto)','&& false',1],
  ]){
    const fonte=(f,s)=>simular(f,f===rota?trocar(s,a,b):s)
    await assert.rejects(()=>prova(n,fonte),/motor /)
  }
}
const base=fonteGit('cbbf0aebf')
assert.ok(base)
const real=Date, instante=real.now(), uuid=crypto.randomUUID, executar=vm.runInNewContext
async function fixar(fn) {
  let i=0
  globalThis.Date=class extends real{constructor(...a){super(...(a.length?a:[instante]))}static now(){return instante}}
  crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++i).padStart(12,'0')
  syncBuiltinESMExports()
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,Date,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
  try {return await fn()} finally {
    globalThis.Date=real;crypto.randomUUID=uuid;syncBuiltinESMExports();vm.runInNewContext=executar
  }
}
if (!process.argv.includes('--ficha')) for(const n of [1,12]){
  const comparar=async source=>{
    const x=await fixar(()=>filme(n,{email:cliente,source,livre:true}))
    assert.equal(x.motor,'Gemini')
    if(!source)assert.equal(x.motivo,'padrao')
    return [x.bytes,x.r.pedidos.filter(p=>p.url.includes('fal.run/')).map(p=>[p.url,p.corpo]),x.r.credito,x.r.saldo,x.reservas,x.r.evento('custo_fotos_3112'),x.r.json]
  }
  const antes=await comparar(base.fonte), depois=await comparar()
  for(let i=0;i<antes.length;i++){
    const a=JSON.stringify(antes[i]), b=JSON.stringify(depois[i])
    if(a===b)continue
    let j=0
    while(a[j]===b[j])j++
    assert.fail('cliente '+n+' campo '+i+' byte '+j+' '+a.slice(j-35,j+70)+' / '+b.slice(j-35,j+70))
  }
}
// Fluxo completo com a ficha real do seletor. Só os serviços externos são simulados.
if (!process.argv.includes('--cliente')) {
  const cao={ideia:'A dog looking for a rose',elenco:{protagonist:null,supporting:[]},
    falas:['The brown dog picks up a rose from the basket every morning.','Then the dog takes it to the door and waits for the bell.','The bell rings and the dog puts the rose on the step.'],
    visuais:['The brown dog picks up a rose from the basket','The same dog carries a red rose to the door','The dog sits next to the empty basket'].map(t=>t+', a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs')}
  const ficha=async (source,rejeitar=false,email=casa)=>filmar(cao,{email,source,corpo:{duration:15,look:'photoreal',look_source:'create_film',dialogue_or_ask:false,dialogue_idea:null},
    le:()=>({who:B('dog'),medium:'photo'}),olha:alvo=>({medium:'photo',figures:[B('dog')],
      ...(rejeitar && alvo?.startsWith('base-') && {verdict:'FAIL',issues:['anatomy'],score:10,anatomy_defect:true})}),
    diz:(t,p)=>{
      if(p.response_format?.json_schema?.name==='idade_texto_0201')return '{"minor":false}'
      if(t.includes('required boolean minor'))return JSON.stringify({medium:'photo',turned:'no',minor:false,...(rejeitar&&{loose_limb:'extra paws'})})
      if(p.response_format?.json_schema?.name==='abertura_3112')return '{"main":"The brown dog","kind":"animal","gender":"unknown"}'
      if(t.includes('You describe one character reference image'))return JSON.stringify({characters:1,who:B('dog'),medium:'photo_or_realistic_render',
        traits:[{trait:'brown',category:'color',visible:'yes',appearance:'yes'},{trait:'white patch',category:'feature',visible:'yes',appearance:'yes'}]})
    }})
  const anteriorFolha=fonteGit('2fae9d634')
  const antes=await ficha(anteriorFolha.fonte), agora=await ficha((f,s)=>s)
  console.log('Fotos',antes.pedidos.map(p=>p.nome),agora.pedidos.map(p=>p.nome),antes.video[0]?.imagens)
  assert.equal(antes.de('folha').length,1)
  assert.equal(agora.de('folha').length,0)
  assert.equal(agora.de('base').length,1)
  assert.ok(antes.r.pedidos.some(p=>p.url.includes('meta/muse-video-2')))
  const post=agora.r.pedidos.find(p=>p.url.includes('meta/muse-video-2'))
  assert.ok(post,'Muse com ficha sem intervenção na seleção')
  assert.match(post.corpo.image_url,/\/base-/)
  console.log('Ficha antes/depois, ms locais',antes.r.json.espera2912?.ate_envio_ms,agora.r.json.espera2912?.ate_envio_ms)
  const antesRuim=await ficha(anteriorFolha.fonte,true)
  for(const padrao of ['gemini','muse2']){
    const email=padrao==='gemini'?casa:cliente
    const fonte=mut=>(f,s)=>{
      if(f==='lib/cinematic/nomeMotor0201.ts')return trocar(s,"padrao: 'gemini'","padrao: '"+padrao+"'")
      if(mut && f===rota)return trocar(s,"if ((typeof aberturaMuse0201 !== 'undefined' && aberturaMuse0201) ||","if (false ||")
      return s
    }
    const conferir=async mut=>{
      const x=await ficha(fonte(mut),false,email)
      assert.ok(x.r.pedidos.some(p=>p.url.includes('meta/muse-video-2')),'Muse '+padrao)
      assert.equal(x.de('folha').length,0,'folha desnecessária')
    }
    await conferir(false)
    await assert.rejects(()=>conferir(true),/folha desnecessária/)
    const y=await ficha(fonte(false),true,email)
    console.log('Reprovada',padrao,y.pedidos.map(p=>p.nome),antesRuim.r.json.espera2912?.ate_envio_ms,y.r.json.espera2912?.ate_envio_ms)
    assert.equal(y.de('folha').length,1)
    assert.ok(y.r.pedidos.some(p=>p.url.includes('google/gemini-omni')))
  }
}
console.log('PASS Muse, crítico, cliente, teto e mutantes')
