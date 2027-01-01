// node scripts/test-preparo-1-3112.mjs — POST real, banco, modelos e fal em memória.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { desligado0101, mainDesligada0101, fichaHistorica0101 } from './test-support/modos-historia-0101.mjs'
import { PESSOA, VIU } from './test-support/filme-com-ficha-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const limite = setTimeout(() => process.exit(124), 180000)
limite.unref()
const rota = 'app/api/generate-video-cinematic/route.ts'
const leitor = 'lib/cinematic/sujeitoObrigatorio.ts'
const preparo = 'lib/cinematic/preparo13112.ts'
const base = new Map([rota, leitor].map(f => [f, execFileSync('git', ['show', '995a16d54:'+f],
  { encoding:'utf8', maxBuffer:4e6 }).replaceAll('\r','')]))
const chave = "PREPARO_1_3112: 'off' | 'public' = 'public'"
const troca = (t, a, b) => { assert.equal(t.split(a).length,2,a); return t.replace(a, () => b) }
// Mesmo instante de emissão do recibo, inclusive na base. Nada é removido do pedido.
const main0101 = mainDesligada0101()
const textos = modo => (f,t) => f==='lib/cinematic/aviso3112.ts' ? t.replace('String(Date.now())','String(1798744000000)') :
  modo === 'main' ? main0101(f,t) :
  modo.endsWith('-casa') ? fichaHistorica0101(desligado0101)(f,modo.startsWith('base') ? base.get(f) ?? t : t) :
  modo.endsWith('-sem-folha') && f==='lib/cinematic/figurasDaFoto2612.ts' ? troca(t,"folha: 'public',","folha: 'off',") :
  modo.startsWith('base') ? desligado0101(f,base.get(f) ?? t) :
  modo === 'foto-cedo' && f===rota ? troca(t,'const upfrontDebit = await ensureCinematicDebit(cost)',
    "await generateCinematicSceneStill({scenePrompt:'A green kite',styleSuffix:'',seed:1,aspect:'9:16'}); const upfrontDebit = await ensureCinematicDebit(cost)") :
  modo === 'off' && f === preparo ? troca(t,chave,chave.replace("= 'public'", "= 'off'")) : desligado0101(f,t)

// Uma instância da rota por versão. Mesma conta, pedidos distintos, saldo e tabelas
// restaurados a cada POST. Um memo de módulo vazaria entre eles.
const mundos = new Map()
async function postar(modo, op) {
  let ctx = mundos.get(modo)
  if (!ctx) {
    ctx = { op, n:1 }
    const r = await pedirFilme({...op, modera:t=>ctx.op.modera?.(t)??{},
      iaAntes:(...args)=>ctx.op.iaAntes(...args), redeAntes:(...args)=>ctx.op.redeAntes(...args)})
    Object.assign(ctx,{ r, inicial:{...r.conta,video_credits:40,trial_credits_used:0} })
    mundos.set(modo,ctx)
    return r
  }
  ctx.op=op
  const {mundo,tabelas,conta,credito}=ctx.r
  for (const linhas of Object.values(tabelas)) if (Array.isArray(linhas)) linhas.length=0
  Object.assign(conta,ctx.inicial)
  tabelas.profiles.push(conta)
  credito.length=mundo.registro.length=0
  op.bancoDoCredito({credito})
  const body={...ctx.r.body,prompt:op.script,original_idea:op.idea,...op.corpo,
    generationId:'22222222-2222-4222-8222-'+String(++ctx.n).padStart(12,'0')}
  const res=await mundo.load(rota).POST(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic',
    {method:'POST',headers:{'content-type':'application/json','x-vercel-ip-country':'US'},body:JSON.stringify(body)}))
  return {mundo,credito,saldo:conta.video_credits,status:res.status,json:await res.json()}
}

// Só estes serviços consomem tempo virtual. Liberar todos os pedidos no mesmo
// instante antes de avançar de novo, inclusive suas continuações assíncronas.
function relogio() {
  let agora = 0
  const fila = [], ordem = []
  function passo() {
    fila.sort((a,b) => a.fim-b.fim)
    agora = fila[0].fim
    while (fila[0]?.fim === agora) fila.shift().ok()
    if (fila.length) setImmediate(passo)
  }
  function esperar(nome, ms) {
    ordem.push([nome,agora])
    if (!ms) return
    return new Promise(ok => {
      if (!fila.length) setImmediate(passo)
      fila.push({fim:agora+ms,ok})
    })
  }
  return { esperar, ordem }
}

const homem = (nome,role) => PESSOA(nome, { gender_if_stated:'male',role_text:role,role_en:role })
const casos = [
  ['personagem','Nadia is a 44 year old bus driver with a clock.', ['Nadia found a tiny clock under the old stone bridge.', 'Each time Nadia turned its silver key the river stopped.', 'Nadia turned it back and the boats moved again.'], [PESSOA('Nadia',{gender_if_stated:'female'})]],
  ['sem personagem','La última ola', ['Una ola azul dejó una caja de madera sobre la arena.', 'La caja se abrió sola cuando salió la luna llena.', 'Dentro brillaba un pequeño mar con sus propias olas.'], []],
  ['bicho','Orin the bear', ['Orin the brown bear found a kite in the grass.', 'Orin ran up the hill against the cold wind.', 'The bear watched the kite fly over the valley.'], [PESSOA('Orin',{kind:'animal',species:'bear',species_en:'bear'})]],
  ['dois homens','Marco and Hugo carry a boat', ['Marco the sailor met Hugo the fisherman on the pier.', 'Marco lifted the boat while Hugo held the ropes.', 'Marco and Hugo carried the boat safely to the shore.'], [homem('Marco','sailor'),homem('Hugo','fisherman')]],
  ['objeto','A green kite', ['A green kite drifted above the empty field at sunrise.', 'Its golden tail caught the first drops of the rain.', 'The kite sailed through the clouds and vanished into blue.'], []],
]
casos.push(['episódio', ...casos[0].slice(1)], ['colado', ...casos[4].slice(1)])
function resposta(texto) {
  const nome = ['kite','bear','clock','boat','ola'].find(x => texto.toLowerCase().includes(x))
  return { reasoning:'visible', word_use:nome?'literal':'none', subject:nome??null, head_noun:nome??null,
    kind:!nome?'none':nome==='bear'?'creature':'object', has_human:false, real_person:false,
    mention_words:nome?[nome]:[], request_language:'en', subject_visual_no_people:nome??null }
}
async function filme([nome,idea,falas,elenco],modo,extra={}) {
  const {esperar,ordem} = relogio()
  const colado = nome==='colado', episodio = nome==='episódio'
  const script = colado ? falas.join(' ') : falas.map((s,i) =>
    ['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+s.slice(0,-1)+'] '+s).join('\n\n')
  const fotos = [], questoes = [], motores = []
  let credito
  const json = obj => new Response(JSON.stringify(obj),{headers:{'content-type':'application/json'}})
  const r = await postar(modo,{
    email:'teste@example.org', script, idea:colado?undefined:idea, source:textos(modo),
    corpo:{voice_mode:'narrator', dialogue_or_ask:undefined, dialogue_idea:undefined,
      script_mode:colado?'verbatim':'ai',language:nome==='sem personagem'?'es':'en',
      ...(episodio?{series_text_parent:'11111111-1111-4111-8111-111111111112'}:{})},
    bancoDoCredito:b => { credito=b.credito },
    iaAntes: async (t,c) => {
      const q = c.response_format?.json_schema?.name
      const ler = async (tipo,ms,dados) => { await esperar(tipo,ms); return JSON.stringify(dados) }
      if (q==='sujeito_do_pedido' || q==='aparencia_do_sujeito') {
        questoes.push(JSON.stringify(c))
        if (q==='sujeito_do_pedido') {
          if (extra.falhaSujeito) { await esperar('sujeito',3000); return null }
          return ler('sujeito',3000,resposta(c.messages.at(-1).content))
        }
        return ler('aparência',1000,{appearance:null,request_words:[]})
      }
      if (q==='origem_do_elenco') return ler('origem',900,{reasoning:'none',characters:[],overall:{}})
      if (/You translate for a video pipeline/.test(t)) return ler('tradução',2000,{english:'A blue wave left a wooden box on the beach.',names:[]})
      if (/return its CAST/.test(t)) return ler('elenco',2300,{protagonist:elenco[0]??null,supporting:elenco.slice(1),places_and_orgs:[]})
      if (/You are a cinematographer/.test(t)) return ler('descrição',1900,{descriptions:falas.map(s=>'Wide shot. '+s)})
      if (/continuity supervisor/.test(t)) return ler('alinha',1900,{scenes:[]})
      if (/inspect ONE still|You check ONE still/.test(t)) return ler('crítica',500,/inspect/.test(t)?{...VIU(),subject_kind_ok:true}:{verdict:'PASS',issues:[],reason:'',score:95})
      if (/You are the casting director/.test(t)) return JSON.stringify({characters:elenco.map(p=>({name:p.name,description:'an adult with a green jacket and a grey scarf'}))})
      return null
    },
    redeAntes:async (url,init) => {
      const img = /^https:\/\/queue\.fal\.run\/fal-ai\/(?:flux|nano)[^?]*?(?:\/requests\/([^/?]+)(\/status)?)?$/.exec(url.split('?')[0])
      if (img) {
        if (img[1]) return json(img[2]?{status:'COMPLETED'}:{images:[{url:'https://fal.media/'+img[1]+'.png',width:768,height:1376}]})
        const corpo = JSON.stringify([url,init.corpo])
        fotos.push([corpo,credito.slice()])
        await esperar(/Character reference sheet|[Ss]tudio photograph of (?:one )?real/.test(corpo)?'folha':/flux/.test(url)?'base':'com folha',4000)
        return json({request_id:createHash('sha256').update(corpo).digest('hex').slice(0,32)})
      }
      if (init.method==='POST' && /queue\.fal\.run\//.test(url) && !url.includes('/requests/')) {
        esperar('motor',0)
        motores.push(JSON.stringify([url,init.body]))
        if (extra.recusar) return new Response(JSON.stringify({detail:[{msg:'content policy violation',type:'content_policy_violation'}]}),
          {status:422,headers:{'content-type':'application/json'}})
      }
      return null
    }, ...extra
  })
  const ia = r.mundo.registro.filter(x=>x.tipo==='ia')
  if (extra.modera || extra.recusar || modo==='foto-cedo') return {r,fotos,motores,questoes}
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,300))
  assert.equal(motores.length,1)
  assert.equal(typeof JSON.parse(motores[0])[1],'string','faltou capturar o corpo bruto do motor')
  assert.ok(r.credito.length===1 && r.credito[0]<0 && r.saldo===40+r.credito[0])
  assert.ok(fotos.length>=3)
  assert.ok(questoes.length)
  return { ordem, questoes, todas:ia.map(x=>JSON.stringify(x.corpo)),total:ia.length, tempo:ordem.find(x=>x[0]==='motor')[1],
    saida:JSON.stringify([motores,fotos.map(x=>x[0]).sort(),r.credito,r.saldo,r.json.voiceover_script,
      r.mundo.registro.filter(x=>x.tipo==='voz').map(x=>x.corpo)]), fotos }
}
function comparar(a,b) {
  if(b.saida!==a.saida) {
    let i=0
    while(b.saida[i]===a.saida[i]) i++
    assert.fail('byte divergente '+i+' '+a.saida.slice(i,i+90)+' / '+b.saida.slice(i,i+90))
  }
  assert.ok(b.total<=a.total)
  const restantes=a.todas.slice()
  for (const pergunta of b.todas) {
    const i=restantes.indexOf(pergunta)
    assert.ok(i>=0,'pergunta nova '+pergunta.slice(0,115))
    restantes.splice(i,1)
  }
  for (const omitida of restantes) assert.ok(b.questoes.includes(omitida),'sumiu uma leitura distinta')
  assert.ok(b.tempo<=a.tempo)
  conferirDebito(b)
}
function conferirDebito(b) {
  for (const [,c] of b.fotos) assert.ok(c.length===1&&c[0]<0,'foto sem débito')
}

async function provarMemo(mutante) {
  const prazos=[], chamadas=[], soltas=[]
  let expirar=false
  const load=createOfflineLoader({
    source:(f,t)=>{
      if (f===leitor && mutante==='cenas') return troca(t,'[model, args, opts.timeoutMs','[model, opts.timeoutMs')
      if (f!==preparo) return t
      if (mutante==='duplicada') return troca(t,'if (pronta) return pronta as Promise<T>','')
      if (mutante==='vazou') return troca(t,'new Map<string, Promise<unknown>>()','(globalThis.leituras ??= new Map())')
      if (mutante==='solta') return troca(t,'leitura.catch(() => undefined)','')
      return t
    },
    env:{OPENAI_API_KEY:'offline'},
    globals:{AbortController,clearTimeout, setTimeout:(fn,ms)=>{prazos.push(ms); if(expirar) queueMicrotask(fn)},
      fetch:async (_,req)=>{
        const t=JSON.parse(req.body).messages.at(-1).content
        chamadas.push(t)
        if (expirar) return new Promise((_,falha)=>req.signal.addEventListener('abort',()=>falha(Error('abort'))))
        return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(resposta(t))}}]})}
      }}
  })
  const {memoDoPedido3112}=load(preparo), {lerSujeitoDoPedido:ler}=load(leitor)
  const memo3112=memoDoPedido3112(), op={memo3112}
  const p=ler('green kite',op), q=ler('green kite',op)
  assert.equal(chamadas.length,1,'duplicada')
  const b=await ler('old boat',op)
  assert.equal(b.valor?.subject,'boat','cenas')
  assert.equal((await p).valor?.subject,'kite')
  assert.equal(await p,await q)
  await ler('green kite',{memo3112:memoDoPedido3112()})
  assert.equal(chamadas.length,3,'vazou')
  await ler('green kite',{...op,model:'outro'})
  await ler('green kite',{...op,tentativasExtras:0})
  assert.equal(chamadas.length,5)
  expirar=true
  prazos.length=0
  const sem=await ler('brown bear'), com=await ler('brown bear',op)
  assert.deepEqual({...com,ms:0},{...sem,ms:0})
  assert.equal(com.erro,'prazo')
  assert.equal(await ler('brown bear',op),com)
  assert.deepEqual(prazos,[4000,4000,4000,4000])
  const erro=Error('adiantada'), registrar=e=>soltas.push(e)
  process.on('unhandledRejection',registrar)
  try {
    const antecipada=memo3112('erro',()=>Promise.reject(erro))
    await new Promise(ok=>setImmediate(ok))
    assert.equal(soltas.length,0,'solta')
    assert.equal(memo3112('erro',()=>Promise.resolve('outra')),antecipada)
    await assert.rejects(antecipada,e=>e===erro)
  } finally { process.off('unhandledRejection',registrar) }
}
await provarMemo()
for (const mutante of ['duplicada','solta','vazou','cenas']) {
  await assert.rejects(provarMemo(mutante),e=>e.code==='ERR_ASSERTION' && e.message.startsWith(mutante))
  console.log('mutante morto',mutante)
}
for (const caso of casos) {
  if (process.argv[2] && caso[0]!==process.argv[2]) continue
  const a=await filme(caso,'base'), b=await filme(caso,'off'), c=await filme(caso,'public')
  console.log(caso[0],a.tempo,c.tempo,'ganho (s)',(a.tempo-c.tempo)/1000,'leituras',a.total,c.total,'sujeito e aparência',a.questoes.length,c.questoes.length)
  console.log(...[a,c].map(x=>x.ordem.map(y=>y.join('@')).join(' ')))
  comparar(a,b); comparar(a,c)
  comparar(await filme(caso,'base-casa'),await filme(caso,'public-casa'))
  const referencia=await filme(caso,'main')
  comparar(referencia,c)
  assert.deepEqual(c.ordem,referencia.ordem)
  assert.deepEqual(c.todas,referencia.todas)
  assert.deepEqual(a.ordem,b.ordem)
  assert.deepEqual(a.questoes,b.questoes)
  assert.deepEqual(a.todas,b.todas)
  const inicio=(x,n)=>x.ordem.find(y=>y[0]===n)?.[1]
  if (['personagem','bicho','dois homens'].includes(caso[0])) {
    assert.equal(c.ordem.filter(x=>x[0]==='folha').length,caso[3].length)
    for (const x of [a,c]) {
      assert.equal(inicio(x,'folha'),inicio(x,'elenco')+2300)
      assert.ok(inicio(x,'folha')<inicio(x,'base'))
    }
    // Sem a antecipação da ficha, o preparo ainda tem de iniciar a folha junto com a base.
    const antes=await filme(caso,'base-sem-folha'), depois=await filme(caso,'public-sem-folha')
    comparar(antes,depois)
    assert.ok(inicio(antes,'folha')>inicio(antes,'base'))
    assert.equal(inicio(depois,'folha'),inicio(depois,'base'))
    assert.ok(inicio(a,'sujeito')>inicio(a,'elenco'))
    assert.equal(inicio(c,'sujeito'),inicio(c,'elenco'))
  }
  if(caso[0]==='sem personagem') assert.equal(inicio(c,'tradução'),inicio(c,'elenco'))
  if (caso[0]==='episódio') assert.deepEqual(c.ordem,a.ordem)
  if (caso[0]!=='episódio') assert.equal(new Set(c.questoes).size,c.questoes.length)
}
const falhaBase=await filme(casos[0],'base',{falhaSujeito:true})
const falhaOff=await filme(casos[0],'off',{falhaSujeito:true})
const falhaPublic=await filme(casos[0],'public',{falhaSujeito:true})
comparar(falhaBase,falhaOff)
comparar(falhaBase,falhaPublic)
assert.deepEqual(falhaBase.ordem,falhaOff.ordem)
let motivo
for (const modo of ['base','off','public']) {
  const {r,fotos,motores,questoes}=await filme(casos[0],modo,{modera:()=>({'sexual/minors':0.99,sexual:0.99})})
  assert.ok(r.status>=400 && r.status<500,JSON.stringify(r.json).slice(0,100))
  assert.deepEqual([r.credito,fotos,motores,questoes],[[],[],[],[]])
  motivo??=r.json
  assert.deepEqual(r.json,motivo)
}
let recusa
for (const modo of ['base','off','public']) {
  const {r,fotos,motores}=await filme(casos[0],modo,{recusar:true})
  conferirDebito({fotos})
  assert.ok(motores.length && r.status>=400 && r.credito.length===2 && r.credito[0]===-r.credito[1],
    JSON.stringify([motores.map(m=>JSON.parse(m)[0].split('?')[0]),r.status,r.credito,r.json]).slice(0,320))
  const atual=JSON.stringify([r.status,r.json,r.credito,r.saldo,motores,fotos.map(f=>f[0]).sort()])
  recusa??=atual
  assert.ok(atual===recusa,'recusa ou devolução diferente')
  if (modo==='public') console.log('recusa definitiva',r.status,r.credito)
}
const cedo=await filme(casos[0],'foto-cedo')
assert.throws(()=>conferirDebito(cedo),/foto sem débito/)
console.log('mutante morto foto sem débito')
