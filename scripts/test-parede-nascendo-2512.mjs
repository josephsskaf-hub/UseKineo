// PAREDE-NASCENDO-2512 — entre o pedido e a confirmação do filme (46 s na mediana), quem volta à tela não vê os planos: o servidor diz que há um filme começando, a parede
// segura e leva à Library, e a Library e a pílula já o mostram. Executa a rota, a regra e os trechos reais das telas. Offline, com contas inventadas.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), js = (s) => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
const REGRA = 'lib/renders/emVoo0912.ts', ROTA = 'app/api/compose/active/route.ts', LISTA = 'app/api/renders/in-flight/route.ts', PILULA = 'components/ActiveRenderPill.tsx', TELA = 'app/(dashboard)/generate/GenerateClient.tsx', PORTAO = 'lib/growth/firstFilmReadyGate1012.ts'
const AGORA = Date.parse('2026-12-25T15:08:30Z'), ha = (s) => new Date(AGORA - s * 1000).toISOString(), DONO = 'conta-a', G = 'geracao-0001'

/** O banco desta conta: só as linhas que o caso pede. */
function servidor(f, { claims = [], videos = [], falhas = [] }) {
  const tabelas = { events: [...claims, ...falhas], videos }
  const db = { from(tabela) { const filtros = []; let um = false, limite, ordem; const campo = (r, k) => (k.includes('->>') ? r[k.split('->>')[0]]?.[k.split('->>')[1]] : r[k]); const q = { select: () => q, or: () => q, order: (k) => { ordem = k; return q }, limit: (n) => { limite = n; return q }, maybeSingle: () => { um = true; return q }, eq: (k, v) => { filtros.push((r) => campo(r, k) === v); return q }, gte: (k, v) => { filtros.push((r) => campo(r, k) >= v); return q }, in: (k, v) => { filtros.push((r) => v.includes(campo(r, k))); return q },
    then: (ok, no) => { let l = (tabelas[tabela] ?? []).filter((r) => filtros.every((x) => x(r))); if (ordem) l = [...l].sort((a, b) => String(b[ordem]).localeCompare(String(a[ordem]))); if (limite) l = l.slice(0, limite); return Promise.resolve({ data: JSON.parse(JSON.stringify(um ? l[0] ?? null : l)), error: null }).then(ok, no) } }; return q } }
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [AGORA])) } static now() { return AGORA } }
  return createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), env: { NEXT_PUBLIC_SUPABASE_URL: 'https://x.invalid', SUPABASE_SERVICE_ROLE_KEY: 'k' }, globals: { Date: Relogio }, mocks: { 'next/server': { NextResponse: { json: (body) => body } }, '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: DONO } } }) } }) }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/cinematic/qualityRejection': { readVerifiedQualityRejection: async () => null }, '@/lib/cinematic/sceneRetry': { readVerifiedSceneRetryHold: async () => null } } })
}
const pedido = (status, seg, x = {}) => ({ user_id: DONO, name: 'cinematic_submission_claim', path: '/api/generate-video-cinematic', session_id: G, created_at: ha(seg), metadata: { status }, ...x })
const falha = (seg, g = G) => ({ user_id: DONO, name: 'generation_stage_error', created_at: ha(seg), metadata: { generation_id: g, error: 'x' } }), video = (seg) => ({ id: 'v', user_id: DONO, status: 'completed', video_url: 'https://x.invalid/v.mp4', title: 'T', topic: 't', render_id: 'r', created_at: ha(seg) })

async function suite(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n') })
  // 1. a regra: pedido que entrou e ainda não foi confirmado, por 3 minutos
  const R = L(REGRA); assert.equal(R.JANELA_NASCENDO_MS, 180_000)
  for (const [status, seg, sim] of [['pending', 5, true], ['done', 46, true], ['pending', 148, true], ['pending', 179, true], ['pending', 180, false], ['pending', 900, false], ['settled', 5, false], ['released', 5, false], [undefined, 5, false]]) assert.equal(R.estaNascendo(pedido(status, seg), AGORA), sim, status + seg)
  assert.equal(R.estaNascendo({ metadata: { status: 'pending' } }, AGORA), false)
  // 2. a sonda: o estado continua o de antes; só se acrescenta quando o filme começou
  const sonda = async (b) => { const r = await servidor(f, b)(ROTA).GET(); return [r.state, r.starting_at ?? null] }
  assert.deepEqual(await sonda({ claims: [pedido('pending', 35)] }), ['none', ha(35)]); assert.deepEqual(await sonda({ claims: [pedido('done', 60)] }), ['none', ha(60)])
  assert.deepEqual(await sonda({ claims: [pedido('settled', 35)] }), ['rendering', null], 'confirmado: a resposta de sempre'); assert.deepEqual(await sonda({}), ['none', null])
  assert.deepEqual(await sonda({ claims: [pedido('released', 35)] }), ['none', null], 'devolvido não é filme'); assert.deepEqual(await sonda({ claims: [pedido('pending', 200)] }), ['none', null], 'parado não segura ninguém')
  assert.deepEqual(await sonda({ claims: [pedido('pending', 35)], falhas: [falha(10)] }), ['none', null], 'falhou depois de nascer'); assert.deepEqual(await sonda({ claims: [pedido('pending', 35)], falhas: [falha(50)] }), ['none', ha(35)], 'a falha era da tentativa de antes')
  assert.deepEqual(await sonda({ claims: [pedido('pending', 35)], videos: [video(300)] }), ['completed', ha(35)], 'o segundo filme começou depois do primeiro pronto'); assert.deepEqual(await sonda({ claims: [pedido('pending', 100)], videos: [video(20)] }), ['completed', ha(100)], 'o vídeo que ficou pronto é de outro filme: este ainda nem foi confirmado')
  // a falha de outro filme da mesma conta, ou a que não diz de qual filme é, não derruba este; a dele derruba, mesmo não sendo a mais nova
  const A = 'geracao-0002', montagem = (seg, g) => ({ ...pedido('x', seg), name: 'compose_submission_claim', path: '/api/compose', session_id: g, metadata: { status: 'submitted' } })
  for (const outra of [falha(10, A), { ...falha(10), metadata: { error: 'x' } }]) assert.deepEqual(await sonda({ claims: [pedido('pending', 35)], falhas: [outra] }), ['none', ha(35)])
  assert.deepEqual(await sonda({ claims: [pedido('pending', 35)], falhas: [falha(5, A), falha(10)] }), ['none', null]); assert.deepEqual(await sonda({ claims: [pedido('pending', 20, { session_id: A }), pedido('pending', 90)], falhas: [falha(5, A)] }), ['none', ha(90)], 'o mais novo falhou, o outro segue')
  assert.deepEqual(await sonda({ claims: [montagem(200, A), pedido('pending', 35)], falhas: [falha(10, A)] }), ['failed', ha(35)], 'um filme falhou na montagem e outro está começando')
  assert.deepEqual(await sonda({ claims: [pedido('pending', 35, { user_id: 'conta-b' })] }), ['none', null], 'filme de outra conta')
  // 3. a Library já mostra o filme que está começando
  const lista = async (b) => JSON.parse(JSON.stringify((await servidor(f, b)(LISTA).GET()).films)).map((x) => [x.id, x.stage, x.started_at])
  assert.deepEqual(await lista({ claims: [pedido('pending', 35)] }), [[G, 'scenes', ha(35)]]); assert.deepEqual(await lista({ claims: [pedido('settled', 400)] }), [[G, 'scenes', ha(400)]])
  for (const b of [{ claims: [pedido('pending', 200)] }, { claims: [pedido('released', 35)] }, { claims: [pedido('pending', 35)], falhas: [falha(10)] }]) assert.deepEqual(await lista(b), [])
  // 4. a parede: pergunta, ouve "está começando" e vai ver o filme. Sem isso, os planos abrem como sempre
  const tela = f[TELA] ?? lf(TELA), portao = {}; runInNewContext(js(lf(PORTAO)), { exports: portao })
  const a = tela.indexOf('      if (paredePerguntaRef.current?.chave !== key) {'), b = tela.indexOf('      openOutOfCreditsModal()\n      return', a), s0 = tela.indexOf('  async function refreshServerActiveRender('), s1 = tela.indexOf('\n  // ═══ KINEO-STUDIO-FANTASMA-1510 (3)', s0); assert.ok(a > 0 && b > a && s0 > 0 && s1 > s0)
  const monta = (fetch, conta = DONO) => {
    const visto = [], ref = (v) => ({ current: v })
    const c = { storedDelivery: L('lib/create/resumeSubmittedFilm2912.ts').storedDelivery, visto, SEGUNDA_IDEIA_2812: 'off', filmeEmCursoSeguraParede: portao.filmeEmCursoSeguraParede, paredePerguntaRef: ref(null), currentUserIdRef: ref(conta), searchParams: null, credits: 0, mode: 'cinematic_ai', aiEngine: 'seedance', duration: 15, Date: Object.assign(function () {}, { now: () => AGORA, parse: Date.parse }), JSON, Number, Boolean, Promise, setAindaNoForno: f => visto.push('espera:' + f.motivo), setAutoanalyzeSaldo() {}, setAutoWaitTick() {}, consumirAutoanalyze() {}, trackEvent: (x) => visto.push(x), rotaDeMudarIdeia: () => '/create/film', openOutOfCreditsModal: () => visto.push('PLANOS'),
      window: { addEventListener() {}, removeEventListener() {}, history: { replaceState() {} }, location: { assign: (u) => visto.push('vai:' + u) } }, serverProbeProvesIdleRef: ref(null), serverProbeDegradedRef: ref(false), serverActiveRenderRef: ref(null), setFilmeFalhou() {}, setServerActiveRender() {}, setServerActiveRenderTick() {}, activeRenderDuration: (x) => x, fetch }
    runInNewContext(js(tela.slice(s0, s1)) + js('function passo(key) {\n' + tela.slice(a, b) + '      openOutOfCreditsModal()\n      return\n}') + ';globalThis.passo = passo;globalThis.sonda = refreshServerActiveRender', c); return c
  }
  const volta = async (respostas) => { // a mesma tela pode perguntar mais de uma vez: vale só a última resposta
    let n = 0; const c = monta(async () => { const r = respostas[Math.min(n++, respostas.length - 1)]; if (r === 'rede') throw new Error('rede'); return { ok: r !== 401, json: async () => r } }), { visto } = c
    for (let i = 1; i < respostas.length; i++) await c.sonda()
    c.passo('ideia'); await new Promise((ok) => setTimeout(ok, 0)); c.passo('ideia'); return [visto.join(' '), c.serverProbeProvesIdleRef.current]
  }
  const segura = 'wall_held_film_rendering espera:rendering', abre = 'wall_before_script PLANOS', nada = { state: 'none' }, comeca = { state: 'none', starting_at: ha(35) }
  assert.deepEqual(await volta([comeca]), [segura, true]); assert.deepEqual(await volta([{ state: 'completed', video_id: 'v', completed_at: ha(300), starting_at: ha(35) }]), ['server_active_render_detected ' + segura, true])
  assert.deepEqual(await volta([{ state: 'rendering', started_at: ha(90) }]), ['server_active_render_detected wall_held_film_rendering', false]); assert.deepEqual(await volta([{ state: 'failed', starting_at: ha(35) }]), [segura, true], 'outro filme falhou, este está começando'); assert.equal((await volta([{ state: 'failed' }]))[0], abre); assert.deepEqual(await volta([nada]), [abre, true])
  for (const r of ['rede', 401, { state: 'none', degraded: true, starting_at: ha(35) }, { state: 'none', starting_at: 'ontem' }]) assert.equal((await volta([r]))[0], abre, JSON.stringify(r)); assert.equal((await volta([comeca, nada]))[0], abre, 'a resposta de antes não segura a de agora')
  { const c = monta(async () => ({ ok: true, json: async () => comeca })); await c.sonda(); assert.equal(c.serverProbeProvesIdleRef.current, true, 'quem não pergunta pelo começo segue lendo a sonda como antes') }
  // duas perguntas ao mesmo tempo: a de antes (desta conta ou de outra) chega no meio, com um filme começando; vale só a da parede
  const cruza = async (daParede, ordem) => {
    const fila = [], c = monta(() => new Promise((ok, nao) => fila.push({ ok, nao })), 'conta-a'), tique = () => new Promise((ok) => setTimeout(ok, 0)), responde = (i, r) => r === 'rede' ? fila[i].nao(new Error('rede')) : fila[i].ok({ ok: r !== 401, json: async () => r })
    const antes = c.sonda(); c.currentUserIdRef.current = DONO; c.passo('ideia'); assert.equal(fila.length, 2)
    for (const i of ordem) { responde(i, i === 0 ? comeca : daParede); await tique() }
    await antes; c.passo('ideia'); return c.visto.join(' ')
  }
  for (const ordem of [[0, 1], [1, 0]]) { for (const r of ['rede', 401, { state: 'none', degraded: true }, nada]) assert.equal(await cruza(r, ordem), abre, JSON.stringify([r, ordem])); assert.equal(await cruza(comeca, ordem), segura) }
  // 5. a pílula mostra o filme que está começando e leva à Library
  const pil = f[PILULA] ?? lf(PILULA), p0 = pil.indexOf('        let next: Probe = null'), p1 = pil.indexOf('        setProbe(next)', p0); assert.ok(p0 > 0 && p1 > p0)
  const { filmesDoAviso } = L('lib/create/avisoUnico0201.ts')
  const pilula = (data, entrega = null) => runInNewContext(js('function le(data: any) {\n' + pil.slice(p0, p1).replace('let next: Probe', 'let next: any') + '\nreturn next }') + ';le(d)', { d: data, Date, Number, Boolean, filmesDoAviso, entrega }), alvo = L('lib/renderPillTarget.ts').alvoDaPilula
  const p = pilula(comeca); assert.deepEqual({ ...p }, { state: 'rendering', renderId: null, resumable: false, startedAtMs: AGORA - 35_000 }); assert.equal(alvo(p).href, '/library')
  const fim = pilula({ state: 'completed', nao_visto:true, owner_id:'a', video_id:'11111111-2222-4333-8444-555555555555',
    video_url:'https://example.invalid/film.mp4', completed_at:ha(1), starting_at:comeca.starting_at }, 'a')
  assert.equal(fim.esperando.filmes[0].id, fim.videoId, 'o filme que terminou tem cartão mesmo sem render_id')
  // FILME-PRONTO-NA-FRENTE-3112 — com o cartão ligado, só vale o filme que o servidor disse não visto e desta conta.
  assert.equal(pilula({ state: 'completed', video_id: 'v' }, 'a'), null)
  assert.equal(pilula({ state: 'completed', video_id: 'v', nao_visto: true, owner_id: 'b' }, 'a'), null)
  assert.equal(pilula({ state: 'completed', video_id: 'v', nao_visto: true, owner_id: 'a' }, 'a').videoId, 'v')
  assert.equal(pilula(nada,'a'), null)
  assert.equal(pilula(nada), null); assert.equal(pilula({ state: 'rendering', render_id: 'r', started_at: ha(60), starting_at: ha(5) }).renderId, 'r'); assert.equal(pilula({ state: 'failed', message: 'x', starting_at: ha(5) }).state, 'failed'); assert.equal(pilula({ state: 'completed', video_id: 'v' }).state, 'completed'); assert.equal(pilula({ state: 'completed', video_id: 'v', completed_at: ha(20), starting_at: ha(100) }).state, 'completed', 'acabou de ficar pronto: é isso que a pílula diz'); assert.equal(pilula({ state: 'completed', video_id: 'v', completed_at: ha(300), starting_at: ha(35) }).state, 'rendering')
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, "status === 'pending' || status === 'done'", "status === 'pending'"), muda(REGRA, "(status === 'pending' || status === 'done') && ", ''), muda(REGRA, ' && idade < JANELA_NASCENDO_MS', ''), muda(REGRA, '3 * 60 * 1000', '15 * 60 * 1000'), muda(REGRA, "m.status !== 'settled' && !estaNascendo(row, agoraMs)", "m.status !== 'settled'"),
  muda(ROTA, ' && !geracaoMorreu(row, failureRows ?? [])', ''), muda(ROTA, '.limit(20) //', '.limit(1) //'), muda(ROTA, "        ...comecando,\n        state: 'failed',", "        state: 'failed',"), muda(REGRA, 'return (falhasPorGeracao(falhas).get(idDa(row)) ?? -Infinity) > quando(row)', 'return Math.max(-Infinity, ...falhasPorGeracao(falhas).values()) > quando(row)'), muda(REGRA, 'return (falhasPorGeracao(falhas).get(idDa(row)) ?? -Infinity) > quando(row)', 'return falhasPorGeracao(falhas).has(idDa(row))'), muda(PILULA, " && !(data?.state === 'completed' && Date.parse(String(data.completed_at)) > comecouEmMs)", ''),
  muda(ROTA, "\n    return NextResponse.json({ ...comecando, state: 'none' })", "\n    return NextResponse.json({ state: 'none' })"), muda(ROTA, "        ...comecando,\n        state: 'completed',", "        state: 'completed',"), muda(ROTA, "\n    return NextResponse.json({ ...comecando, state: 'none' })", "\n    return NextResponse.json({ ...comecando, state: nascendo ? 'rendering' : 'none' })"),
  muda(TELA, "filme?.state === 'rendering' ? filme : nascendo ?? filme", 'filme'), muda(TELA, 'if (aoLerNascendo && Number.isFinite(comecouEmMs)) aoLerNascendo(', 'if (Number.isFinite(comecouEmMs)) aoLerNascendo!('), muda(TELA, "aoLerNascendo({ state: 'rendering', startedAtMs: comecouEmMs })", "aoLerNascendo({ state: 'rendering', startedAtMs: 0 })"),
  { [TELA]: lf(TELA).replace('if (aoLerNascendo && Number.isFinite(comecouEmMs)) aoLerNascendo({', 'if (Number.isFinite(comecouEmMs)) (globalThis as any).canal = ({').replace('nascendo ?? filme }', '(globalThis as any).canal ?? filme }') }, // o canal compartilhado que o Gemini pegou
  muda(PILULA, 'if (Number.isFinite(comecouEmMs) &&', 'if (false &&'), muda(PILULA, "data.state !== 'rendering' && data.state !== 'failed' && ", ''), muda(PILULA, "renderId: null, resumable: false, startedAtMs: comecouEmMs }", "renderId: null, resumable: true, startedAtMs: comecouEmMs }"),
]
for (const [i, m] of MUTANTES.entries()) await assert.rejects(() => suite(m), undefined, 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: filme começando segura a parede de planos (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
