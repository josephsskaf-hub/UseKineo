// SEGUNDO-FILME-2512 — quem já viu um filme pronto, nunca pagou e tenta outro vai à página de planos com a ideia no topo; todos os outros continuam na janela de sempre.
// Executa a função do estúdio, a leitura do rascunho e o componente. Offline, com ideias inventadas.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url), React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const lf = (f) => readFileSync(f, 'utf8').replace(/\r/g, ''), js = (t) => ts.transpileModule(t, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
const LIB = 'lib/growth/segundoFilme2512.ts', TELA = 'components/pricing/ProximoFilmeNosPlanos.tsx', ESTUDIO = 'app/(dashboard)/generate/GenerateClient.tsx', PLANOS = 'app/pricing/PricingClient.tsx'
const DONO = '22222222-2222-4222-8222-222222222222', AGORA = Date.parse('2026-12-25T14:00:00Z')

/** A função que decide o que a pessoa vê quando o crédito acaba, com o mundo em volta de mentira. */
function limite(f, M, mundo = {}) {
  const t = f(ESTUDIO), a = t.indexOf('  function openOutOfCreditsModal('), b = t.indexOf('\n  function handleAnalyzeGuarded', a); assert.ok(a > 0 && b > a)
  const fez = []
  class Historico { replaceState(...x) { fez.push(['endereço', x[2]]) } }
  const historia = new Historico(); historia.replaceState = () => fez.push(['Next avisado'])
  const s = { aoAbrirPlanos: { current: null }, withIntentCampaign: p => p, pedidoParaEditar: text => ({ text }), validEditorFilmDraft: () => true, leaveFilmForLibrary: () => true, editorPlansHref: p => p + (p.includes('?') ? '&' : '?') + 'editor_attempt=teste', enderecoDoPedido: texto => (assert.equal(texto, s.prompt), '/create/film?checkout_return=identificador'), setCaixaDoRoteiro() {}, ideiaNovaNaEsperaRef: { current: false }, pedidoParadoRef: { current: null }, caixaDoPedidoRef: { current: null }, deSaidaRef: { current: false }, guardarParaACaixa: () => assert.fail('nenhum pedido parou'), paredePerguntaRef: { current: null }, setAutoanalyzeSaldo() {}, consumirAutoanalyze() {}, firstFilmRenderHoldsCreditsWall: () => false, phase: 'idle', trialUi: { creditsGranted: 10, phase: 'downgraded' }, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, credits: 0, trialActive: false, mode: 'cinematic_ai', aiEngine: 'seedance',
    CARD_TRIAL_LIVE: false, freeFilmAvailable: false, setShowCardEntryDoor() {}, trackEvent: (n, d) => { fez.push(['evento', n, d]) }, planFilmLanguageMetadata: () => ({}), filmsDelivered: 1, notPaidProven: true, prompt: 'A lighthouse keeper finds a letter he sent forty years ago.', duration: 15, selectedCost: 10, custoNaCompra: 10, searchParams: new URLSearchParams('duration=15'),
    saveStudioDraftNow: () => { fez.push(['rascunho']); return Boolean(s.prompt.trim()) }, rotaDeMudarIdeia: (q, i) => `/create/film?prompt=${encodeURIComponent(i)}&duration=${q.get('duration')}`, EPISODE_CREDIT_ENABLED: false, siteNovoActive: false, selectedEpisodeOffer: () => null, episodeActor: DONO, initialUserId: DONO, selectedInThisEditor: { current: null }, originalEpisodeText: { current: null }, filmeDeOrigemDoLink: () => null, activationAccountStatus: 'free', firstFilmFreeAvailable: false, recentVideos: [], regraDaCompra: 'filme', setEpisodeWall() {}, setShowUpgradeModal: (v) => fez.push(['janela', v]), MRR_CONVERSION_ENABLED: true, conversionMetadata: () => ({}), episodeModalVariant: () => 'x', limitPurchaseFit: null, limitPurchaseFitTelemetry: () => ({}),
    History: Historico, window: { history: Object.assign(historia, { state: { a: 1 } }), location: { assign: (u) => fez.push(['foi', u]) } }, vaiAosPlanos2512: M.vaiAosPlanos2512, SEGUNDO_FILME_EVENTO: M.SEGUNDO_FILME_EVENTO, SEGUNDO_FILME_HREF: M.SEGUNDO_FILME_HREF, segundoFilmeNaEsperaHref: M.segundoFilmeNaEsperaHref, ...mundo.escopo }
  Object.assign(s, { secondLive: !!mundo.enabled, commercialPlan: 'free', regraDaConta: 'segundo',
    deviceHint: mundo.device, secondEligible, deviceForFilm,
    askSecond: ({idea}) => fez.push(['segundo', idea]) })
  new Function(...Object.keys(s), js(t.slice(a, b)) + '\nopenOutOfCreditsModal(' + (mundo.motivo ? JSON.stringify(mundo.motivo) : '') + ')')(...Object.values(s))
  return fez
}
const rascunho = (x = {}) => JSON.stringify({ prompt: 'A lighthouse keeper finds a letter he sent forty years ago.', ownerId: DONO, quality: 'cinematic_ai', duration: 15, mode: 'cinematic_ai', engine: 'seedance', at: AGORA - 60_000, ...x })

const { secondEligible, deviceForFilm } = createOfflineLoader()('lib/growth/segundoFilme0101.ts')
function suite(troca = {}) {
  const f = (x) => troca[x] ?? lf(x), M = createOfflineLoader({ source: (r, texto) => (r === LIB ? f(LIB) : texto.replace(/\r\n/g, '\n')) })(LIB)
  assert.deepEqual(limite(f, M, { enabled: true }), [['segundo', 'A lighthouse keeper finds a letter he sent forty years ago.']])
  assert.deepEqual(limite(f, M, { enabled: true, device: 'made', escopo: { filmsDelivered: 0 } }), limite(f, M, { enabled: true }))
  for (const change of [{ duration: 35 }, { aiEngine: 'veo' }, { isStarter: true }]) {
    assert.ok(!limite(f, M, { enabled: true, device: 'made', escopo: { filmsDelivered: 0, ...change } }).some(([action]) => action === 'segundo'))
  }
  for (const escopo of [{ filmsDelivered: 0 }, { hasPaid: true }, { isStarter: true }, { credits: 100 }]) {
    assert.ok(!limite(f, M, { enabled: true, escopo }).some(([action]) => action === 'segundo'))
  }
  // 1. a regra: três provas ao mesmo tempo (nunca pagou, já tem filme, faltou crédito) e uma ideia escrita
  const sim = { filmesEntregues: 1, nuncaPagou: true, pagante: false, motivo: 'trial_ended', ideia: 'A fox learns to skate.', voltouDoPagamento: false }
  assert.equal(M.vaiAosPlanos2512(sim), true); for (const motivo of ['credits', 'trial_spent', 'trial_stalled']) assert.equal(M.vaiAosPlanos2512({ ...sim, motivo }), true, motivo)
  for (const x of [{ filmesEntregues: 0 }, { filmesEntregues: null }, { nuncaPagou: false }, { pagante: true }, { motivo: 'studio' }, { motivo: 'creator' }, { motivo: 'footage' }, { ideia: '' }, { ideia: ' a ' }, { voltouDoPagamento: true }]) assert.equal(M.vaiAosPlanos2512({ ...sim, ...x }), false, JSON.stringify(x))
  assert.equal(M.vaiAosPlanos2512(sim, 'off'), false)
  // SEGUNDA-IDEIA-2812 — o primeiro filme ainda está sendo feito: vale como filme, e as outras provas continuam de pé
  for (const n of [0, null, 1]) assert.equal(M.vaiAosPlanos2512({ ...sim, filmesEntregues: n, filmeSendoFeito: true }), true)
  for (const x of [{ nuncaPagou: false }, { pagante: true }, { motivo: 'studio' }, { ideia: '' }, { voltouDoPagamento: true }]) assert.equal(M.vaiAosPlanos2512({ ...sim, filmesEntregues: 0, filmeSendoFeito: true, ...x }), false, JSON.stringify(x))
  { const r = limite(f, M, { escopo: { filmsDelivered: 0, ideiaNovaNaEsperaRef: { current: true } } }); assert.match(r.find((x) => x[0] === 'foi')?.[1], /^\/pricing\?from=next_film&intent_campaign=second_film_2512&making=\d{10}&editor_attempt=teste$/); assert.equal(r.find((x) => x[0] === 'evento')[2].film_in_progress, true) }
  // 2. no estúdio: guarda, mede, troca o endereço sem acordar o Next e vai; a janela não abre
  let fez = limite(f, M)
  assert.deepEqual(fez.map((x) => x[0]), ['rascunho', 'evento', 'endereço', 'foi']); assert.equal(fez[3][1], '/pricing?from=next_film&intent_campaign=second_film_2512&editor_attempt=teste'); assert.match(fez[2][1], /^\/create\/film\?checkout_return=identificador$/)
  // SAIDA-DA-PAREDE-2712 — o pedido parou antes do roteiro: voltar dos planos abre a caixa dele, com tudo, e não só o texto. Texto já mudado segue por identificador
  const ideiaDela = 'A lighthouse keeper finds a letter he sent forty years ago.'; for (const [parado, volta] of [[ideiaDela, '/create/film?ideia=x'], ['outro texto', /^\/create\/film\?checkout_return=identificador$/]]) { const m = { escopo: { pedidoParadoRef: { current: parado }, guardarParaACaixa: (t) => (assert.equal(t, ideiaDela), '/create/film?ideia=x') } }, r = limite(f, M, m), [, endereco] = r.find((x) => x[0] === 'endereço'); typeof volta === 'string' ? assert.equal(endereco, volta) : assert.match(endereco, volta); assert.equal(m.escopo.pedidoParadoRef.current, null) }
  assert.equal(fez[1][1], 'second_film_plans_opened'); assert.deepEqual(fez[1][2], { reason: 'trial_ended', films_delivered: 1, engine: 'seedance', mode: 'cinematic_ai', duration: 15, required_credits: 10, credits: 0 })
  for (const [nome, m] of Object.entries({ 'sem filme': { escopo: { filmsDelivered: 0 } }, 'filmes não lidos': { escopo: { filmsDelivered: null } }, 'pagante': { escopo: { hasPaid: true, notPaidProven: false } }, 'assinante': { escopo: { isStarter: true, notPaidProven: false } }, 'motor de plano maior': { motivo: 'studio' }, 'cenas de banco': { motivo: 'footage' }, 'continuação de episódio': { escopo: { EPISODE_CREDIT_ENABLED: true, episodeModalVariant: () => 'episodio', selectedEpisodeOffer: () => ({ film: {}, episode: {} }) } }, 'acabou de pagar': { escopo: { searchParams: new URLSearchParams('resume=wall_v1') } }, 'acabou de comprar o pacote': { escopo: { searchParams: new URLSearchParams('session_id=cs_teste') } }, 'sem ideia': { escopo: { prompt: '' } }, 'revisão de cena': { escopo: { phase: 'script_preview' } }, 'rascunho não gravou': { escopo: { saveStudioDraftNow: () => false } } })) {
    fez = limite(f, M, m)
    const janela = nome === 'rascunho não gravou' || nome === 'revisão de cena'
    assert.equal(fez.some(x => x[0] === 'janela' && x[1]), janela, nome)
    assert.deepEqual(fez.filter(x => x[0] === 'foi').map(x => x[1]), janela ? [] : [nome === 'sem ideia' ? '/pricing' : '/pricing?editor_attempt=teste'], nome)
    const e = fez.filter(x => x[0] === 'evento')
    assert.deepEqual(e.map(x => x[1]), janela ? [] : ['film_credit_plans_opened'], nome)
    if (!janela) {
      assert.ok(fez.indexOf(e[0]) < fez.findIndex(x => x[0] === 'foi'), nome)
      assert.deepEqual([e[0][2].reason, e[0][2].credits, e[0][2].required_credits], [m.motivo ?? (['assinante','pagante'].includes(nome) ? 'credits' : 'trial_ended'), 0, 10], nome)
    }
  }
  // 3. o rascunho lido pela página de planos: só o da própria pessoa, desta hora, e só quando ela vem do estúdio
  const ler = (g, busca = '?from=next_film', dono = DONO) => { const r = M.lerProximoFilme2512(busca, g, AGORA, dono); return r && { ...r } }
  assert.deepEqual(ler(rascunho()), { ideia: 'A lighthouse keeper finds a letter he sent forty years ago.', tamanho: 15 })
  for (const [d, t] of [[15, 15], [30, 30], [35, 30], [45, 30], [60, 60], [90, 60], [7, null]]) assert.equal(ler(rascunho({ duration: d }))?.tamanho ?? null, t, String(d))
  for (const x of [ler(rascunho(), ''), ler(rascunho(), '?from=post_film'), ler(rascunho(), '?from=next_film', 'outra-pessoa'), ler(rascunho(), '?from=next_film', null), ler(rascunho({ ownerId: undefined })), ler(rascunho({ ownerId: undefined }), '?from=next_film', null), ler(rascunho({ at: AGORA - 46 * 60_000 })), ler(null), ler('{'), ler(rascunho({ prompt: '' }))]) assert.equal(x, null)
  assert.equal(ler(rascunho({ prompt: 'HOOK: [Pexels: storm at sea] A ship turns back.\n\nMICRO REWARD 1: [Pexels: lamp] The lamp is lit.' })).ideia, 'A ship turns back. The lamp is lit.')
  const longa = ler(rascunho({ prompt: 'A patient clockmaker '.repeat(30) })).ideia; assert.ok(longa.length <= 151 && longa.endsWith('…'), longa)
  // 4. o que a pessoa lê: a ideia dela, que está guardada, e o caminho de volta; nas línguas do menu, sem preço nem número escrito à mão
  { const g = rascunho(), le = (q) => M.lerProximoFilme2512(q, g, AGORA, DONO); const ha = (min) => '?from=next_film&making=' + Math.floor((AGORA - min * 60_000) / 1000); assert.equal(le(ha(0)).sendoFeito, true); assert.equal(le(ha(9)).sendoFeito, true); for (const q of ['?from=next_film', ha(11), ha(-5), '?from=next_film&making=1', '?from=next_film&making=x']) assert.equal('sendoFeito' in le(q), false, q); assert.equal(le('?making=' + Math.floor(AGORA / 1000)), null) }
  const linguas = ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl', 'pt'], en = M.proximoFilmeCopy('en')
  for (const l of linguas) { const c = M.proximoFilmeCopy(l); for (const k of ['label', 'saved', 'edit', 'making', 'ready', 'watch']) { assert.ok(c[k]?.length > 2, l + k); assert.doesNotMatch(c[k], /\d|[$€£—]/, l + k); if (l !== 'en') assert.notEqual(c[k], en[k], l + k) } } assert.equal(M.proximoFilmeCopy('hi').label, en.label)
  const desenha = (filme) => { const fila = [filme], exp = {}; new Function('exports', 'require', js(f(TELA)))(exp, (n) => ({ react: { ...React, useState: (v) => (fila.length ? [fila.shift(), () => {}] : React.useState(v)) }, 'react/jsx-runtime': require('react/jsx-runtime'), '@/components/AccountActorContext': { useAccountActor: () => DONO }, '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' }, '@/lib/growth/cardEntryResumeDraft': { CARD_ENTRY_DRAFT_KEY: 'k' }, '@/lib/growth/segundoFilme2512': M, '@/lib/growth/segundaIdeia2812': {} })[n]); return renderToStaticMarkup(React.createElement(exp.default, { aoLer() {} })) }
  assert.equal(desenha(null), ''); const h = desenha({ ideia: 'A <b>fox</b> learns to skate.', tamanho: 15 }); assert.match(h, /Your next film/); assert.match(h, /A &lt;b&gt;fox&lt;\/b&gt; learns to skate\./); assert.match(h, /Saved\. Choose a plan to start it\./); assert.match(h, /href="\/create\/film"/)
  { const a = desenha({ ideia: 'A fox learns to skate.', tamanho: 15, sendoFeito: true }); assert.match(a, /Your free film is still being made\. It will be in your Library in a few minutes\./); assert.match(a, /href="\/library"/); assert.ok(a.indexOf('still being made') < a.indexOf('Your next film'), 'a dúvida sai antes da oferta'); assert.doesNotMatch(h, /still being made/) }
  { const I = createOfflineLoader({ source: (r, texto) => (troca[r] ?? texto.replace(/\r\n/g, '\n')) })('lib/growth/segundaIdeia2812.ts'), MIN = 60_000, ha = (m) => new Date(AGORA - m * MIN).toISOString(), v = (c, m = 1) => { const r = I.voltaDoFilmeGratis(c, m * MIN, AGORA); return [r.estado, r.para] }
    assert.deepEqual([v({ state: 'rendering', started_at: ha(2) }), v({ state: 'none', starting_at: ha(1) }), v({ state: 'completed', completed_at: ha(1) }), v({ state: 'failed' }), v({ state: 'none' }), v({ state: 'none', degraded: true }), v({ state: 'rendering', started_at: ha(31) }), v({ state: 'completed', completed_at: ha(40) })], [['making', false], ['making', false], ['ready', true], ['nada', true], ['nada', true], ['nada', true], ['nada', true], ['nada', true]])
    assert.deepEqual([v(null, 1), v(null, 9), v(null, 10), v({ state: 'rendering', started_at: ha(2) }, 31)], [[null, false], [null, false], ['nada', true], ['making', true]], 'sem resposta, a frase acaba e as perguntas também') }
  // 5. a ideia vem antes da pergunta dos planos e acerta a régua do tamanho
  assert.match(f(PLANOS), /<section className="pc-folha">\n\s*<ProximoFilmeNosPlanos aoLer=\{setTamanho\} \/>\n\s*<div className="pc-cab">/)
}
suite()
const IDEIA = 'lib/growth/segundaIdeia2812.ts'
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(ESTUDIO, "    registrarPlanos()\n    window.location.assign(vinculado", "    window.location.assign(vinculado"),
  muda(ESTUDIO, "aoAbrirPlanos.current = registrarPlanos\n      setShowUpgradeModal(true)\n      return\n    }\n    if (!episodeOffer", "registrarPlanos()\n      setShowUpgradeModal(true)\n      return\n    }\n    if (!episodeOffer"),
  muda(LIB, "ModoSegundoFilme2512 = 'public'", "ModoSegundoFilme2512 = 'off'"), muda(LIB, '(a.filmesEntregues ?? 0) >= 1', '(a.filmesEntregues ?? 0) >= 0'), muda(LIB, '(a.filmesEntregues ?? 0) >= 1', '(a.filmesEntregues ?? 1) >= 1'), muda(LIB, 'a.nuncaPagou && !a.pagante', 'a.nuncaPagou'), muda(LIB, 'a.nuncaPagou && !a.pagante', '!a.pagante'),
  muda(LIB, "(a.motivo === 'credits' || a.motivo.startsWith('trial_'))", 'true'), muda(LIB, ' && ideiaDoCartao(a.ideia) !== null', ''), muda(LIB, "if (q.get('from') !== 'next_film') return null", ''), muda(LIB, ' || a.filmeSendoFeito === true', ''), muda(LIB, 'desde > -60_000 && desde < SENDO_FEITO_VALE_MS', "q.has('from')"), muda(LIB, ' && desde < SENDO_FEITO_VALE_MS', ''), muda(TELA, "filme.sendoFeito ? andamento ?? 'making' : null", 'null'), muda(TELA, "filme.sendoFeito ? andamento ?? 'making' : null", "andamento ?? 'making'"), muda(ESTUDIO, 'ideiaNovaNaEsperaRef.current ? segundoFilmeNaEsperaHref(Date.now()) : SEGUNDO_FILME_HREF', 'SEGUNDO_FILME_HREF'), muda(LIB, 'agora, dono, true)', 'agora, dono)'), muda(ESTUDIO, 'if (!episodeOffer && vaiAosPlanos2512({', 'if (vaiAosPlanos2512({'), muda(LIB, 'readCardEntryDraft(guardado, agora, dono, true)', "readCardEntryDraft(guardado, agora, '" + DONO + "')"), muda(LIB, 'r?.fresh ?', 'r ?'), muda(LIB, ".replace(/\\[[^\\]]*\\]/g, ' ')", ''), muda(LIB, '.reverse()', ''),
  muda(ESTUDIO, 'filmeSendoFeito: ideiaNovaNaEsperaRef.current }) && saveStudioDraftNow()) {', 'filmeSendoFeito: ideiaNovaNaEsperaRef.current })) {'), muda(ESTUDIO, "History.prototype.replaceState.call(window.history, window.history.state, '', caixaDoPedidoRef.current ??", "window.history.replaceState(window.history.state, '', caixaDoPedidoRef.current ??"), muda(ESTUDIO, ' : planos)\n      return\n', ' : planos)\n'), muda(ESTUDIO, 'nuncaPagou: notPaidProven, pagante: paidAccount,', 'nuncaPagou: true, pagante: false,'),
  muda(LIB, ' && !a.voltouDoPagamento', ''), muda(ESTUDIO, "Boolean(searchParams?.get('resume') || searchParams?.get('session_id'))", "Boolean(searchParams?.get('session_id'))"), muda(ESTUDIO, "Boolean(searchParams?.get('resume') || searchParams?.get('session_id'))", "Boolean(searchParams?.get('resume'))"),
  muda(IDEIA, "const velha = abertaHaMs >= 10 * 60_000", 'const velha = false'), muda(IDEIA, "para: estado !== 'making' || abertaHaMs >= VALE_MS", 'para: false'),
  muda(TELA, 'dir="auto">{filme.ideia}</p>', 'dir="auto" />'), muda(PLANOS, '        <ProximoFilmeNosPlanos aoLer={setTamanho} />\n', ''),
]
for (const [i, m] of MUTANTES.entries()) assert.throws(() => suite(m), undefined, 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: o segundo filme vai aos planos (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
