// Obra 42. Telas e rascunhos reais, relógio e respostas controlados. Nenhuma chamada externa.
import assert from 'node:assert/strict'
import ts from 'typescript'
import { ANALISE, CLIQUE, ESCRITOR, FILMES, GERADOR, le, pessoa, tela } from './test-support/pessoa-na-tela-2712.mjs'

const EDITOR = 'components/create/StudioNaMoldura.tsx', STUDIO = 'components/studio/StudioSimples.tsx'
const FLUXO = 'components/fluxoA/FilmeNoFluxo.tsx', LIB = 'lib/create/paradaNoEditor2812.ts'
const CHAVE = 'kineo:parada-editor:2812', EVENTO = 'parada_voltou_ao_editor_2812'
const IDEIA = 'A ceramic planet spins above a silent workshop. A paper kite lands in its tiny ocean.'
const ROTEIRO = 'A miniature moon rises. A paper kite drifts past the window and lands on a small blue sphere.'
const PLANO = '[Pexels: paper kite over water]\nA paper kite sails over the ocean.\n\n[Pexels: tiny blue sphere]\nA new planet forms under its tail.'
const EDICAO = 'A red paper kite lands beside the tiny moon.'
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

async function editor(url = '/create/film', dados = [], conta = assinante, quem = 'u1', troca, confirmedCountry = false) {
  const entry = { visitor: !quem, confirmedCountry, verbatim: false, adjustment: '', text: '', language: 'auto', aspect: '9:16', resumed: false }
  // O simulador registra trackEvent e silencia trackClosedEvent. Ligue o observador também ao evento fechado.
  const observar = ['observar', STUDIO, 'trackEvent, trackClosedEvent }', 'trackEvent, trackEvent as trackClosedEvent }']
  const t = await tela(pessoa(150), EDITOR, { entry, caixaNova: true, fluxoA: true, showFilmStyle: true, showRecreate: false, showClip: false, motor: 'seedance', campanha: 'create_film', ideiaInicial: '' }, url, servidor(conta), troca ?? observar, dados, { quem })
  await t.assenta(8)
  return t
}
async function gerar(t) {
  await t.clica(botao(t))
  assert.equal(t.aba.log.pushes.length, 1, 'uma ação da pessoa, um pedido')
  const dest = new URL(t.aba.log.pushes[0], 'https://exemplo.test'), dados = sessao(t)
  assert.equal(dest.searchParams.has('prompt'), false)
  const saved = t.aba.m('lib/create/pedidoNaAba2912').readFilmRequest('u1', dest.searchParams.get('pedido'))
  assert.ok(saved)
  // The generator works with the original parameters in memory.
  const url = dest.pathname + '?' + saved.query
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
async function gerador({url, dados}, conta = assinante, {extra, troca, fluxoA = true, quem = 'u1', confirmarPlano = true} = {}) {
  const q = new URL(url, 'https://exemplo.test').searchParams
  const g = await tela(pessoa(150), GERADOR, { initialViralPrompt: '', initialUserId: quem, initialChipSeed: .5, refusalNotice: null, kineo1Visible: null, fluxoA, seedance15: true, filmLook: q.get('look') || undefined, publicLookEntry: true, initialVoiceMode: q.get('voice_mode') || undefined }, url, servidor(conta, extra), troca, dados, { quem })
  await g.assenta(10)
  const confirmar = g.acha(p=>p['data-fluxo-filme-criar'] === '')[0]
  if (confirmar && confirmarPlano) await g.clica(confirmar, 'confirmar o plano')
  await g.assenta(8)
  return g
}
function semVolta(g) {
  assert.deepEqual(g.idas, [])
  assert.equal(g.sessao.getItem(CHAVE), null)
  assert.deepEqual(eventos(g), [])
  assert.equal(g.de(FILMES).length, 0)
}

async function consertos(pedido) {
  const erro = 'Could not turn this idea into a script (the AI declined the topic).'
  for (const conta of [assinante, gratis]) {
    const g = await gerador(pedido, conta, {extra: c => c === ANALISE ? [{error:erro},400] : null})
    semVolta(g)
    const automaticos = g.aba.log.events.filter(([nome]) => nome === 'refusal_auto_fixed')
    if (conta.filmsDelivered) {
      assert.equal(automaticos.length, 0)
      assert.equal(g.acha(p => p['data-recusa-botao'] === 'safer_angle').length, 1)
      assert.equal(g.de(ESCRITOR).length, 1)
    } else {
      assert.equal(automaticos.length, 1)
      assert.equal(automaticos[0][1].code, 'safer_angle')
      assert.equal(g.de(ESCRITOR).length, 2, 'um único conserto do primeiro filme')
    }
    await fechar(g)
  }
}

async function falhaDoPlano(pedido) {
  const g = await gerador(pedido, assinante, {confirmarPlano:false, extra:c =>
    c === ESCRITOR ? [{script:PLANO}] : c === ANALISE ? [{error:'offline'},503] : null})
  await g.clica(g.acha(p => p['data-film-scene-open'] != null)[0], 'editar uma cena')
  const fala = g.aba.um(p => p['data-film-scene-speech'] != null, 'fala da cena')
  fala.props.onChange({target:{value:EDICAO}})
  await g.assenta()
  await g.clica(g.aba.um(p => p['data-fluxo-filme-criar'] === '', 'confirmar a edição'))
  await g.assenta(8)
  semVolta(g)
  assert.equal(g.de(ANALISE).length, 1)
  assert.ok(g.de(ANALISE)[0].prompt.includes(EDICAO))
  assert.ok(g.acha(p => p['data-film-scene-open'] != null).some(n => g.texto(n).includes(EDICAO)), 'a edição ficou no plano')
  assert.equal(g.acha(p => p['data-fluxo-filme-criar'] === '').length, 1)
  await fechar(g)
}

async function saldo(pedido, troca) {
  let responder
  const leitura = new Promise(resolve => { responder = resolve })
  const g = await gerador(pedido, gratis, {troca, extra:c => c.endsWith('/credits') ? leitura : null})
  try {
    assert.ok(g.de('/api/credits').length + g.de('/api/me/credits').length)
    assert.equal(g.acha(p => p['data-fluxo-filme-etapa'] === 'escrevendo').length, 1, 'cortina até ler o saldo')
    assert.equal(g.acha((p,t)=>t==='textarea' || p['data-legacy-block'] != null).length, 0)
    responder([{error:'offline'},503])
    await g.assenta(12)
    assert.equal(g.acha(p => p['data-fluxo-filme-etapa'] === 'escrevendo').length, 0)
    const aviso = g.aba.um(p => p['data-testid'] === 'autoanalyze-credits-hold', 'falha de saldo')
    assert.ok(g.texto(aviso).includes(g.aba.m('lib/growth/studioFantasma').CREDITS_READ_FAILED_COPY))
    assert.ok(g.botao(/^Try again$/))
    semVolta(g)
    assert.equal(g.de(ESCRITOR).length + g.de(ANALISE).length, 0)
  } finally { responder([gratis]); await fechar(g) }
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
// Reproduções adicionais com --bordas. A primeira usa o vínculo criado pelo botão de próximo episódio.
async function saldoDoEpisodio() {
  const pedido = await iniciar(gratis, IDEIA)
  const id = 'fd0e95bd-bdcb-4a64-87cd-2852ce9a83b4'
  const escolha = {film:{owner:'u1',id,title:'Paper sky',video:'https://exemplo.test/sky.mp4',poster:null},
    episode:{title:'Another orbit',script:IDEIA},editorText:IDEIA,at:Date.now()}
  const episodio = {url:pedido.url+'&continuation_source=next_episode_button&series_parent='+id,
    dados:[...pedido.dados,['kineo:episode-credit-choice:1',JSON.stringify(escolha)]]}
  const e = await gerador(episodio, gratis, {extra:c=>c.endsWith('/credits')?new Promise(()=>{}):null})
  try {
    assert.ok(e.de('/api/credits').length)
    semVolta(e)
    const cortina = e.acha(p=>p['data-fluxo-filme-etapa']==='escrevendo').length
    const blocos = e.acha(p=>p['data-legacy-block']!=null).map(n=>n.props['data-legacy-block'])
    assert.deepEqual({cortina,blocos},{cortina:1,blocos:[]},'episódio vinculado durante a leitura do saldo')
  } finally { await fechar(e) }
}

async function primeiroFilmeApos503() {
  const conta = {...gratis,credits:10,trialActive:true,trial:{phase:'active',creditsGranted:10,creditsUsedForDisplay:0,msLeft:3600000}}
  const caixa = await editor('/create/film', [], conta, 'u1', undefined, true)
  await escrever(caixa, IDEIA)
  const pedido = await gerar(caixa)
  const g = await gerador(pedido,conta,{confirmarPlano:false,extra:c=>
    c===ESCRITOR ? [{script:PLANO}] : c===ANALISE ? [{error:'offline'},503] : null})
  const ouvir = document.addEventListener, deixar = document.removeEventListener, agora = Date.now
  const avisar = new Set()
  document.addEventListener = (n,f) => n==='visibilitychange' ? avisar.add(f) : ouvir(n,f)
  document.removeEventListener = (n,f) => n==='visibilitychange' ? avisar.delete(f) : deixar(n,f)
  try {
    assert.equal(new URL(pedido.url,'https://exemplo.test').searchParams.get('duration'),'15')
    assert.equal(g.acha(p=>p['data-comeca-sozinho']==='').length,1,'primeiro filme apto a começar antes de confirmar')
    await g.clica(g.aba.um(p=>p['data-fluxo-filme-criar']==='', 'confirmar primeiro filme'))
    await g.assenta(8)
    assert.equal(g.de(ANALISE).length,1)
    assert.equal(g.acha(p=>p['data-fluxo-filme-revisao']==='').length,1)
    const muda = estado => { document.visibilityState = estado; for(const f of [...avisar]) f() }
    muda('hidden')
    Date.now = () => agora()+91000
    muda('visible')
    Date.now = agora
    await g.assenta(10)
    semVolta(g)
    const automaticos = g.aba.log.events.filter(([k])=>k==='film_plan_autostarted').length
    assert.deepEqual({analises:g.de(ANALISE).length,automaticos},{analises:1,automaticos:0},'a falha técnica não autoriza novo envio depois de 91 s fora da aba')
  } finally {
    Date.now = agora
    document.addEventListener = ouvir
    document.removeEventListener = deixar
    await fechar(g)
  }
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
  const simples = await iniciar(gratis, IDEIA)
  await consertos(simples)
  await falhaDoPlano(simples)
  await saldo(simples)
  await assert.rejects(saldo(simples, ['sem cortina no saldo', GERADOR,
    "autoanalyzeSaldo === null || (editorNovo && autoanalyzeSaldo === 'checando_saldo')",
    'autoanalyzeSaldo === null']), {name:'AssertionError', message:/cortina até ler o saldo/})
  console.log('OK · saída de um toque, primeiro filme, edição após 503, espera e falha do saldo e contraprova da cortina')
  const negado = c => { if (c === ANALISE) window.sessionStorage.setItem = () => { throw Error('bloqueado') } }
  for (const fluxoA of [true, false]) {
    const g = await gerador(pedido, assinante, {fluxoA,extra:negado})
    assert.deepEqual(g.idas, [])
    const tudo = g.acha((_,tipo)=>tipo==='main').map(g.texto).join('')
    assert.ok(tudo.includes(RECUSA))
    assert.equal(tudo.includes('Choose a category'), false)
    assert.equal(tudo.includes('2 · Your idea'), false)
    assert.equal(campo(g).props.value, IDEIA)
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
  const gerarVazio = trecho(src,'if (!trimmed) {','// KINEO-PEDIDO-CERTO-2710',src.indexOf('let trimmed = textoInicial.trim()'))
  const vazio = trecho(src, 'const sourceLen = source.length', 'const analyzeBody', analisar)
  const falhou = trecho(src,'if (!res.ok) {','// Push #047',src.indexOf('invalid_analysis_response',analisar))
  const excecao = trecho(src,"setError(opts?.fromTopic ? 'Could not analyze topic.",'\n    }\n  }',analisar)
  const prazo = trecho(src,'function returnToScriptAfterPlanTimeout','function handleApproveVisualDirector')
  const cine = trecho(src,"if (mode === 'cinematic_ai' && trimmed.length > CINEMATIC_DISPATCH_MAX_CHARS)",'// Bug 12/06')
  const servidor = trecho(src,"if (res.status === 400 && data?.reason === 'prompt_too_long')",'if (!res.ok)')
  const fala = trecho(src, "if (res.status === 422 && data?.narrationTooShort === true && data.reason === 'fala_curta_cliente')",'if (res.status === 422 && revisao3012 &&')
  const direta = trecho(src,'if (!segundos || !pronta.plano)', 'ideiaDoRoteiroRef.current = { ideia: pronta.direcao, roteiro: pronta.plano')
  const curta = trecho(src,'if (versao && !guardarTextoInteiro', 'falaConferidaRef.current = texto')
  const segunda = trecho(src, "if (limite.tipo === 'divide' && !guardarParte2", 'const aprovada = ideiaDoRoteiroRef.current')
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
    ['script_already_fits',cabe,{scriptTooShort:{targetSeconds:35,pendingFit:null},data:{outcome:'already_fits'}},''],
  ]
}

function provarRamos(t, src=fontes, lib=t.aba.m(LIB), so=null) {
  const efeito = trecho(src,'useLayoutEffect(() => {', '// eslint-disable-line react-hooks/exhaustive-deps',src.indexOf('function irParaACaixa'))
  // O retorno agora reúne o texto integral e a última voz em duas funções do editor.
  const edicao = trecho(src,'function rascunhoDaqui(', 'function voltarComRascunho(')
    + trecho(src,'function pedidoParaEditar(', '/** SAIDA-DA-PAREDE-2712')
  const valida = t.aba.m('lib/create/fluxoDoFilme')
  const opcoes = {text:INTEIRO,engine:'seedance',duration:15,verbatim:true,aspect:'9:16',language:'en',look:'animated3d',hd1080:true,dialogue:{engine:'seedance',duration:35,aspect:'16:9',language:'es'}}
  const salvo=t.aba.m('lib/create/saidaDaParede2712')
  salvo.guardarPedidoDaCaixa('u1', IDEIA, opcoes)
  assert.equal(salvo.rascunhoDoPedido('u1', IDEIA), null, 'o limite de envio não foi alterado')
  const ref=current=>({current}), nada=()=>{}
  const lista=casos(src)
  for (const [motivo,trechoReal,op,esperado] of lista) {
    if (so && motivo!==so) continue
    const idas=[], estado = { phase:'analyzing', error:null, dialogueEditHint:'', paradaDireta:null, sinalDaFalha:null, prompt:ROTEIRO, caixaDoRoteiro:false }
    window.sessionStorage.removeItem(CHAVE)
    const ctx={
      ...lib,...valida,...t.aba.m('lib/create/scenePlanning'),...t.aba.m('lib/analyzeLimits'),
      editorNovo:true, currentUserIdRef:ref('u1'), initialUserId:'u1', deSaidaRef:ref(false), pedidoOriginal:ref(IDEIA), ideiaDoPlanoRef:ref(ROTEIRO), ideiaDoRoteiroRef:ref({ideia:ROTEIRO}),
      recusaBotoes:null, confirmouNaRevisaoRef:ref(Date.now()), structuredScriptRef:ref(EDICAO),
      showUpgradeModal:false,roteiroLongo:null,falaGratis:null,semDialogo:null,scriptTooShort:null,engineFit:null,aindaNoForno:null,
      resumedRenderRef:ref(false),activeRenderGateBlockedRef:ref(false),serverActiveRenderRef:ref(null),
      isStarter:false,isStudio:false,isCreator:true,capacityLocale:'en', mode:'cinematic_ai',aiEngine:'seedance',duration:15,
      filmLook:'animated3d',aspectRequested:'9:16',language:'en',lingua:'en',texto:ROTEIRO,segundos:15,
      data:{script:ROTEIRO},trimmed:ROTEIRO,scriptMode:'verbatim',CINEMATIC_DISPATCH_MAX_CHARS:12000, opts:{fromTopic:true},sourceLen:20,
      console:{error:nada},refusalLogDetail:x=>x,analyzeResponded:false,analyzeHttpStatus:null,analyzeStartedAt:Date.now(),
      setExpandState:nada,setExpandedScript:nada,setExpandedIsRewrite:nada,setExpandedDurationAdjustment:nada,setScriptTooShort:value=>{estado.scriptTooShort=value},
      setPrompt:x=>{estado.prompt=x},setScriptMode:nada,setPhase:x=>{estado.phase=x},setError:x=>{estado.error=x},
      setParadaDireta:x=>{estado.paradaDireta=x},setDialogueEditHint:x=>{estado.dialogueEditHint=x},setFalaGratis:f=>{estado.falaGratis=f},
      setCaixaDoRoteiro:x=>{estado.caixaDoRoteiro=x},guardarParte2:()=>false,guardarTextoInteiro:()=>false,motivoSemParte2:()=>'semGuarda',
      roteiroCopy:k=>t.aba.m('lib/ui/roteiroLongoCopy.json').en[k],avisoDeste:'x',semGuardaAvisadoRef:ref(null),
      trackGenerationFailure:(_,reason,info)=>{estado.sinalDaFalha={reason,httpStatus:info?.httpStatus ?? null}},setBrollPlanLoading:nada, cancelScenePlanning:nada,
      searchParams:new URLSearchParams({studio:'1',prompt:ROTEIRO,autoanalyze:'1',duration:'15'}),
      rascunhoDoPedido:salvo.rascunhoDoPedido, voiceMode:'characters', hd1080NoFilme:()=>false,
      chegadaNaTelaNova:t.aba.m('lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova,
      irParaACaixa:x=>idas.push(x),useLayoutEffect:f=>f(),...op,
    }
    for (const k of ['generationInFlight','duracaoConfirmada','activationAutoGenerate','onboardingAutoGenerate','studioAutoFirePending','approvedCompletion','filmeGratisDespacho','recusaDespacho']) ctx[k+'Ref']=ref(true)
    const parar = trecho(src,'function pararNaCaixa(', 'function abrirRoteiroLongo(')
    if (['semGuarda','analyze_empty_prompt','generate_empty_prompt'].includes(motivo)) estado.phase='idle'
    try { executar(parar+trechoReal,ctx) } catch (err) { err.message += " · "+motivo; throw err }
    if (motivo==='script_already_fits') assert.equal(estado.scriptTooShort,null)
    assert.equal(estado.phase,'idle',motivo)
    const rodar=mais=>executar(edicao+efeito,{...ctx,...estado,...mais})
    for (const bloqueio of [{editorNovo:false},{phase:'generating'},{showUpgradeModal:true},{engineFit:{}},{roteiroLongo:{}},{falaGratis:{}},{scriptTooShort:{}},{semDialogo:{}},{aindaNoForno:{}},{resumedRenderRef:ref(true)},{serverActiveRenderRef:ref({state:'rendering'})},{currentUserIdRef:ref('outra')},{activeRenderGateBlockedRef:ref(true)}]) {
      rodar(bloqueio)
      assert.equal(idas.length,0, motivo+' não pode encobrir '+Object.keys(bloqueio))
      assert.equal(estado.phase,'idle',motivo+' não pode reabrir o plano sobre '+Object.keys(bloqueio))
    }
    if (motivo==='analyze_not_ok' && op.res.status===400) {
      const recusas = t.aba.m('lib/recusaBotao')
      const erro = 'This looks like a video request, not a finished narration.'
      const botoes = recusas.resolverBotoesDaRecusa(recusas.fixDaRecusa({error:erro}),{scriptMode:'verbatim',rawRoad:false})
      assert.equal(botoes.primary.fix.code, 'ai_structure')
      for (const filmsDelivered of [2,0]) {
        const consertoAuto = filmsDelivered === 0 ? recusas.consertoAutomaticoDoPrimeiroFilme(botoes,10) : null
        assert.equal(Boolean(consertoAuto), filmsDelivered === 0)
        rodar({error:erro,recusaBotoes:botoes,filmsDelivered,consertoAuto})
        assert.deepEqual([idas,estado.phase,window.sessionStorage.getItem(CHAVE)], [[], 'idle', null], 'preserva o conserto da recusa')
      }
    }
    // O resultado esperado vem da falha simulada, independente da classificação feita no efeito.
    if (op.res?.status===503 || motivo==='analyze_threw' || motivo==='analyze_timeout_50s') {
      const aviso = esperado ?? estado.error
      assert.ok(aviso)
      rodar()
      assert.deepEqual([estado.phase,ctx.structuredScriptRef.current,ctx.confirmouNaRevisaoRef.current],['script_preview',EDICAO,0],motivo+' com plano editado')
      assert.deepEqual([idas,estado.error,window.sessionStorage.getItem(CHAVE)], [[],aviso,null])
      for (const [ideia,roteiro] of [[null,EDICAO],[IDEIA,null],[null,null]]) {
        Object.assign(estado,{phase:'idle',prompt:ROTEIRO,caixaDoRoteiro:false})
        ctx.confirmouNaRevisaoRef.current = Date.now()
        ctx.studioAutoFirePendingRef.current = true
        rodar({ideiaDoPlanoRef:ref(ideia),structuredScriptRef:ref(roteiro)})
        assert.deepEqual([idas,estado.phase,estado.caixaDoRoteiro,estado.error], [[], 'idle',true,aviso],motivo+' sem plano completo')
        assert.ok(estado.prompt===INTEIRO,'texto integral na caixa local')
        assert.equal(window.sessionStorage.getItem(CHAVE),null)
        assert.equal(ctx.confirmouNaRevisaoRef.current,0)
        assert.equal(ctx.studioAutoFirePendingRef.current,false)
      }
      continue
    }
    rodar()
    assert.deepEqual(idas,['/create/film?duration=15'],motivo)
    const valor=JSON.parse(window.sessionStorage.getItem(CHAVE))
    assert.equal(valor.motivo,motivo)
    assert.deepEqual(valor.rascunho,opcoes)
    // Uma escolha de narrador posterior ao recibo mantém até o último caractere, sem reativar o diálogo.
    window.sessionStorage.removeItem(CHAVE)
    rodar({voiceMode:'narrator'})
    assert.deepEqual(JSON.parse(window.sessionStorage.getItem(CHAVE)).rascunho,{...opcoes,dialogue:null})
    assert.equal(valor.aviso,esperado ?? (estado.dialogueEditHint || estado.error))
    if (op.capacityLocale==='es') assert.match(valor.aviso,/tardó demasiado/)
    assert.equal(ctx.studioAutoFirePendingRef.current,false)
    assert.equal(ctx.confirmouNaRevisaoRef.current,0)
  }
  return lista.length
}

// Dois documentos independentes na mesma aba. Só o sessionStorage sobrevive à navegação.
function trocaDeDocumento(t, src, modelo) {
  function documento(inicio, agora) {
    const modulo = {}
    new Function('exports','require','performance','Date',JS(src))(
      modulo,()=>t.aba.m('lib/create/publicEditor'),{timeOrigin:inicio},{now:()=>agora})
    return modulo
  }
  const gerador = documento(1000,2000)
  const editor = documento(3000,4000)
  assert.equal(gerador.guardarParada(modelo, modelo.destino),true)
  const volta = editor.consumirParada('u1')
  assert.ok(volta, 'a troca completa de documento preserva o pedido')
  assert.deepEqual(volta.rascunho, modelo.rascunho)
  assert.equal(volta.aviso, modelo.aviso)
  assert.equal(documento(5000,6000).consumirParada('u1'),null)
}

function armazenamento(t, lib=t.aba.m(LIB), src=le(LIB)) {
  const modelo = JSON.parse(t.sessao.getItem(CHAVE)), onde = window.location
  Object.assign(onde,{pathname:'/create/film',search:'?duration=15',hash:''})
  trocaDeDocumento(t,src,{...modelo,aviso:RECUSA,motivo:'analyze_not_ok'})
  const tenta = (campos, dono='u1') => {
    t.sessao.setItem(CHAVE,JSON.stringify({...modelo,...campos}))
    const p = lib.consumirParada(dono)
    assert.equal(lib.consumirParada('u1'),null,'uso único')
    return p
  }
  assert.deepEqual(tenta({}).rascunho,modelo.rascunho)
  for (const campos of [{motivo:IDEIA},{idioma:ROTEIRO},{em:Date.now()-90001},{em:Date.now()+60000},{destino:'/create/film?x=1'},{rascunho:null}]) assert.equal(tenta(campos), null)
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

function edicaoLocal(src) {
  const mudar = trecho(src,'setPrompt(e.target.value)','\n            }}')
  for (const editorNovo of [true,false]) for (const caixaDoRoteiro of [false,true]) {
    const pedidoOriginal = {current:IDEIA}, structuredScriptRef = {current:ROTEIRO}
    let texto, erro = RECUSA
    executar(mudar, {e:{target:{value:EDICAO}},editorNovo,caixaDoRoteiro,pedidoOriginal,structuredScriptRef,
      error:erro,setError:x=>{erro=x},setPrompt:x=>{texto=x},dialogueEditHint:'',fromHome:false,showInstructionPasteNotice:false})
    assert.equal(pedidoOriginal.current,editorNovo ? EDICAO : IDEIA,'última edição com ou sem caixaDoRoteiro')
    assert.equal(texto, EDICAO)
    assert.equal(structuredScriptRef.current,null)
    assert.equal(erro, editorNovo && caixaDoRoteiro ? null : RECUSA)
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
  edicaoLocal(fontes)
  bloqueada(t)
  foco(le(STUDIO))
  const L=le(LIB)
  let mortas=0
  const derruba = (a,b,fn) => {
    const original=fn===ramos || fn===edicaoLocal ? fontes : fn===foco ? le(STUDIO) : L
    assert.equal(original.split(a).length,2,'alvo único '+a)
    assert.throws(()=>fn(original.replace(a,()=>b)),{name:'AssertionError'},a)
    mortas++
  }
  const ramos = src=>provarRamos(t,src)
  const lib = src=>{
    const x={}
    new Function('exports','require',JS(src))(x,()=>t.aba.m('lib/create/publicEditor'))
    provarRamos(t,fontes,x)
    armazenamento(t,x,src)
  }
  for (const a of ['campo.focus({ preventScroll: true })','if (celular) campo.readOnly = true','if (celular) campo.readOnly = false','typedInEditor.current || homeIdeaActor.current !== actor']) derruba(a,'false',foco)
  for(const codigo of t.aba.m(LIB).motivosDeEdicao) derruba("'"+codigo+"'","'removido'",lib)
  for (const [a,b] of [['p?.dono === dono','true'],['s.removeItem(chave)',''],['p.destino === window.location.pathname + window.location.search','true'],['Date.now() - p.em < 90_000','true'],['p.em <= Date.now()','true'],['s.getItem(chave) === valor','true'],['if (i < 0)','if (true)']]) derruba(a,b,lib)
  derruba('p.em <= Date.now()', 'p.em >= performance.timeOrigin && p.em <= Date.now()',lib)
  derruba('pedidoOriginal.current = e.target.value','if (caixaDoRoteiro) pedidoOriginal.current = e.target.value',edicaoLocal)
  derruba('if (recusaBotoes && !paradaDireta && !dialogueEditHint) return','',ramos)
  derruba('if (tecnica && ideiaDoPlanoRef.current && structuredScriptRef.current)', 'if (false)',ramos)
  derruba("confirmouNaRevisaoRef.current = 0; setPhase('script_preview')", "setPhase('script_preview')",ramos)
  derruba("setPhase('script_preview'); return }", "structuredScriptRef.current = null; setPhase('script_preview'); return }",ramos)
  derruba('if (!tecnica && guardarParada(', 'if (guardarParada(',ramos)
  derruba('(sinalDaFalha?.httpStatus ?? 0) >= 500','false',ramos)
  for(const [a,b] of [["showUpgradeModal || roteiroLongo || falaGratis || semDialogo || scriptTooShort || engineFit ||","false ||"],["currentUserIdRef.current !== initialUserId ||\n        showUpgradeModal","false ||\n        showUpgradeModal"],["studioAutoFirePendingRef.current = false\n    activationAutoGenerateRef.current = onboardingAutoGenerateRef.current = approvedCompletionRef.current = false",""],['const original = pedidoOriginal.current ||','const original ='],['rascunhoDoPedido(initialUserId, texto, true)','null'],['dialogue: falado ? salvo?.dialogue','dialogue: true ? salvo?.dialogue'],['!editorNovo || phase','false || phase'],["aindaNoForno || resumedRenderRef.current || activeRenderGateBlockedRef.current ||","false ||"],["serverActiveRenderRef.current?.state === 'rendering') return","false) return"],["motivo = paradaDireta ??","motivo = "],["dialogueEditHint ? 'fala_curta_cliente'","false ? 'fala_curta_cliente'"],["destino = rotaDeMudarIdeia(searchParams, '')","destino = '/create/film?prompt=' + encodeURIComponent(original)"]]) derruba(a,b,ramos)
  await fechar(t)
  console.log('OK · '+n+' saídas executadas, bloqueios e '+mortas+' contraprovas')
}
try {
  if (process.argv.includes('--bordas')) {
    const falhas = []
    for (const cenario of [saldoDoEpisodio,primeiroFilmeApos503]) {
      try { await cenario(); console.log('OK · '+cenario.name) }
      catch (erro) { falhas.push(cenario.name+' · '+erro.stack) }
    }
    if (falhas.length) throw Error(falhas.join('\n'))
    process.exit(0)
  }
  if (!process.argv.includes('--telas')) await unidades()
  if (!process.argv.includes('--ramos')) await travessia()
  process.exit(0)
} catch (erro) {
  process.stderr.write(erro.stack + '\n')
  process.exit(1)
}
