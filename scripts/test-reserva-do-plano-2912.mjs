// A montagem real com serviços falsos. Cada filme curto grátis também fornece o Kling de reserva.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar } from './test-support/filme-com-ficha-2712.mjs'
import { ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
ENV_FALSO.KLING4_PAID_LIVE = 'true'
const autor='lib/cinematic/autorManda2912.ts', seguranca='lib/safety/nudityPolicy.ts'
const rota='app/api/generate-video-cinematic/route.ts', reserva='lib/safety/reservaDoPlano2912.ts'
const load=createOfflineLoader()
const {ROUPA_CLAUSULA}=load(seguranca)
const {ROMANCE_ADULT_SUFFIX,decidirRomanceAdulto}=load('lib/cinematic/romanceGuard.ts')
const {FRASE_CLOSE_SEM_MARCA_0112}=load('lib/cinematic/closeSemMarca0112.ts')
const romance={...decidirRomanceAdulto('A romantic first date.'),semCrianca:true}
const ncp=s=>Array.from(s).length
const preencher=(s,n)=>(s+' Soft light fills the room, '+'warm light, '.repeat(n)).slice(0,n-1)+'.'
const acoes=['A marble statue of Venus stands on a pedestal inside the gallery.',
  'An adult couple hold hands and walk towards the garden gate.',
  'A close-up of a wristwatch resting on a velvet cushion.']
const falas=['A romantic first date begins inside the old city gallery.',
  'The couple walks through the garden in the warm sunlight.',
  'Time seems to stand still on this beautiful summer evening.']
const troca=(arq,de,para)=>(rel,s)=>{
  if(rel!==arq)return s
  assert.equal(s.split(de).length,2,de)
  return s.replace(de,()=>para)
}
function conferir(planos,nome) {
  for(const [i,termo] of ['statue','couple','wristwatch'].entries()){
    const p=planos.find(p=>p.toLowerCase().includes(termo))
    assert.ok(p,nome+' '+termo+' '+JSON.stringify(planos).slice(0,1700))
    if(i===0)assert.ok(p.includes(ROUPA_CLAUSULA),nome+' '+p)
    if(i===1)assert.ok(p.includes('no children, no teenagers'),nome+' '+p)
    if(i===2)assert.ok(p.includes(FRASE_CLOSE_SEM_MARCA_0112),nome+' '+p)
  }
}
async function filme(n,via,source=(_,s)=>s){
  const pago=via==='pago',longo=via==='blocos',duration=longo?30:15
  const visuais=(longo?[...acoes,...acoes]:acoes).map(s=>preencher(s,n))
  assert.ok(visuais.every(s=>ncp(s)===n))
  const h={ideia:'A romantic first date in a gallery.',elenco:{protagonist:null,supporting:[]},
    visuais,falas:longo?[...falas,...falas.map(f=>'That afternoon '+f)]:falas}
  const x=await filmar(h,{source,...(via==='gratis'?{perfil:{}}:{}),segundosDaVoz:duration-2,
    corpo:{duration,look:'photoreal',look_source:'create_film',...(pago?{engine:'hollywood',kling4_expected_engine:'kling4'}:{})},
    bancoDoCredito:()=>({claim_kling4_paid_scene:()=>({data:{code:'claimed'}}),finish_kling4_paid_scene:()=>({data:{code:'ok'}})}),
    diz(t){
      if(/You are a cinematographer/.test(t))return JSON.stringify({descriptions:visuais})
      if(/Hollywood-grade director/.test(t))return JSON.stringify({genre:'documentary',hostFits:false,styleSheet:'Neutral crisp cinematic lighting',scenes:h.falas.map((voiceover,i)=>({index:i+1,type:'support',seconds:5,voiceover,prompt:visuais[i]}))})
      return null
    }})
  const r=x.r,meta=r.evento('cinematic_submission_claim')[0]?.response??r.json
  const posts=r.mundo.registro.filter(p=>p.tipo==='rede'&&p.metodo==='POST'&&/gemini-omni|kling/.test(p.url)).map(p=>p.corpo)
  assert.equal(JSON.stringify(meta.scene_fal_inputs),JSON.stringify(posts))
  assert.equal(posts.length,duration/15)
  assert.equal(r.json.voiceover_script,h.falas.join(' '))
  const kling=pago?posts[0]:meta.kling4_trial?.kling4_reserva?.input
  const k=kling?.multi_prompt?.map(x=>x.prompt)??[]
  for(const p of k)assert.ok(ncp(p)<=512,p)
  return {k,omni:pago?[]:posts.flatMap(p=>p.prompt.split('\n').filter(l=>l.includes('hard cut):')))}
}

function unidades(modulos) {
  const {planoEscrito2912}=modulos(autor)
  const {reservarPlano2912}=modulos(reserva)
  const extra='Keep the entire safety instruction at the end.'
  assert.equal(reservarPlano2912('The boat turns, '+ 'soft light '.repeat(60),[extra],90),'The boat turns, soft light soft light soft. '+extra)
  const familia=reservarPlano2912('Visible: the child, wearing a yellow hat; '+ 'natural light '.repeat(30)+'. The child waters the roses.',[ROUPA_CLAUSULA],150)
  assert.ok(familia.includes('The child waters the roses.') && familia.endsWith(ROUPA_CLAUSULA))
  for (const n of [60,100,150,200]) {
    const s=preencher('An oak tree stands beside a quiet stream.',n)
    const antigo='Photoreal film. Period setting: 2000 (2000s). '+s+' Mouth closed, no speaking.'
    assert.equal(planoEscrito2912(s,'Photoreal film. Period setting: 2000 (2000s).'),antigo)
  }
  assert.equal(planoEscrito2912('A pilot waves.', ''),'A pilot waves. Mouth closed, no speaking.')
  assert.match(planoEscrito2912('The pilot reads the newspaper.', ''),/no readable text, letters, numbers, labels or signage\. Mouth closed, no speaking\.$/)
  const justa = 'The pilot reads the newspaper. '+ 'Warm daylight. '.repeat(29).trim()
  const limite = ncp(justa+' Mouth closed, no speaking.')
  const ajustada = planoEscrito2912(justa,'',limite)
  assert.doesNotMatch(ajustada,/no readable text/i)
  assert.ok(ajustada.endsWith('Mouth closed, no speaking.'))
  const curta=planoEscrito2912('Two kids kiss by a gate while the sun goes down.','',450,romance)
  assert.doesNotMatch(curta,/\bkids\b/i)
  const sem='No people, no human figures and no faces anywhere in this shot.'
  for(const n of [100,357,450,700]){
    const plano=planoEscrito2912(preencher('A close-up of a watch in front of a statue.',n),'Photoreal film. '+sem,450,romance)
    for(const p of [ROUPA_CLAUSULA,ROMANCE_ADULT_SUFFIX,FRASE_CLOSE_SEM_MARCA_0112,sem,'Mouth closed, no speaking.'])assert.ok(plano.toLowerCase().includes(p.toLowerCase()),p+' em '+plano)
    assert.ok(ncp(plano)<=450)
    assert.ok(plano.endsWith('Mouth closed, no speaking.'))
    assert.doesNotMatch(plano,/war\. Every person/)
  }
}
async function fila(source) {
  const recebidos=[]
  const modulos=createOfflineLoader({source,env:{FAL_KEY:'offline'},globals:{AbortSignal,fetch:async (_,init)=>{
    recebidos.push(JSON.parse(init.body))
    return new Response('{"request_id":"offline"}',{status:200})
  }}})
  const {vestirPedidoAoMotor}=modulos(seguranca)
  const item={prompt:'An oak tree beside a stream.',duration:5}
  const pedido={multi_prompt:[{prompt:'A nude statue in a garden. '+('🌳 shaded path, '.repeat(40))+' '+FRASE_CLOSE_SEM_MARCA_0112,duration:5},
    {prompt:'A marble statue stands alone on the shore.',duration:5},item],negative_prompt:'blur'}
  const modelo='kling/v4/text-to-video'
  const v=vestirPedidoAoMotor(pedido,modelo)
  assert.equal(v.relato?.vestidos,2)
  assert.equal(v.relato.tirou.length,1)
  assert.equal(v.input.multi_prompt[2],item)
  assert.equal(vestirPedidoAoMotor(pedido,'elevenlabs/tts').input,pedido)
  assert.equal(vestirPedidoAoMotor(v.input,modelo).input,v.input)
  const {submitKling4TrialVideo}=modulos('lib/kling4Trial.ts')
  const boca='Mouth closed, no speaking.'
  await submitKling4TrialVideo({prompts:['A nude statue. '+boca,'A pilot waves. '+boca]}, {apiKey:'offline'})
  const direto=recebidos.at(-1).multi_prompt
  assert.doesNotMatch(direto[0].prompt,/\bnude\b/i)
  assert.ok(direto[0].prompt.endsWith(ROUPA_CLAUSULA+' '+boca),direto[0].prompt)
  assert.equal(direto[1].prompt,'A pilot waves. '+boca)
  const {submitFalQueueOnce}=modulos('lib/falQueue.ts')
  for(const m of [modelo,'fal-ai/wan-test/text-to-video']){
    await submitFalQueueOnce(m,pedido)
    const wire=recebidos.at(-1)
    assert.equal(wire.negative_prompt,'blur')
    assert.deepEqual(wire.multi_prompt[2],item)
    for(const plano of wire.multi_prompt.slice(0,2)){
      assert.ok(ncp(plano.prompt)<=512)
      assert.ok(plano.prompt.includes(ROUPA_CLAUSULA))
      assert.doesNotMatch(plano.prompt,/\bnude\b/i)
      assert.equal(plano.duration,5)
    }
    assert.ok(wire.multi_prompt[0].prompt.includes(FRASE_CLOSE_SEM_MARCA_0112))
  }
}
unidades(load)
await fila()
// Every clause at once: the film goes on, the safety clauses stay and the action still has room.
function empilhadas(carrega) {
  const { reservarPlano2912, ROUPA_CLAUSULA: roupa } = carrega('lib/safety/reservaDoPlano2912.ts')
  const { ROMANCE_ADULT_SUFFIX: adultos } = carrega('lib/cinematic/romanceGuard.ts')
  const { FRASE_CLOSE_SEM_MARCA_0112: marca } = carrega('lib/cinematic/closeSemMarca0112.ts')
  const { CLAUSULA_ESCRITA_BORRADA_1112: borrada } = carrega('lib/cinematic/escritaEmObjeto1112.ts')
  const gente = 'No people, no human figures and no faces anywhere in this shot.'
  const superficie = 'Every page shows only aged texture and faint decorative lines.'
  const lousa = 'The board is covered only in hand-drawn arrows, circles and simple diagrams.'
  const tela = 'Every screen glows with soft abstract light and colour.'
  const tudo = [roupa, adultos, marca, gente, borrada, superficie, lousa, tela, 'No readable text, letters, numbers, labels or signage.', 'Mouth closed, no speaking.']
  const regra = 'Natural animal anatomy, no human limbs, no human characters.'
  const acao = 'The old keeper climbs the spiral stairs with a brass lantern, stops at the narrow window and watches a small green boat turn toward the rocks below.'
  for (const teto of [260, 450, 512]) {
    const p = reservarPlano2912(acao, tudo, teto, 'Watercolor film.', regra)
    assert.ok(Array.from(p).length <= teto, String(teto))
    for (const c of [roupa, adultos, marca, teto === 260 ? 'No people.' : gente, 'Mouth closed, no speaking.']) assert.ok(p.includes(c), teto + ' ' + c)
    if (teto > 400) assert.ok(p.includes('The old keeper climbs the spiral stairs'), p)
    assert.doesNotMatch(p, /The board is co$|material and $/)
  }
  const menor = reservarPlano2912(acao,[roupa,adultos,marca,gente],260)
  for(const c of [roupa,adultos,marca,gente]) assert.ok(menor.includes(c))
  // A classroom with a board, a screen, a book, a sign, a bottle, a statue and a close-up: the action survives.
  const { planoEscrito2912 } = carrega(autor)
  const cena = 'Close-up of a chalkboard beside a phone, an old book, a shop sign and a glass bottle while a marble statue faces the couple by the window.'
  const q = planoEscrito2912(cena, 'Realistic film. A classroom.', 450, romance)
  assert.ok(Array.from(q).length <= 450, q)
  assert.ok(q.includes('Close-up of a chalkboard beside a phone'), q)
  for (const c of [roupa, 'no children, no teenagers']) assert.ok(q.includes(c), q)
  // A long item that only carries the closed mouth keeps it.
  const { vestirPedidoAoMotor } = carrega(seguranca)
  const boca = 'Mouth closed, no speaking.', longo = 'The keeper walks along the shore. '.repeat(15) + boca
  const item = vestirPedidoAoMotor({ multi_prompt: [{ prompt: longo, duration: 5 }] }, 'fal-ai/kling-video/v4/pro/image-to-video').input.multi_prompt[0].prompt
  assert.ok(Array.from(item).length <= 512 && item.endsWith(boca), item)
}
empilhadas(load)
for (const m of [
  troca(reserva, 'if (livre < Math.min(ACAO_MINIMA, tamanho(acao))) {', 'if (false) {'),
  troca(reserva, 'if (cede(protecoes[i])) return', 'if (true) return'),
  troca('lib/cinematic/superficieSemTexto.ts', '.some((f) => t.startsWith(f.toLowerCase()))', '.some(() => false)'),
  troca(seguranca, '?? reservarPlano2912(acao, protecoes, TETO_ITEM_2912)', '?? reservarPlano2912(vestido.prompt, [], TETO_ITEM_2912)'),
]) assert.throws(() => empilhadas(createOfflineLoader({ source: m })))
for(const m of [
  troca(reserva,'const livre = teto - tamanho(montar(\'x\')) + 1','const livre = teto'),
  troca(autor,'frasesDeSuperficie(base).length ?', 'true ?'),
  troca(autor,'parDeAdultos2812(original, romance)','original'),
  troca(autor,'planoComCloseSemMarca0112(adulto)','adulto')
]) assert.throws(()=>unidades(createOfflineLoader({source:m})),assert.AssertionError)
await assert.rejects(fila(troca('lib/kling4Trial.ts','vestirPedidoAoMotor(input, model).input','input')),assert.AssertionError)
await assert.rejects(fila(troca(seguranca,'if (Array.isArray(input?.multi_prompt))','if (false)')),assert.AssertionError)
console.log('Fila, curtas byte a byte, reserva e 4 mutantes OK')

for(const n of [100,357,450,700]){
  for(const via of ['gratis','pago','blocos']){
    const {k,omni}=await filme(n,via)
    if(via!=='pago') conferir(omni,'Omni '+via+' '+n)
    if(via!=='blocos') conferir(k,'Kling '+via+' '+n)
    console.log('OK',via,n)
  }
}

// Inverte a ordem nos dois pontos reais da rota: protege o plano do diretor e depois
// repõe a ação, como no defeito original. A fila ainda veste estátuas, mas o close falha.
for(const [via,de,marca,antes] of [
  ['pago','planoEscrito2912(marcasPagas2912[i], promptDaCenaKling4(s.prompt, styleAnchor, i), 450, romanceAdulto)','marcasPagas2912[i]','promptDaCenaKling4(s.prompt, styleAnchor, i)'],
  ['gratis','planoEscrito2912(marca, p, marca ? 450 : KLING4_PROMPT_MAX, romanceAdulto, true), humanos2912[cena]','marca','p']
]){
  const inverso="(planoEscrito2912('', "+antes+", 450, romanceAdulto), "+marca+")"+(via==='gratis'?', humanos2912[cena]':'')
  const {k}=await filme(100,via,troca(rota,de,inverso))
  assert.throws(()=>conferir(k,via),assert.AssertionError)
}
console.log('Ordem no Kling pago e no grátis: dois mutantes mortos')

