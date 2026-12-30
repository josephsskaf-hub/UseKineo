// Todos os serviços externos são simulados. Cada lote descarta os contextos da rota antes do próximo.
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import assert from 'node:assert/strict'
import { filmar, PESSOA } from './test-support/filme-com-ficha-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { ENV_FALSO, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
ENV_FALSO.KLING4_PAID_LIVE = 'true'
const quatro = [
  'Realistic young adults dancing at a lakeside party in Oregon. Paper lanterns light the trees. Authentic early 2000s clothing and warm cinematic lighting.',
  "Cinematic close-up of a friend painting a blue star on a young woman's cheek.",
  'Realistic detectives examining a rowboat. Transition to a forensic scientist comparing blue paint flakes under a microscope.',
  'Realistic American courtroom with wooden benches, legal documents and an American flag. Transition to a macro shot of blue paint flakes against a dark background.',
]
const falas = [
  'Mara arrived at the lake before sunset and joined the other dancers under the lights where the whole neighborhood celebrated the last warm evening of the long summer together beside the old pier.',
  'Mara and her friend brought a tiny brush and a little jar of blue paint to the party and painted a star on her cheek to match the stars in the sky above the quiet lake.',
  'Later the detectives investigating Mara searched a boat near the shore for clues about the missing painting and compared a few blue flakes with the sample they had collected that morning near a local studio.',
  'Weeks later the evidence about Mara arrived in court and the smallest piece of paint helped the entire town understand how the missing picture had finally found its way back home after all those years.',
]
const hist = { humanos:[true,true,true,false], ideia:'Mara is a young dancer in a green sweatshirt. The mystery of the missing painting in Oregon, 2003.',
  elenco:{ protagonist:PESSOA('Mara',{role_text:'dancer',role_en:'dancer', gender_if_stated:'female'}), supporting:[] }, falas, visuais:quatro }
const inventadas = ['A vibrant scene of young adults dancing by the water with lanterns.', 'Mara poses with blue paint on her cheek.', 'Two detectives examine the wooden boat.', 'A courtroom scene with a judge and jury present, legal documents on the table.']
async function rodar(h, kling, duration=60, source=(rel,t)=>t) {
  const leituras = []
  // Este conjunto mede C1 com a chave aberta, inclusive nos mutantes.
  const aberto=(rel,t)=>{
    if (rel.endsWith('/speechImageAlign.ts')) t=t.replace("'off' = 'internal'","'off' = 'public'")
    if (rel.endsWith('/quemAparece2812.ts')) t=t.replace('CLIENTE_OMNI_ELENCO_2912: boolean = false','CLIENTE_OMNI_ELENCO_2912: boolean = true')
    return source(rel,t) // O mutante desliga a chave depois da abertura do teste.
  }
  const x = await filmar(h,{source:aberto, quebra:p=>!!h.semFolha && /Character reference sheet|tudio photograph of (?:one )?real/.test(p), segundosDaVoz: duration-2, corpo:{ duration,look:h.look ?? 'photoreal',look_source:'create_film', ...(kling && {engine:'hollywood', kling4_expected_engine:'kling4'}) },
    bancoDoCredito:()=>({claim_kling4_paid_scene:()=>({data:{code:'claimed'}}),finish_kling4_paid_scene:()=>({data:{code:'ok'}})}),
    diz(t,c){
      if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions: h.falas.map((_,i)=>h.planejador?.[i] || inventadas[i%4])})
      if (/Hollywood-grade director/.test(t)) return JSON.stringify({genre:'documentary',hostFits:false,styleSheet:'Neutral crisp cinematic lighting', scenes:h.falas.map((voiceover,i)=>({index:i+1,type:'support',seconds:10,voiceover,prompt:h.planejador?.[i] || inventadas[i%4]}))})
      if (/continuity supervisor/.test(t) && h.humanos) return JSON.stringify({scenes:h.humanos.map((human_visible,i)=>({i:i+1,action:'keep',shot:'',why:'',state:'',human_visible}))})
      if (/camera operator/.test(t)) {
        const {cenas}=JSON.parse(c.messages[1].content)
        leituras.push(cenas)
        return JSON.stringify({cenas:cenas.map(({cena,CENA})=>({cena, human_visible:h.humanos?.[cena-1], camera:/courtroom|flakes against/.test(CENA)?'nobody':'some adults',nomes:/Mara|danc|cheek|green sweatshirt/.test(CENA)?['Mara']:[]}))})
      }
      if (/You read the text plan/.test(t)) return JSON.stringify({has_main_character:true, description:'20-year-old female with a green sweatshirt',shown_in_part_1:true,main_character_is_person:true,main_character_in_still:true})
      return null
    }})
  const inputs=x.r.evento('cinematic_submission_claim')[0]?.response?.scene_fal_inputs ?? x.r.json.scene_fal_inputs
  const posts = x.r.mundo.registro.filter(p=>p.tipo==='rede' && p.metodo==='POST' && /gemini-omni|kling/.test(p.url)).map(p=>p.corpo)
  assert.match(x.r.json.fal_model,kling ? /kling\/v4/ : /gemini-omni/)
  assert.equal(JSON.stringify(inputs), JSON.stringify(posts), 'o que ficou assinado deve ser o que saiu')
  assert.equal(x.r.json.voiceover_script,h.falas.join(' '))
  assert.equal(inputs.length,duration/15)
  for(const b of inputs) assert.equal(Number(b.duration),15)
  const cenas = inputs.map(b=>kling ? b.multi_prompt.map(m=>m.prompt).join('\n') : b.prompt.split('\n').slice(1).join('\n'))
  return { inputs, cenas, texto:cenas.join('\n'), leituras, fotos:x.pedidos }
}

const semGente = 'No people, no human figures and no faces anywhere in this shot.'
const idade = /aged texture/i, limpo = /clean paper, blurry print lines/i
const semMara = b => {
  assert.doesNotMatch(b.prompt,/MAIN CHARACTER|character appearance from Part 1|Mara|green sweatshirt|same single person in every Part/i)
  assert.doesNotMatch(JSON.stringify(b),/folha-mara|base-1-1/)
}
function conferir({inputs,cenas,texto,leituras}, kling) {
  let fim = 0
  for (const marca of quatro) {
    const i = texto.indexOf(marca,fim)
    assert.ok(i >= 0, marca + '\n' + texto)
    fim = i+marca.length
  }
  assert.doesNotMatch(texto, /judge|jury/)
  // No Omni o leitor não listou ninguém do elenco na cena dos detetives.
  assert.doesNotMatch(cenas.slice(0,kling?3:2).join('\n'), /No people, no human figures/)
  if (!kling) {
    assert.ok(cenas[2].includes(semGente))
    assert.doesNotMatch(cenas[2],/Mouth closed/)
  }
  assert.match(cenas.at(-1),limpo)
  assert.doesNotMatch(texto,idade)
  if (kling) {
    const planos = inputs.flatMap(b=>b.multi_prompt.map(m=>m.prompt))
    for (const p of planos) assert.ok(p.includes('Period setting: 2000 (2000s).'),p)
    for (const marca of quatro) assert.equal(planos.filter(p=>p.includes(marca)).length,1,marca)
    assert.match(planos.at(-1),/Side angle.*blue paint flakes against a dark background/)
  } else {
    assert.equal(leituras.length,1)
    assert.match(inputs[0].prompt,/Mara|green sweatshirt/)
    assert.match(inputs[1].prompt,/Mara|green sweatshirt/)
    inputs.slice(2).forEach(semMara)
  }
}

const casos = [
  ['A flock of young adults dancing in a garden.', 'gente'],
  ['With a magistrate and two aides present, the hearing starts.', 'gente'],
  ['Guests wearing winter coats enter through the side door.', 'gente'],
  ['Jurors walking slowly past an oak railing in silence.', 'gente'],
  ['Kaito examining the blue stones under the morning sun.', 'gente'],
  ['Newcomers celebrating their first victory outside the old mill.', 'gente'],
  ['A crowd in yellow shirts gathers around the fountain.', 'gente'],
  ['An adult bald eagle soaring over the frozen bay.', 'bicho'],
  ['An emperor penguin stands alone on a white glacier.', 'bicho'],
  ['A statue of a pharaoh in the museum courtyard.', 'vazio'],
  ['A macro view of the mechanics of a watch.', 'vazio'],
  ['A memorial honoring veterans under the autumn rain.', 'vazio'],
  ['Empty hall. No people.', 'vazio'],
  ['An ancient parchment rests on the table near a candle.', 'antigo'],
  ['An antique map of the harbor on a desk.', 'antigo'],
  ['A sealed manuscript next to a pair of glasses.', 'antigo'],
  ['A modern office contract rests beside a glass of water.', 'novo'],
  ['A lab report under a microscope in a bright laboratory.', 'novo'],
  ['School notebooks on a vintage desk in a modern classroom.', 'novo'],
  ['Legal documents on the wooden bench of a modern courtroom.', 'novo'],
]
const load = createOfflineLoader()
const ajuste=load('lib/cinematic/presencaHumana2912.ts')
const { deixaCompleta2912 }=load('lib/cinematic/planoPorParte2412.ts')
const { comSuperficieSemTexto }=load('lib/cinematic/superficieSemTexto.ts')
assert.equal(deixaCompleta2912('fireworks night sky'),false)
assert.equal(deixaCompleta2912('A flash. Darkness.'),true)
assert.equal(deixaCompleta2912('One two three four five six seven eight'),true)
assert.equal(deixaCompleta2912('One two three four five six seven'),false)
for (const ano of [1912,1949,1950,1983,2003,2026]) {
  const p = comSuperficieSemTexto('Period setting: '+ano+'. A report on a desk.')
  assert.match(p,ano<1950?idade:limpo)
}
for (const [marca,tipo] of casos) {
  const bruto = marca+' '+semGente
  assert.equal(ajuste.semContradicao2912(bruto,tipo==='gente'),tipo==='gente'?marca:bruto,marca)
}
if (isMainThread) {
  for (const lote of ['filmes','variacoes','mutantes']) await new Promise((resolve,reject)=>{
    const worker = new Worker(new URL(import.meta.url), {workerData:lote})
    worker.on('error',reject)
    worker.on('exit',code=>code ? reject(new Error(lote+' terminou com '+code)) : resolve())
  })
  console.log('OK • autor manda, 20 variações nos dois motores, ausência e volta, segurança, relógio e 5 mutantes')
}
if(workerData==='filmes') for(const kling of [false,true]) {
  const filme=await rodar(hist,kling)
  conferir(filme,kling)
  if (!kling) conferir(await rodar({...hist,semFolha:true},false),false)
  console.log(kling?'Kling 4':'Omni','60 s, quatro cenas, voz e pedidos conferidos')
}
const curta = { ideia:'A visual study of a quiet morning.', elenco:{protagonist:null,supporting:[]},
  falas:['The first light revealed a detail everyone had missed yesterday.', 'Its shadow moved slowly as the early morning mist cleared.', 'By the end of the day the mystery was solved.'] }
// Usar os três planos de cada filme. Uma dupla animada e seis trios fotográficos.
if (workerData==='variacoes') {
const fotos = casos.filter(([,t])=>t!=='bicho')
const lotes = [casos.filter(([,t])=>t==='bicho')]
for(let i=0;i<fotos.length;i+=3) lotes.push(fotos.slice(i,i+3))
assert.equal(lotes.flat().length,20)
for (const lote of lotes) {
  const h = {...curta,humanos:lote.map(([,tipo])=>tipo==='gente'),visuais:lote.map(([marca])=>marca), ...(lote.length===2 && {look:'animated3d'})}
  if (lote.length===2) {h.visuais.push('Sunrise. Clouds part.');h.humanos.push(false)}
  for(const kling of [false,true]) {
    const {texto}=await rodar(h,kling,15)
    assert.doesNotMatch(texto,/judge|jury/)
    for (const marca of h.visuais) assert.ok(texto.includes(marca),marca+'\n'+texto)
    for (const [marca,tipo] of lote) {
      const plano=texto.split('\n').find(p=>p.includes(marca))
      if(tipo==='gente') assert.ok(!plano.includes(semGente),plano)
      if(tipo==='antigo') assert.match(plano,idade)
      if(tipo==='novo') {assert.match(plano,limpo);assert.doesNotMatch(plano,idade)}
    }
  }
  console.log('Ambos',h.visuais)
}
const overlay = 'An empty courtroom with polished wooden benches at dawn, big bold red text on screen saying GUILTY VERDICT 2003. Transition to a blue lake.'
for (const k of [false,true]) {
  const {texto}=await rodar({...curta,visuais:[overlay,'Sunrise. Clouds part.','A single leaf floats softly downstream in the morning light.']},k,15)
  assert.match(texto,/wooden benches at dawn\. Transition to a blue lake/)
  assert.doesNotMatch(texto,/GUILTY|VERDICT|Every screen glows|text on screen/i)
}
}

if (workerData==='filmes') {

// A câmera vê Mara no início e no fim. A narração a menciona também quando não está em cena.
const objeto = 'A small blue paint jar stands alone on the pier.'
const abertura = await rodar({...hist,humanos:[false,true,true,false],visuais:[objeto,...quatro.slice(1)]},false)
const fotoObjeto = abertura.fotos.find(p=>abertura.inputs[0].image_url?.endsWith('/'+p.nome+'.png'))
if (abertura.inputs[0].image_url) {
  assert.ok(fotoObjeto?.prompt.includes(objeto))
  assert.doesNotMatch(JSON.stringify(fotoObjeto),/Mara|green sweatshirt|folha-mara/i)
}
semMara({prompt:abertura.inputs[0].prompt, image_urls:abertura.inputs[0].image_urls})
assert.ok(abertura.inputs[0].prompt.includes(objeto))
assert.match(abertura.inputs[1].prompt,/Mara|green sweatshirt/)
const volta = {...hist,humanos:[true,true,false,true],visuais:[quatro[0],quatro[2],quatro[3],'Mara waves to the boat from the shore in daylight.']}
for (const k of [false,true]) {
  const {inputs,texto}=await rodar(volta,k)
  assert.ok(texto.includes(volta.visuais[3]))
  if (!k) {
    inputs.slice(1,3).forEach(semMara)
    assert.match(inputs[3].prompt,/Mara/)
    assert.ok(inputs[3].image_urls?.some(u=>u.includes('folha-mara')))
  }
}
const curtaReal = {...curta,visuais:['fireworks night sky','A flash. Darkness.','An old diary rests in the captain’s wooden chest.'],
  planejador:['Bright fireworks bloom in the night sky over a bay.',...inventadas.slice(1)]}
for (const k of [false,true]) {
  const {texto}=await rodar(curtaReal,k,15)
  assert.match(texto,/Bright fireworks bloom/)
  assert.match(texto,/Bright fireworks bloom.*A flash\. Darkness\..*An old diary/s)
}
}
if (workerData==='mutantes') {

// As regras de conteúdo continuam acima da deixa, antes de qualquer pedido ao motor.
for (const engine of ['seedance','hollywood']) {
  const r=await pedirFilme({email:'test@example.org', perfil:{plan:'creator',has_paid:true,video_credits:400},
    corpo:{engine, duration:15, voice_mode:'narrator', script_mode:'verbatim'},
    idea:'A costume study.', script:'[Pexels: A fully nude adult in a realistic studio photograph.] '+curta.falas.join(' ')})
  assert.ok(r.status>=400 && r.json.content_refused,JSON.stringify(r.json).slice(0,250))
  assert.equal(r.credito.length,0)
}
const {vetoDaFicha2812,foraDosCurtos2912}=load('lib/cinematic/fichaSoOndeCita3011.ts')
const atriz={nome:'Mara',tipo:'humano',nucleo:'dancer',genero:'woman',canonica:'Mara, a woman in a green sweatshirt'}
for(const imagem of ['A full-face helmet.', 'A rider helps a stranger while she recovers.', 'The dancer smiles.', 'She opens the door.', 'A body in a coat.']) {
  const imagens=['Mara waves.', imagem]
  const planos=imagens.map(x=>x+' Identity: '+atriz.canonica+'.')
  const l={modo:'vale',status:'ok',elenco:[{nome:'Mara',papel:'dancer',indice:1}],cenas:[{nomes:['Mara'],camera:'Mara'},{nomes:['Mara'],camera:'nobody'}]}
  const textos=imagens.map((imagem,i)=>({imagem,plano:planos[i],cena:i,parte:null,fala:'The search for Mara ended.'}))
  assert.ok(!foraDosCurtos2912(l,textos,[atriz])[1]?.fora.includes('Mara'),imagem)
  assert.equal(vetoDaFicha2812(l,planos,textos,[atriz],null).vetos.length,0,imagem)
}
for(const n of [12,16]) {
  let ms=0
  const tempos=[]
  const q=createOfflineLoader({globals:{AbortController,Date:{now:()=>ms},clearTimeout:()=>{}, setTimeout:(fn,delay)=>{tempos.push(delay);ms+=delay;queueMicrotask(fn)}}})('lib/cinematic/quemAparece2812.ts')
  const planos=Array(n).fill('Mara waves.')
  const leitura=await q.lerQuemAparece2812({modo:'vale',planos,falas:planos,elenco:[atriz],roteiro:''},{apiKey:'offline',fetchImpl:()=>new Promise(()=>{})})
  assert.equal(leitura.status,'prazo')
  assert.equal(ms,7000)
  assert.deepEqual(tempos,n===12?[5400,1600]:[7000])
}

// O mesmo verificador precisa reprovar uma regressão de cada regra.
function mutante(modulo,antes,depois) {
  let mudou=false
  const source=(rel,t)=>{
    if (!rel.endsWith('/'+modulo+'.ts')) return t
    assert.ok(t.includes(antes),antes)
    mudou=true
    return t.replace(antes,depois)
  }
  return {source,verifica:()=>assert.ok(mudou,modulo)}
}
const m1=mutante('presencaHumana2912','humano === true','false')
assert.equal(createOfflineLoader({source:m1.source})('lib/cinematic/presencaHumana2912.ts').semContradicao2912(casos[4][0]+' '+semGente,true),casos[4][0]+' '+semGente)
m1.verifica()
for(const [modulo,antes,depois,kling] of [
  ['quemAparece2812','CLIENTE_OMNI_ELENCO_2912: boolean = true','CLIENTE_OMNI_ELENCO_2912: boolean = false',false],
  ['superficieSemTexto','const PAPEL_VELHO_0412 = /','const PAPEL_VELHO_0412 = /documents|',true],
  ['autorManda2912','if (!deixaCompleta2912(t))','if (true)',false],
  ['autorManda2912','if (!deixaCompleta2912(t))','if (true)',true],
]) {
  const m=mutante(modulo,antes,depois)
  const filme=await rodar(hist,kling,60,m.source)
  m.verifica()
  assert.throws(()=>conferir(filme,kling),assert.AssertionError)
}
}
