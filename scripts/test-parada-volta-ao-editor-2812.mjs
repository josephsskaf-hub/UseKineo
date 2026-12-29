// Obra 42. Telas e rascunhos reais, relógio e respostas controlados. Nenhuma chamada externa.
import assert from 'node:assert/strict'
import ts from 'typescript'
import { ANALISE, CLIQUE, ESCRITOR, FILMES, GERADOR, le, pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

const EDITOR = 'components/create/StudioNaMoldura.tsx', STUDIO = 'components/studio/StudioSimples.tsx'
const FLUXO = 'components/fluxoA/FilmeNoFluxo.tsx', LIB = 'lib/create/paradaNoEditor2812.ts'
const CHAVE = 'kineo:parada-editor:2812', EVENTO = 'parada_voltou_ao_editor_2812'
const IDEIA = 'A ceramic planet spins above a silent workshop. A paper kite lands in its tiny ocean.'
const ROTEIRO = 'A miniature moon rises. A paper kite drifts past the window and lands on a small blue sphere.'
const INTEIRO = 'A'.repeat(5999) + 'Z'
const RECUSA = 'Only the camera setting came through, without the idea. Add the idea text and press Generate.'
const assinante = { credits: 150, plan: 'basic', isCreator: true, hasPaid: true, hd1080: true, seedance15: true, filmsDelivered: 2, entitlementTier: 'creator', entitlementsResolved: true }
const gratis = { ...assinante, isCreator: false, hasPaid: false, plan: 'free', entitlementTier: 'free', hd1080: false, filmsDelivered: 0 }
const sessao = t => [...t.aba.log.sessao]
const campo = t => t.aba.um(p => p.id === 'cx-ideia', 'caixa')
const botao = t => t.aba.um(p => p['data-testid'] === 'studio-simple-generate', 'gerar')
const avisos = t => t.acha(p => p.role === 'alert' && p.className === 'fa-aviso').map(t.texto)
const eventos = t => t.aba.log.events.filter(([n]) => n === EVENTO)
const fechar = async t => { t.fala(); await t.aba.desmontar() }
const servidor = (conta, extra) => async (c, body) => (await extra?.(c, body)) ??
  (c === '/api/credits' || c === '/api/me/credits' ? [conta] : c === '/api/me/plan' ? [{ plan: conta.plan }] :
   c === '/api/compose/active' ? [{ state: 'none' }] : c === ESCRITOR ? [{script: ROTEIRO}] : c === ANALISE ? [{error: RECUSA}, 400] : null)

async function editor(url = '/create/film', dados = [], conta = assinante, quem = 'u1', troca) {
  const entry = { visitor: !quem, confirmedCountry: false, verbatim: false, adjustment: '', text: '', language: 'auto', aspect: '9:16', resumed: false }
  // O simulador registra trackEvent e silencia trackClosedEvent. Ligue o observador também ao evento fechado.
  const observar = ['observar', STUDIO, 'trackEvent, trackClosedEvent }', 'trackEvent, trackEvent as trackClosedEvent }']
  const t = await tela(pessoa(150), EDITOR, { entry, caixaNova: true, fluxoA: true, showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: 'create_film', ideiaInicial: '' }, url, servidor(conta), troca ?? observar, dados, { quem })
  await t.assenta(8)
  return t
}
async function gerar(t) {
  await t.clica(botao(t))
  assert.equal(t.aba.log.pushes.length, 1, 'uma ação da pessoa, um pedido')
  const url = t.aba.log.pushes[0], dados = sessao(t)
  await fechar(t)
  return { url, dados }
}
async function escrever(t, valor) {
  campo(t).props.onChange({target: {value: valor}})
  await t.assenta()
}
async function iniciar(conta, texto) {
  const t = await editor(undefined, [], conta)
  await escrever(t, texto)
  const toca = (k,v) => t.clica(t.aba.um(p => p[k] === v, k))
  if (conta.isCreator) {
    await toca('data-sv-tipo','animated3d')
    await toca('data-cx-chip','duracao')
    await toca('data-studio-duration','35')
    await toca('data-cx-chip','narracao')
    t.aba.um(p => p.id === 'cx-lingua','idioma').props.onChange({target: {value: 'es'}})
    await t.assenta()
    await toca('aria-label','Close')
    await toca('data-cx-chip','mais')
    await toca('data-cx-chip','formato')
    await toca('data-studio-format','16:9')
    const x = t.acha(p => p['aria-label'] === 'Close')[0]
    if (x) await t.clica(x)
    await toca('data-cx-chip','qualidade')
    await toca('data-studio-hd','1080')
  }
  return gerar(t)
}
async function gerador({url, dados}, conta = assinante, {extra, troca, fluxoA = true, quem = 'u1'} = {}) {
  const q = new URL(url, 'https://exemplo.test').searchParams
  const g = await tela(pessoa(150), GERADOR, { initialViralPrompt: '', initialUserId: quem, initialChipSeed: .5, refusalNotice: null, kineo1Visible: null, fluxoA, seedance15: true, filmLook: q.get('look') || undefined, publicLookEntry: true, initialVoiceMode: q.get('voice_mode') || undefined }, url, servidor(conta, extra), troca, dados, { quem })
  await g.assenta(10)
  const confirmar = g.acha(p=>p['data-fluxo-filme-criar'] === '')[0]
  if (confirmar) await g.clica(confirmar, 'confirmar o plano')
  await g.assenta(8)
  return g
}
async function recusou(pedido, conta, texto, troca) {
  const g = await gerador(pedido, conta, {troca})
  const saida = g.idas[0], dados = sessao(g)
  assert.deepEqual(g.idas.length, 1, 'uma volta')
  assert.match(saida, /^\/create\/film(?:\?|$)/)
  assert.doesNotMatch(decodeURIComponent(saida), /prompt=|ideia=|aviso=|autoanalyze|camera setting|AAA|ceramic/)
  assert.equal(g.sessao.getItem(CLIQUE), null)
  assert.equal(g.de(FILMES).length, 0)
  assert.equal(g.de(ANALISE).length, 1)
  assert.equal(g.de(ANALISE)[0].prompt, ROTEIRO)
  await fechar(g)
  const e = await editor(saida, dados, conta, 'u1', troca)
  assert.equal(campo(e).props.value, texto)
  assert.deepEqual(avisos(e), [RECUSA])
  const ordem = e.acha((p,t) => t === 'textarea' || p.role === 'alert').map(n => n.props.role || n.props.id)
  assert.ok(ordem.indexOf('alert') < ordem.indexOf('cx-ideia'))
  assert.match(e.texto(botao(e)), /^Generate(?! video)/)
  assert.deepEqual(eventos(e), [[EVENTO,{motivo:'analyze_not_ok', idioma:'en', assinante:conta.isCreator}]])
  assert.equal(e.aba.log.pushes.length + e.de(ANALISE).length + e.de(FILMES).length + e.de(ESCRITOR).length, 0)
  assert.equal(e.sessao.getItem(CHAVE), null)
  return {e, saida, dados}
}
async function travessia() {
  const pedido = await iniciar(assinante, IDEIA)
  const {e, saida, dados} = await recusou(pedido, assinante, IDEIA)
  const repetido = await gerar(e)
  assert.equal(repetido.url, pedido.url, 'todos os ajustes no segundo clique')
  const segunda = await recusou(repetido, assinante, IDEIA)
  await escrever(segunda.e, 'A new orbit')
  assert.deepEqual(avisos(segunda.e), [])
  const depois = sessao(segunda.e)
  await fechar(segunda.e)
  for (const [quem,aba] of [['u1',depois], ['outra',dados], [null,dados], ['u1',[]]]) {
    const r = await editor(saida, aba, assinante, quem)
    assert.deepEqual([avisos(r),eventos(r)],[[],[]])
    if (quem !== 'u1') assert.notEqual(campo(r).props.value, IDEIA)
    await fechar(r)
  }
  const longo = await iniciar(gratis, INTEIRO)
  const livre = await recusou(longo, gratis, INTEIRO)
  await fechar(livre.e)
  const negado = c => { if (c === ANALISE) window.sessionStorage.setItem = () => { throw Error('bloqueado') } }
  for (const fluxoA of [true, false]) {
    const g = await gerador(pedido, assinante, {fluxoA,extra:negado})
    assert.deepEqual(g.idas, [])
    const tudo = g.acha((_,tipo)=>tipo==='main').map(g.texto).join('')
    assert.ok(tudo.includes(RECUSA))
    assert.equal(tudo.includes('Choose a category'), !fluxoA)
    assert.equal(tudo.includes('2 · Your idea'), !fluxoA)
    if (fluxoA) {
      const original = g.aba.um((p,t)=> t === 'textarea' && p.value === IDEIA, 'edição local')
      original.props.onChange({target:{value:'Another planet'}})
      await g.assenta()
      assert.ok(g.acha((p,t)=>t==='textarea' && p.value==='Another planet').length)
      assert.ok(!g.acha((_,tipo)=>tipo==='main').map(g.texto).join('').includes(RECUSA))
      assert.doesNotMatch(window.location.search,/prompt=|autoanalyze|ideia=/)
      assert.doesNotMatch(tudo,/Welcome to Kineo|Recent videos|Billionaire|Your recent videos|we.ve loaded an idea/i)
    }
    await fechar(g)
  }
  console.log('OK · duas recusas, edição, ajustes, 6.000 letras, sessão, conta, visita, assinante, grátis e armazenamento bloqueado')
}

// Executa também os ramos que a interface evita deliberadamente (ex.: campo vazio).
const fontes = le(GERADOR)
const compilados = new Map()
function JS(s) {
  if (!compilados.has(s)) compilados.set(s,ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)
  return compilados.get(s)
}
function trecho(src, de, ate, inicio=0) {
  const a=src.indexOf(de,inicio), b=src.indexOf(ate,a+de.length)
  assert.ok(a>=0 && b>a, 'trecho '+de)
  return src.slice(a,b)
}
function executar(s, contexto) {
  return new Function(...Object.keys(contexto), JS('function executar(){\n'+s+'\n}\n executar()'))(...Object.values(contexto))
}
function casos(src) {
  const analisar = src.indexOf('const sourceLen = source.length')
  const antes = trecho(src,'if (!rawSource) {','// Push #060 / #061')
  const gerarVazio = trecho(src,'if (!trimmed) {','// KINEO-PEDIDO-CERTO-2710',src.indexOf('let trimmed = (structuredScriptRef.current ?? prompt).trim()'))
  const vazio = trecho(src, 'const sourceLen = source.length', 'const analyzeBody', analisar)
  const falhou = trecho(src,'if (!res.ok) {','// Push #047',src.indexOf('invalid_analysis_response',analisar))
  const excecao = trecho(src,"setError(opts?.fromTopic ? 'Could not analyze topic.",'\n    }\n  }',analisar)
  const prazo = trecho(src,'function returnToScriptAfterPlanTimeout','function handleApproveVisualDirector')
  const cine = trecho(src,"if (mode === 'cinematic_ai' && trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS)",'// Bug 12/06')
  const servidor = trecho(src,"if (res.status === 400 && data?.reason === 'prompt_too_long')",'if (!res.ok)')
  const fala = trecho(src, "if (res.status === 422 && data?.narrationTooShort === true && data.reason === 'fala_curta_cliente')",'if (res.status === 422 && data?.narrationTooShort === true) {')
  const direta = trecho(src,'if (!segundos || !pronta.plano)', 'ideiaDoRoteiroRef.current = { ideia: pronta.direcao, roteiro: pronta.plano')
  const curta = trecho(src,'if (versao && !guardarTextoInteiro', 'falaConferidaRef.current = texto')
  const segunda = trecho(src, "if (limite.tipo === 'divide' && !guardarParte2", 'filmarTextoEscolhido(limite')
  const cabe = trecho(src, "if (data?.outcome === 'already_fits')", "void trackEvent('script_already_fits'")+'}'
  return [
    ['analyze_empty_prompt',antes,{rawSource:''}],
    ['generate_empty_prompt',gerarVazio,{trimmed:''}],
    ['analyze_prompt_empty', vazio,{source:''}],
    ['analyze_prompt_too_long', vazio,{source:INTEIRO}],
    ['analyze_not_ok',falhou,{res:{status:400},data:{error:RECUSA}},RECUSA],
    ['analyze_not_ok',falhou,{res:{status:503},data:{error:'opaque'}},'Could not analyze topic. Please try again.'],
    ['analyze_threw',excecao,{err:new TypeError('offline')}],
    ['analyze_timeout_50s',excecao,{err:Object.assign(Error(),{name:'AbortError'})}],
    ...['scripting','analyzing','broll_planning'].map((stage,i)=>[
      ['script_timeout_before_dispatch','analyze_timeout_50s','scene_plan_timeout_before_dispatch'][i],
      prazo+'\nreturnToScriptAfterPlanTimeout("'+stage+'")', {capacityLocale:'es'}]),
    ['cinematic_prompt_too_long',cine,{trimmed:'Q'.repeat(12001)}],
    ['cinematic_prompt_too_long',servidor,{res:{status:400},data:{reason:'prompt_too_long',error:'Shorten this draft.'}},'Shorten this draft.'],
    ['fala_curta_cliente',fala,{res:{status:422},data:{reason:'fala_curta_cliente',narrationTooShort:true,missingWords:6}},'Add about 6 more spoken words.'],
    ['narracaoPronta',direta,{pronta:{inteira:IDEIA}},''],
    ['semInteiro',direta,{pronta:{inteira:IDEIA,plano:ROTEIRO}}],
    ['semInteiro',curta,{versao:ROTEIRO,falaGratis:{texto:IDEIA,segundos:15}}],
    ['semGuarda',segunda,{limite:{tipo:'divide'}}],
    ['script_already_fits',cabe,{data:{outcome:'already_fits'}},''],
  ]
}

function provarRamos(t, src=fontes, lib=t.aba.m(LIB), so=null) {
  const efeito = trecho(src,'useLayoutEffect(() => {', '// eslint-disable-line react-hooks/exhaustive-deps',src.indexOf('function irParaACaixa'))
  const valida = t.aba.m('lib/create/fluxoDoFilme')
  const opcoes = {text:INTEIRO,engine:'seedance',duration:15,verbatim:true,aspect:'9:16',language:'en',look:'animated3d',hd1080:true,dialogue:{engine:'seedance',duration:35,aspect:'16:9',language:'es'}}
  const salvo=t.aba.m('lib/create/saidaDaParede2712')
  salvo.guardarPedidoDaCaixa('u1', IDEIA, opcoes)
  assert.equal(salvo.rascunhoDoPedido('u1', IDEIA), null, 'o limite de envio não foi alterado')
  const ref=current=>({current}), nada=()=>{}
  const lista=casos(src)
  for (const [motivo,trechoReal,op,esperado] of lista) {
    if (so && motivo!==so) continue
    const idas=[], estado = { phase:'analyzing', error:null, dialogueEditHint:'', paradaDireta:null, sinalDaFalha:null, prompt:ROTEIRO }
    const ctx={
      ...lib,...valida,...t.aba.m('lib/create/scenePlanning'),...t.aba.m('lib/analyzeLimits'),
      editorNovo:true, currentUserIdRef:ref('u1'), initialUserId:'u1', deSaidaRef:ref(false), pedidoOriginal:ref(IDEIA), ideiaDoPlanoRef:ref(ROTEIRO), ideiaDoRoteiroRef:ref({ideia:ROTEIRO}),
      showUpgradeModal:false,roteiroLongo:null,falaGratis:null,semDialogo:null,scriptTooShort:null,engineFit:null,aindaNoForno:null,
      resumedRenderRef:ref(false),activeRenderGateBlockedRef:ref(false),serverActiveRenderRef:ref(null),
      isStarter:false,isStudio:false,isCreator:true,capacityLocale:'en', mode:'cinematic_ai',aiEngine:'seedance',duration:15,
      filmLook:'animated3d',aspectRequested:'9:16',language:'en',lingua:'en',texto:ROTEIRO,segundos:15,
      data:{script:ROTEIRO},trimmed:ROTEIRO,scriptMode:'verbatim',CINEMATIC_DISPATCH_MAX_CHARS:12000, opts:{fromTopic:true},sourceLen:20,
      console:{error:nada},refusalLogDetail:x=>x,analyzeResponded:false,analyzeHttpStatus:null,analyzeStartedAt:Date.now(),
      setExpandState:nada,setExpandedScript:nada,setExpandedIsRewrite:nada,setExpandedDurationAdjustment:nada,setScriptTooShort:nada,
      setPrompt:x=>{estado.prompt=x},setScriptMode:nada,setPhase:x=>{estado.phase=x},setError:x=>{estado.error=x},
      setParadaDireta:x=>{estado.paradaDireta=x},setDialogueEditHint:x=>{estado.dialogueEditHint=x},setFalaGratis:f=>{estado.falaGratis=f},
      setCaixaDoRoteiro:nada,guardarParte2:()=>false,guardarTextoInteiro:()=>false,motivoSemParte2:()=>'semGuarda',
      roteiroCopy:k=>t.aba.m('lib/ui/roteiroLongoCopy.json').en[k],avisoDeste:'x',semGuardaAvisadoRef:ref(null),
      trackGenerationFailure:(_,reason)=>{estado.sinalDaFalha={reason}},setBrollPlanLoading:nada, cancelScenePlanning:nada,
      searchParams:new URLSearchParams({studio:'1',prompt:ROTEIRO,autoanalyze:'1',duration:'15'}),
      rascunhoDoPedido:salvo.rascunhoDoPedido, pedidoParaEditar:()=>({...opcoes,text:ROTEIRO}),
      irParaACaixa:x=>idas.push(x),useLayoutEffect:f=>f(),...op,
    }
    for (const k of ['generationInFlight','duracaoConfirmada','activationAutoGenerate','onboardingAutoGenerate','studioAutoFirePending','approvedCompletion','structuredScript','filmeGratisDespacho','recusaDespacho','confirmouNaRevisao']) ctx[k+'Ref']=ref(true)
    const parar = trecho(src,'function pararNaCaixa(', 'function abrirRoteiroLongo(')
    if (['semGuarda','analyze_empty_prompt','generate_empty_prompt'].includes(motivo)) estado.phase='idle'
    try { executar(parar+trechoReal,ctx) } catch (err) { err.message += " · "+motivo; throw err }
    assert.equal(estado.phase,'idle',motivo)
    const rodar=mais=>executar(efeito,{...ctx,...estado,...mais})
    for (const bloqueio of [{editorNovo:false},{phase:'generating'},{showUpgradeModal:true},{engineFit:{}},{roteiroLongo:{}},{falaGratis:{}},{scriptTooShort:{}},{semDialogo:{}},{aindaNoForno:{}},{resumedRenderRef:ref(true)},{serverActiveRenderRef:ref({state:'rendering'})},{currentUserIdRef:ref('outra')},{activeRenderGateBlockedRef:ref(true)}]) {
      rodar(bloqueio)
      assert.equal(idas.length,0, motivo+' não pode encobrir '+Object.keys(bloqueio))
    }
    rodar()
    assert.deepEqual(idas,['/create/film?duration=15'],motivo)
    const valor=JSON.parse(window.sessionStorage.getItem(CHAVE))
    assert.equal(valor.motivo,motivo)
    assert.deepEqual(valor.rascunho,opcoes)
    assert.equal(valor.aviso,esperado ?? (estado.dialogueEditHint || estado.error))
    if (op.capacityLocale==='es') assert.match(valor.aviso,/tardó demasiado/)
    assert.equal(ctx.studioAutoFirePendingRef.current,false)
    assert.equal(ctx.confirmouNaRevisaoRef.current,0)
  }
  return lista.length
}

function armazenamento(t, lib=t.aba.m(LIB)) {
  const modelo = JSON.parse(t.sessao.getItem(CHAVE)), onde = window.location
  Object.assign(onde,{pathname:'/create/film',search:'?duration=15',hash:''})
  const tenta = (campos, dono='u1') => {
    t.sessao.setItem(CHAVE,JSON.stringify({...modelo,...campos}))
    const p = lib.consumirParada(dono)
    assert.equal(lib.consumirParada('u1'),null,'uso único')
    return p
  }
  assert.deepEqual(tenta({}).rascunho,modelo.rascunho)
  for (const campos of [{motivo:IDEIA},{idioma:ROTEIRO},{em:Date.now()-90001},{em:Date.now()+60000},{pagina:performance.timeOrigin-1},{destino:'/create/film?x=1'},{rascunho:null}]) assert.equal(tenta(campos), null)
  assert.equal(tenta({},'outra'),null)
  assert.equal(tenta({},null),null)
  t.sessao.setItem(CHAVE,'{')
  assert.equal(lib.consumirParada('u1'),null)
  const anterior=window.sessionStorage
  try {
    window.sessionStorage = {removeItem(){},setItem(){},getItem(){return null}}
    assert.equal(lib.guardarParada(modelo,modelo.destino),false)
    Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw Error('bloqueado')}})
    assert.equal(lib.guardarParada(modelo,modelo.destino),false)
    assert.equal(lib.consumirParada('u1'),null)
  } finally {Object.defineProperty(window,'sessionStorage',{configurable:true,writable:true,value:anterior})}
  for (const idioma of ['pt','es','de','fr','it','ru','he','nl','pl']) {
    for(const f of [RECUSA,'Your idea did not arrive in one piece.','Could not analyze topic. Please try again.','The idea box reached us empty.', 'Add about 6 more spoken words.','Prompt is too long (5,000 chars max).']) assert.notEqual(lib.avisoDaParada(f,idioma),f)
    assert.equal(lib.avisoDaParada('Revisa el texto.',idioma),'Revisa el texto.')
    for (const m of ['Your request asks for 90 seconds, but the selected duration is 35 seconds.', 'This looks like a video request, not a finished narration.', 'That text is the Kineo page itself.', 'Finish the sentence — complete your idea.']) assert.notEqual(lib.avisoDaParada(m,idioma),m)
  }
}

function foco(src) {
  const devolve = trecho(src,'if (volta) {\n      const { motivo', '    setAviso(saved.duration')
  for (const [fino, digitou, mudou] of [[true,false,false], [false,false,false], [false,true,false], [false,false,true]]) {
    const visitas = []
    const campo = { readOnly:false, focus(opts){visitas.push([this.readOnly,opts.preventScroll])} }
    executar(devolve, {
      volta:{motivo:'analyze_not_ok',aviso:RECUSA,idioma:'en',assinante:true}, actor:'u1', homeIdeaActor:{current:mudou?'u2':'u1'},
      trackClosedEvent:()=>{}, setAvisoDeVolta:()=>{}, caixa:{current:campo},typedInEditor:{current:digitou},
      window:{requestAnimationFrame:f=>f(),matchMedia:q=>({matches:q==='(pointer: fine)' && fino})},
    })
    assert.deepEqual(visitas,digitou||mudou?[]:[[!fino,true]])
    assert.equal(campo.readOnly,false,'digitação liberada')
  }
}

function bloqueada(t) {
  const caixa = t.aba.m('lib/create/saidaDaParede2712')
  const comCamera = IDEIA+'\\n\\n[camera: orbit]'
  const rascunho = {text:IDEIA,engine:'seedance',duration:35,verbatim:false,aspect:'16:9',language:'es',dialogue:null}
  const anterior=window.sessionStorage
  try {
    window.sessionStorage = {setItem(){throw Error('quota')},getItem(){throw Error('bloqueado')}}
    caixa.guardarPedidoDaCaixa('u1',comCamera,rascunho)
    assert.deepEqual(caixa.rascunhoDoPedido('u1',comCamera,true),rascunho)
    assert.equal(caixa.rascunhoDoPedido('u2',comCamera,true),null)
    assert.equal(caixa.rascunhoDoPedido('u1',IDEIA,true),null)
  } finally {window.sessionStorage=anterior}
}

async function unidades() {
  const t=await editor()
  const n=provarRamos(t)
  armazenamento(t)
  bloqueada(t)
  foco(le(STUDIO))
  const L=le(LIB)
  let mortas=0
  const derruba = (a,b,fn) => {
    const original=fn===ramos?fontes:fn===foco?le(STUDIO):L
    assert.equal(original.split(a).length,2,'alvo único '+a)
    assert.throws(()=>fn(original.replace(a,()=>b)),{name:'AssertionError'},a)
    mortas++
  }
  const ramos = src=>provarRamos(t,src)
  const lib = src=>{
    const x={}
    new Function('exports','require',JS(src))(x,()=>t.aba.m('lib/create/publicEditor'))
    provarRamos(t,fontes,x)
    armazenamento(t,x)
  }
  for (const a of ['campo.focus({ preventScroll: true })','if (celular) campo.readOnly = true','if (celular) campo.readOnly = false','typedInEditor.current || homeIdeaActor.current !== actor']) derruba(a,'false',foco)
  for(const codigo of t.aba.m(LIB).motivosDeEdicao) derruba("'"+codigo+"'","'removido'",lib)
  for (const [a,b] of [['p?.dono === dono','true'],['s.removeItem(chave)',''],['p.pagina === performance.timeOrigin','true'],['p.destino === window.location.pathname + window.location.search','true'],['Date.now() - p.em < 90_000','true'],['p.em <= Date.now()','true'],['s.getItem(chave) === valor','true'],['if (i < 0)','if (true)']]) derruba(a,b,lib)
  for(const [a,b] of [["showUpgradeModal || roteiroLongo || falaGratis || semDialogo || scriptTooShort || engineFit ||","false ||"],["currentUserIdRef.current !== initialUserId ||\n        showUpgradeModal","false ||\n        showUpgradeModal"],["studioAutoFirePendingRef.current = false\n    activationAutoGenerateRef.current = onboardingAutoGenerateRef.current = approvedCompletionRef.current = false",""],['pedidoOriginal.current ||',''],['rascunhoDoPedido(initialUserId, original, true) ??',''],['!editorNovo || phase','false || phase'],["aindaNoForno || resumedRenderRef.current || activeRenderGateBlockedRef.current ||","false ||"],["serverActiveRenderRef.current?.state === 'rendering') return","false) return"],["motivo = paradaDireta ??","motivo = "],["dialogueEditHint ? 'fala_curta_cliente'","false ? 'fala_curta_cliente'"],["destino = rotaDeMudarIdeia(searchParams, '')","destino = rotaDeMudarIdeia(searchParams, original)"]]) derruba(a,b,ramos)
  await fechar(t)
  console.log('OK · '+n+' saídas executadas, bloqueios e '+mortas+' contraprovas')
}
try {
  if (!process.argv.includes('--telas')) await unidades()
  if (!process.argv.includes('--ramos')) await travessia()
  process.exit(0)
} catch (erro) {
  process.stderr.write(erro.stack + '\n')
  process.exit(1)
}
