// Tela real, relógio e transporte em memória. A rotina é simulada em minutos inteiros.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { gerador, pessoa, GERADOR, FILMES, le, tela } from './test-support/pessoa-na-tela-2712.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'

const atual = le(GERADOR)
const base = execFileSync('git', ['show', 'bfd08d2c8:' + GERADOR], {encoding:'utf8', maxBuffer:4e6}).replaceAll('\r','')
const retomada = 'lib/create/resumeSubmittedFilm2912.ts'
const antiga = loader({}, {[retomada]:execFileSync('git',['show','bfd08d2c8:'+retomada],{encoding:'utf8'})})(retomada)
const { STRANDED_MIN_AGE_MS } = loader()('lib/strandedRescue')
const inicio = Date.UTC(2026,11,31), id = '11111111-2222-4333-8444-555555555555'
const active = '/api/compose/active?generationId=', status = '/api/cinematic-clip-status'
const original = { timer:setTimeout, now:Date.now, timeout:AbortSignal.timeout, uuid:crypto.randomUUID }
const espera = /Waiting for confirmation|Keep this tab open|Reconnecting/
const texto = t => t.texto(t.acha((_,tipo)=>tipo==='main')[0])
const fechado = { state:'completed', owner_id:'u1', video_id:'video', render_id:'cut', video_url:'/certo.mp4' }

async function simular(fonte, segundos, caso='normal') {
  let agora = inicio, envio, pausa, proximo, sinal, primeira, resposta, modo, consulta, leituras = 0
  const pedidos = [], relogios = new WeakMap()
  Date.now = () => agora
  crypto.randomUUID = () => id
  AbortSignal.timeout = ms => {
    const c = new AbortController()
    relogios.set(c.signal,{ms,c})
    return c.signal
  }
  const troca = fonte===atual ? undefined : ['versão',GERADOR,atual,fonte]
  const t = await gerador(pessoa(150), { segundos:15, troca, casa(p) {
    if (p==='/api/generate-broll-plan') return [{globalStyle:'film',scenes:[{sceneNumber:1,brollPrompt:'light',shotType:'wide'}]}]
  } })
  globalThis.requestAnimationFrame = window.requestAnimationFrame
  if (fonte===base) t.aba.m(retomada).submittedFilm = antiga.submittedFilm
  const anterior = globalThis.fetch
  globalThis.setTimeout = (fn,ms,...args) => {
    if (envio && [3000,10000].includes(ms) && !fn.name) { pausa={fn,ms}; return 0 }
    if (fn.name==='pollFal') { proximo={fn,ms}; return 0 }
    return original.timer(fn,ms,...args)
  }
  const ok = data => ({ok:true,status:200,json:async()=>data})
  globalThis.fetch = async (url,opts={}) => {
    if (url===FILMES || url.startsWith(status) || url.startsWith(active) || url==='/api/compose' || url==='/api/prewarm-voiceover')
      pedidos.push([url,opts.method??'GET',opts.headers,opts.body])
    if (url===FILMES) {
      sinal = relogios.get(opts.signal)
      envio = Promise.withResolvers()
      opts.signal.addEventListener('abort',()=>envio.reject(new Error('timeout')))
      return envio.promise
    }
    if (url.startsWith(active)) {
      leituras++
      consulta ??= (agora-inicio)/1000
      if (caso==='troca') window.trocar()
      return ok({generation_id:id,...resposta})
    }
    if (url.startsWith(status)) {
      primeira = (agora-inicio)/1000
      return ok({allDone:false,clips:[]})
    }
    return anterior(url,opts)
  }
  async function seguir(d) {
    assert.ok(pausa,'consulta agendada')
    const {fn,ms}=pausa
    pausa=null
    agora+=ms
    resposta=d
    fn()
    await t.assenta()
  }
  try {
    await t.ate(()=>t.botao(/create my/i),'revisão')
    await t.clica(t.botao(/create my/i))
    await t.ate(()=>envio,'POST')
    const corpo = JSON.parse(pedidos.find(([u])=>u===FILMES)[3])
    assert.equal(corpo.generationId,id)
    assert.equal(corpo.duration,15)
    const antigo = fonte===base
    assert.equal(sinal.ms,antigo?90000:150000,'prazo do POST')
    assert.equal(Number(t.sessao.getItem('kineo:film-sending:u1')),inicio+sinal.ms,'reserva')
    assert.doesNotMatch(texto(t),/Reconnecting/)
    agora+=Math.min(segundos*1000,sinal.ms)
    if (segundos*1000>=sinal.ms) sinal.c.abort()
    else if (caso==='normal') envio.resolve(ok({generationId:id,quality:'cinematic_ai',fal_request_ids:['cena'],fal_model:'motor',scene_captions:['The letter']}))
    else envio.reject(new Error('offline'))
    await t.assenta()
    if (proximo) {
      assert.equal(leituras,0)
      assert.doesNotMatch(texto(t),espera)
      agora+=proximo.ms
      await proximo.fn()
      assert.equal(primeira,segundos+2.5)
      modo='aba'
    } else {
      assert.match(texto(t),/Reconnecting/,'reconexão antes do GET')
      const fila = {state:'rendering',starting:true}, motor = {...fila,starting:false}
      await seguir(caso==='fila'||caso==='normal' ? fila : caso==='troca' ? fechado : motor)
      if (caso==='troca') {
        assert.equal(t.acha(p=>p.src==='/certo.mp4').length,0,'sessão trocada')
        assert.equal(pausa,null)
        assert.equal(pedidos.filter(([u])=>u===FILMES).length,1)
        return
      }
      if (caso==='fila') {
        assert.match(texto(t),/Getting your scenes ready/)
        assert.match(texto(t),/Keep this tab open/)
        await seguir(motor)
      }
      if (!antigo) {
        assert.match(texto(t),/Filming your scenes/,'filmagem confirmada')
        assert.ok(t.acha(p=>p['data-pode-fechar']!==undefined).length,'pode sair')
        assert.doesNotMatch(texto(t),espera,'sem espera de confirmação')
        await seguir({...fechado,owner_id:'outra'})
        assert.equal(t.acha(p=>p.src==='/certo.mp4').length,0,'outra conta')
        await seguir(fechado)
        assert.ok(t.acha(p=>p.src==='/certo.mp4').length,'entrega do dono')
      } else assert.match(texto(t),/Keep this tab open/)
      assert.ok(!pedidos.some(([u])=>u.startsWith(status)||u==='/api/compose'))
      // Motor pronto 1 s depois do aceite. Resgate aos minutos cheios, idade mínima de 90 s.
      if (caso==='normal') primeira=Math.ceil(Math.max(STRANDED_MIN_AGE_MS/1000,segundos+1)/60)*60
      modo='rotina'
    }
    assert.equal(pedidos.filter(([u])=>u===FILMES).length,1,'um único pedido')
    return {pedidos,primeira,modo,consulta}
  } finally {
    globalThis.setTimeout=original.timer
    Date.now=original.now
    AbortSignal.timeout=original.timeout
    crypto.randomUUID=original.uuid
    t.fala()
    await t.aba.desmontar()
  }
}

// Duas instâncias com o mesmo pedido. A rotina é representada apenas pela
// publicação do resultado no mesmo instante das leituras, sem executar o cron.
async function duasAbas() {
  const props = { initialUserId:'u1', requestId:id, initialViralPrompt:'The letter', fluxoA:true, seedance15:true,
    filmReturn:{kind:'submitted',generation:id,started:Date.now(),duration:15,engine:'seedance',language:'en',voice:'narrator',scriptMode:'ai',topic:'The letter'} }
  const abas=[], timers=[], pedidos=[]
  let etapa = {state:'rendering',starting:true}
  globalThis.setTimeout = (fn,ms,...args) => {
    if (fn.name==='check' && ms===5000) { timers.push(fn); return 0 }
    return original.timer(fn,ms,...args)
  }
  function servidor(p,b,url) {
    pedidos.push(url)
    if (url===active+id) return [{generation_id:id,...etapa}]
  }
  try {
    for (let i=0;i<2;i++) abas.push(await tela(pessoa(150),GERADOR,props,'/studio/create?pedido='+id,servidor))
    for (const t of abas) assert.match(texto(t),/Getting your scenes ready/)
    for (etapa of [{state:'rendering',starting:false},{state:'rendering',assembling:true},fechado]) {
      assert.equal(timers.length,2)
      await Promise.all(timers.splice(0).map(f=>f()))
      for (const t of abas) {
        await t.assenta()
        if (etapa===fechado) assert.ok(t.acha(p=>p.src==='/certo.mp4').length)
        else assert.doesNotMatch(texto(t),espera)
      }
    }
    assert.equal(pedidos.filter(u=>u===active+id).length,8)
    assert.deepEqual(pedidos.filter(u=>[FILMES,'/api/compose'].includes(u)||u.startsWith(status)),[])
  } finally {
    globalThis.setTimeout=original.timer
    for (const t of abas.reverse()) { t.fala(); await t.aba.desmontar() }
  }
}

try {
  for (const s of [60,95,121,148]) {
    const a=await simular(base,s), b=await simular(atual,s)
    assert.equal(b.modo,'aba')
    if (s===60) assert.deepEqual(b.pedidos,a.pedidos,'mesmos pedidos, bytes e ordem')
    else assert.equal(a.modo,'rotina')
    console.log(s,a.primeira,b.primeira,'ganho',a.primeira-b.primeira)
  }
  assert.equal((await simular(base,Infinity,'pendurado')).consulta,93)
  assert.equal((await simular(atual,Infinity,'pendurado')).consulta,153)
  await simular(atual,20,'fila')
  assert.equal((await simular(atual,20,'motor')).consulta,23)
  await simular(atual.replace('liveActor.current = episodeActor','liveActor.current = episodeActor; window.trocar = () => { liveActor.current = "u2" }'),20,'troca')
  await duasAbas()
  for (const [de,para,erro] of [
    ['CINEMATIC_DISPATCH_TIMEOUT_MS = 150','CINEMATIC_DISPATCH_TIMEOUT_MS = 90',/prazo do POST/],
    ['markSent(CINEMATIC_DISPATCH_TIMEOUT_MS)','markSent(90000)',/reserva/],
    ['setFollowedGeneration(id)','setFollowedGeneration(null)',/filmagem confirmada/],
    ['setCheckingSubmission(job.starting)','setCheckingSubmission(false)',/Getting your scenes ready/],
  ]) await assert.rejects(simular(atual.replaceAll(de,para),20,de.startsWith('setFollowed')?'motor':'fila'),erro)
  console.log('OK · relógio, POST pendurado, fila, motor, dono e quatro mutantes')
  process.exit(0)
} catch(e) { console.error(e);process.exit(1) }
