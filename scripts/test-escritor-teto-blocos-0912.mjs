// KINEO-ESCRITOR-TETO-BLOCOS-0912 [CEO 09/12, defeito 3 do revisor, fechamento] — guardião: na duração que vai em blocos ao Gemini, o /api/generate-script
// confere as palavras DEPOIS do GPT e, acima do teto da régua calibrada, pede UMA condensação (a apara que já existe) e confere de novo.
// Defeito: o prompt só pedia o teto; no banco (45 dias, 30–60 s) o roteiro saía 1,17× o pedido na mediana e 1,34× no p90. O roteiro marcado vai como
// literal (claimVerbatim) e a montagem pula o escalador: sobrava a voz acelerada (×1,15 na mediana; ~1 em 10 acima de ×1,25 e o fim cortado).
// Parte A: a regra pura (lib/cinematic/reguaMultiBloco0912 condensarAoTetoNoEscritor0912). Parte B: a ROTA REAL offline (OpenAI, banco e eventos são dublês):
// 30 s da casa acima do teto = uma condensação; mais curta e íntegra fica; mais longa ou sem a revelação, fica a de antes; dentro do teto, 90 s, outro
// motor e texto colado = nenhuma chamada a mais. Mutantes no código real (rota e lib) precisam ser pegos.
// Rodar: node scripts/test-escritor-teto-blocos-0912.mjs   (sem rede, sem custo)
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const lf = (s) => String(s).replace(/\r\n/g, '\n')
const ROUTE = 'app/api/generate-script/route.ts'
const LIB = 'lib/cinematic/reguaMultiBloco0912.ts'
const fonte = (rel) => lf(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

const CASA = createOfflineLoader({})('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]

// ── roteiros marcados de N palavras faladas (7 seções; o PAYOFF é sempre o mesmo, com a revelação concreta) ─────────────────────
const PAYOFF = 'The lake holds air from the last ice age, trapped for 12000 years.'
const PALAVRAS = 'river stone cloud ember maple harbor violet canyon meadow falcon copper lantern summit willow glacier orchard thunder velvet beacon prairie'.split(' ')
function frases(n, seed) { // n palavras em frases completas de 5 a 7 palavras
  const out = []; let k = seed
  while (n > 0) { const m = n <= 7 ? n : (n - 5 < 3 ? n - 3 : 5); const w = []; for (let i = 0; i < m; i++) w.push(PALAVRAS[(k++) % PALAVRAS.length]); w[0] = w[0][0].toUpperCase() + w[0].slice(1); out.push(w.join(' ') + '.'); n -= m }
  return out.join(' ')
}
function roteiro(total, { payoff = PAYOFF } = {}) {
  const resto = total - payoff.split(/\s+/).length
  const labels = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM']
  const porSecao = labels.map((_, i) => Math.floor(resto / labels.length) + (i < resto % labels.length ? 1 : 0))
  return labels.map((l, i) => `${l}: [Pexels: scene ${i + 1}] ${frases(porSecao[i], i * 3)}`).join('\n\n') + `\n\nPAYOFF: [Pexels: scene 7] ${payoff}`
}

let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m) } else { fail++; console.log('  FALHA ' + m) } }

// ── A rota real, offline ─────────────────────────────────────────────────────────────────────────────────────────────────
const ehEscritor = (system) => system.includes('world-class viral YouTube Shorts scriptwriter')
const ehCondensacao = (ultimo) => /must lose \d+ words/.test(ultimo)
async function postar({ body, primeiro, condensada = null, email = CASA, routeSrc = null, libSrc = null }) {
  const chamadas = [], eventos = []
  const NextResponse = { json: (b, init) => ({ body: b, status: init?.status ?? 200 }) }
  const consulta = (table) => {
    const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => ({ data: table === 'profiles' ? { plan: 'free', has_paid: false } : null, error: null }),
      then: (ok_) => ok_({ count: 0, data: [], error: null }) }
    return q
  }
  const load = createOfflineLoader({
    evaluationTimeoutMs: 20000,
    mocks: {
      'next/server': { NextResponse, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-guardiao', email } } }) }, from: consulta }) },
      '@/app/api/admin/_shared/mrr': { isPayingPlan: () => false },
      '@/lib/openai': {
        OPENAI_SCRIPT_TIMEOUT_MS: 35000,
        openai: { chat: { completions: { create: async (req) => {
          const system = req.messages.find((m) => m.role === 'system')?.content ?? ''
          if (!ehEscritor(system)) return { choices: [{ message: { content: '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] } // o juiz do fim
          const ultimo = req.messages[req.messages.length - 1]?.content ?? ''
          chamadas.push({ system, ultimo })
          const content = ehCondensacao(ultimo) ? (condensada ?? primeiro) : primeiro
          return { choices: [{ message: { content } }] }
        } } } },
      },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) },
      '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), TRIAL_ENTITLEMENT_COLUMNS: 'plan' },
    },
    source: (rel, src) => { const r = rel.replace(/\\/g, '/'); return routeSrc !== null && r === ROUTE ? routeSrc : libSrc !== null && r === LIB ? libSrc : src },
  })
  const route = load('@/' + ROUTE)
  const res = await route.POST({ json: async () => body, headers: new Headers() })
  const escrito = eventos.find((e) => e.name === 'script_written')?.metadata
  return { status: res.status, script: res.body?.script, words: res.body?.words, chamadas, condensacoes: chamadas.filter((c) => ehCondensacao(c.ultimo)).length, escrito }
}
const pedido = (targetSeconds, engine = 'cinematic_ai', topic = 'The frozen lake that remembers the ice age') => ({ topic, language: 'en', targetSeconds, engine })

const LONGO = roteiro(110), CABE = roteiro(78), MAIS_CURTO_ACIMA = roteiro(95), MAIS_LONGO = roteiro(120)
const SEM_REVELACAO = roteiro(70, { payoff: 'The result will truly surprise you.' })

async function suite(m = {}) {
  const r = {}
  // Parte A — a regra pura
  const lib = createOfflineLoader({ source: (rel, src) => (m.libSrc && rel.replace(/\\/g, '/') === LIB ? m.libSrc : src) })('@/' + LIB)
  const contar = (t) => t.split(/\s+/).filter(Boolean).length
  const palavras = (n) => Array.from({ length: n }, () => 'w').join(' ')
  let chamadas = 0
  const cond = (resp) => async () => { chamadas++; if (resp instanceof Error) throw resp; return resp }
  const base = { teto: 83, contar, prazoMs: () => 30000, integra: () => true }
  chamadas = 0; r.a1 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(80), condensar: cond(palavras(60)) }); r.a1c = chamadas
  chamadas = 0; r.a2 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(100), condensar: cond(palavras(78)) }); r.a2c = chamadas
  chamadas = 0; r.a3 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(100), condensar: cond(palavras(90)) }); r.a3c = chamadas
  chamadas = 0; r.a4 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(100), condensar: cond(palavras(105)) }); r.a4c = chamadas
  chamadas = 0; r.a5 = await lib.condensarAoTetoNoEscritor0912({ ...base, integra: () => false, script: palavras(100), condensar: cond(palavras(70)) }); r.a5c = chamadas
  chamadas = 0; r.a6 = await lib.condensarAoTetoNoEscritor0912({ ...base, prazoMs: () => null, script: palavras(100), condensar: cond(palavras(70)) }); r.a6c = chamadas
  chamadas = 0; r.a7 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(100), condensar: cond(new Error('timeout')) }); r.a7c = chamadas
  chamadas = 0; r.a8 = await lib.condensarAoTetoNoEscritor0912({ ...base, script: palavras(100), condensar: cond('') }); r.a8c = chamadas
  // Parte B — a rota real
  const o = { routeSrc: m.routeSrc ?? null, libSrc: m.libSrc ?? null }
  r.b1 = await postar({ ...o, body: pedido(30), primeiro: LONGO, condensada: CABE })
  r.b2 = await postar({ ...o, body: pedido(30), primeiro: LONGO, condensada: MAIS_CURTO_ACIMA })
  r.b3 = await postar({ ...o, body: pedido(30), primeiro: LONGO, condensada: MAIS_LONGO })
  r.b4 = await postar({ ...o, body: pedido(30), primeiro: LONGO, condensada: SEM_REVELACAO })
  r.b5 = await postar({ ...o, body: pedido(30), primeiro: CABE, condensada: roteiro(60) })
  r.b6 = await postar({ ...o, body: pedido(90), primeiro: LONGO, condensada: CABE })
  r.b7 = await postar({ ...o, body: pedido(30, 'cinematic_veo'), primeiro: LONGO, condensada: CABE })
  r.b8 = await postar({ ...o, body: pedido(30), primeiro: LONGO, condensada: CABE, email: 'cliente-sem-plano@example.com' })
  return r
}

function checar(r, verbose) {
  const c = []
  const t = (cond, msg) => { c.push(!!cond); if (verbose) ok(cond, msg) }
  t(r.a1.script.split(' ').length === 80 && r.a1c === 0 && r.a1.relato.motivo === 'cabe', 'A1 dentro do teto: nenhuma chamada, o mesmo roteiro')
  t(r.a2.relato.adotada && r.a2.relato.depois === 78 && r.a2.relato.motivo === 'condensada_cabe' && r.a2c === 1, 'A2 acima do teto: UMA condensação; coube, fica (condensada_cabe)')
  t(r.a3.relato.adotada && r.a3.relato.depois === 90 && r.a3.relato.motivo === 'condensada_mais_curta' && r.a3c === 1, 'A3 a condensada ainda passa, mas é mais curta: fica a mais curta dos dois')
  t(!r.a4.relato.adotada && r.a4.script.split(' ').length === 100 && r.a4.relato.condensada === 105 && r.a4.relato.motivo === 'nao_serviu', 'A4 a condensada é mais longa: fica a de antes')
  t(!r.a5.relato.adotada && r.a5.script.split(' ').length === 100, 'A5 a condensada não é íntegra: fica a de antes')
  t(r.a6c === 0 && r.a6.relato.motivo === 'sem_tempo' && r.a6.script.split(' ').length === 100, 'A6 sem tempo no maxDuration: nenhuma chamada, fica a de antes')
  t(r.a7c === 1 && r.a7.relato.motivo === 'erro' && r.a7.script.split(' ').length === 100, 'A7 erro na chamada: fica a de antes')
  t(r.a8.relato.motivo === 'nao_serviu' && r.a8.script.split(' ').length === 100, 'A8 resposta vazia: fica a de antes')
  const tb = (x) => x.escrito?.teto_em_blocos_0912
  t(r.b1.status === 200 && r.b1.condensacoes === 1 && r.b1.script === CABE && tb(r.b1)?.adotada === true && tb(r.b1)?.motivo === 'condensada_cabe' && tb(r.b1)?.antes >= 108 && tb(r.b1)?.depois <= tb(r.b1)?.teto, 'B1 rota 30 s em blocos, 110 palavras: UMA condensação, sai a que cabe, rastro no script_written')
  t(tb(r.b1)?.teto >= 80 && tb(r.b1)?.teto <= 86, 'B1 o teto é o da régua calibrada de 30 s (~83)')
  t(r.b2.condensacoes === 1 && r.b2.script === MAIS_CURTO_ACIMA && tb(r.b2)?.motivo === 'condensada_mais_curta', 'B2 a condensada ainda passa do teto, mas é mais curta: sai a mais curta')
  t(r.b3.condensacoes === 1 && r.b3.script === LONGO && tb(r.b3)?.adotada === false, 'B3 a condensada é mais longa: sai a de antes')
  t(r.b4.condensacoes === 1 && r.b4.script === LONGO && tb(r.b4)?.adotada === false, 'B4 a condensada perde a revelação do PAYOFF: sai a de antes (íntegra vence)')
  t(r.b5.condensacoes === 0 && r.b5.script === CABE && tb(r.b5)?.motivo === 'cabe', 'B5 dentro do teto: nenhuma chamada a mais')
  t(r.b6.condensacoes === 0 && r.b6.script === LONGO && tb(r.b6) === undefined, 'B6 90 s (não vai em blocos): nada muda, sem rastro')
  t(r.b7.condensacoes === 0 && r.b7.script === LONGO && tb(r.b7) === undefined, 'B7 outro motor (cinematic_veo) a 30 s: nada muda, sem rastro')
  t(r.b8.condensacoes === 0 && r.b8.script === LONGO && tb(r.b8) === undefined, 'B8 conta que não vai em blocos (grátis, fora da casa) a 30 s: nada muda')
  return c.every(Boolean)
}

console.log('KINEO-ESCRITOR-TETO-BLOCOS-0912 — código real')
const real = await suite()
const verde = checar(real, true)

const muta = (rel, de, para) => { const s = fonte(rel); if (s.split(de).length !== 2) throw new Error('âncora do mutante ausente/ambígua: ' + de.slice(0, 80)); return s.replace(de, para) }
const MUTANTES = [
  ['a rota não condensa', 'route', '    if (faixaEmBlocos0912) {\n      const inteiro0912 = script', '    if (false) {\n      const inteiro0912 = script'],
  ['o teto da rota não é o da régua', 'route', '        teto: faixaEmBlocos0912.max,', '        teto: faixaEmBlocos0912.max + 500,'],
  ['a rota não confere a integridade', 'route', '        integra: (t) => !looksLikeModelRefusal(t) &&', '        integra: (t) => true || !looksLikeModelRefusal(t) &&'],
  ['a rota não confere a revelação', 'route', ' && aparaGuardaARevelacao(inteiro0912, t) && !finalFracoDoRoteiro(t),', ' && !finalFracoDoRoteiro(t),'],
  ['a rota não adota a condensada', 'route', '      script = r0912.script\n', '      void r0912.script\n'],
  ['sem rastro no script_written', 'route', '...(tetoNoEscritor0912 ? { teto_em_blocos_0912: tetoNoEscritor0912 } : {}),', ''],
  ['condensa sem passar do teto', 'lib', '  if (!(antes > a.teto)) return { script: a.script, relato: relato({ motivo: \'cabe\' }) }', '  if (!(antes > 0)) return { script: a.script, relato: relato({ motivo: \'cabe\' }) }'],
  ['adota a mais longa', 'lib', '!texto || !(depois < antes) || !a.integra(texto)', '!texto || !a.integra(texto)'],
  ['ignora a integridade', 'lib', '!texto || !(depois < antes) || !a.integra(texto)', '!texto || !(depois < antes)'],
  ['ignora o prazo', 'lib', '  if (prazo == null) return { script: a.script, relato: relato({ motivo: \'sem_tempo\' }) }', ''],
  ['não confere de novo (motivo fixo)', 'lib', "motivo: depois <= a.teto ? 'condensada_cabe' : 'condensada_mais_curta'", "motivo: 'condensada_cabe'"],
  ['erro derruba a rota', 'lib', "  } catch {\n    return { script: a.script, relato: relato({ chamou: true, motivo: 'erro' }) }\n  }", '  } finally { /* mutante */ }'],
]
let mortos = 0
for (const [nome, alvo, de, para] of MUTANTES) {
  let morto
  try {
    const m = alvo === 'route' ? { routeSrc: muta(ROUTE, de, para) } : { libSrc: muta(LIB, de, para) }
    morto = !checar(await suite(m), false)
  } catch (e) { morto = !/âncora do mutante/.test(String(e?.message)) ; if (!morto) console.log('  ' + e.message) }
  ok(morto, `mutante "${nome}" reprovado`)
  if (morto) mortos++
}
console.log(`\n${pass} ok · ${fail} falhas · mutantes ${mortos}/${MUTANTES.length}`)
if (!verde || fail > 0) process.exit(1)
