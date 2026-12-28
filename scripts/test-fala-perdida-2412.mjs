// KINEO-DIALOGO-VIRA-FALA-2412 — guardião OFFLINE (sem rede, sem fal, sem banco de verdade): o motor aceitou o pedido falado e falhou depois. Executa a rota REAL da
// consulta do filme (GET), as trocas REAIS do registro assinado, o finalizador REAL e a rota REAL da Library sobre um banco falso com a mesma troca por assinatura.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ler = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const FIX = JSON.parse(ler('scripts/test-support/gemini-499143ac.json'))
const GEN = '3f1c2d3e-4b5a-4978-8a9b-0c1d2e3f4a5b', USER = '00000000-0000-0000-0000-00000000a0a0', SEGREDO = 'segredo-de-teste', GID = 'gem-request-1'
const GEM = 'google/gemini-omni-flash/v1.2/reference-to-video', K4R = 'kling/v4/reference-to-video', IDEIA = 'A baker finds a note hidden inside a flour sack'
const LIB = 'lib/cinematic/falaPerdida2412.ts', ASYNC = 'lib/cinematic/geminiNaEsteiraAsync2511.ts', CLAIM = 'lib/cinematic/claim.ts', STATUS = 'app/api/cinematic-clip-status/route.ts'
const CRON = 'app/api/cron/finish-stranded-renders/route.ts', NASCE = 'app/api/generate-video-cinematic/route.ts', LISTA = 'app/api/renders/sem-fala/route.ts', TELA = 'app/(dashboard)/generate/GenerateClient.tsx'
const RASC = 'lib/library/filmeSemFala2412.ts', CARTAO = 'components/library/FilmeSemFala.tsx', VOO = 'lib/renders/emVoo0912.ts'
const json = (x) => JSON.parse(JSON.stringify(x)), igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)

function mundo(change, { marca = true, gemini = 'recusa', estorno = 'ok', idadeMs = 60_000, usuario = USER } = {}) {
  const tab = { events: [], credit_debits: [{ render_id: 'cinematic-x', refunded_at: null }] }, log = { estornos: 0, posts: [], eventos: [], gets: 0 }
  const lido = (row, k) => k.split(/->>?/).reduce((o, p) => (o == null ? undefined : o[p]), row)
  const db = { from(nome) {
    const f = []; let op = 'ler', dado = null, teto = Infinity
    const roda = async () => {
      await Promise.resolve()
      const linhas = tab[nome] ??= []
      if (op === 'insert') { if (dado.id && linhas.some((r) => r.id === dado.id)) return { data: null, error: { code: '23505', message: 'duplicate' } }; linhas.push({ created_at: new Date().toISOString(), ...json(dado) }); return { data: null, error: null } }
      const casa = linhas.filter((r) => f.every((g) => g(r)))
      if (op === 'update') casa.forEach((r) => Object.assign(r, json(dado)))
      if (op === 'delete') tab[nome] = linhas.filter((r) => !casa.includes(r))
      return { data: json(casa.slice(0, teto)), error: null }
    }
    const q = { select: () => q, insert: (d) => { op = 'insert'; dado = d; return q }, update: (d) => { op = 'update'; dado = d; return q }, delete: () => { op = 'delete'; return q },
      eq: (k, v) => { f.push((r) => String(lido(r, k)) === String(v)); return q }, is: (k, v) => { f.push((r) => (lido(r, k) ?? null) === v); return q }, in: (k, v) => { f.push((r) => v.includes(lido(r, k))); return q },
      gte: (k, v) => { f.push((r) => String(lido(r, k)) >= v); return q }, lte: () => q, order: () => q, limit: (n) => { teto = n; return q }, abortSignal: () => q,
      maybeSingle: async () => { const r = await roda(); return { data: Array.isArray(r.data) ? r.data[0] ?? null : null, error: r.error } }, then: (a, b) => roda().then(a, b) }
    return q
  } }
  const resp = (status, corpo) => ({ ok: status < 300, status, json: async () => corpo, text: async () => JSON.stringify(corpo) })
  const fetchFalso = async (u, o = {}) => {
    const metodo = o.method ?? 'GET'
    if (metodo !== 'GET') { log.posts.push([metodo, String(u)]); return resp(200, { request_id: 'kling-novo' }) }
    log.gets++
    if (String(u).endsWith('/status')) return resp(200, { request_id: GID, status: gemini === 'rodando' ? 'IN_PROGRESS' : 'COMPLETED' })
    return gemini === 'pronto' ? resp(200, { video: { url: 'https://v3.fal.media/files/x/out.mp4' } }) : resp(422, { detail: [{ type: 'invalid_request', msg: 'Could not generate a video.' }] })
  }
  const NextResponse = { json: (corpo, init = {}) => ({ status: init.status ?? 200, corpo: json(corpo) }) }
  const load = createOfflineLoader({
    source: (file, src) => { let s = change && file === change[0] ? src.split(change[1]).join(change[2]) : src; if (file === CLAIM) s += '\nexport const __teste = { withSignature, metadataForClaim }\n'; return s },
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://x.invalid', SUPABASE_SERVICE_ROLE_KEY: SEGREDO, FAL_KEY: 'k' }, globals: { fetch: fetchFalso, AbortSignal, AbortController, setTimeout, clearTimeout },
    mocks: { 'next/server': { NextResponse, NextRequest: class {} }, '@supabase/supabase-js': { createClient: () => db }, '@fal-ai/client': { fal: { config() {}, queue: {} } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: usuario ? { id: usuario, email: 'cliente@example.org' } : null } }) } }) },
      '@/lib/falAlert': { alertFalExhausted: async () => {} }, '@/lib/kling4TrialBudget': { gravarSeloDoFilmeGratis2511: async () => true },
      '@/lib/kling4TrialFallback': { ensureKling4TrialFallback: async (a) => ({ ok: true, pending: true, claim: a.claim }) },
      '@/lib/cinematic/filme15sSemH30212Server': { reservarKling4DaPorta0212: async () => ({ ok: true }) },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { if (e.dedupeMinutes && log.eventos.some((x) => x.name === e.name && x.sessionId === e.sessionId)) return true; log.eventos.push(json(e)); return true } },
      '@/lib/credits/refund': { refundRenderCredits: async (id) => { await Promise.resolve(); const d = tab.credit_debits.find((x) => x.render_id === id); if (estorno !== 'ok' || !d || d.refunded_at) return 0; d.refunded_at = new Date().toISOString(); log.estornos++; return 20 } } } })
  const C = load('@/' + CLAIM), L = load('@/' + LIB), M = load('@/lib/cinematic/geminiNaEsteira2511.ts')
  const quando = new Date(Date.now() - idadeMs).toISOString(), gem = M.geminiDoKling4(FIX.kling4_input, FIX.nomes)
  const response = { generationId: GEN, quality: 'cinematic_ai', duration: 15, aspect: '9:16', fal_request_ids: [GID], fal_model: GEM, fal_models: [GEM], scene_fal_inputs: [gem], terminal_failed_jobs: [], submission_uncertain: false,
    ...(marca ? { fala_exigida_2412: L.registroDaFala2412({ prompt: 'roteiro escrito', dialogue_idea: IDEIA, engine: 'seedance', script_mode: 'verbatim' }) } : {}),
    kling4_trial: { version: 'kling4_trial_2810', engine_used: 'kling4', cost_usd: 2.355, country: 'BR', original_request_id: GID, submitted_at: quando, motor_do_clipe: 'gemini_omni_flash', kling4_reserva: { model: K4R, input: FIX.kling4_input },
      fallback_scenes: [0, 1, 2].map((i) => ({ prompt: 'Scene ' + i, duration: 6 })), fallback_response: { scenes: ['a', 'b', 'c'], scene_captions: ['', '', ''], scene_prompts: ['a', 'b', 'c'], clip_seconds: [6, 6, 6], clip_word_starts: [0, 0, 0] } } }
  const claim = C.__teste.withSignature(SEGREDO, { id: C.cinematicClaimId(USER, GEN), userId: USER, generationId: GEN, status: 'settled', fingerprint: 'a'.repeat(64), creditCost: 20, quality: 'cinematic_ai', engine: 'seedance', falRequestIds: [GID], falModels: [GEM],
    authorizedCompletedUrls: [null], response, responseHash: C.cinematicValueHash(response), resolutionReason: 'provider_submitted_and_debited', resolutionReference: 'cinematic-x', startedAt: quando, completedAt: quando, resolvedAt: quando })
  tab.events.push({ id: claim.id, name: C.CINEMATIC_CLAIM_EVENT, user_id: USER, path: C.CINEMATIC_CLAIM_PATH, session_id: GEN, metadata: json(C.__teste.metadataForClaim(claim)), created_at: quando })
  const consulta = (ids = [GID]) => load('@/' + STATUS).GET({ nextUrl: new URL(`https://x.invalid/api?generationId=${GEN}&ids=${encodeURIComponent(JSON.stringify(ids))}`) })
  const nascido = () => tab.events.find((r) => r.id === claim.id).metadata
  return { tab, log, load, consulta, nascido, db, L, claim, religar: (v) => { estorno = v } }
}
const soPosts = (w) => w.log.posts.filter(([m]) => m === 'POST'), paradas = (w) => w.log.eventos.filter((e) => e.name === 'dialogue_not_possible')

async function suite(change) {
  const muda = (p) => { const s = ler(p); return change && p === change[0] ? s.split(change[1]).join(change[2]) : s }
  // ── 1. com a marca: para, estorna uma vez, não chama o Kling 4, pergunta
  { const w = mundo(change), r = await w.consulta()
    igual([r.status, r.corpo.reason, r.corpo.refunded, r.corpo.dialogueUnavailable, r.corpo.idea, r.corpo.ideaMode], [422, 'dialogue_not_possible', true, 'engine', IDEIA, 'ai'], '1a a escolha, com a ideia da pessoa')
    igual([soPosts(w).length, w.log.estornos, w.nascido().status], [0, 1, 'released'], '1b nenhum pedido narrado, um estorno, filme encerrado')
    const e = paradas(w); igual([e.length, e[0]?.metadata.motivo, e[0]?.metadata.detalhe, e[0]?.metadata.etapa], [1, 'gemini_caiu', 'recusa', 'depois_do_aceite'], '1c o evento com o motivo')
    assert.ok(!JSON.stringify(w.log.eventos).includes(IDEIA), '1d nenhum evento leva o texto da pessoa')
    assert.ok(!w.tab.events.some((x) => x.metadata?.scene_failure_finalizer), '1e a trava é solta')
    // ── 2. a consulta seguinte recebe a mesma escolha, sem outro estorno; id de outro filme, 404
    const de = await w.consulta(); igual([de.status, de.corpo.refunded, de.corpo.idea, w.log.estornos, paradas(w).length], [422, true, IDEIA, 1, 1], '2a repetir não estorna de novo')
    igual((await w.consulta(['outro-pedido-9'])).status, 404, '2b id estranho não abre')
    // ── 3. quem fechou a aba: a Library lista com a ideia, e o rascunho abre a caixa do Film
    const l = await w.load('@/' + LISTA).GET(); igual(l.corpo, { films: [{ id: GEN, ideia: IDEIA, modo: 'ai', motor: 'seedance', look: null }] }, '3a a Library lista o filme parado')
    const R = w.load('@/' + RASC), V = w.load('@/lib/create/publicEditor.ts'), [f] = R.lerFilmesSemFala(l.corpo), narra = R.rascunhoDoFilmeSemFala(f, true), edita = R.rascunhoDoFilmeSemFala(f, false)
    igual([V.validEditorFilmDraft(narra), V.validEditorFilmDraft(edita), narra.dialogue, !!edita.dialogue, narra.text, edita.duration], [true, true, null, true, IDEIA, 15], '3b os dois rascunhos abrem; só um mantém a fala')
    w.tab.events[0].metadata.response.fala_exigida_2412.ideia = 'texto trocado'; igual((await w.load('@/' + LISTA).GET()).corpo.films, [], '3c registro mexido por fora não aparece') }
  { const w = mundo(change, { usuario: '00000000-0000-0000-0000-00000000b0b0' }); w.nascido().status = 'released'; igual([(await w.consulta()).status, (await w.load('@/' + LISTA).GET()).corpo.films], [404, []], '3d outra conta não vê') }
  // ── 4. duas (e cinco) consultas ao mesmo tempo
  for (const n of [2, 5]) { const w = mundo(change), rs = await Promise.all(Array.from({ length: n }, () => w.consulta()))
    igual([w.log.estornos, soPosts(w).length, paradas(w).length <= 1], [1, 0, true], `4a ${n} consultas juntas: um estorno`)
    for (const r of rs) assert.ok(r.corpo.refunded !== true || w.nascido().status === 'released', '4b só diz que voltou com o filme solto')
    const fim = await w.consulta(); igual([fim.status, fim.corpo.refunded, w.log.estornos, paradas(w).length], [422, true, 1, 1], '4c e depois todas concordam') }
  // ── 5. o estorno que não confirma
  { const w = mundo(change, { estorno: 'falha' }), r = await w.consulta()
    igual([r.status, r.corpo.reason, r.corpo.refunded, w.nascido().status, paradas(w).length, soPosts(w).length], [503, 'dialogue_not_possible', false, 'settled', 0, 0], '5a não diz que voltou, e o filme não é solto')
    assert.ok(!/returned/i.test(r.corpo.error), '5b nem na frase'); igual((await w.load('@/' + LISTA).GET()).corpo.films, [], '5c a Library espera a confirmação')
    w.religar('ok'); igual([(await w.consulta()).corpo.refunded, w.log.estornos], [false, 0], '5d a trava ainda é da 1ª tentativa')
    const t = w.tab.events.find((x) => x.metadata?.scene_failure_finalizer); assert.ok(t); w.tab.events.splice(w.tab.events.indexOf(t), 1)
    igual([(await w.consulta()).corpo.refunded, w.log.estornos, paradas(w).length], [true, 1, 1], '5e a tentativa seguinte devolve uma vez') }
  // ── 6. sem a marca (narrador, filme antigo): o Kling 4 de sempre
  { const w = mundo(change, { marca: false }), r = await w.consulta()
    igual([r.status, r.corpo.pending, soPosts(w).length, w.log.estornos, paradas(w).length, w.nascido().response.kling4_trial.motor_do_clipe], [200, true, 1, 0, 0, 'kling4'], '6 segue como hoje') }
  // ── 7. pronto entrega; rodando espera
  { const w = mundo(change, { gemini: 'pronto' }), r = await w.consulta(); igual([r.status, r.corpo.allDone, r.corpo.done, w.log.estornos], [200, true, 1, 0], '7a o filme falado sai') }
  { const w = mundo(change, { gemini: 'rodando' }), r = await w.consulta(); igual([r.status, r.corpo.pending, w.log.estornos], [200, true, 0], '7b rodando espera') }
  { const w = mundo(change, { gemini: 'rodando', idadeMs: 31 * 60_000 }), r = await w.consulta(); igual([r.status, w.log.estornos, soPosts(w).length, paradas(w)[0]?.metadata.detalhe], [422, 1, 0, 'prazo'], '7c passou do teto: para, sem narrador') }
  // ── 8. o resgate (aba fechada) usa o mesmo fim
  { const src = muda(CRON), i = src.indexOf("      if (trialAdvance.kind === 'fala_perdida') {"), j = src.indexOf("      if (trialAdvance.kind === 'pending') {", i); assert.ok(i > 0 && j > i, '8a o resgate trata a parada antes de esperar')
    const w = mundo(change), av = await w.load('@/lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({ db: w.db, secret: SEGREDO, userId: USER, generationId: GEN, claim: w.claim }), results = []
    igual(av.kind, 'fala_perdida', '8b o ponto comum avisa a parada')
    await Function('encerrarFilmeSemFala2412', 'writeServerEvent', 'admin', 'secret', 'userId', 'genId', 'gen8', 'trialAdvance', 'results', `return (async () => { for (const _ of [0]) { ${src.slice(i, j)} throw new Error('seguiu') } })()`)(w.L.encerrarFilmeSemFala2412, async (e) => { w.log.eventos.push(e) }, w.db, SEGREDO, USER, GEN, GEN.slice(0, 8), av, results)
    igual([results[0].outcome, w.log.estornos, paradas(w).length, w.log.eventos.filter((e) => e.name === 'credits_refunded').length, (await w.load('@/' + LISTA).GET()).corpo.films.length], ['dialogue_not_possible_refunded', 1, 1, 1, 1], '8c estorna uma vez e a Library mostra') }
  // o resgate e a aba com o registro velho na mão: quem chega depois do fim não estorna nem conta de novo
  { const w = mundo(change), av = await w.load('@/lib/kling4TrialAsyncStatus.ts').advanceKling4TrialStatus({ db: w.db, secret: SEGREDO, userId: USER, generationId: GEN, claim: w.claim })
    const fim = () => w.L.encerrarFilmeSemFala2412({ db: w.db, secret: SEGREDO, userId: USER, generationId: GEN, claim: av.claim, path: '/x' }), um = await fim(), dois = await fim()
    igual([um.voltou, dois.voltou, w.log.estornos, paradas(w).length], [true, true, 1, 1], '8d a 2ª chamada atrasada: um estorno, um evento') }
  // ── 9. o nascimento grava a marca; a tela manda a ideia, espera o estorno e limpa o aviso
  { const n = muda(NASCE); assert.ok(n.includes("falaExigida2412 && kling4Trial.job) response.fala_exigida_2412 = registroDaFala2412(body)"), '9a a marca vai no registro do filme')
    const { L } = mundo(change); igual([L.registroDaFala2412({ prompt: ' meu texto ', script_mode: 'verbatim' }), L.falaExigidaNoFilme2412({ response: {} })].map((x) => (x ? [x.ideia, x.modo] : x)), [['meu texto', 'verbatim'], null], '9b sem ideia, o texto do pedido')
    const t = muda(TELA), i = t.indexOf("          if (data?.reason === 'dialogue_not_possible') {"), j = t.indexOf('          if (res.status === 404 || res.status === 502) {', i); assert.ok(i > 0 && j > i, '9c a consulta da tela trata antes do 502')
    const js = t.slice(i, j).replace(/ as Duration/g, '').replace('generationId!', 'generationId'), ref = { current: 0 }, chamadas = [], esperas = []
    const roda = (data) => Function('data', 'estornoDaFalaRef', 'scheduleNextPoll', 'window', 'Event', 'avisarSemDialogo', 'SEEDANCE_SHORT_SECONDS', 'prompt', 'generationId', js)(data, ref, (ms) => esperas.push(ms), { dispatchEvent() {} }, class {}, (...a) => chamadas.push(a), 15, 'roteiro', GEN)
    const nao = { reason: 'dialogue_not_possible', refunded: false, dialogueUnavailable: 'engine', idea: IDEIA, ideaMode: 'ai' }
    for (let k = 0; k < 4; k++) roda(nao); igual([esperas.length, chamadas.length], [4, 0], '9d sem confirmação, consulta de novo'); roda(nao); igual(chamadas[0], ['engine', 'film', IDEIA, 15, 'ai', 'confirmando', GEN], '9e e mostra a escolha sem dizer que voltou')
    roda({ ...nao, refunded: true }); igual(chamadas[1][5], true, '9f confirmado, diz que voltou')
    assert.ok(t.includes('dialogue_idea: ideiaDoRoteiroRef.current.ideia') && t.split('marcarSemFalaEscolhido(semDialogo.filme)').length === 3, '9g a ideia viaja, e a escolha feita na aba tira o aviso da Library')
    const c = muda(CARTAO); assert.ok(c.includes("window.location.assign('/create/film')") && !/generate-video|method:/.test(c), '9h o cartão da Library não gera nada')
    assert.ok(muda('components/library/LibraryCinema0912.tsx').includes('<FilmeSemFala owner={own ? actor : null} sinal={emAndamento.length} />'), '9i o cartão está na Library, também na vazia') }
  // ── 10. a trava do estorno não aparece como montagem
  { const { load } = mundo(change), agora = new Date().toISOString(); igual(load('@/' + VOO).filmesEmVooDasClaims({ compose: [{ session_id: GEN, created_at: agora, metadata: { status: 'pending', scene_failure_finalizer: {} } }], cinematic: [{ session_id: GEN, created_at: agora, metadata: { status: 'settled' } }], falhas: [], renderIdsProntos: [] }), [], '10 nem "montando"') }
}
await suite(null)
const mutantes = [
  [CLAIM, "estado: falaExigida ? 'fala_parada' : 'iniciada'", "estado: 'iniciada'"],
  [CLAIM, "const falaExigida = !!current.response?.fala_exigida_2412", 'const falaExigida = true'],
  [ASYNC, "  if (queda?.estado === 'fala_parada') return { kind: 'fala_perdida', claim }", ''],
  [ASYNC, "if (minha.estado === 'fala_parada') {", 'if (false) {'],
  [STATUS, "if (trial.kind === 'fala_perdida') {", 'if (false) {'],
  [STATUS, 'if (claim && filmeParadoSemFala2412(claim) &&', 'if (false && claim && filmeParadoSemFala2412(claim) &&'],
  [STATUS, 'filmeParadoSemFala2412(claim) && kling4TrialPollIdsMatch(requestedIds, claim))', 'filmeParadoSemFala2412(claim))'],
  [LIB, 'let voltou = fim.closed', 'let voltou = true'],
  [LIB, 'dedupeMinutes: 24 * 60, ', "...(void 0), detalhe: '', "],
  [LIB, "ideia: ideia || texto(b.prompt, IDEIA_MAX).trim()", 'ideia: texto(b.prompt, IDEIA_MAX).trim()'],
  [CRON, "if (trialAdvance.kind === 'fala_perdida') {", 'if (false) {'],
  [NASCE, 'response.fala_exigida_2412 = registroDaFala2412(body)', 'void 0'],
  [TELA, "voltou || 'confirmando'", 'true'],
  [TELA, 'if (!voltou && ++estornoDaFalaRef.current < 5)', 'if (false)'],
  [RASC, 'dialogue: narrador ? null : base', 'dialogue: base'],
  [VOO, 'if (m.scene_failure_finalizer) continue', ''],
]
let mortos = 0
const vivos = []
for (const m of mutantes) { assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante não aplica: ' + m[1]); try { await suite(m); vivos.push(m[1]) } catch { mortos++ } }
igual(vivos, [], 'SOBREVIVERAM')
console.log(`PASS KINEO-DIALOGO-VIRA-FALA-2412 (depois do aceite) · ${mortos}/${mutantes.length} mutantes mortos`)
