// KINEO-K4-DESPACHO-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — guardião do Kling 4 PAGO.
// Defeito (02/11, 4 filmes pagos de 15 s: e306d742, bc9177cd, af240efa, c13eb147): a fal ACEITOU o clipe do Kling 4
// (kling4_paid_queue_slots state=accepted, request_id gravado), mas a 1ª consulta de status veio do cron de 1 min DEPOIS de
// 8 min, e advanceKling4PaidStatus decidia 'timeout' ANTES de perguntar à fal → Seedance 1.5 de reserva (3 × 5 s) cobrado
// a preço de Kling 4 (45 cr). E o cinematic_dispatch_result do caminho pago dizia attempted 0 / not_attempted 1 /
// invariant_ok false / claim_action unknown — "nunca postou" — para um clipe aceito.
// Sem rede, sem fal, sem banco (db é um Proxy que conta acessos e falha). Rodar: npx tsx scripts/test-k4-despacho-0211.mts
import { deltaK4DuracaoPelaVoz1311Exato } from './test-support/desfaz-k4-duracao-pela-voz-1311.mjs' // KINEO-K4-DURACAO-PELA-VOZ-1311 [CEO 13/11] — recibo exato da régua de durações pela voz (interruptor 'all' desde 13/11 05:11)
import { KLING4_DURACAO_PELA_VOZ, duracaoPelaVozLigada, buildKling4TrialInput, kling4TrialSceneDurations } from '../lib/kling4Trial' // KINEO-K4-DURACAO-PELA-VOZ-1311
import { deltaK4Gratis20s1711Exato } from './test-support/desfaz-k4-gratis-20s-1711.mjs' // KINEO-K4-GRATIS-20S-1711 [dono 17/11, opção A] — recibo exato do clipe de até 20 s (interruptor em 15 = desligado)
import { deltaGeminiNaEsteira2511Exato } from './test-support/desfaz-gemini-na-esteira-2511.mjs' // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 3] — recibo exato
import { deltaReservaGratis1911Exato } from './test-support/desfaz-reserva-gratis-1911.mjs' // KINEO-RESERVA-GRATIS-1911 [CEO 19/11] — recibo exato da Frente 1
import { deltaReferenciaUnica2411Exato } from './test-support/desfaz-referencia-unica-2411.mjs' // KINEO-REFERENCIA-UNICA-2411 — recibo exato do montador da referência única (interruptor 'off')
import { deltaFamosoForaDoTexto2511Exato } from './test-support/desfaz-famoso-fora-do-texto-2511.mjs' // KINEO-FAMOSO-FORA-DO-TEXTO-2511 [revisora 392f0a52, D5] — recibo exato da troca do nome de famoso no texto do grátis
import { deltaCorte2712 } from './test-support/recibo-corte-2712.mjs'
import { deltaMotoresGuias0812Exato } from './test-support/desfaz-motores-guias-0812.mjs' // KINEO-MOTORES-GUIAS-0812 [CEO 08/12] — recibo exato dos guias K1..K7 (só casaExata0812)
import { deltaK4FaixaTeto0511Exato } from './test-support/desfaz-k4-faixa-teto-0511.mjs' // KINEO-K4-FAIXA-TETO-0511 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { advanceKling4PaidStatus } from '../lib/kling4PaidAsyncStatus'
import { KLING4_TRIAL_FALLBACK_AFTER_MS } from '../lib/kling4TrialAsyncStatus'
import { accepted, failed, notAttempted } from '../lib/cinematic/sceneDisposition'
import { resumirPlano, invarianteFecha } from '../lib/cinematic/dispatchScenes'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
// Exact Git blobs (base and candidate); an unrelated edit in either half still fails.
const referenceReceipt: Record<string, ReadonlyArray<readonly [string,string]>> = {
  'lib/kling4Trial.ts': [
    ['536498f38844fb849ce6b19d7d3355b4d1ce99ed','0baa15455fd692a521ec0f67ae6c50e40f15f284'],
    ['b62c6e1fe63b1b54f086c10a67b89d322ba6f485','40b95d859b91c74805778a86b59a50d70af1dd6e'], // plano sem marca, casa
    ['7f97db3e3fc3090b482ffefacf0497aea6e2f160','aebb55ae409ae132692ceb05f46fac3f58667083'], // mesma alteração sobre a presença estruturada
  ],
  'lib/kling4TrialAsyncStatus.ts': [['f438c0e28bb6fd678c671b848cd4096dbe41e9c3','28e8c7e08a574cf810752dcbd276b942bf691e72']],
}
function exactReferenceChange(file: string, before: string, after: string): boolean {
  const blob = (text: string) => {
    const bytes = Buffer.from(text.replace(/\r\n/g, '\n'))
    return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
  }
  const from = blob(before), to = blob(after)
  return referenceReceipt[file]?.some(([a,b]) => from === a && to === b) ?? false
}
let pass = 0, fail = 0
const ok = (c: unknown, m: string) => { if (c) { pass++; console.log('  ok  ', m) } else { fail++; console.log('  FALHA', m) } }

const NOW = Date.parse('2026-11-02T15:57:10.000Z')
const ID = '01a19cf2-cec1-7802-99ce-42bf7afe926b'
const URL_K4 = 'https://v3b.fal.media/files/b/0ab0/kling4_output.mp4'
const claimDe = (minAgo: number, extra: Record<string, unknown> = {}) => ({
  id: 'c', userId: 'e92d81bf-0068-46c3-8de7-1f67e2006756', generationId: 'e306d742-9698-4d87-97ce-cd4c10f59ea9',
  status: 'settled', fingerprint: 'f', creditCost: 45, quality: 'cinematic_hollywood', engine: 'kling4-paid-v1', authority: 'a',
  falRequestIds: [ID], falModels: ['kling/v4/image-to-video'], authorizedCompletedUrls: [null],
  response: { duration: 15, voiceover_script: 'O polvo tem três corações e sangue azul.', kling4_paid: {
    version: 'kling4_paid_2810', promo: false, seconds: 15, engine_used: 'kling4',
    submitted_at: new Date(NOW - minAgo * 60_000).toISOString(),
    chunk_scenes: [{ prompt: 'octopus reef', duration: 15 }], fallback_prompts: ['a', 'b', 'c'],
    fallback_budget_reserved: true, ...extra } },
}) as never
// A reserva de Seedance foi aposentada. O mutante reabre a reserva só em memória
// para manter as duas provas originais de timeout e falha, além do veto atual.
const semVeto = createOfflineLoader({ source: (f: string, t: string) => f === 'lib/kling4PaidAsyncStatus.ts'
  ? t.replace('retiredVideoModel(KLING4_TRIAL_FALLBACK_MODEL)', 'false') : t })('lib/kling4PaidAsyncStatus.ts')
const run = async (minAgo: number, status: 'done' | 'processing' | 'pending' | 'failed', extra: Record<string, unknown> = {}, advance = advanceKling4PaidStatus) => {
  let polls = 0, dbTouches = 0, submits = 0
  const db = new Proxy({}, { get: () => { dbTouches++; throw new Error('db offline in test') } })
  const r = await advance({ db: db as never, secret: 's', userId: 'e92d81bf-0068-46c3-8de7-1f67e2006756',
    generationId: 'e306d742-9698-4d87-97ce-cd4c10f59ea9', claim: claimDe(minAgo, extra), now: NOW }, {
    poll: async () => { polls++; return { status, url: status === 'done' ? URL_K4 : null } },
    submit: async () => { submits++; return 'seedance-id' },
  })
  return { r, polls, fallbackTried: dbTouches > 0 || submits > 0 }
}

console.log('== 1. o caso de 02/11: Kling 4 aceito, 1ª consulta aos 8,5 min (cron), clipe PRONTO na fal ==')
{ const x = await run(8.5, 'done')
  ok(x.polls === 1, '1 a fal é consultada antes de qualquer decisão de timeout (origin/main: 0 consultas)')
  ok(x.r.kind === 'ready' && x.r.clips?.[0]?.url === URL_K4, '1 o filme pronto do Kling 4 é entregue (origin/main: reserva Seedance)')
  ok(!x.fallbackTried, '1 a reserva Seedance não é tocada') }

console.log('== 2. o pago tem janela própria (20 min), o grátis segue em 8 min ==')
{ const x = await run(9, 'processing')
  ok(x.r.kind === 'pending' && !x.fallbackTried, '2 aos 9 min ainda processando: espera, sem reserva (origin/main: reserva aos 8 min)') }
{ const x = await run(19.5, 'pending')
  ok(x.r.kind === 'pending' && !x.fallbackTried, '2 aos 19,5 min na fila: espera') }
{ const x = await run(21, 'processing')
  ok(x.polls === 1 && x.r.kind === 'fallback_empty' && !x.fallbackTried, '2 reserva aposentada não recebe pedido após timeout')
  const y = await run(21, 'processing', {}, semVeto.advanceKling4PaidStatus)
  ok(y.polls === 1 && y.fallbackTried, '2 aos 21 min sem clipe: consulta e só então vai à reserva (timeout)') }
{ const x = await run(21, 'done')
  ok(x.r.kind === 'ready' && !x.fallbackTried, '2 aos 21 min com clipe pronto: o Kling 4 atrasado ainda vence a reserva') }
ok(KLING4_TRIAL_FALLBACK_AFTER_MS === 8 * 60_000, '2 relógio do filme GRÁTIS intocado (8 min)')
{ let diffGratis = 'x'
  try { diffGratis = execFileSync('git', ['diff', '--name-only', 'origin/main', '--', 'lib/kling4TrialAsyncStatus.ts', 'lib/kling4Trial.ts', 'lib/kling4TrialScript.ts'], { cwd: raiz, encoding: 'utf8' }).trim() } catch { /* sem git = falha */ }
  // KINEO-K4-FAIXA-TETO-0511 — a faixa do escritor (só acréscimos em lib/kling4TrialScript.ts) não mexe na medição nem no transporte: passa só pelo recibo exato
  try { const f = 'lib/kling4TrialScript.ts'; if (deltaK4FaixaTeto0511Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ }
  // KINEO-K4-DURACAO-PELA-VOZ-1311 [CEO 13/11; dono 13/11 05:11 "A": interruptor 'all'] — a régua de durações pela voz (lib/kling4Trial.ts) passa só
  // pelo recibo EXATO; o interruptor mudado sem gerar o recibo de novo, ou qualquer outra edição no arquivo, continua reprovando aqui (seção 5)
  try { const f = 'lib/kling4Trial.ts'; if (deltaK4DuracaoPelaVoz1311Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ }
  // KINEO-K4-GRATIS-20S-1711 — o total do clipe (lib/kling4Trial.ts) e o teto da medição (lib/kling4TrialScript.ts) passam só pelo recibo EXATO desta entrega
  for (const f of ['lib/kling4Trial.ts', 'lib/kling4TrialScript.ts']) { try { if (deltaK4Gratis20s1711Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ } }
  // KINEO-RESERVA-GRATIS-1911 [CEO 19/11, Frente 1] — reancorado: a consulta de status no prazo (lib/kling4TrialAsyncStatus.ts) e o motivo novo no tipo
  // (lib/kling4TrialScript.ts) passam só pelo recibo EXATO desta entrega; o comportamento novo é provado em scripts/test-reserva-gratis-1911.mjs
  for (const f of ['lib/kling4TrialAsyncStatus.ts', 'lib/kling4TrialScript.ts']) { try { if (deltaReservaGratis1911Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ } }
  // KINEO-GEMINI-NA-ESTEIRA-2511 [CEO 25/11; revisora 25/11, conserto 3] — reancorado: o acompanhamento do filme grátis (lib/kling4TrialAsyncStatus.ts) ganha SÓ
  // as 4 inserções do Gemini (import, o id antigo depois da queda, o dublê do guardião, o desvio do filme que está no Gemini) e passa só pelo recibo EXATO;
  // o relógio de 8 min e o transporte seguem conferidos aqui; o comportamento novo é provado em scripts/test-gemini-na-esteira-2511.mjs
  try { const f = 'lib/kling4TrialAsyncStatus.ts'; if (deltaGeminiNaEsteira2511Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ }
  // KINEO-REFERENCIA-UNICA-2411 — reancorado: o montador da referência única (lib/kling4Trial.ts, atrás de REFERENCIA_UNICA_2411 'off') passa só pelo recibo
  // EXATO desta entrega; o comportamento ('off' = byte a byte, ligado = o pedido A) é provado em scripts/test-referencia-unica-2411.mjs
  try { const f = 'lib/kling4Trial.ts'; if (deltaReferenciaUnica2411Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = segue reprovando */ }
  // KINEO-FAMOSO-FORA-DO-TEXTO-2511 [revisora 392f0a52, D5] — a troca do nome de figura atual no texto final do plano do grátis (lib/kling4Trial.ts) passa só pelo
  // recibo EXATO desta entrega; o comportamento (sem nome da lista = byte a byte; o pago não muda; a proteção fica) é provado em scripts/test-famoso-fora-do-texto-2511.mjs
  try { const f = 'lib/kling4Trial.ts'; if (deltaFamosoForaDoTexto2511Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = o arquivo continua no diff */ }
  // KINEO-MOTORES-GUIAS-0812 [CEO 08/12] — os guias K1, K2, K3, K4, K7 no texto do plano (lib/kling4Trial.ts, só com timing.casaExata0812 === true) passam só
  // pelo recibo EXATO desta entrega; sem casaExata0812 = byte a byte, provado em scripts/test-motores-guias-0812.mjs
  try { const f = 'lib/kling4Trial.ts'; if (deltaMotoresGuias0812Exato(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = o arquivo continua no diff */ }
  // CORTE-SEM-VIRGULA-2712. Só o par de arquivos completos aprovado para esse ajuste.
  try { const f = 'lib/kling4Trial.ts'; if (deltaCorte2712(readFileSync(join(raiz, f), 'utf8'), execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }), f)) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') } catch { /* sem recibo = o arquivo continua no diff */ }
  // KINEO-DIALOGO-VIRA-FALA-2412 — só o nome do fim 'fala_perdida' na lista de tipos (nenhum código roda); o comportamento é provado em scripts/test-fala-perdida-2412.mjs
  { const f = 'lib/kling4TrialAsyncStatus.ts', limpa = (x) => x.replace(/\r\n/g, '\n'), agora = limpa(readFileSync(join(raiz, f), 'utf8')), tipo = " | 'fala_perdida' // KINEO-DIALOGO-VIRA-FALA-2412"
    if (agora.split(tipo).length === 2 && agora.replace(tipo, '') === limpa(execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }))) diffGratis = diffGratis.split(/\r?\n/).filter((x) => x.trim() && x.trim() !== f).join('\n') }
  for (const file of Object.keys(referenceReceipt)) {
    const before = execFileSync('git',['show','origin/main:' + file],{cwd:raiz,encoding:'utf8'})
    const after = readFileSync(join(raiz,file),'utf8')
    if (exactReferenceChange(file,before,after)) diffGratis = diffGratis.split(/\r?\n/).filter(line=>line !== file).join('\n')
    ok(!exactReferenceChange(file,before,after + '\n// outra mudança'), 'recibo do personagem rejeita alteração adicional em ' + file)
  }
  ok(diffGratis === '', '2 caminho grátis (status, transporte, portão da voz do 4aba8a177) sem nenhuma mudança') }

console.log('== 3. falha real e reserva já começada continuam como antes ==')
{ const x = await run(3, 'failed')
  ok(x.polls === 1 && x.r.kind === 'fallback_empty' && !x.fallbackTried, '3 reserva aposentada não recebe pedido após falha')
  const y = await run(3, 'failed', {}, semVeto.advanceKling4PaidStatus)
  ok(y.polls === 1 && y.fallbackTried, '3 a fal disse FAILED aos 3 min: reserva imediata (provider_failed)') }
{ const x = await run(3, 'done', { fallback_started: true, fallback_reason: 'timeout' })
  ok(x.polls === 0 && x.fallbackTried, '3 reserva já começada: não reconsulta o Kling, termina a reserva congelada') }

console.log('== 4. o despacho do Kling 4 pago entra no ledger (cinematic_dispatch_result) ==')
{ const rota = readFileSync(join(raiz, 'app/api/generate-video-cinematic/route.ts'), 'utf8').replace(/\r\n/g, '\n')
  const ramo = rota.slice(rota.indexOf('      if (paidKling4) {\n        // The approved plan'), rota.indexOf('return publishCinematicResponse(response, ids, models)'))
  ok(ramo.includes('kling4PaidPosted[chunk.index] = true') && ramo.includes('c.outcomes = chunks.map((chunk, i) => ids[i] ? acceptedScene(i, chunk.model)'),
    '4 o ramo pago grava a cena aceita (origin/main: c.outcomes vazio → not_attempted 1)')
  ok(ramo.includes("c.claimAction = 'published'"), "4 o ramo pago grava claim_action 'published' (origin/main: 'unknown')")
  // O que o finalizador calcula com o contexto do ramo pago para 1 chunk aceito vs o de origin/main.
  const depois = resumirPlano({ outcomes: [accepted(0, 'kling/v4/image-to-video')], requestIds: [], models: [],
    attempts: [[{ model: 'kling/v4/image-to-video', status: 200, ambiguous: false, accepted: true }]], totalPosts: 1 } as never)
  const antes = resumirPlano({ outcomes: [], requestIds: [], models: [], attempts: [], totalPosts: 1 } as never)
  ok(depois.attempted === 1 && depois.accepted === 1 && invarianteFecha({ ...depois, planned: 1 }), '4 com o ledger: attempted 1, accepted 1, invariant_ok true')
  ok(antes.accepted === 0 && !invarianteFecha({ ...antes, planned: 1 }), '4 sem o ledger (o evento de 02/11): accepted 0, invariant_ok false')
  const amb = resumirPlano({ outcomes: [failed({ scene_index: 0, model: 'kling/v4/image-to-video', status: null, ambiguous: true })], requestIds: [], models: [],
    attempts: [[{ model: 'kling/v4/image-to-video', status: null, ambiguous: true, accepted: false }]], totalPosts: 1 } as never)
  const nao = resumirPlano({ outcomes: [notAttempted(0, 'kling/v4/image-to-video')], requestIds: [], models: [], attempts: [[]], totalPosts: 0 } as never)
  ok(amb.ambiguous === 1 && invarianteFecha({ ...amb, planned: 1 }) && nao.not_attempted === 1 && invarianteFecha({ ...nao, planned: 1 }),
    '4 POST sem recibo = ambíguo; sem POST = não tentado; o invariante fecha nos dois') }

console.log("== 5. KINEO-K4-DURACAO-PELA-VOZ-1311: régua pela voz para todos ('all', dono 13/11 05:11 \"A\"), com volta à régua antiga ==")
{ const f = 'lib/kling4Trial.ts', hoje = readFileSync(join(raiz, f), 'utf8')
  let main: string | null = null
  try { main = execFileSync('git', ['show', `origin/main:${f}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 }) } catch { /* sem git = falha */ }
  const exato = (t: string) => main !== null && deltaK4DuracaoPelaVoz1311Exato(t, main, f)
  ok(main !== null && (hoje.replace(/\r\n/g, '\n') === main.replace(/\r\n/g, '\n') || exato(hoje) || exactReferenceChange(f, main, hoje) || deltaK4Gratis20s1711Exato(hoje, main, f) || deltaReferenciaUnica2411Exato(hoje, main, f) || deltaFamosoForaDoTexto2511Exato(hoje, main, f) || deltaMotoresGuias0812Exato(hoje, main, f) || deltaCorte2712(hoje, main, f)), '5 lib/kling4Trial.ts = origin/main ou origin/main + o recibo exato desta entrega') // KINEO-K4-GRATIS-20S-1711: + o recibo do clipe de até 20 s · KINEO-REFERENCIA-UNICA-2411: + o recibo da referência única
  ok(!(main !== null && (deltaReferenciaUnica2411Exato(hoje + '\n// edição a mais\n', main, f) || deltaReferenciaUnica2411Exato(hoje.replace("if (timing?.referenciaUnica) {", "if (timing?.referenciaUnica || true) {"), main, f))), '5 mutante: edição a mais ou desvio sempre ligado sobre o recibo da referência única NÃO passa') // KINEO-REFERENCIA-UNICA-2411
  ok(main !== null && !deltaCorte2712(hoje + '\n// edição extra', main, f), '5 recibo do corte rejeita edição extra')
  ok(!(main !== null && deltaK4Gratis20s1711Exato(hoje + '\n// edição a mais\n', main, f)), '5 mutante: edição a mais sobre o recibo do clipe de até 20 s NÃO passa') // KINEO-K4-GRATIS-20S-1711
  ok(!(main !== null && (deltaFamosoForaDoTexto2511Exato(hoje + '\n// edição a mais\n', main, f) || deltaFamosoForaDoTexto2511Exato(hoje.replace('if (limpo !== plano.prompt) plano.prompt = cabeComProtecao2611(limpo)', 'if (limpo !== plano.prompt) plano.prompt = limpo'), main, f))), '5 mutante: edição a mais ou o corte sem a proteção sobre o recibo do famoso NÃO passa') // KINEO-FAMOSO-FORA-DO-TEXTO-2511
  ok(!(main !== null && (deltaMotoresGuias0812Exato(hoje + '\n// edição a mais\n', main, f) || deltaMotoresGuias0812Exato(hoje.replace('if (timing?.casaExata0812 === true) {', 'if (timing?.casaExata0812 === true || true) {'), main, f))), '5 mutante: edição a mais ou guias sempre ligados (fora da casa) sobre o recibo dos guias NÃO passa') // KINEO-MOTORES-GUIAS-0812
  for (const outro of ['off', 'internal']) ok(!exato(hoje.replace("KLING4_DURACAO_PELA_VOZ: 'off' | 'internal' | 'all' = 'all'", `KLING4_DURACAO_PELA_VOZ: 'off' | 'internal' | 'all' = '${outro}'`)), `5 mutante: interruptor em '${outro}' sem gerar o recibo de novo NÃO passa pelo recibo, e a verificação 2 fica vermelha`)
  ok(!exato(hoje.replace("modo === 'all' || (modo === 'internal' && interno)", "modo === 'all' || modo === 'internal'")), '5 mutante: portão que ignora quem é a conta NÃO passa pelo recibo')
  ok(!exato(hoje + '\n// edição a mais\n'), '5 mutante: edição desconhecida no arquivo NÃO passa pelo recibo')
  ok(KLING4_DURACAO_PELA_VOZ === 'all' && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, false) && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, true), "5 interruptor 'all': conta de fora e casa recebem a régua pela voz")
  ok(!duracaoPelaVozLigada('off', false) && !duracaoPelaVozLigada('off', true) && !duracaoPelaVozLigada('internal', false) && duracaoPelaVozLigada('internal', true), "5 volta: 'off' desliga para todos; 'internal' só a casa")
  const falas = ['Want to burn fat fast?', 'They torch calories and build strength.', 'Battle ropes engage your core and boost metabolism.', 'But the ultimate fat blaster is HIIT. Short bursts of intense effort.']
  const enviar = (timing: Parameters<typeof buildKling4TrialInput>[2]) => JSON.stringify(buildKling4TrialInput(['a', 'b', 'c', 'd'], [], timing))
  const semCampo = enviar({ voiceovers: falas, wordsPerSecond: 2.45 })
  ok(enviar({ voiceovers: falas, wordsPerSecond: 2.45, pelaVoz: null }) === semCampo, "5 'off' / sem a voz medida (pelaVoz null, o que o plano por seção passa): o envio à fal é byte a byte o de sempre")
  ok(JSON.stringify(JSON.parse(semCampo).input.multi_prompt.map((x: { duration: number }) => x.duration)) === JSON.stringify(kling4TrialSceneDurations(falas, 2.45)), '5 sem a voz medida: as durações são as da régua antiga')
  ok([0, -3, Number.NaN, 15.6, 40].every((v) => enviar({ voiceovers: falas, wordsPerSecond: 2.45, pelaVoz: { segundosDaVoz: v } }) === semCampo), '5 voz medida inválida (0, negativa, NaN, acima de 15,5 s): o envio volta a ser o de sempre, byte a byte')
  const pelaVoz = JSON.parse(enviar({ voiceovers: falas, wordsPerSecond: 2.45, pelaVoz: { segundosDaVoz: 12 } })).input.multi_prompt.map((x: { duration: number }) => x.duration) as number[]
  ok(pelaVoz.reduce((s, x) => s + x, 0) === 15 && pelaVoz.every((x) => x >= 2) && JSON.stringify(pelaVoz) !== JSON.stringify(kling4TrialSceneDurations(falas, 2.45)), `5 com a voz medida (12 s): soma 15 s, piso 2 s, régua nova (${pelaVoz})`)
  const rota = readFileSync(join(raiz, 'app/api/generate-video-cinematic/route.ts'), 'utf8')
  ok(rota.includes("if (kling4Fala?.cabe && typeof kling4Fala.seconds === 'number' && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, isInternalEmail(user.email))) kling4Timing.pelaVoz = { segundosDaVoz: kling4Fala.seconds }") && (rota.match(/kling4Timing\.pelaVoz = /g) ?? []).length === 1, '5 a rota só escreve a voz medida se a fala CABE e foi medida, pelo interruptor, em um lugar só (fala que não cabe = régua antiga)') }

console.log(`\n${fail === 0 ? 'OK' : 'FALHOU'} — ${pass} verdes, ${fail} vermelhas`)
if (fail) process.exit(1)
