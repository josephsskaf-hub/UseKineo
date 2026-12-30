// K · Serviços simulados. A leitura, as fichas, as fotos e o POST são conferidos separadamente.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { createHash } from 'node:crypto'
import { filmar, PESSOA, CURTA, NADIA, ORIN } from './test-support/filme-com-ficha-2712.mjs'
import { ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
ENV_FALSO.KLING4_PAID_LIVE = 'true'
const load = createOfflineLoader()
const rota = 'app/api/generate-video-cinematic/route.ts', ficha = 'lib/cinematic/fichaSoOndeCita3011.ts'
const autor = 'lib/cinematic/autorManda2912.ts', vestir = 'lib/safety/nudityPolicy.ts'
const mutar = (f, de, para) => (rel, s) => {
  if (rel !== f) return s
  if (s.split(de).length !== 2) throw Error('Mutação sem alvo único: '+de)
  return s.replace(de, () => para)
}
const elenco = [
  {nome:'Rosa', tipo:'humano', genero:'woman', nucleo:'baker', canonica:'Rosa, a woman in a blue apron'},
  {nome:'Tomas', tipo:'humano', genero:'man', nucleo:'fisherman', canonica:'Tomas, a man in a yellow coat'},
]
const ambos = ['Rosa','Tomas'], so = ['Tomas']
const fiel = 'lib/cinematic/planoFiel2612.ts'
const cais = 'Standing alone on the pier, Tomas sees Rosa across the street.'
const cadeira = 'An empty wooden chair stands in the quiet bakery after Rosa left.'
const vazia = 'An empty bakery after the baker departed.'
const porta = 'Tomas opens the door and Rosa walks into the warm kitchen.'
const frases = [cais, cadeira, vazia, porta,
  'Tomas sits on the empty bench where Rosa slept.',
  'Tomas sits on the pier; Rosa is nowhere to be seen.',
  'Before Rosa arrives, Tomas walks down the wooden steps.',
  'Tomas never returned to the harbor, and Rosa sweeps the floor.',
  'A lone silhouette crosses the threshold.', 'Seen from behind in the doorway.',
  'Muddy boots crossing the street.', 'Two nurses enter.', 'A full-face helmet fills the frame.',
  'A rider helps a stranger while she recovers.', 'A body in a coat.',
  'Tomas climbs the stairs without Rosa in the early light.',
  'Tomas finishes folding laundry after she has gone home.',
  'Since Rosa left, Tomas has slept in the attic.',
  'When he departed for London, Rosa locked the door.',
  'Tomas watches the desert road. Rosa is gone.',
  'Tomas scans the crowd but there is no sign of her.',
  "Tomas places a lily on Rosa's empty chair.",
  'Tomas folds her old scarf under the station clock.',
  'Tomas keeps a faded photograph of Rosa inside his pocket.',
  'Rosa holds a letter from Tomas in the courtyard.',
  'Tomas hears the voice of Rosa over an old radio.',
  'Tomas walks along the canal thinking about her.',
  'Tomas remembers Rosa as the sun goes down.',
  'Rosa studies a portrait of him in the hallway.',
  'Tomas opens the gate she left behind years earlier.',
  'Tomas looks at her coat hanging on the wall.',
  "Tomas grips Rosa’s brass key at the train station.",
  'Tomas pauses alone, wishing she could see the snow.',
  'Tomas returns to the cottage without the baker.',
  'Tomas is alone on deck with memories of Rosa.',
  'Tomas volta ao cais sem Rosa ao anoitecer.',
  'Tomas dobra o avental dela no fim do dia.',
  'Rosa olha uma foto de Tomas perto da janela.',
  'Tomas contempla la bahía desde que ella se fue.',
  'Tomas mira la silla vacía de Rosa en la cocina.',
  'Tomas helps Rosa carry two baskets onto the tram.',
  'Tomas raises his lantern while she checks the anchor.',
  'Rosa laughs when he catches a bright silver fish.',
  'Tomas takes her hand and they climb the staircase.',
  'Tomas and Rosa wait under a wide striped umbrella.',
  'Tomas turns to her as the elevator opens.',
]
const semGente = 'No people, no human figures and no faces anywhere in this shot.'
const boca = 'Mouth closed, no speaking.'
const curto = (imagem,cena) => ({imagem,cena,parte:null,marcador:imagem,fala:imagem,
  plano:imagem+' Identity: '+elenco.map(p=>p.canonica).join('. Identity: ')+'. '+semGente+' '+boca})
const curtos = frases.map(curto)
const ler = (mod,nomes) => mod(ficha).foraDosCurtos2912({status:'ok',modo:'vale',elenco,
  cenas:curtos.map((_,i) => ({nomes,camera:i%2?'both people':'nobody'}))},curtos,elenco)
function comparar(mod) {
  const fora = mod(ficha).foraDosCurtos2912(null,curtos,elenco,frases)
  const planos = curtos.map(({plano},i)=>mod(fiel).planoFiel2612(plano,elenco,{foto:false,leitura:fora[i]}))
  return JSON.stringify([fora,planos])
}
// Gerado com os módulos da main 96bcf5f657780f86a8a74342703ef9df66532962. Funciona também sem Git.
function paridade(mod) {
  assert.equal(createHash('sha256').update(comparar(mod)).digest('hex'),'e41d276896e8fd69222fe82434362d54f870e28ea5b795874b1bc56b3ff0ea0d')
}
function lista(mod) {
  for (const [nomes,esperados] of [[ambos,ambos],[so,so],[[],[]],[['Eva'],[]],[['Eva','Rosa'],['Rosa']]]) {
    const lidas = ler(mod,nomes)
    for (const [i,{plano}] of curtos.entries()) {
      const r = lidas[i], gente = esperados.length>0
      assert.deepEqual([...r.presentes],esperados,plano)
      assert.deepEqual([...r.fora],ambos.filter(n=>!esperados.includes(n)),plano)
      assert.equal(r.gente,!!(i%2),plano)
      for (const leitura of [r,{presentes:nomes,fora:[],gente:!gente,humano:!gente}]) {
        const final = mod(fiel).planoFiel2612(plano,elenco,{foto:false,leitura})
        assert.deepEqual(ambos.filter(n=>final.includes('Identity: '+n+',')),esperados,final)
        const alguem = gente || (leitura.humano ?? (leitura.gente || undefined))
        if (alguem === undefined) continue // lista vazia e nada sobre figurantes: responde o texto, em figurantes()
        assert.equal(final.includes(semGente),!alguem,final)
        assert.equal(final.includes(boca),alguem,final)
      }
    }
  }
  assert.equal(mod(fiel).planoFiel2612(cadeira+' '+boca,elenco,{foto:false,leitura:{presentes:[]}}),cadeira+' '+semGente)
  assert.equal(mod(fiel).planoFiel2612(cadeira+' '+boca,elenco,{foto:false,leitura:{presentes:[],humano:false}}),cadeira+' '+semGente)
}
/** A lista só fala do elenco. Multidão e gente sem nome continuam na cena; cena sem ninguém continua sem ninguém. */
function figurantes(mod) {
  const plano = (frase,leitura) => mod(fiel).planoFiel2612(frase+' Identity: '+elenco.map(p=>p.canonica).join('. Identity: ')+'. '+semGente+' '+boca,elenco,{foto:false,leitura})
  for (const frase of ['A crowd of commuters fills the station platform.','Young adults celebrating under paper lanterns near the lake.','An old woman waits by the door after Rosa left.','Two soldiers march across the square.'])
    for (const extra of [...(frase.startsWith('Young adults')?[]:[{}]),{humano:true}]) { // esta o texto de hoje não reconhece: só a leitura
      const final = plano(frase,{presentes:[],fora:[],gente:false,...extra})
      assert.ok(!final.includes(semGente)&&final.includes(boca)&&!final.includes('Identity:'),final)
    }
  for (const humano of [undefined,true,false]) {
    const final = plano('A female investigator in a long gray coat inspects a truck.',{presentes:[],fora:ambos,gente:true,humano})
    assert.equal(final.includes(boca),humano!==false,final)
    assert.equal(final.includes(semGente),humano===false,final)
    assert.ok(!final.includes('Identity:'),final)
  }
  for (const frase of [cadeira,"Rosa's apron hangs from a brass hook.",'The empty hallway falls silent behind Tomas.'])
    for (const extra of [{},{humano:false},{presentes:['Eva'],humano:false}]) {
      const final = plano(frase,{presentes:[],fora:[],gente:false,...extra})
      assert.ok(final.includes(semGente)&&!final.includes(boca)&&!final.includes('Identity:'),final)
    }
}
function invalida(mod) {
  for (const presentes of ['Rosa',null,{},false]) {
    assert.equal(JSON.stringify(ler(mod,presentes)),JSON.stringify(mod(ficha).foraDosCurtos2912(null,curtos,elenco)))
    const plano = mod(fiel).planoFiel2612
    assert.equal(plano(porta,elenco,{foto:false,leitura:{presentes}}),plano(porta,elenco,{foto:false}))
  }
}
assert.ok(new Set(frases).size>=40)
paridade(load)
invalida(load)
lista(load)
figurantes(load)
function roupa(mod) {
  const {vestirPedidoAoMotor,ROUPA_CLAUSULA} = mod(vestir)
  const max = mod('lib/cinematic/omniMultiBloco0612.ts').OMNI_PROMPT_MAX_CHARS
  for (const n of [2400,2501,2678,12000,19990]) for(const inicio of ['A marble statue of Venus.', 'A nude woman in a bath.']){
    const prompt=(inicio+' 🌊 daylight'.repeat(n)).slice(0,n-2).replace(/[\uD800-\uDBFF]$/u,'x')+' .'
    assert.equal(prompt.length,n)
    const omni=vestirPedidoAoMotor({prompt},'fal-ai/gemini-omni/v1/text-to-video').input.prompt
    const k=vestirPedidoAoMotor({multi_prompt:[{prompt,duration:5}]},'kling/v4/text-to-video').input.multi_prompt[0].prompt
    for(const p of [omni,k]){
      assert.ok(p.includes(ROUPA_CLAUSULA),String(n))
      assert.doesNotMatch(p,/\bnude\b|[\uD800-\uDFFF]/iu)
      assert.match(p,/statue|woman/)
    }
    assert.ok(omni.length<=max && omni.length>Math.min(19000,n-50),n+' -> '+omni.length)
    assert.ok(Array.from(k).length<=512)
  }
}
function letreiro(mod) {
  const limpar=mod(autor).semLetreiro2912
  assert.equal(limpar('She spots a sign with text saying Exit and she opens the door.'),'She spots a sign and she opens the door.')
  assert.equal(limpar('He looks at text saying danger ahead and he turns away.'),'He looks at and he turns away.')
  assert.equal(limpar('A sign with text saying Lost and Found.'),'A sign.')
  assert.equal(limpar('A sign with text saying YOU AND I FOREVER.'),'A sign.')
  assert.equal(limpar('A sign with text saying Stop and wait and they turn around.'),'A sign and they turn around.')
  assert.equal(limpar('A sign with text saying "Exit and she opens the door".'),'A sign.')
  assert.equal(limpar("She reads the words saying DO NOT ENTER and doesn't open the door."),"She reads and doesn't open the door.")
  assert.equal(limpar('He sees text saying STOP AND WAIT and steps back.'),'He sees and steps back.')
  assert.equal(limpar('He sees text saying "STOP and wait" and steps back.'),'He sees and steps back.')
}
roupa(load)
letreiro(load)
const defeitos = [
  [mutar(ficha,'c.nomes.includes(p.nome)','true'),lista],
  [mutar(ficha,'c.nomes.includes(p.nome)',"c.nomes.includes(p.nome) && !(p.nome === 'Rosa' && curtos[i].plano.includes('alone'))"),lista],
  [mutar(ficha,'const gente = temGenteNaCamera2912(c.camera)','const gente = presentes.length > 0'),lista],
  [mutar(ficha,'if (!Array.isArray(c?.nomes))','if (!c?.nomes)'),invalida],
  [mutar(fiel,'const nomes = lista && daqui(conhecidos.map(f => f.nome))','const nomes = lista'),figurantes],
  [mutar(fiel,'alguem: nomes.length > 0 || maisGente()','alguem: true'),lista],
  [mutar(fiel,'alguem: nomes.length > 0 || maisGente()','alguem: nomes.length > 0'),figurantes],
  [mutar(fiel,'=> leitura?.humano ?? (leitura?.gente','=> (leitura?.gente'),figurantes],
  [mutar(fiel,'leitura?.gente || quemEsta','quemEsta'),figurantes],
  [mutar(fiel,'quemEstaNoPlano2612(acao, [], []).alguem','quemEstaNoPlano2612(acao, conhecidos, []).alguem'),figurantes],
  [mutar(fiel,'else if (lista && !t.includes','else if (false && !t.includes'),lista],
  [mutar(fiel,".replace(BOCA, '')",''),figurantes],
  [mutar(fiel,'Array.isArray(a.leitura.presentes)','true'),invalida],
  [mutar(fiel,'|| PARTE_DO_CORPO.test(v)','|| /boots/i.test(v) || PARTE_DO_CORPO.test(v)'),paridade],
  [mutar(autor,'if (oracao)','if (false)'),letreiro],
  [mutar(autor,'$/u.exec(m)\n    if (oracao)', '$/iu.exec(m)\n    if (oracao)'),letreiro],
  [mutar(vestir,'omni ? Infinity : ROUPA_TETO_PROMPT','ROUPA_TETO_PROMPT'),roupa],
  [mutar(autor,'t.replace(LETREIRO, m => {','t.replace(LETREIRO, m => { return "";'),letreiro],
]
for (const [i,[source,teste]] of defeitos.entries()) assert.throws(()=>teste(createOfflineLoader({source})),assert.AssertionError,'defeito '+i+' em '+teste.name+' não foi pego')
console.log(frases.length,'frases iguais à main sem leitura, listas, roupa e letreiro;',defeitos.length,'defeitos detectados')

// Uma cena de dez segundos atravessa a fronteira entre os dois pedidos de 15 s.
const falas = [
  'Every Friday the old boats return from the islands just before the last market closes its doors at sunset, just as the lights come on in every window.',
  'On a romantic first date two neighbors made a promise beside the river and everyone there still remembers what happened next, even after so many years away.',
  'At dawn the boats came back again and nothing on that small street ever looked quite the same to them.',
]
const acao = 'A man and a woman share a quiet dance under warm lanterns by the river.'
async function filmar30(pago,source = (_,s)=>s,semMarca=false) {
  const visuais = pago ? ['An old ferry enters a narrow channel at dusk.',acao,'A wooden boat floats under a stone arch at dawn.'] :
    ['Rosa opens her little bakery on a quiet morning.', 'Rosa pulls fresh bread from the oven and smiles.',
      'Rosa puts a loaf in a basket and shuts the door.',
      'Tomas stands alone on the empty wooden pier in the rain long after she left.',
      'Tomas looks down at the ocean and watches the waves.', 'Tomas turns alone and slowly walks up the wooden steps.']
  const historia = pago ? {ideia:'A romantic first date by the river in 2003.',falas,elenco:{protagonist:null,supporting:[]}} :
    {ideia:'A 3D animated short about a bakery. Rosa is a baker in a blue apron. Tomas is a fisherman in a yellow coat.',
    elenco:{protagonist:PESSOA('Rosa',{role_text:'baker',role_en:'baker',gender_if_stated:'female'}),
      supporting:[PESSOA('Tomas',{role_text:'fisherman',role_en:'fisherman',gender_if_stated:'male'})]},
    falas:['Rosa, the baker, opens her little bakery before the sun comes up.',
      'She bakes a loaf and checks the crust once more.',
      'Then she packs her bag and leaves for the market on the other side of the narrow river.',
      'Tomas, the fisherman, waits at the end of the pier in the rain.',
      'He watches the tide slowly rising over the pebbles below.',
      'He turns away and walks all the way up to the lighthouse.']}
  if (semMarca) visuais[2]=cadeira // Sem marcas, a rota junta as falas em quatro cenas.
  let leituras = 0
  const {r}=await filmar({...historia,visuais},{source,segundosDaVoz:28,email:'cliente@example.org',
    corpo:{duration:30,...(semMarca && {prompt:historia.falas.join(' ')}),look:pago?'photoreal':'animated3d',look_source:'create_film',...(pago?{engine:'hollywood',kling4_expected_engine:'kling4'}:{})},
    bancoDoCredito:()=>({claim_kling4_paid_scene:()=>({data:{code:'claimed'}}),finish_kling4_paid_scene:()=>({data:{code:'ok'}})}),
    diz(t,c) {
      if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions:visuais})
      if (/Hollywood-grade director/.test(t)) return JSON.stringify({genre:'documentary',hostFits:false,styleSheet:'Cinematic natural light',scenes:historia.falas.map((voiceover,i)=>({index:i+1,type:'support',seconds:10,voiceover,prompt:visuais[i]}))})
      if (/camera operator/.test(t)) {
        leituras++
        return JSON.stringify({cenas:JSON.parse(c.messages[1].content).cenas.map(({cena,CENA})=>{
          if (semMarca && CENA.includes(cadeira)) return {cena,nomes:[],camera:'nobody'}
          const nome = /Tomas|pier|waves|steps/.test(CENA)?'Tomas':'Rosa'
          return {cena,nomes:[nome],camera:nome+' alone'}
        })})
      }
      return null
    }})
  const posts=r.mundo.registro.filter(p=>p.tipo==='rede'&&p.metodo==='POST'&&/gemini-omni|kling/.test(p.url)).map(p=>p.corpo)
  assert.equal(posts.length,2)
  assert.equal(r.json.voiceover_script,historia.falas.join(' '))
  const claim = r.evento('cinematic_submission_claim')[0]?.response ?? r.json
  assert.equal(JSON.stringify(claim.scene_fal_inputs),JSON.stringify(posts))
  if(!pago) assert.equal(leituras,1,JSON.stringify([r.evento('quem_aparece_2812'),posts]).slice(0,2700))
  return posts
}
const ligarElenco = mutar('lib/cinematic/quemAparece2812.ts','CLIENTE_OMNI_ELENCO_2912: boolean = false','CLIENTE_OMNI_ELENCO_2912: boolean = true')
const omni = await filmar30(false,ligarElenco)
assert.match(JSON.stringify(omni[0].image_urls??[]),/folha-rosa/)
assert.match(omni[1].prompt,/Tomas stands alone/)
assert.doesNotMatch(JSON.stringify(omni[1]),/folha-rosa|Identity: Rosa|blue apron/i)
console.log('Omni 30 s, Rosa no bloco 1 e sem foto ou ficha no 2')
const semMarca = await filmar30(false,ligarElenco,true)
const linha = semMarca[1].prompt.split('\n').find(s=>s.includes(cadeira))
assert.ok(linha?.includes(semGente),semMarca[1].prompt)
assert.doesNotMatch(linha,/Identity:|blue apron|Mouth closed/)
assert.doesNotMatch(JSON.stringify(semMarca[1]),/folha-rosa/)
console.log('Omni 30 s sem marcador, cadeira sem ficha, foto de Rosa ou boca')
function cobertura(posts) {
  const p=posts[1].multi_prompt[0].prompt
  assert.match(p,/Side angle.*quiet dance under warm lanterns/,p)
  assert.match(p,/no children, no teenagers/)
  assert.ok(Array.from(p).length<=512)
}
const pago=await filmar30(true)
cobertura(pago)
const errado=await filmar30(true,mutar(rota,'cameraKling2912(acoesPagas2912','cameraKling2912(marcasPagas2912'))
assert.throws(()=>cobertura(errado),assert.AssertionError)
const { cameraKling2912, planoEscrito2912 } = load(autor)
const { prepareKling4PaidFilm } = load('lib/kling4PaidFilm.ts')
const { decidirRomanceAdulto, aplicarRomanceAdulto } = load('lib/cinematic/romanceGuard.ts')
for(const [estilo,epoca,pedido,transicao] of [
  ['Photoreal film.', '', '', false],
  ['','Period setting: 1920 (1920s).','',true],
  ['3D animated film.','','A romantic first date between two women.',false],
  ['Photoreal film.','Period setting: 2000 (2000s).','A romantic first date.',true],
]){
  const romance=decidirRomanceAdulto(pedido)
  const marca='Two adults walk under the arches at sunrise.'+(transicao?' Transition to a close-up of a silver ring on the table.':'')
  const prompt=planoEscrito2912(aplicarRomanceAdulto(marca,romance),[estilo,epoca].join(' ').trim(),450,romance)
  const [,b]=prepareKling4PaidFilm({seconds:30,narration:falas.join(' '),scenes:[{prompt,seconds:30}],camera:cameraKling2912([marca],romance)})
  const p=b.input.multi_prompt[0].prompt
  assert.match(p,transicao?/Side angle.*silver ring/:/Side angle.*walk under the arches/)
  if(romance.ativo) assert.match(p,/no children, no teenagers/)
  if(epoca) assert.ok(p.includes(epoca))
  if(estilo) assert.ok(p.includes(estilo))
}
console.log('Kling pago 30 s + 4 combinações, mutante da câmera morto')

// Gerados localmente executando o mesmo simulador com os módulos da base 82cb0b9a2.
// A prova no CI não depende de ter o histórico Git disponível.
const hashBase = {
 '60-photoreal':'85a5cf52da6c87522b97e595b141561e0eb1eec47399d56da49edbc73a8c41af',
 '15-animated3d':'afbc9394ece098c578c9bdd1ac7e61d8978bd1c3b87c7fb17d4720c50c52ed88',
 '15-photoreal':'9fa6bfbf651d75a000bea56fd19a07b0dc2d8fddf8072083461629bb7b516700',
}
const off=(f,t)=>f.endsWith('/speechImageAlign.ts') ? t.replace("'off' = 'internal'","'off' = 'off'") : t
const longo={...NADIA,visuais:NADIA.visuais.map((_,i)=>'night bus stop '+i),falas:NADIA.falas.map((t,i)=>t+' '+['The old station is quiet and there are no more travelers.','The lights above the street start to flicker one by one.','Every night the same thing happens on the same seat.','She has driven this road for more than twenty years.','There is a sudden chill in the air.','The last of the lights flickers and goes out.',''][i])}
const desenho={...ORIN,falas:ORIN.falas.slice(0,3),visuais:['bear on hill','kite in grass','bear runs']}
for(const [h,duration,look,cru] of [[longo,60,'photoreal',false],[desenho,15,'animated3d',false],[CURTA,15,'photoreal',true]]){
 async function executar(source){
  const {r}=await filmar(h,{source,email:'cliente@example.org',segundosDaVoz:duration-2,
    corpo:{duration,look,look_source:'create_film',...(cru?{prompt:h.falas.join(' ')}:{})},diz(t){
      if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions:h.visuais})
      return null
    }})
  const pedidos=r.mundo.registro.filter(x=>x.tipo==='rede'&&x.metodo==='POST'&&/gemini-omni|kling/.test(x.url)).map(x=>x.corpo)
  assert.equal(pedidos.length,duration/15)
  assert.doesNotMatch(JSON.stringify(r.mundo.registro),/human_visible/)
  return JSON.stringify([pedidos,r.json.voiceover_script,r.json.credits_charged])
 }
 const chave = duration+'-'+look
 const bytes = await executar(off)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hashBase[chave],chave)
 console.log(chave,'OFF = 82cb0b9a2')
}
