import assert from 'node:assert/strict'
import { fotosGemini, conferirFotos, noAr } from './test-support/fotos-gemini-0201.mjs'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import crypto from 'node:crypto'
import { syncBuiltinESMExports } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { CURTA, G, B, ORIN, comChaves, FIGURAS, filmar, img, lf, puro } from './test-support/filme-com-ficha-2712.mjs'

const rota = 'app/api/generate-video-cinematic/route.ts', caminho = 'lib/cinematic/fotoBaseBasta3112.ts'
const load = createOfflineLoader({ mocks: { '@/lib/serverEvents': {} } })
const pessoa = { nome: 'Nadia', tipo: 'humano', canonica: 'Nadia, a 44-year-old woman in a blue uniform' }
const filme = { elenco: [pessoa], curto: true, casa: true }
const a = img('inicio'), b = img('ficha'), boa = G('female', 'middle_aged')
const ver = (figuras = [boa], pictures = 1) => JSON.stringify({ figures: figuras, pictures })
function prova(abrir) {
  const aceita = (op = {}, modo, vistos = [ver()], ficha = pessoa) => {
    const x = abrir({ ...filme, ...op }, modo)
    if (!x) return false
    for (const texto of vistos) x.ler(a, texto)
    x.ler(b, ver())
    return x.basta(a, ficha, null, false)
  }
  assert.equal(aceita(), true)
  assert.equal(aceita({ casa: false }, 'public'), true)
  assert.equal(aceita({}, 'off'), false)
  for (const op of [{ casa: false }, { curto: false }, { elenco: [pessoa,pessoa] },
    ...['herdado','estrela','pessoal','infantil'].map(k => ({ [k]: true }))]) assert.equal(aceita(op), false)
  for (const outra of [B('bear'), B('other'), B('unknown'), G('male','middle_aged'), G('female','child'), G('female'), G('unclear','middle_aged')]) {
    assert.equal(aceita({}, undefined, [ver([outra])]), false)
    assert.equal(aceita({}, undefined, [ver([outra]), ver()]), false)
  }
  for (const leituras of [[], ['{}'], ['?'], [ver([],1)], [ver([boa, boa])], [ver([boa],2)]]) assert.equal(aceita({}, undefined, leituras), false)
  for (const canonica of ['Nadia, a woman with her dog', 'Nadia, a group of women','Nadia, mysterious']) assert.equal(aceita({}, undefined, [ver()], { ...pessoa, canonica }), false)
  assert.equal(aceita({}, undefined, [ver()], { ...pessoa, nome:'Two women' }), false)
  assert.ok(aceita({}, undefined, [ver([B('dog')])], { nome: 'Rui', tipo: 'animal', canonica: 'Rui, a small dog' }))
}
prova(load(caminho).observarBase3112)
const muda = (s,de,para) => { assert.equal(s.split(de).length, 2, de); return s.replace(de, () => para) }
const mutantes = [
  ["modo === 'public'",'false'], ["modo === 'internal'",'true'], [' && f.casa',''], ['!f.curto','false'],
  ...['herdado','estrela','pessoal','infantil'].map(k => ['f.'+k,'false']), ['f.elenco.length !== 1','false'],
  ['e.varios || ',''], ['e.seres?.length !== 1','false'], ['v.imagens !== 1','false'], ['v.figuras?.length !== 1','false'],
  ['pessoa.ser === e.seres![0]','true'], ['pessoa.sexo && ',''], [' && pessoa.idade',''], ['!difere2612','difere2612'],
  ['.every(v','.some(v'], ['vistas.get(url)?.every','[...vistas.values()].at(-1)?.every'], [' === true',' !== false'],
]
for (const [de,para] of mutantes) {
  const alterado = muda(lf(caminho),de,para)
  const m = createOfflineLoader({ source: (f,t) => f === caminho ? alterado : t })(caminho)
  assert.throws(() => prova(m.observarBase3112), undefined, de)
}

const recorte = (inicio,fim) => {
  const s = lf(rota), i = s.indexOf(inicio), j = s.indexOf(fim,i)
  assert.ok(i > 0 && j > i)
  return s.slice(i,j)
}
const preparacao = recorte('const base3112 = typeof observarBase3112', 'const contaRetrato2712 =')
const bloqueios = ['falaExigida2412','bancoProvaStills','qualidadeHerdada','herancaPersonagem0612','filmCompleteId',
  'seriesParentVideoId0612','estrelaAtiva','estrelaFicha','customLead','castRequest','privatePair','ensaioPersonagemFixo']
const padrao = { observarBase3112:load(caminho).observarBase3112, fotosDeTexto3112:new Set(), lerFolhas2612:true,
  fotoComFichaLigada2612:()=>true, casa2612:false,casaExata0212:true,contaDaCasaNoEnsaio2412:null,
  kling4TrialCandidate:true, duration:15, aspectRequested:'9:16', body:{},desenhoInfantil:{ativo:false},elencoDoAjuste:[pessoa],
  ...Object.fromEntries(bloqueios.map(k=>[k,false])) }
const entradaDaBase = (texto, op) => new Function(...Object.keys(padrao), texto+';return !!base3112')(...Object.values({...padrao,...op}))
const portas = [
  ...bloqueios.map(k=>[k,'false',{[k]:true}]),
  ['body.characterId','false',{body:{characterId:'proprio'}}],['desenhoInfantil.ativo','false',{desenhoInfantil:{ativo:true}}],
  ['duration === 15','true',{duration:30}],["aspectRequested === '9:16'",'true',{aspectRequested:'16:9'}],
  ['kling4TrialCandidate','true',{kling4TrialCandidate:false}],['lerFolhas2612','true',{lerFolhas2612:false}],
  ...['curto','conferente'].map(k=>["fotoComFichaLigada2612('"+k+"', casa2612)",'true',{fotoComFichaLigada2612:n=>n!==k}]),
  ['&& fotosDeTexto3112 &&','&&',{fotosDeTexto3112:null}],
  ['casaExata0212','true',{casaExata0212:false}],['!!contaDaCasaNoEnsaio2412','false',{casaExata0212:false,contaDaCasaNoEnsaio2412:true},true],
]
assert.ok(entradaDaBase(preparacao,{}))
for(const [de,para,op,esperado=false] of portas) {
  assert.equal(entradaDaBase(preparacao,op),esperado,de)
  assert.notEqual(entradaDaBase(muda(preparacao,de,para),op),esperado,de)
}
const trecho = recorte('const primeira3112 = sceneStills[0]', 'const semFoto2612 =')
function decide(s) {
  const js = ts.transpileModule(s, { compilerOptions: {target:ts.ScriptTarget.ES2022} }).outputText
  const mundo = { sceneStills:[a], base3112:{ basta:()=>true }, curto2712:true, vaiAFolha2712:false,
    fotosDeTexto3112:new Set([a]), filaP:[{indice:0}], folhasDoFilme2612:{aceitas:new Set(['Nadia'])}, elencoP:[pessoa],
    bancoProvaCriticoFlux:[{cena:1}], stillFoiAprovado:()=>true, generoPeloNome:()=>null, isStylizedLook:()=>false, styleAnchor:{},
    folhasReprovadas2411:new Set(),folhaDe:new Map(),qualitySnapshot:{},retrato2712:{url:b,publicar:()=>{}} }
  const aplicar = new Function(...Object.keys(mundo), js+';return !!basta3112')
  for (const op of [{base3112:null},{curto2712:false},{vaiAFolha2712:true},{fotosDeTexto3112:new Set()},
    {filaP:[{indice:1}]},{folhasDoFilme2612:{aceitas:new Set()}},{bancoProvaCriticoFlux:[{cena:2}]},
    {folhasReprovadas2411:new Set(['Nadia'])},
    {stillFoiAprovado:()=>false},{base3112:{basta:()=>false}}]) assert.equal(aplicar(...Object.values({...mundo,...op})),false)
  assert.equal(aplicar(...Object.values(mundo)),true)
  assert.deepEqual([mundo.filaP.length,mundo.folhaDe.get('Nadia'),mundo.qualitySnapshot.characterReferences,mundo.retrato2712],[0,a,[{nome:'Nadia',url:a}],{url:null}])
}
decide(trecho)
const fios = ['curto2712 && ', '!vaiAFolha2712 && ', 'fotosDeTexto3112?.has(primeira3112) && ', 'filaP[0]?.indice === 0 && ',
  '!folhasReprovadas2411.has(elencoP[0].nome) &&',
  'folhasDoFilme2612.aceitas.has(elencoP[0].nome) &&','r.cena === 1 && ', 'stillFoiAprovado(r, primeira3112)', 'filaP.shift()',
  'folhaDe.set(elencoP[0].nome, primeira3112)', 'delete retrato2712.publicar', 'retrato2712.url = null']
for(const de of fios) {
  const m = muda(trecho,de,de.startsWith('stillFoi')?'true':'')
  assert.throws(()=>decide(m),assert.AssertionError,de)
}

function fatia(texto, nome, escopo) {
  const js = ts.transpileModule(texto, {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  return new Function(...Object.keys(escopo), js+';return '+nome)(...Object.values(escopo))
}
const retrato = recorte('const contaRetrato2712 =','// KINEO-FICHA-FIEL-2612')
function mostrar(texto) {
  for (const [base3112,tagFacelessPresente] of [[null,false],[{},false],[null,true]]) {
    const retrato2712={url:null}, vistos=[]
    const contar=fatia(texto,'contaRetrato2712',{base3112,retrato2712,tagFacelessPresente,kling4TrialCandidate:true,
      STILL_CRITIC_EVENTO:'foto',user:{id:'u'},generationId:'g',writeServerEvent:async e=>vistos.push(e)})
    const tela=()=>puro(fotosAprovadas2712(vistos).fotos)
    contar('PASS',b)
    assert.deepEqual(tela(),base3112 || tagFacelessPresente?[]:[{cena:0,url:b}])
    contar('DESCARTADA',b,'fora_do_filme')
    assert.deepEqual(tela(),[])
    if(base3112) assert.deepEqual(puro(fotosAprovadas2712(vistos.slice(0,1)).fotos),[])
  }
}
const semFoto = recorte('const semFoto2612 =','if (curto2712 && !vaiAFolha2712) for')
function conversa(texto) {
  for (const falado of [true,false]) for (const vaiAFolha2712 of [true,false]) {
    const op={folhaDe:new Map([['A',a],['B',b]]),folhasDoFilme2612:{aceitas:new Set(['A'])},
      fotoComFichaLigada2612:()=>false,casa2612:false,curto2712:true,vaiAFolha2712,...(falado && {falaComFolha3112:true})}
    const pular=fatia(texto,'semFoto2612',op)
    for(const indice of [0,1,2]) assert.equal(pular({indice,nomes:['A','B']}),falado && (vaiAFolha2712 || indice>0))
    assert.equal(pular({indice:0,nomes:['A']}),vaiAFolha2712)
    assert.equal(pular({indice:0,nomes:['C']}),false)
  }
}
conversa(semFoto)
for(const para of ['false','true']) {
  assert.throws(()=>conversa(muda(semFoto,"typeof falaComFolha3112 !== 'undefined' && falaComFolha3112",para)),assert.AssertionError)
}
const { valorFotos3112 } = load('lib/cinematic/custoFotos3112.ts')
const { prazoFotos3112 } = load('lib/cinematic/soAFotoQueVai2712.ts')
assert.deepEqual([prazoFotos3112(29999,2),prazoFotos3112(30000,2),prazoFotos3112(Infinity,2,299),prazoFotos3112(Infinity,2,300)],[0,20000,0,50000])
const { cabemPerdas3112 } = load('lib/limiteCampanha3012.ts')
for (const [pais,teto] of [['BR',20000],['US',60000]]) for(const excesso of [0,1]) {
  const evento = (etapa,fotos_milliusd) => ({session_id:'x',metadata:{etapa,fotos_milliusd}})
  const eventos = [evento('inicio',60),evento('queda',300),evento('queda',300),{session_id:'x',metadata:{cost_usd:3.78}}]
  const filmes = [{job_id:'x',country:pais,reserved_milliusd:2355},{job_id:'y',country:pais,reserved_milliusd:teto-4140+excesso}]
  const db = {from(t){
    const data=t==='events'?eventos:filmes
    return { select(){return this}, eq(){return this}, in(k,v){assert.ok(v.includes('custo_fotos_3112'));return this},
      gte(){return this},gt(){return this},then(ok){ok({data,count:data.length})} } }
  }
  assert.equal(await cabemPerdas3112(db,pais,'2026-12-31'),!excesso)
  assert.equal(await cabemPerdas3112(db,pais,'2026-12-31',undefined,150),false)
}
console.log('OK',mutantes.length+fios.length+portas.length,'mutantes, prazo e soma das imagens')

const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const referencia = 'lib/cinematic/referenciaUnica2411.ts'
const semReferencia = t => muda(t, "REFERENCIA_UNICA_2411: ModoReferenciaUnica2411 = 'public_humano'", "REFERENCIA_UNICA_2411: ModoReferenciaUnica2411 = 'off'")
const chaves = Object.fromEntries(['retrato','folha','blocos','curto','cedo','conferente','texto'].map(k=>[k,'off']))
const fechadas = (f,t) => f === FIGURAS ? comChaves(t,chaves) : f === caminho ? t.replace("= 'internal'","= 'off'") : t
const curta = { ...CURTA, falas: ['Nadia, the driver, leaves the terminal every night with one empty seat.', 'Nadia checks it twice, and it is always warm.', 'Then the bell rings once, and Nadia looks back at the door.'] }
const par = { ...ORIN, falas:[...ORIN.falas.slice(0,2),'When the sky clears, the kite lands softly beside Orin.'], visuais:[ORIN.visuais[0],ORIN.visuais[2],ORIN.visuais.at(-1)] }
const dupla = { le: n => ({medium:'3d_animation', who:B(/kite/.test(n)?'thing':'bear')}), olha:()=>({medium:'3d_animation',people_visible:0,figures:[B('bear'),B('thing')]}) }
const rodar = (h, { foto = false, interno = false, source = (f,t)=>t, ...o }={}) =>
  filmar(h,{ corpo:{duration:15,...(interno && {como_cliente:true,motor_0201:'gemini'})}, ...(interno && {email:casa}),
    source:(f,t)=>f === referencia && foto ? semReferencia(source(f,t)) : source(f,t), ...(h === par && dupla), ...o })
const { fotosAprovadas2712 } = load('lib/growth/fotosDaEspera2712.ts')
mostrar(retrato)
assert.throws(()=>mostrar(muda(retrato,'&& tagFacelessPresente)','&& false)')),assert.AssertionError)
for(const para of ['kling4TrialCandidate','false']) {
  assert.throws(()=>mostrar(muda(retrato,"typeof base3112 !== 'undefined' && base3112",para)),assert.AssertionError)
}
const { filmQualityFromBirth } = load('lib/filmComplete/qualityInheritance.ts')
const { cenasDoTrialParaPortao2212 } = load('lib/freeRedo/kling4Scene.ts')
const { traduzirVidu3112 } = load('lib/cinematic/reservaVidu3112.ts')
const tela = x => x.r.evento('cinematic_still_critic').map(metadata=>({metadata}))

// A mesma fila, o mesmo relógio e a mesma sequência de ids nos dois POSTs.
async function comparaOff() {
  const sha = '6b45f5718ca2d7d79934116ef42a8a23464dbe1c'
  const arquivos = [rota, FIGURAS, 'lib/limiteCampanha3012.ts', ...['acompanharVidu3112','criticoStill','geminiNaEsteiraAsync2511',
    'olhoDoConferente2712','personagemAjusteServer','soAFotoQueVai2712','soAFotoQueVaiServer2712'].map(f=>'lib/cinematic/'+f+'.ts')]
  let dados = execFileSync('git',['cat-file','--batch'], { input:arquivos.map(f=>sha+':'+f+'\n').join(''),maxBuffer:8_000_000 })
  const originais = new Map()
  for(const arquivo of arquivos) {
    const i = dados.indexOf(10), n = Number(dados.subarray(0,i).toString().split(' ')[2])
    assert.ok(n > 0,arquivo)
    originais.set(arquivo,dados.subarray(i+1,i+1+n).toString().replace(/\r\n/g,'\n'))
    dados = dados.subarray(i+n+2)
  }
  let id
  const uuid = crypto.randomUUID, data = Date, agora = data.now()
  try {
    globalThis.Date = class extends data { constructor(...a){ super(...(a.length ? a : [agora])) } static now(){ return agora } }
    crypto.randomUUID = () => '00000000-0000-4000-8000-'+String(++id).padStart(12,'0')
    syncBuiltinESMExports()
    const bytes = async source => {
      id=0
      const {r}=await rodar(curta,{source})
      return JSON.stringify([r.mundo.registro.filter(x=>!['log','aviso','erro'].includes(x.tipo)),r.status,r.json,r.tabelas.events,r.credito,r.saldo])
    }
    const anterior = await bytes((f,t)=>originais.get(f) ?? t), novo = await bytes(fechadas)
    const buffer = Buffer.from(anterior), i = Buffer.from(novo).findIndex((v,i)=>v!==buffer[i])
    assert.ok(i < 0 && anterior.length===novo.length,'OFF divergiu no byte '+i)
    console.log('OFF',sha,Buffer.byteLength(novo),'bytes iguais')
  } finally { globalThis.Date=data; crypto.randomUUID=uuid; syncBuiltinESMExports() }
}
if (process.env.COMPARAR_FICHA_3112) await comparaOff()
if (process.env.COMPARAR_FICHA_3112 === 'so') process.exit(0)
const parte = process.env.FICHA_CASOS
assert.ok(!parte || ['base','historia','recusa'].includes(parte))
const primeira = img('base-1-1')
const assinado = x => x.r.claim.find(e=>e.metadata?.response)?.metadata.response
const entrada = x => assinado(x).scene_fal_inputs[0]
// Tempos do ensaio, em segundos. O juiz do plano precede as bases. As imagens da mesma rodada correm juntas.
const resumo = (x, antecipada) => {
  const flux = 4, leitura = 2.5, juiz = 7, nano = 20
  const bases = x.de('base').length, retratos = x.de('folha').length, fotos = x.de('cena').length
  const base = juiz + flux + leitura
  const ficha = antecipada ? Math.max(juiz,flux) + leitura : base + flux
  const envio = Math.max(base,ficha) + (fotos ? nano + leitura : 0)
  return { envio, flux:bases + retratos, nano:fotos, leituras:x.leituras.length, mil:valorFotos3112(bases + retratos,fotos) }
}
if (!parte || parte==='base') {
  const ensaio = await rodar(curta,{foto:true,interno:true})
  console.log('Base',resumo(ensaio,true))
  assert.deepEqual(ensaio.de('cena'),[],JSON.stringify([ensaio.refs,ensaio.leituras,ensaio.r.json.quality_snapshot?.characters]))
  assert.equal(entrada(ensaio).image_url,primeira)
  conferirFotos(fotosGemini((await rodar(curta,{foto:true,interno:true,source:noAr})).r),fotosGemini(ensaio.r))
  assert.deepEqual(assinado(ensaio).abertura_3112,{url:primeira,de:'texto'})
  assert.equal(ensaio.r.json.abertura_3112, undefined)
  assert.equal(tela(ensaio).some(x=>x.metadata.cena===0),false)
  assert.deepEqual(puro(fotosAprovadas2712(tela(ensaio)).fotos),[{cena:1,url:primeira}])
  assert.deepEqual(ensaio.refs,[['Nadia','base-1-1']])
  assert.equal(ensaio.r.json.kling4_trial.reserva_com_fotos_2712,undefined)
  for (const op of [{olha:n=>/^base/.test(n)?{figures:[]}:{}},{olha:n=>/^base/.test(n)?{figures:[G('male','middle_aged')]}:{}},{olha:n=>/^base/.test(n)?{anatomy_defect:true}:{}}]) {
    const x = await rodar(curta,{foto:true,interno:true,...op})
    assert.ok(x.de('cena').length >= 1)
    assert.notEqual(entrada(x).image_url,primeira)
    conferirFotos(fotosGemini((await rodar(curta,{foto:true,interno:true,...op,source:noAr})).r),fotosGemini(x.r))
  }
}
if (!parte || parte==='historia') for(const [h,foto] of [[curta,true],[curta,false],[par,false]]) {
  const x = await rodar(h,{foto}), y = await rodar(h,{foto,source:fechadas})
  console.log('Simulação',resumo(y,false),resumo(x,true))
  conferirFotos(fotosGemini((await rodar(h,{foto,source:noAr})).r),fotosGemini(x.r))
  const r = assinado(x), u = entrada(x), v = traduzirVidu3112(u)
  assert.equal(v.ok,true,JSON.stringify(v.ok || v.motivo))
  assert.deepEqual(puro(v.pedido.input.reference_image_urls ?? [v.pedido.input.image_url]),u.image_urls ?? [u.image_url])
  assert.equal(r.abertura_3112,undefined)
  assert.equal(x.de('cena').length,h===curta && !foto ? 0 : 1)
  assert.deepEqual(x.r.credito,y.r.credito)
  const salvo = filmQualityFromBirth({sourceGenerationId:r.quality_snapshot.sourceGenerationId,response:r})
  assert.deepEqual(puro(salvo.characterReferences),r.quality_snapshot.characterReferences)
  const clipe = 'https://fixture.invalid/filme.mp4'
  const cenas = cenasDoTrialParaPortao2212({response:r,falModels:[r.fal_model],authorizedCompletedUrls:[clipe]}, {elements:[{type:'video',track:2,source:clipe,duration:15,time:0}]})
  assert.equal(cenas.length,3)
  assert.ok(cenas.slice(1).every(c=>c.fotoComFolha))
}
if (!parte || parte==='recusa') {
  const idea='A baker finds a note hidden inside a flour sack'
  const {script}=await load('lib/cinematic/escritorDeDialogo2511.ts').escreverDialogo2511({
    ideia:idea,segundos:15,regua:'cliente',chamar:async()=>JSON.stringify({
      speakers:[{role:'baker',name:'',age:45,gender:'woman',look:'curly brown hair and a white apron'}],
      shots:['Wait, there is a note hidden in here.','Meet me at the old mill late tonight.','Nobody has been there for over ten years.','Well, I am going there anyway. Tonight.']
        .map((line,i)=>({cue:'Baker '+['opening the flour sack','reading the note slowly','looking out of the window','putting on her coat'][i],lines:[{speaker:'Baker',line}]}))
    })})
  assert.ok(script)
  for(const recusa of [false,true]){
    const r=await pedirFilme({email:'a@example.org',idea,script,corpo:{look:'photoreal'},iaAntes:t=>{
      if(/You look at ONE picture of a character/.test(t)) return recusa?JSON.stringify({medium:'photo',characters:1,who:B('bear')}):'nada'
    }})
    assert.deepEqual([r.status,r.fala,r.credito],[200,'falado',[-10]],JSON.stringify(r.json).slice(0,160))
    const folha=r.evento('cinematic_character_sheet')[0]
    assert.deepEqual([folha.folhas_refeitas,folha.folhas_sem_leitura],[Number(recusa),Number(!recusa)])
    assert.equal(r.pedidos.filter(p=>/nano-banana/.test(p.url)).length,0)
    assert.equal(r.pedidos.find(p=>/gemini-omni/.test(p.url))?.corpo.image_urls.length,1)
  }
  const x = await rodar(par,{recusaDoMotor:1})
  const r = assinado(x)
  assert.match(r.fal_model,/vidu\/q4\//)
  assert.equal(entrada(x).image_url,img('cena-1-1'))
  assert.deepEqual(x.de('cena'),['cena-1-1'])
  assert.equal(r.kling4_trial.reserva_com_fotos_2712.fotos.length,2)
}
if (!parte || parte==='recusa') for(const op of [{le:()=>null},{le:()=>({who:G('male','middle_aged')})},
  {source:(f,t)=> f===rota ? t.replace('comPrazo2812(leitura, 30_000)','Promise.resolve(null)') : t}]) {
  const x=await rodar(curta,op)
  assert.equal(x.video.length,1)
  assert.ok(x.de('cena').length===3 || entrada(x).image_url===primeira)
  assert.ok(!tela(x).some(q=>q.metadata.cena===0))
}
console.log('OK', parte ?? 'abertura, espera, reserva, herança e refazer')
