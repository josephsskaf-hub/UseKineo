// Rota completa com os serviços simulados. Nenhuma chave do produto é aberta.
import assert from 'node:assert/strict'
import { filmar, CURTA, ORIN, NADIA, PESSOA } from './test-support/filme-com-ficha-2712.mjs'
import { ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
import { base, daMain, resumo } from './test-support/base-autor-manda-3012.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
ENV_FALSO.KLING4_PAID_LIVE = 'true'
const atual = (_, s) => s
const escrita = h => ({ ...h, visuais: h.visuais.map(x => x + ' under a pale blue sky at midnight') })
const desenho = { ...ORIN, falas: ORIN.falas.slice(0,3), visuais: ORIN.visuais.slice(0,3) }
const breve = { ...NADIA, visuais: NADIA.visuais.map((v,i) => [2,4].includes(i) ? 'A warm seat. Dust floats.' : 'quiet night bus') }
const longo = { ...NADIA, falas: NADIA.falas.map(x => x + ' The street lights slowly go out one by one in the city.') }
const pt = { ...longo, ideia:'Nadia dirige o ônibus noturno. Ela usa uniforme verde.',
  falas: ['O último ônibus da linha chega à praça com um banco vazio.', 'Nadia dirige pelas ruas antigas antes de voltar para a garagem.', 'Uma página de papel cobre o assento que fica perto da janela.', 'Nadia desliga o motor e escuta o vento do lado de fora.', 'O fundo do ônibus fica escuro enquanto a chuva aperta lá fora.', 'Nadia caminha entre os bancos em direção à janela que ficou aberta.', 'Ela fecha a janela e o ônibus se despede da noite.'].map(x => x+' A chuva continua caindo devagar sobre os telhados das casas.'),
  visuais:['ônibus vazio','Nadia ao volante','a sheet of paper','Nadia e a chave','fileira escura','Nadia no corredor','Nadia fecha a janela'] }
const es = { ideia:'El agua de la montaña.', elenco:{protagonist:null,supporting:[]},
  falas:['El agua de la montaña baja hasta el pequeño valle.', 'Al llegar al bosque forma un lago de color azul.', 'El viento de la tarde mueve las hojas del bosque.'], visuais:['agua fría','lago azul','bosque verde'] }
const romance = { ...es, ideia:'A romantic first date by the river in 2003.',
  falas:['They arrived early enough to hear the boats at the end of the pier.', 'The two adults met at the wooden railing and stood together for a long time as the last rays of the sun turned the quiet water into gold.', 'Together they watched a small boat pass under the arch and then walked all the way home through the narrow streets of the village beside the water.'],
  visuais:['An old ferry enters a narrow channel at dusk.', 'Warm golden dusk settles over the quiet harbor pier. A man and a woman embrace and share a slow kiss beside the wooden railing.', 'A wooden boat floats under a stone arch at dawn.'] }
const casos = [
  ['1.1', escrita(CURTA),15], ['1.2',escrita(CURTA),15,'gratis'], ['1.3',escrita(desenho),15,'3d'],
  ['1.4',breve,30], ['1.5',escrita(NADIA),30,'kling'], ['pt60',pt,60],
  ['romance',romance,30,'kling'], ['k60',escrita(longo),60,'kling'], ['es',es,15],
  ['sem marcas',CURTA,15,'cru'], ['pista',desenho,15,'3d'], ['gratis ES',es,15,'gratis'],
  ['3d longo',escrita(ORIN),30,'3d'], ['sem roteiro marcado',longo,60,'cru']
]
async function rodar([id,h,duration,tipo],source=atual) {
  const pago = tipo === 'kling'
  const { r, pedidos, refs } = await filmar(h, { source, email:'cliente@example.org', segundosDaVoz:duration-2,
    ...(tipo === 'gratis' && { perfil:{} }),
    corpo:{ duration, look:tipo==='3d'?'animated3d':'photoreal',look_source:'create_film',
      ...(tipo==='cru' && {prompt:h.falas.join(' ')}), ...(pago && {engine:'hollywood', kling4_expected_engine:'kling4'}) },
    bancoDoCredito:()=>({claim_kling4_paid_scene:()=>({data:{code:'claimed'}}),finish_kling4_paid_scene:()=>({data:{code:'ok'}})}),
    diz(t){
      if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions:h.planejadas ?? h.visuais})
      if (/Hollywood-grade director/.test(t)) return JSON.stringify({genre:'documentary',hostFits:false,styleSheet:'Cinematic natural light',scenes:h.falas.map((voiceover,i)=>({index:i+1,type:'support',seconds:duration/h.falas.length,voiceover,prompt:h.visuais[i]}))})
      return null
    } })
  const posts = r.mundo.registro.filter(x=>x.tipo==='rede' && x.metodo==='POST' && /gemini-omni|kling|seedance|minimax/.test(x.url))
  assert.equal(posts.length,duration/15,id)
  const claim = r.evento('cinematic_submission_claim')[0]?.response ?? r.json
  const k = claim.kling4_trial
  return {posts, pedidos, refs, entradas:claim.scene_fal_inputs, reserva:k?.kling4_reserva,
    elenco:r.json.quality_snapshot?.characters, voz:r.json.voiceover_script,
    metricas:[r.json.credits_charged,k?.gemini_est_usd,k?.gemini_caracteres,k?.gemini_fotos] }
}
const oficina = { ideia:'Rosa is a baker in a blue apron. Tomas is a fisherman in a yellow coat.',
  elenco:{protagonist:PESSOA('Rosa',{role_text:'baker',role_en:'baker',gender_if_stated:'female'}),supporting:[PESSOA('Tomas',{role_text:'fisherman',role_en:'fisherman',gender_if_stated:'male'})]},
  falas:['Rosa opens the bakery before the bells ring across the old town.', 'Rosa puts the last loaf on the shelf by the window.', 'A beam of light crosses the empty room and the clock strikes six.', 'Tomas arrives at the pier as the morning tide comes in.', 'Tomas watches a fishing boat disappear into the fog.', 'Tomas turns the brass key and locks the little shed for the night.'],
  visuais:['Rosa lifts the green shutters over the bakery window.', 'Rosa sets a round loaf beside a copper bowl.', 'A shaft of sunlight crosses the empty wooden floor.', 'Tomas steps onto the wet pier carrying a red net.', 'Tomas folds the red net beside a wooden post.', 'Tomas locks the small shed with a brass key.'] }
const viagem = { ...longo, visuais:['Nadia draws a blue chalk line across the depot floor.', 'Nadia turns the silver key beneath the old dashboard.', 'A yellow ticket rolls under the last empty seat.', 'Nadia pushes the green button beside the steering wheel.', 'A narrow beam of light crosses the empty aisle.', 'Nadia slides the rear window shut with both hands.', 'Nadia hangs the silver key on a copper hook.'] }
const filmes = [['padaria',oficina,30],['viagem',viagem,60]]
for (const [,h] of filmes) h.planejadas = h.visuais.map(()=>'The camera drifts past a long row of closed shops.')
const hashes = {
  "1.1": "a7d9fc6661fa322ec3ddeb72ce2c73a38e693e967b1d0c545c0310f2ffc4df1e",
  "1.2": "a7d9fc6661fa322ec3ddeb72ce2c73a38e693e967b1d0c545c0310f2ffc4df1e",
  "1.3": "f7c330f7d7c17b30af52d9cd67fe6041a9e3604523fcfa1c45f39db095fc9550",
  "1.4": "b9e53d16d1017b3ac1851c6008971990627ebd3932fe7233efbe5953d7d88f17",
  "1.5": "fc4279d4f119337e3dbd8cab56608a37b3630b54658239d2ec87b9494df6ab4d",
  "pt60": "7540c2c22fa1259e4d7ddcb016da38c821110113c543b6f53b056d4d4f6694f5",
  "romance": "097d50289eda66c09fd35b1d5784f15ad457aa33ea6cd9a5d2196a81a36b5d57",
  "k60": "b8789342d51e2316c0cc74f48c724131ef39c26cb3646c7035dc6f2ad1fd772b",
  "es": "d40aa2c4c8fadfa21c276d928828feed278e003eb8ec9d5ac4af5818af4dc805",
  "sem marcas": "152d08d6adde3526c7e0f01fd45e4ebd334dfcb94cbaffe64bae71f1d5b0d5de",
  "pista": "f7f400ba5f868907b57e995442550695efe0a93c08aa499b371e483e7d5d9aae",
  "gratis ES": "d40aa2c4c8fadfa21c276d928828feed278e003eb8ec9d5ac4af5818af4dc805",
  "3d longo": "04abd80bec779d17f233518eadc8c89c723cc2421ba88bba09776612b2ee49c4",
  "sem roteiro marcado": "b889e47ed128a525ba246000916a2df01edc48f5e6875710aee2b95e84961480",
  "padaria": "61da3126302ae0284e830f007d7f79d72afbb504f66bb98caa4adeeb54c7b9d1",
  "viagem": "7e9f00eb8f0ac87140625c37b85b24cea3061bcb5dd6d285ef9689480330f7a3"
}

const despacho = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const blocos = 'lib/cinematic/omniMultiBloco0612.ts'
const leitor = 'lib/cinematic/quemAparece2812.ts'
const rota = 'app/api/generate-video-cinematic/route.ts'
function mutar(arquivo, de, para) {
  return (rel, s) => {
    if (rel !== arquivo) return s
    assert.equal(s.split(de).length, 2, de)
    return s.replace(de, () => para)
  }
}
function roupa(load) {
  const { comRoupa3012 } = load(despacho)
  const { ROUPA_CLAUSULA, vestirPedidoAoMotor } = load('lib/safety/nudityPolicy.ts')
  const fim = ' REFERENCES: <IMAGE_REF_0> Rosa. No dialogue.\n0-5 s (shot 1, hard cut): A statue of Venus stands on the beach.'
  const cheio = 'a'.repeat(20000 - fim.length - 1 - ROUPA_CLAUSULA.length) + fim
  assert.equal(comRoupa3012(cheio), cheio+' '+ROUPA_CLAUSULA)
  assert.equal(comRoupa3012(cheio+' '+ROUPA_CLAUSULA), cheio+' '+ROUPA_CLAUSULA)
  const unicode = '🌅'.repeat(300) + cheio.slice(600)
  assert.equal(comRoupa3012(unicode), unicode+' '+ROUPA_CLAUSULA)
  for (const bruto of [cheio+'a', 'x'.repeat(19996-fim.length)+fim, unicode+'🌅'.repeat(240), (fim+'x'.repeat(360)).repeat(46)]) {
    assert.equal(comRoupa3012(bruto),null)
  }
  const kling = {prompt:'🇺🇸'.repeat(235)+' statue of Venus'}
  if (daMain) assert.equal(resumo(vestirPedidoAoMotor(kling,'kling/v4/text-to-video')),resumo(createOfflineLoader({source:daMain})('lib/safety/nudityPolicy.ts').vestirPedidoAoMotor(kling,'kling/v4/text-to-video')))
}
function casa(load) {
  assert.equal(load(leitor).modoQuemAparece2812(true,false),'off')
  assert.equal(load(leitor).CLIENTE_OMNI_ELENCO_2912,false)
}
const grito = 'A uniformed guard yells bold words saying Hold the line and Tomas climbs onto the train.'
function cabecalho(load, final='A green fishing boat drifts under the last stone arch.') {
  const elenco = [{nome:'Rosa',nucleo:'baker',tipo:'humano',genero:'female',protagonista:true,canonica:'Rosa, a baker in a blue apron'}]
  const cenas = ['Rosa carries the last loaf to the market square.', final].map(prompt=>({
    voiceover:prompt, prompt, seconds:15, autor3012:{partes:[prompt],elenco}
  }))
  const plano = load(blocos).montarBlocosOmni0612({ modo:'public', segundosAlvo:30, aspecto:'9:16',
    guias0812:true,modosGuias0812:{g3:'public'},manualShots:true,cenas,narracaoCompleta:cenas.map(c=>c.voiceover).join(' ') })
  return plano.blocos[1].input.prompt
}
function letreiro(load) {
  assert.ok(cabecalho(load,grito).includes('Tomas climbs onto the train.'))
}
function fecho(load) {
  const ultimo = cabecalho(load)
  assert.match(ultimo,/In a single continuous shot, no scene cuts\./)
  assert.match(ultimo,/Final shot of the whole film:/)
  assert.doesNotMatch(ultimo,/Rosa|CONTINUING IMMEDIATELY AFTER|REFERENCES:/)
}
// O pedido que não comporta a roupa volta ao plano original antes do primeiro envio.
async function testarVolta(load) {
  const { despacharOmniMultiBloco0612 } = load(despacho)
  const cenas = ['A small fishing boat floats just beyond the pier.', 'A fishing boat sails away from the empty shore.']
    .map(prompt=>({prompt,voiceover:prompt,seconds:15}))
  async function enviar(abrir) {
    const posts = []
    const r = await despacharOmniMultiBloco0612({
      modo:'public', casaExata:false, ehStandard:true, estrelaAtiva:false, manualShots:true,
      segundosAlvo:30, aspecto:'9:16', narracaoCompleta:cenas.map(c=>c.voiceover).join(' '),
      manterPlanos2912:abrir, cenas:abrir ? cenas.map(c=>({...c,autor3012:{partes:['A statue of Venus stands by the ancient harbor.'],elenco:[]}})) : cenas,
      conferirPlanos:p=>p.includes('statue of Venus') ? p.padEnd(19996,'x') : p,
      submit:async(input,model)=>{posts.push({input,model});return {model,requestId:'job-'+posts.length}}
    })
    assert.ok(r?.ok)
    assert.equal(posts.length,2)
    return JSON.stringify(posts)
  }
  assert.equal(await enviar(true),await enviar(false))
}
const load = createOfflineLoader()
await testarVolta(load)
roupa(load)
casa(load)
letreiro(load)
if (daMain) {
  const antes = cabecalho(createOfflineLoader({source:daMain}))
  assert.match(antes,/CONTINUING IMMEDIATELY AFTER: Rosa/)
  // A substituição do ramo anterior apagava também as duas frases de fechamento.
  const cortado = antes.replace(/CONTINUING IMMEDIATELY AFTER: [^\n]*?(?=No dialogue\.|REFERENCES:|No on-screen text|\n|$)/u, '')
  assert.doesNotMatch(cortado,/In a single continuous shot|Final shot of the whole film/)
}
fecho(load)
for(const [prova,source] of [
  [roupa,mutar(despacho,'vestido.length <= OMNI_PROMPT_MAX_CHARS','true')],
  [roupa,mutar(despacho,'vestirPrompt(prompt, Infinity)','vestirPrompt(prompt)')],
  [letreiro,mutar(blocos,'const marca = autor?.partes[qual]',"const marca = autor?.partes[qual]?.replace(/bold words saying.*/, '')")],
  [casa,mutar(leitor,"casa: 'off', cliente: 'observa'","casa: 'vale', cliente: 'observa'")],
  [fecho,mutar(blocos,"cabecalhoPartes.join(' ')", "cabecalhoPartes.join(' ').replace(/In a single continuous shot.*$/, '')")]
]) assert.throws(()=>prova(createOfflineLoader({source})),assert.AssertionError)

function conferir(id, prova) {
  assert.equal(resumo(prova),hashes[id],id+' divergiu de '+base)
}
for (const c of filmes) {
  const [id,h] = c
  const x = await rodar(c)
  const pedidos = x.posts.map(p=>p.corpo.prompt)
  const planos = pedidos.flatMap(p=>p.split('\n').slice(1))
  assert.equal(planos.length,h.visuais.length)
  for (const [i,marca] of h.visuais.entries()) {
    const linha = planos[i]
    assert.ok(linha.includes(marca),linha)
    for(const nome of ['Rosa','Tomas','Nadia']) assert.equal(linha.includes('Identity: '+nome),marca.includes(nome),linha)
    if (!/Rosa|Tomas|Nadia/.test(marca)) {
      assert.match(linha,/No people/)
      assert.doesNotMatch(linha,/Identity:|Mouth closed/)
    }
  }
  if (id==='padaria') assert.doesNotMatch(pedidos[1],/Rosa|blue apron/)
  assert.match(pedidos.at(-1),/Final shot of the whole film/)
  assert.notEqual(resumo(x),hashes[id])
  if(daMain) conferir(id,await rodar(c,daMain))
  console.log(id,'OK',planos.length,'planos')
}
for (const c of casos) {
  const id = c[0]
  const x = await rodar(c)
  conferir(id,x)
  if (daMain) {
    const antes = await rodar(c,daMain)
    conferir(id,antes)
    assert.equal(JSON.stringify(x),JSON.stringify(antes))
  }
  if (id==='1.4') assert.match(JSON.stringify(x.posts),/Depict this exact action/)
  if (id==='pt60') assert.match(JSON.stringify(x.posts),/Every page is clean blank paper/)
  if (['1.1','1.2','1.3'].includes(id)) assert.ok(x.reserva)
  console.log(id, 'igual à base')
}
for (const [id,source] of [
  ['1.1',mutar(rota,'kling4_reserva: gemini2511.kling4,','kling4_reserva: undefined,')],
  ['romance',mutar(rota,'prompt: promptDaCenaKling4(s.prompt, styleAnchor, i) })) })','prompt: "Side angle, slow push in on Warm golden dusk settles over the quiet harbor pier." })) })')]
]) {
  const quebrado = await rodar(casos.find(c=>c[0]===id),source)
  assert.throws(()=>conferir(id,quebrado),assert.AssertionError)
}
console.log('14 paridades, dois filmes e sete defeitos detectados nos cinco blocos.')
