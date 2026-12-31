// Só os efeitos reais da espera, com os hooks da tela, relógio e GETs em memória.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const arquivo = 'app/(dashboard)/generate/GenerateClient.tsx'
const ler = f => readFileSync(f, 'utf8')
const atual = ler(arquivo)
const base = execFileSync('git', ['show', 'a4f8342ff:' + arquivo], { encoding:'utf8', maxBuffer:4e6 })
const zero = Date.parse('2026-12-31T01:24:17-03:00'), min = 60000
const cenas = 'fal_polling', corte = 'composing'
const pending = [{ pending:true, allDone:false, clips:[] }, 200]
const erro = [{}, 502]
const pronto = { state:'completed', owner_id:'u1', render_id:'montagem', video_id:'video', video_url:'/filme.mp4' }
const js = s => ts.transpile(s, { target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS })
const cache = new Map()
function efeitos(s) {
  if (cache.has(s)) return cache.get(s)
  const trecho = (a,b) => {
    const i = s.indexOf(a), j = s.indexOf(b,i)
    assert.ok(i >= 0 && j > i, a)
    return s.slice(i,j)
  }
  const codigo = js([
    ...['FAL_POLL_DEADLINE_MS','COMPOSE_POLL_DEADLINE_MS','POLL_COMPOSING_MS','MAX_TRANSIENT_POLL_ERRORS'].map(k => trecho('const '+k+' =','\n')),
    'function Tela() {',
    'const [phase,setPhase] = useState("idle"), [generationId,setGenerationId] = useState(null), [renderId,setRenderId] = useState(null)',
    'const [falhaDoPoll,setFalhaDoPoll] = useState(false)',
    'function trackGenerationFailure(_,reason) { log.push(reason); setSinalDaFalha({reason}) }',
    'function mostrarRecusaDoMotor() { setFalhaDoPoll(true); trackGenerationFailure(phase,"content_refused"); setPhase("failed") }',
    trecho('const [consulta, consultar]', '// Only the server'),
    trecho(s.includes('async function lerFilmeExato') ? 'async function lerFilmeExato' : '// A consulta exata', '// PHASE: avatar_polling'),
    trecho("useEffect(() => {\n    if (phase !== 'composing' || !renderId || consulta)", '// #383c'),
    trecho('const [sinalDaFalha,', '// ═══ KINEO-SEM-INICIO'),
    'tab.fase = phase; tab.iniciar = (p,g,r) => { setPhase(p); setGenerationId(g); setRenderId(r) }; return null }',
  ].join('\n'))
  cache.set(s,codigo)
  return codigo
}
async function aba(fonte, tempo) {
  const a = abrir({ comoNoNavegador:true, soQuandoMuda:true })
  const document = new EventTarget(), window = new EventTarget(), timers = new Map()
  const tab = { log:[], leituras:[], exatas:[], resposta:pending, ativa:{state:'rendering'} }
  const nada = () => {}, ref = current => ({current})
  const mundo = {
    newWait:false,
    ...a.m('react'), tab, window, document, log:tab.log, URLSearchParams, Date:{ now:()=>zero+tempo.ms },
    setTimeout(fn,ms) { timers.set(fn,tempo.ms+ms); return fn }, clearTimeout(fn) { timers.delete(fn) },
    async fetch(url, init) {
      assert.ok(!init.method || init.method === 'GET')
      const u = new URL(url,'https://offline.invalid')
      let resposta
      if (u.pathname === '/api/compose/active') {
        tab.exatas.push(u.search)
        resposta = tab.ativa && [{ generation_id:u.searchParams.get('generationId'), render_id:u.searchParams.get('renderId'), ...tab.ativa }]
      } else {
        tab.leituras.push([tempo.ms,u.pathname,u.searchParams.get('generationId')])
        resposta = await tab.resposta
      }
      if (!resposta) throw Error('offline')
      const [d,status=200] = resposta
      return { ok:status < 400, status, json:async()=>d }
    },
    falRequestIds:['clip'], falModelsRef:ref([]), falModelRef:ref(''), falUsedRef:ref(false),
    falPollErrorsRef:ref(0), composingPollErrorsRef:ref(0), pollTimerRef:ref(null), relogio2912:ref(null),
    initialUserId:'u1', liveActor:ref('u1'), currentUserIdRef:ref('u1'), firstLook:{active:false},
    quality:'cinematic_ai', prompt:'fala', duration:15, analysis:null, dispatchedPromptRef:ref(null),
    deductedRef:ref(false), generationAttemptRef:ref(null), GENERIC_ERROR:'erro', intervalo2912:x=>x,
    dispatchTimeoutSignal:nada, setPremiereClips:nada, setGenerateProgress:nada, setError:nada,
    setLinkParaTrocar:nada, setCleanDeliveryEngineProven:nada, setRecoveredDelivery:nada,
    storedDelivery:nada, setPublicVideoId:nada, setFinalVideoUrl:url=>tab.url=url, setRenderProgress:nada, trackEvent:nada,
    console:{ error:(_,err)=>{ if (!['offline','Compose status lookup failed'].includes(err.message)) throw err } },
  }
  for (const f of ['scheduleProgressCheck','pollingRapido']) {
    const exports = {}
    runInNewContext(js(ler('lib/'+f+'.ts')), {...mundo,exports})
    Object.assign(mundo,exports)
  }
  runInNewContext(efeitos(fonte.replaceAll('\r','')), mundo)
  await a.montar(React.createElement(mundo.Tela))
  const assentar = async () => { for (let i=0;i<4;i++) await a.assentar() }
  return Object.assign(tab,{
    assentar, ator:mundo.liveActor, online:async()=>{ window.dispatchEvent(new Event('online')); await assentar() },
    async abrir(p=cenas,id='filme-15') { tab.iniciar(p,id,p===corte?'montagem':null); await assentar() },
    async ocultar(hidden) { document.hidden=hidden; document.dispatchEvent(new Event('visibilitychange')); await assentar() },
    async lerEm(ms) {
      assert.equal(timers.size,1,'uma única leitura agendada')
      const [[fn,vence]] = timers
      assert.ok(ms >= vence && ms >= tempo.ms, 'temporizador ainda não venceu')
      tempo.ms=ms; timers.delete(fn); fn(); await assentar()
    },
  })
}

// Instantes observados de saída. O status HTTP e os instantes de resposta não foram registrados.
async function incidente(fonte,resposta) {
  const t = {ms:-65*min}
  const curta = await aba(fonte,t), longa = await aba(fonte,t)
  t.ms=-99000; await longa.abrir(cenas,'filme-30')
  t.ms=-23000; await curta.ocultar(true)
  t.ms=0; await curta.abrir()
  const intervalo = resposta===erro || resposta===pending ? 2500 : 6000
  for (const [sai,volta] of [[3000,30000-intervalo],[30000,65000-intervalo],[65000,86000]]) {
    const r = Promise.withResolvers()
    curta.resposta=r.promise
    await curta.lerEm(sai)
    if (sai===30000) { t.ms=56000; await curta.ocultar(false) }
    if (sai===65000) {
      t.ms=77000; await curta.ocultar(true)
      longa.resposta=erro; longa.ativa={state:'failed'}
      await longa.lerEm(81000)
      assert.equal(longa.fase,'failed')
      assert.deepEqual(longa.exatas,['?generationId=filme-30'])
    }
    t.ms=volta; r.resolve(resposta); await curta.assentar()
  }
  assert.deepEqual(curta.leituras.map(([ms,,id])=>[ms,id]),[3000,30000,65000].map(ms=>[ms,'filme-15']))
  assert.deepEqual(curta.exatas,resposta===erro ? Array(3).fill('?generationId=filme-15') : [])
  t.ms=403000 // 01:31:00
  return curta
}
for (const fonte of [base,atual]) {
  for (const resposta of [pending,[{pending:true},409],[{},504]]) {
    const normal = await incidente(fonte,resposta)
    assert.equal(normal.fase,cenas)
    assert.deepEqual(normal.log,[])
  }
}
const antes = await incidente(base,erro)
assert.equal(antes.fase,'failed')
assert.deepEqual(antes.log,['fal_poll_deadline_exceeded'])
antes.ativa=pronto; await antes.ocultar(false); assert.equal(antes.fase,'failed')
async function vivo(fonte) {
  const filme = await incidente(fonte,erro)
  assert.equal(filme.fase,cenas,'prazo falso aos 86 s')
  assert.deepEqual(filme.log,[])
  filme.ativa=pronto
  await filme.ocultar(false)
  await filme.lerEm(403000)
  assert.equal(filme.fase,'done')
  assert.equal(filme.url,pronto.video_url)
}
await vivo(atual)
console.log('01:24:17 a 01:25:43 · 200 pending não falha. 502 + rendering reproduz só na base. Outra aba falha às 01:25:38.')

async function prazo(fonte,p) {
  const t = {ms:0}, a = await aba(fonte,t)
  const limite = (p===cenas?50:45)*min
  await a.abrir(p,'anterior')
  t.ms=limite+min
  const inicio=t.ms
  await a.abrir(p,'novo')
  a.resposta=p===cenas ? pending : [{phase:'processing'}]
  a.ativa={state:p===cenas?'rendering':'none'}
  await a.ocultar(true)
  for (let i=1;i<=10;i++) {
    await a.lerEm(inicio+i*min)
    assert.equal(a.exatas.length,0,'não herda prazo')
  }
  t.ms+=7000
  await a.ocultar(false)
  assert.equal(a.leituras.length,11,'acorda a leitura suspensa uma vez')
  assert.equal(a.exatas.length,0,'não herda prazo')
  await a.lerEm(inicio+limite-6000)
  assert.equal(a.exatas.length,0,'não antecipa')
  for (let i=0;i<3;i++) {
    await a.lerEm(inicio+limite+i*min)
    assert.equal(a.exatas.length,i+1,'confirma no prazo')
    assert.equal(a.fase,i===2?'failed':p,'três confirmações espaçadas')
  }
  assert.deepEqual(a.log,[p===cenas?'fal_poll_deadline_exceeded':'compose_poll_deadline_exceeded'])
  const chave = p===cenas?'?generationId=novo':'?renderId=montagem'
  assert.deepEqual(a.exatas,Array(3).fill(chave))
  for (const d of [null,{state:'rendering'},{...pronto,owner_id:'u2'},
    {...pronto,generation_id:'outra',render_id:'outra'},pronto]) {
    a.ativa=d
    await a.ocultar(true)
    const n=a.exatas.length
    await a.ocultar(false)
    assert.equal(a.exatas.length,n+1,'reconsulta ao voltar')
    assert.equal(a.exatas.at(-1),chave)
    assert.equal(a.fase,d===pronto?'done':'failed','só a entrega exata')
  }
  assert.equal(a.url,pronto.video_url)
}
async function queda(fonte,p) {
  const t={ms:0}, a=await aba(fonte,t)
  await a.abrir(p)
  a.resposta=[{},500]
  for (let i=1;i<=15;i++) await a.lerEm(i*10000)
  assert.equal(a.exatas.length,3)
  return a
}
assert.deepEqual((await queda(base,corte)).log,['compose_poll_deadline_exceeded'])
for (const p of [cenas,corte]) {
  await prazo(atual,p)
  const a=await queda(atual,p)
  assert.equal(a.fase,p)
  a.resposta=null; a.ativa=null
  await a.lerEm(55*min)
  assert.equal(a.fase,p)
  a.ativa={state:'none',degraded:true}
  await a.online()
  assert.equal(a.fase,p)
  a.ativa=pronto
  await a.online()
  assert.equal(a.fase,'done')
}
const recusa = await aba(atual,{ms:0})
await recusa.abrir()
recusa.resposta=[{motivo:'conteudo'},502]
recusa.ativa={state:'failed',motivo:'conteudo'}
await recusa.lerEm(3000)
assert.deepEqual(recusa.log,['content_refused'])
recusa.ativa=pronto
await recusa.ocultar(false)
assert.equal(recusa.fase,'failed')
assert.equal(recusa.exatas.length,1)
console.log('OK · duas fases, 10 min oculta, retorno, 500, prazo, offline, recusa e entrega tardia')

for (const [de,para,prova,motivo] of [
  ['agora >= (espera.proxima || limite)','true',vivo,/prazo falso/],
  ['agora >= (espera.proxima || limite)','false',prazo,/três confirmações/],
  ['espera.generationId !== generationId','false',prazo,/não herda/],
  ['d.owner_id === initialUserId && d.render_id','d.render_id',prazo,/entrega exata/],
  ['(cenas ? d?.generation_id : d?.render_id) !== id','false',prazo,/entrega exata/],
  ["document.addEventListener('visibilitychange', aoVoltar)",'void 0',prazo,/reconsulta/],
]) {
  assert.equal(atual.split(de).length,2,de)
  await assert.rejects(prova(atual.replace(de,para),cenas),motivo)
}
console.log('OK · 6 mutantes detectados')
