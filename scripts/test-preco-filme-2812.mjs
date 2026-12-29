// OBRA 17 · Execute os cálculos das telas e da rota sem importar o servidor nem fazer um pedido.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const ler = caminho => readFileSync(caminho, 'utf8').replace(/\r/g, '')
const G = ler('app/(dashboard)/generate/GenerateClient.tsx'), R = ler('app/api/generate-video-cinematic/route.ts')
const entre = (s, a, b = '\n') => {
  const i = s.indexOf(a), j = s.indexOf(b, i + a.length)
  assert.ok(i >= 0 && j > i, 'trecho ausente ' + a)
  return s.slice(i, j)
}
const estrago = (s, a, b) => { assert.equal(s.split(a).length, 2, a); return s.replace(a, b) }
const modulo = loader(), HD = modulo('lib/create/hd1080Filme2412'), E = modulo('lib/credits/engineCost')
const saldo = modulo('lib/engineAffordability'), { resumoDoPedido } = modulo('lib/growth/semInicioAutomatico')
let conta = 'filme'
const { useCustoDoFilme } = loader({ react: { createContext: () => ({}), useContext: () => ({ conta }) } })('lib/credits/regraNaTela2701')
const compilado = new Map()
function executar(fonte, nomes) {
  const args = Object.keys(nomes), chave = args.join(',') + '\n' + fonte
  if (!compilado.has(chave)) {
    const js = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
    compilado.set(chave, new Function(...args, js))
  }
  return compilado.get(chave)(...Object.values(nomes))
}
const rascunhos = modulo('lib/growth/cardEntryResumeDraft')
const padrao = { initialUserId: 'autor', filmLook: undefined, publicLookEntry: false, language: 'en', creditsLoading: false,
  CHECKOUT_EDITOR_RETURN_1112: rascunhos.CHECKOUT_EDITOR_RETURN_1112, hd1080Permitido: false, mode: 'cinematic_ai', aiEngine: 'seedance', prompt: 'A story about a lighthouse', aspectRequested: '9:16',
  isPaidAccount: true, kidsCartoonId: null, estrelaRef: { current: null }, voiceForFilm: () => 'narrator', kling4DispatchAvailability: null }
function rota(duration, hd_1080) {
  const fonte = [entre(R, 'const creditCostForDuration = (quality:'), entre(R, 'const hd1080Decisao =', '    // KINEO-CREDITO-POR-SEGUNDO'), 'return cost'].join('\n')
  return executar(fonte, { ...HD, duration, body: { hd_1080 }, regraDoCredito: conta, custoPorDuracao: E.creditCostForDuration,
    user: {}, planVal: 'basic', isPayingPlan: () => true, contaDaCasaExata2511: () => false, costQuality: 'cinematic_ai', wantsSora: false,
    desenhoInfantil: { ativo: false }, aspectRequested: '9:16', vozPedida2511: () => 'narrador', estrelaAtiva: false, estrelaSobretaxaDe: () => 0,
    NextResponse: { json: o => o.reason } })
}
function tela(g, duration, hd, extras = {}) {
  const seletor = g.slice(g.indexOf('function ModeSelector({'))
  const fonte = [entre(g, 'function hd1080NoFilme(', '\n  }') + '\n}', entre(g, 'const selectedCost = mode', '  const pedidoRestauradoEstado ='),
    entre(g, 'const pedidoResumo ='), entre(g, 'const costForDurationOption =', '\n  }') + '\n}',
    'const hdNoStandard = ' + entre(g, 'hdNoStandard={', '}').slice('hdNoStandard={'.length),
    'const kling4Availability = null', entre(seletor, 'const CUSTO_POR_MOTOR:', '  const kling4Availability ='),
    entre(g, 'const hdPendente =', '\n  }') + '\n}',
    entre(g, 'const custoNaCompra =', '\n  const limitPurchaseFit'),
    'const envio = { ' + entre(g, '...(hd1080NoFilme(duration, trimmed)') + '\n}',
    'return { hdPendente, custoNaCompra, campos: filmDraftFields(), motor: custoDoMotor("seedance", duration), custoDoMotor, opcao: costForDurationOption(duration), pedidoResumo, envio }'].join('\n')
  return executar(fonte, { ...padrao, ...HD, duration, regraDaConta: conta, regraDaCompra: conta, custoPorDuracao: E.creditCostForDuration, creditCostForDuration: useCustoDoFilme(), resumoDoPedido, trimmed: padrao.prompt,
    searchParams: new URLSearchParams(hd ? 'hd=1080' : ''), restoredFilmDraft: null, ...extras })
}
function seletor(g) {
  conta = 'segundo'
  const t = tela(g, 35, true)
  assert.equal(t.motor, 70, 'motor em HD')
  assert.equal(saldo.faltamCreditos(t.motor, 40), 30)
  const resgate = saldo.planoDeResgate({ motorAtual: 'seedance', duracaoAtual: 35, saldo: 40, duracoes: [15, 30, 35, 45, 60], custoDe: t.custoDoMotor, motoresDisponiveis: ['seedance'] })
  assert.deepEqual([resgate.alvo.duracao, resgate.alvo.custo], [15, 15])
  assert.equal(t.custoDoMotor('hollywood', 35), E.creditCostForDuration('cinematic_hollywood', true, 35, conta))
  assert.equal(tela(g, 35, true, { aiEngine: 'hollywood' }).motor, 70)
  for (const extra of [{ aspectRequested: '1:1' }, { voiceForFilm: () => 'characters' }, { estrelaRef: { current: {} } }, { kidsCartoonId: 'demo' }]) {
    const semHD = tela(g, 35, true, extra)
    assert.equal(semHD.motor, 35)
    assert.equal(semHD.envio.hd_1080, undefined)
  }
  assert.match(g, /\{custoDoMotor\('seedance', duration\)\} credits/)
  assert.match(g, /custoDe: custoDoMotor,/)
  assert.match(g.slice(g.indexOf('function ModeSelector({')), /const creditCostForDuration = useCustoDoFilme\(\)/)
}
seletor(G)
assert.throws(() => seletor(estrago(G, "m === 'seedance' && hdNoStandard(d)", 'false')), /motor em HD/)

// Os dois efeitos de montagem usam o rascunho real. A conta e o armazenamento são locais.
function retomar(g, resume, raw, permitido, hdNaUrl = false) {
  const efeito = entre(g, "if (searchParams?.get('resume') !== '" + resume + "')", '    // Mount-only.')
  const estado = {}, nada = () => {}
  executar(entre(g, 'setHd1080Permitido(typeof data.credits') + '\n' + efeito, {
    ...rascunhos, initialUserId: padrao.initialUserId, sessionStorage: { getItem: () => raw }, searchParams: new URLSearchParams({ resume }),
    data: { hd1080: permitido, credits: 150 }, setHd1080Permitido: v => { estado.hd1080Permitido = v }, wallV1ResumeRanRef: {}, episodePaymentParent: () => null,
    pedidoPago: {}, escolhaRestauradaRef: {}, resumeArmedRef: {}, setResumeAguardandoClique: nada, trackEvent: nada, setQuality: nada, setLanguage: nada,
    capNewFilmDuration: modulo('lib/create/publicFilmControls1112').capNewFilmDuration, setDuration: v => { estado.duration = v },
    setMode: v => { estado.mode = v }, setAiEngine: v => { estado.aiEngine = v }, setPrompt: v => { estado.prompt = v },
    setRestoredFilmDraft: v => { estado.restoredFilmDraft = v }, WALL_V1_VERSION: '', SEM_INICIO_AUTOMATICO_VERSION: '',
  })
  assert.equal(estado.prompt, padrao.prompt)
  return tela(g, estado.duration, hdNaUrl, estado)
}
function salvar(g, duration, hd, extras) {
  return rascunhos.serializeCardEntryDraft({ ...tela(g, duration, hd, extras).campos, prompt: padrao.prompt,
    quality: padrao.mode, mode: padrao.mode, engine: padrao.aiEngine, duration, at: Date.now() })
}
function retomadas(g) {
  const raw = salvar(g, 35, true)
  assert.match(g, /serializeCardEntryDraft\(\{ \.\.\.filmDraftFields\(\), prompt: clean/)
  assert.match(g, /phase === 'idle' && hdPendente\) return naLingua/)
  for (const via of ['card_entry', 'wall_v1']) {
    for (const [valor, ligado] of [[true, true], [false, false], [undefined, false], ['true', false]]) {
      const voltou = retomar(g, via, raw, valor)
      assert.equal(voltou.envio.hd_1080, ligado || undefined, 'HD na volta ' + via)
      assert.equal(voltou.motor, rota(35, ligado))
      assert.ok(voltou.pedidoResumo.endsWith(voltou.motor + ' credits'))
    }
    assert.equal(retomar(g, via, salvar(g, 35, false), true, true).envio.hd_1080, undefined, 'a URL não liga HD no rascunho')
  }
  const lerSalvo = (o, dono = 'autor') => rascunhos.readCardEntryDraft(JSON.stringify({ ...JSON.parse(raw), ...o }), Date.now(), dono)
  assert.equal(lerSalvo({}, 'outro'), null)
  for (const o of [{ at: 0 }, { ownerId: undefined }, { hd1080: 'true' }, { engine: 'hollywood' }]) assert.ok(!lerSalvo(o)?.hd1080)
  for (const creditsLoading of [true, false]) {
    const espera = tela(g, 35, false, { creditsLoading, restoredFilmDraft: lerSalvo({}), hd1080Permitido: null })
    assert.equal(espera.hdPendente && espera.campos.hd1080, true, 'a consulta pendente ou em erro preserva a escolha')
  }
}
retomadas(G)
assert.throws(() => retomadas(estrago(G, 'hd1080: hdNoRascunho', 'hd1080: false')), /HD na volta/)

// Library. O cartão decide pelo saldo. É o link que diz quantos segundos o editor pede.
const L = ler('lib/library/libraryEpisode2Server.ts')
const { buildEpisode2CardModel } = modulo('lib/library/libraryCinema0912')
async function biblioteca(l, medida, alvo) {
  const trecho = entre(l, 'const previousMode =', '  const episode2: LibraryEpisode2Draft')
  const latest = { quality_mode: 'cinematic_ai', duration: medida }
  const dados = await executar('return (async () => {\n' + trecho + '\nreturn { estimatedCost, parentDuration: duration, parentSettings: { engine: previousMode } } })()', {
    ...E, ...modulo('lib/proximoEpisodioLink'), ...modulo('lib/growth/episodeGuide'), ...modulo('lib/engineLabel'),
    latest, previous: alvo ? { seconds: alvo } : undefined, treatAsPaid: true, regraParaMostrar: async () => conta, supabase: {}, userId: 'autor' })
  const cartao = balance => buildEpisode2CardModel({ parentTitle: 'A lighthouse', parentQualityMode: latest.quality_mode, ...dados, balance })
  const link = new URL(cartao(200).ctaHref, 'https://example.test').searchParams
  assert.equal(link.has('hd'), false)
  if (!link.has('duration')) { assert.equal(dados.estimatedCost, null); return null }
  const segundos = Number(link.get('duration')), custo = rota(segundos, false)
  assert.equal(dados.estimatedCost, custo, 'Library e link')
  assert.equal(cartao(custo).ctaLabel, 'Open editor')
  assert.equal(cartao(custo - 1).ctaLabel, 'See plans')
  return { segundos, custo }
}
for (conta of ['filme', 'segundo']) {
  assert.equal((await biblioteca(L, 32)).segundos, 35)
  assert.equal((await biblioteca(L, 32, 30)).segundos, 30)
  assert.equal(await biblioteca(L, null), null)
}
await assert.rejects(biblioteca(estrago(L, 'duracaoDoStudio(previousMode ?? motorDoStudio(latest.quality_mode), duration)', 'duration'), 32), /Library e link/)

// O saldo atual e a capacidade de um plano podem estar em regras diferentes.
const { filmsCoveredByTier } = loader({ '@/lib/analytics': {}, '@/components/NaLingua': {} })('components/TopupUnavailableNote')
const { calculateLimitPurchaseFit, firstPurchaseCredits } = modulo('lib/growth/limitPurchaseFit')
function planos(g, segundos, hd, regraDaCompra) {
  const t = tela(g, segundos, hd, { regraDaCompra })
  const purchaseFit = calculateLimitPurchaseFit({ balance: 0, requiredCredits: t.motor, requiredNaCompra: t.custoNaCompra, isSubscriber: false, regra: regraDaCompra })
  const fonte = [entre(g, 'const custoNoPlano ='), entre(g, 'const wallV1StarterFilms ='),
    'return [custoNoPlano, wallV1StarterFilms, ' + entre(g, "filmsCoveredByTier('basic',", '}') + ', ' + entre(g, "filmsCoveredByTier('pro',", '}') + ', ' +
      entre(g, 'Still ${', '}').slice('Still ${'.length) + ']'].join('\n')
  return executar(fonte, { purchaseFit, regraDaCompra, filmsCoveredByTier, availableAfterPurchase: firstPurchaseCredits('starter', regraDaCompra) })
}
function conferirPlanos(g) {
  conta = 'filme'
  const [custo, starter, creator, studio, falta] = planos(g, 35, true, 'segundo')
  assert.equal(custo, 70, 'preço depois da compra')
  assert.equal(starter, 0)
  assert.equal(falta, 10)
  for (const [n, tier] of [[creator, 'basic'], [studio, 'pro']]) assert.equal(n, filmsCoveredByTier(tier, custo, 'segundo'))
  assert.match(g, /wallV1StarterFilms > 0 && wallV1FilmsLine/)
  assert.equal(planos(g, 30, false, 'segundo')[1], 2)
}
conferirPlanos(G)
assert.throws(() => conferirPlanos(estrago(G, 'purchaseFit?.naCompra?.requiredCredits ?? ', '')), /preço depois da compra/)

// A caixa do Film entrega o preço simples e a opção HD ao botão da tela pública.
const S = ler('components/studio/StudioSimples.tsx'), F = ler('components/fluxoA/FilmeNoFluxo.tsx')
const { precoDoGenerate } = modulo('lib/create/filmNaMoldura')
const duracoes = [15, 30, 35, 45, 60]
function film(duracao, hd1080Escolhido) {
  const preco = precoDoGenerate({ motor: 'seedance', duracao, contaPaga: true, texto: padrao.prompt, opcoesDuracao: duracoes, regra: conta })
  const fonte = [entre(S, 'const precoStandard =', '  const nomeMotor ='),
    'const c = { ' + entre(S, 'hd1080: { ligado:', ', escolher:') + ' } }',
    entre(F, 'const hd = c.hd1080'), entre(F, 'const custo = c.checkingAccount'), 'return custo'].join('\n')
  return executar(fonte, { ...HD, preco, duracao, gratis: false, advanced: { surcharge: 0 }, creditCostForDuration: useCustoDoFilme(),
    motor: 'seedance', formato: '9:16', effectiveVoice: 'narrator', hd1080Aberto: true, hd1080Escolhido })
}
const tabela = []
for (conta of ['filme', 'segundo']) for (const s of duracoes) {
  const link = await biblioteca(L, s)
  assert.equal(link.segundos, s)
  for (const hd of [false, true]) {
    const t = tela(G, s, hd), ligado = hd && s !== 15, filme = film(s, hd)
    const pedido = rota(s, hd), cobrado = rota(s, t.envio.hd_1080)
    assert.equal(pedido, hd && !ligado ? 'hd_1080_film_not_supported' : cobrado)
    assert.equal(t.envio.hd_1080, ligado || undefined)
    const volta = via => retomar(G, via, salvar(G, s, hd), true)
    const card = volta('card_entry'), wall = volta('wall_v1'), plano = planos(G, s, hd, conta)[0]
    const resumo = v => Number(v.pedidoResumo.match(/(\d+) credits$/)[1])
    const linha = { conta, s, opcao: ligado ? '1080p' : hd ? '1080→720' : '720p', Film: filme, motor: t.motor, duracao: t.opcao, confirmar: resumo(t),
      card: resumo(card), wall: resumo(wall), plano, rota: cobrado, Library: hd ? '—' : link.custo }
    for (const v of [filme, t.motor, t.opcao, resumo(t), resumo(card), resumo(wall), plano, ...(hd ? [] : [link.custo])]) assert.equal(v, cobrado, JSON.stringify(linha))
    for (const v of [card, wall]) assert.deepEqual(v.envio, t.envio)
    tabela.push(linha)
  }
}
console.table(tabela)
console.log('20 combinações. Em 15 s a tela envia 720p e a rota recusa HD forçado. O link da Library não pede HD. Quatro estragos detectados.')
