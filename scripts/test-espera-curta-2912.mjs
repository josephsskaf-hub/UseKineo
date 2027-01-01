// node scripts/test-espera-curta-2912.mjs • só Git local e serviços simulados
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar, PESSOA } from './test-support/filme-com-ficha-2712.mjs'
import { desligado0101, mainDesligada0101 } from './test-support/modos-historia-0101.mjs'

const rota = 'app/api/generate-video-cinematic/route.ts'
const segunda = process.argv.includes('--dois')
const base = new Map([rota, 'lib/cinematic/sujeitoTodosMotores.ts', 'lib/audioNoClique.ts'].map(f =>
  [f, execFileSync('git', ['show', (segunda ? '53a75fb61:' : '6649a597a:') + f], { encoding: 'utf8', maxBuffer: 4e6 })]))
const origem = modo => (f, t) => {
  if(modo === 'base') return desligado0101(f,base.get(f) ?? t)
  if(f !== 'lib/velocidade2912.ts') return desligado0101(f,t)
  if(modo === 'on') return t
  return segunda ? t.replace(/(rota|entrega|medida): true/g, '$1: false') : t.replaceAll(': true,', ': false,')
}
const load = createOfflineLoader()
const { planoDescartado2912 } = load('lib/create/planoDescartado2912.ts')
const { deriveGlobalStyle } = load('lib/broll/visual-consistency.ts')
const { splitScriptToScenes } = load('lib/broll/scene-splitter.ts')

const historias = [
  ['en','Mira and the clock','Mira found a tiny clock under the old stone bridge.','Each time she turned its silver key the river stopped.','She turned it back and the boats moved again.'],
  ['es','La última ola','Una ola azul dejó una caja de madera sobre la arena.','La caja se abrió sola cuando salió la luna llena.','Dentro brillaba un pequeño mar con sus propias olas.'],
  ['fr','Mira et le miroir','Mira a trouvé un petit miroir derrière la vieille maison.','Le miroir montrait une forêt couverte de neige en plein été.','Elle a touché la vitre et la neige a fondu.'],
  ['de','Der gelbe Zug','Ein gelber Zug rollte langsam durch das lange dunkle Tal.','Am ersten Tunnel ging plötzlich das Licht im ganzen Tal aus.','Dann leuchtete der Zug wie ein Stern in der Nacht.'],
  ['ar','ميرا والبحر','وجدت ميرا على الشاطئ صندوقا صغيرا من الخشب الأزرق.','سمعت صوت البحر يخرج من الصندوق مع كل موجة جديدة.','عندما فتحته طار قارب من الورق فوق الماء بهدوء.'],
  ['en','A green kite','A green kite drifted above the empty field at sunrise.','Its golden tail caught the first drops of the rain.','The kite sailed through the clouds and vanished into blue.'],
  ['es','Mira y la luz','Mira guardó una pequeña luz en un frasco de cristal.','Al cerrar la tapa se apagaron las estrellas del cielo.','Abrió el frasco y las estrellas volvieron a brillar.'],
  ['fr','Le jardin','Une petite graine a poussé au milieu des pierres du jardin.','Ses feuilles se sont ouvertes sous la pluie du matin.','Le soir une fleur rouge a recouvert toutes les pierres.'],
  ['de','Mira im Wald','Mira fand einen kleinen goldenen Schlüssel im tiefen grünen Wald.','Hinter dem alten Baum stand eine Tür aus hellem Holz.','Sie öffnete die Tür und sah den blauen Himmel.'],
  ['ar','القطار الأخير','عبر قطار صغير الجسر القديم في ساعة متأخرة من الليل.','أضاءت نوافذ القطار الطريق المظلم بين الأشجار العالية في الوادي.','ثم اختفى القطار خلف الجبل وعاد الهدوء إلى الوادي.'],
  ['en','Mira in the bakery','Mira opened the old bakery before the sun came up.','She found a tiny bird asleep beside the warm oven.','She opened the window and the bird flew away.'],
  ['en','The harbor','An empty wooden boat drifted slowly past the old lighthouse.','A sudden wave brought the boat back to the harbor.','The long rope caught on the wooden dock again.'],
]
function caso(i) {
  const [language, ideia,...falas] = historias[i]
  const pessoa = i%2===0, desenho = i%3===1, duration = i===10 ? 30 : i===11 ? 60 : 15
  if (duration>15) falas.push('A soft light passed through the clouds over the shore and into the quiet street.', 'A gust of wind left a single feather on the ground next to the door.', 'The morning mist slowly disappeared over the distant hills in the first light of dawn.')
  if (duration===60) [
    'The old sail had been folded and tied with a long red ribbon.',
    'The wind pushed the bow between the tall posts along the silent pier.',
    'The water was still dark and perfectly smooth around the small wooden boat.',
    'A single beam of light swept slowly across the small cabin.',
    'The feather was white with a little patch of gold.',
    'The tide carried the empty boat out again.'
  ].forEach((s,j)=>{falas[j]+=' '+s})
  const elenco = { protagonist: pessoa ? PESSOA('Mira', {gender_if_stated:'female'}) : null, supporting:[] }
  const visuais = falas.map((_,j) => (pessoa?'Mira stands near':'A close view of') + ' the ' + ['wooden gate','open window','blue river','coast','feather','hills'][j])
  const corpo = {duration, language, script_mode:i<5?'ai':'verbatim', vertical:'story', ...(desenho?{look:'animated3d',look_source:'create_film'}:{})}
  const script = falas.map((s,j)=>['HOOK','MICRO REWARD 1',falas.length===3?'PAYOFF':'MICRO REWARD 2','MICRO REWARD 3','ESCALATION','PAYOFF'][j]+': [Pexels: '+visuais[j]+'] '+s).join('\n\n')
  return {h:{ideia, falas, visuais, elenco}, corpo, script, pago:i>=5}
}
async function executar(i,modo,extra={}) {
  const {h,corpo,script,pago}=caso(i)
  const f={review:false,mode:'cinematic_ai',engine:'seedance',clips:0,seconds:corpo.duration,script,scriptMode:corpo.script_mode,niche:corpo.vertical,especial:false}
  if(corpo.duration>15){
    const completa={globalStyle:deriveGlobalStyle(f.niche,'energetic',script),scenes:splitScriptToScenes(script).map((_,j)=>({sceneNumber:j+1,brollPrompt:'A cinematic picture of '+h.visuais[j],shotType:'wide',negativePrompt:'text'}))}
    const plano=(segunda || modo==='on') && planoDescartado2912(f) || completa
    assert.equal(plano!==completa,(segunda || modo==='on') && i===10)
    Object.assign(corpo,{brollScenes:plano.scenes,globalStyle:plano.globalStyle})
  }
  // As duas revisões históricas precedem o aviso de montagem na URL do motor.
  const ler=extra.source ?? origem(modo)
  const source=(f,t)=>f==='lib/cinematic/terminaSemAba3112.ts'
    ? ler(f,t).replace("TERMINA_SEM_A_ABA_3112: Modo3112 = 'public'","TERMINA_SEM_A_ABA_3112: Modo3112 = 'off'") : ler(f,t)
  const {r}=await filmar(h,{corpo,script,...(!pago?{perfil:{}}:{}),...extra,source})
  const envios = r.pedidos.filter(x=>x.metodo==='POST'&&x.url.includes('fal.run/')).map(x=>[x.url,x.corpo])
  const motor=envios.filter(([url])=>/gemini-omni|kling|seedance|minimax/.test(url)&&!url.includes('speech'))
  const fotos=envios.filter(([url])=>/flux|nano|imagen/.test(url))
  // Voz e fotografia podem inverter a ordem entre si. Dentro de cada
  // serviço, comparar também a ordem e o número de pedidos, sem reescrever bytes.
  const outros=envios.filter(e=>!motor.includes(e)&&!fotos.includes(e))
  assert.ok(motor.length && r.json.voiceover_script && r.credito.length===1 && r.credito[0]<0,JSON.stringify([i,r.status,r.credito,envios.map(x=>x[0])]))
  if(i===10)assert.ok(r.evento('broll_plan_descartado').length)
  if(i===11)assert.equal(r.evento('broll_plan_descartado').length,0)
  const voz=r.mundo.registro.filter(x=>x.tipo==='voz').map(x=>x.corpo)
  if (segunda) {
    if (modo === 'on') {
      const t = r.json.espera2912
      assert.ok(t?.ate_envio_ms >= 0 && t?.rota_envio_ms >= 0, 'faltou o relógio do envio')
      assert.equal(t.rota_ms, Object.entries(t).filter(([k])=>k.startsWith('rota_') && k!=='rota_ms').reduce((s,[,n])=>s+n,0))
    } else assert.equal(r.json.espera2912, undefined)
  }
  if (modo==='on' && i===1) console.log('ordem por serviço',envios.map(([url])=>url))
  return {motor,fotos,outros,fala:r.json.voiceover_script,voz,cobranca:[r.credito,r.json.credits_charged,r.saldo,r.tabelas.credit_debits.map(d=>[d.render_id,d.amount,d.cost,d.refunded_at])]}
}
function igual(a,b) {
  for(const k of Object.keys(a)){
    const x=JSON.stringify(a[k]),y=JSON.stringify(b[k])
    if(x===y) continue
    let j=0
    while(x[j]===y[j])j++
    assert.fail(k+' difere no índice '+j+' '+x.slice(j,j+100)+' / '+y.slice(j,j+100))
  }
}
let fotos=0
// Cada simulação cria contextos VM para toda a rota. Libere o lote anterior
// antes de montar o próximo, inclusive quando rodamos só as falhas.
const lote = process.argv.find(a => a.startsWith('--lote='))
const porLote = 4
if (!lote) {
  const grupos = process.argv.includes('falhas') ? [] :
    Array.from({length: Math.ceil(historias.length / porLote)}, (_, i) => i * porLote)
  for (const inicio of [...grupos, 'falhas']) {
    execFileSync(process.execPath, [...process.execArgv, ...process.argv.slice(1), '--lote=' + inicio],
      {stdio:'inherit', windowsHide:true})
  }
  process.exit(0)
}
const soFalhas = lote === '--lote=falhas'
const main0101 = soFalhas ? null : mainDesligada0101()
const inicio = soFalhas ? historias.length : Number(lote.slice(7))
for(let i=inicio;i<Math.min(historias.length,inicio+porLote);i++){
  try {
    const a=await executar(i,'base')
    for (const modo of ['off','on']) igual(a,await executar(i,modo))
    igual(a,await executar(i,'on',{source:main0101}))
    for(const k of Object.keys(a)) assert.throws(()=>igual(a,{...a,[k]:[a[k],'alterado']}))
    console.log(i+1,historias[i][0],a.motor.map(m=>m[0]),'fotos',a.fotos.length,'voz',a.voz.length,'débito',a.cobranca[0])
    fotos+=a.fotos.length
  } catch(err){console.error('Falhou',i+1,err.message.slice(0,380));process.exitCode=1}
}
if(!soFalhas)assert.ok(fotos>0)
const leituras=[
  ['origem',/You read a short-film request and its narration/],
  ['elenco',/return its CAST/],
  ['alinhamento',/continuity supervisor/],
  ['sujeito',/ONE central physical thing/],
  ['crítico da foto',/inspect ONE still|You check ONE still/],
]
if (soFalhas) for (const [nome,alvo] of [['fotos'],['omni'],...leituras]) {
  let atingiu=0
  const falha=alvo ? {diz:t=>{
    if(!alvo.test(t))return null
    atingiu++
    return Promise.resolve(null) // o serviço simulado responde 500
  }} : nome==='fotos'?{quebra:()=>{atingiu++;return true}}:{recusaDoMotor:1}
  const {h,corpo,script}=caso(0)
  const op={perfil:{},corpo,script,source:origem('on'),...falha}
  const {r}=await filmar(h,op)
  if(nome==='omni') assert.ok(r.envios.some(x=>x.includes('gemini-omni')))
  else assert.ok(atingiu>0,nome+' não foi acionado')
  assert.ok(r.json.voiceover_script && r.envios.some(x=>/gemini-omni|kling|seedance/.test(x)))
  assert.equal(r.credito.length,1)
  assert.ok(r.credito[0]<0)
  const repetido=(await filmar(h,{...op,tabelas:r.tabelas})).r
  assert.equal(repetido.tabelas.credit_debits.length,1)
  assert.equal(repetido.credito.length,0)
  assert.equal(repetido.envios.length,0)
  console.log(nome,'retomada sem novo envio nem novo débito')
}
