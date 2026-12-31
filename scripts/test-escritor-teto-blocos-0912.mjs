// KINEO-ESCRITOR-TETO-BLOCOS-0912 [CEO 09/12, defeito 3 do revisor, fechamento] — guardião: na duração que vai em blocos ao Gemini, o /api/generate-script
// confere as palavras DEPOIS do GPT e, acima do teto da régua calibrada, pede UMA condensação (a apara que já existe) e confere de novo.
// Defeito: o prompt só pedia o teto; no banco (45 dias, 30–60 s) o roteiro saía 1,17× o pedido na mediana e 1,34× no p90. O roteiro marcado vai como
// literal (claimVerbatim) e a montagem pula o escalador: sobrava a voz acelerada (×1,15 na mediana; ~1 em 10 acima de ×1,25 e o fim cortado).
// Parte A: a regra pura (lib/cinematic/reguaMultiBloco0912 condensarAoTetoNoEscritor0912). Parte B: a ROTA REAL offline (OpenAI, banco e eventos são dublês):
// 30 s da casa acima do teto = uma condensação; fica só se couber em [piso, teto], íntegra e sem nome próprio nem número novo [revisor 09/12]; dentro do teto, 90 s, outro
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
// Um carregador por mutante, com fila e eventos novos a cada POST.
function sala({ routeSrc = null, libSrc = null } = {}) {
  let chamadas, eventos, email, primeiro, condensada
  const NextResponse = { json: (b, init) => ({ body: b, status: init?.status ?? 200 }) }
  const consulta = (table) => {
    const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => ({ data: table === 'profiles' ? { plan: 'free', has_paid: false } : null, error: null }),
      then: (ok_) => ok_({ count: 0, data: [], error: null }) }
    return q
  }
  const escritorDeMentira = { chat: { completions: { create: async (req) => {
    const system = req.messages.find((m) => m.role === 'system')?.content ?? ''
    if (!ehEscritor(system)) return { choices: [{ message: { content: '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] } // o juiz do fim
    const ultimo = req.messages[req.messages.length - 1]?.content ?? ''
    chamadas.push({ system, ultimo })
    const content = ehCondensacao(ultimo) ? (condensada ?? primeiro) : primeiro
    return { choices: [{ message: { content } }] }
  } } } }
  const load = createOfflineLoader({
    evaluationTimeoutMs: 20000,
    globals: { setTimeout, clearTimeout, AbortSignal, AbortController },
    mocks: {
      'next/server': { NextResponse, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-guardiao', email } } }) }, from: consulta }) },
      '@/app/api/admin/_shared/mrr': { isPayingPlan: () => false },
      '@/lib/openai': {
        OPENAI_SCRIPT_TIMEOUT_MS: 35000,
        openai: escritorDeMentira,
      },
      '@/lib/openaiDireto2512': { openaiDireto2512: () => escritorDeMentira }, // KINEO-ESCRITOR-DO-FILME-2512: de 30 a 60 s o escritor novo escreve, por este cliente
      '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) },
      '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), TRIAL_ENTITLEMENT_COLUMNS: 'plan' },
    },
    // Contrato de reversão: "lake" de 82 palavras tem 565 caracteres e
    // já não cabe na régua pública. O cenário público é provado em 3112.
    source: (rel, src) => {
      const r = rel.replace(/\\/g, '/')
      if (r === 'lib/roteiroPorLetras3112.ts') return src.replace("ROTEIRO_POR_LETRAS_3112: Modo = 'public'", "ROTEIRO_POR_LETRAS_3112: Modo = 'off'")
      return routeSrc !== null && r === ROUTE ? routeSrc : libSrc !== null && r === LIB ? libSrc : src
    },
  })
  const route = load('@/' + ROUTE)
  return async function postar({body, ...p}) {
    chamadas = []; eventos = []; email = p.email ?? CASA
    primeiro = p.primeiro; condensada = p.condensada
    const res = await route.POST({ json: async () => body, headers: new Headers() })
    const escrito = eventos.find((e) => e.name === 'script_written')?.metadata
    return { status: res.status, script: res.body?.script, words: res.body?.words, chamadas, condensacoes: chamadas.filter((c) => ehCondensacao(c.ultimo)).length, escrito }
  }
}
const postar = sala()
const pedido = (targetSeconds, engine = 'cinematic_ai', topic = 'The frozen lake that remembers the ice age') => ({ topic, language: 'en', targetSeconds, engine })

const LONGO = roteiro(110), CABE = roteiro(82), MAIS_CURTO_ACIMA = roteiro(95), MAIS_LONGO = roteiro(120)
const SEM_REVELACAO = roteiro(82, { payoff: 'The result will truly surprise you.' })
const ABAIXO_DO_PISO = roteiro(70) // [revisor 09/12] abaixo do piso o portão de narração curta recusa e o filme desce de duração
const COM_NOME_NOVO = roteiro(79).replace('MICRO REWARD 1: [Pexels: scene 2] ', 'MICRO REWARD 1: [Pexels: scene 2] Then Morrow came. ') // 82, nome que o original não tem
const COM_NUMERO_NOVO = roteiro(78).replace('MICRO REWARD 1: [Pexels: scene 2] ', 'MICRO REWARD 1: [Pexels: scene 2] It took 1950 days. ') // 82, número que o original não tem

async function suite(m = {}) {
  const r = {}
  // Parte A — a regra pura
  const lib = createOfflineLoader({ source: (rel, src) => (m.libSrc && rel.replace(/\\/g, '/') === LIB ? m.libSrc : src) })('@/' + LIB)
  const contar = (t) => t.split(/\s+/).filter(Boolean).length
  const palavras = (n, troca = null) => { const w = Array.from({ length: n }, () => 'w'); if (troca) w.splice(0, troca.length, ...troca); return w.join(' ') }
  let chamadas = 0
  const cond = (resp) => async () => { chamadas++; if (resp instanceof Error) throw resp; return resp }
  const base = { piso: 81, teto: 83, contar, prazoMs: () => 30000, integra: () => true }
  const rodar = async (k, args) => { chamadas = 0; r[k] = await lib.condensarAoTetoNoEscritor0912({ ...base, ...args }); r[k + 'c'] = chamadas }
  await rodar('a1', { script: palavras(80), condensar: cond(palavras(60)) })
  await rodar('a2', { script: palavras(100), condensar: cond(palavras(82)) })
  await rodar('a3', { script: palavras(100), condensar: cond(palavras(90)) })
  await rodar('a4', { script: palavras(100), condensar: cond(palavras(105)) })
  await rodar('a5', { integra: () => false, script: palavras(100), condensar: cond(palavras(82)) })
  await rodar('a6', { prazoMs: () => null, script: palavras(100), condensar: cond(palavras(82)) })
  await rodar('a7', { script: palavras(100), condensar: cond(new Error('timeout')) })
  await rodar('a8', { script: palavras(100), condensar: cond('') })
  await rodar('a9', { script: palavras(100), condensar: cond(palavras(80)) }) // abaixo do piso
  await rodar('a10', { contarPiso: () => 70, script: palavras(100), condensar: cond(palavras(82)) }) // o portão conta menos que o teto
  await rodar('a11', { script: palavras(100), condensar: cond(palavras(82, ['w', 'Morrow'])) }) // nome novo no meio da frase
  await rodar('a12', { script: palavras(100), condensar: cond(palavras(82, ['w', '1950'])) }) // número novo
  await rodar('a13', { script: palavras(100), condensar: cond(palavras(82, ['Today'])) }) // maiúscula no início da frase não é nome
  await rodar('a14', { script: palavras(100, ['w', 'Morrow', 'w', '1950']), condensar: cond(palavras(82, ['w', 'Morrow', 'w', '1,950'])) }) // nome e número do original
  r.n1 = lib.nomesENumerosNovos0912('HOOK: [Pexels: a] The river froze. Petrov ignored it in 1983.', 'HOOK: [Pexels: b] Petrov waited. Then Petrov ignored it in 1983.\n\nMICRO REWARD 2: [Pexels: 1999 c] Nothing moved.')
  r.n2 = lib.nomesENumerosNovos0912('HOOK: The river froze.', 'HOOK: The river froze near Oslo in 2001.')
  // Parte B — a rota real
  const postar = sala(m)
  r.b1 = await postar({ body: pedido(30), primeiro: LONGO, condensada: CABE })
  r.b2 = await postar({ body: pedido(30), primeiro: LONGO, condensada: MAIS_CURTO_ACIMA })
  r.b3 = await postar({ body: pedido(30), primeiro: LONGO, condensada: MAIS_LONGO })
  r.b4 = await postar({ body: pedido(30), primeiro: LONGO, condensada: SEM_REVELACAO })
  r.b5 = await postar({ body: pedido(30), primeiro: CABE, condensada: roteiro(60) })
  r.b6 = await postar({ body: pedido(90), primeiro: LONGO, condensada: CABE })
  r.b7 = await postar({ body: pedido(30, 'cinematic_veo'), primeiro: LONGO, condensada: CABE })
  r.b8 = await postar({ body: pedido(30), primeiro: LONGO, condensada: CABE, email: 'cliente-sem-plano@example.com' })
  r.b9 = await postar({ body: pedido(30), primeiro: LONGO, condensada: ABAIXO_DO_PISO })
  r.b10 = await postar({ body: pedido(30), primeiro: LONGO, condensada: COM_NOME_NOVO })
  r.b11 = await postar({ body: pedido(30), primeiro: LONGO, condensada: COM_NUMERO_NOVO })
  return r
}

function checar(r, verbose) {
  const c = []
  const t = (cond, msg) => { c.push(!!cond); if (verbose) ok(cond, msg) }
  const n = (x) => x.script.split(' ').length
  t(n(r.a1) === 80 && r.a1c === 0 && r.a1.relato.motivo === 'cabe', 'A1 dentro do teto: nenhuma chamada, o mesmo roteiro')
  t(r.a2.relato.adotada && r.a2.relato.depois === 82 && r.a2.relato.motivo === 'condensada_cabe' && r.a2c === 1, 'A2 acima do teto: UMA condensação; coube em [piso, teto], fica')
  t(!r.a3.relato.adotada && n(r.a3) === 100 && r.a3.relato.condensada === 90 && r.a3.relato.motivo === 'acima_do_teto' && r.a3c === 1, 'A3 [revisor] a condensada ainda passa do teto: fica a de antes')
  t(!r.a4.relato.adotada && n(r.a4) === 100 && r.a4.relato.condensada === 105, 'A4 a condensada é mais longa: fica a de antes')
  t(!r.a5.relato.adotada && n(r.a5) === 100 && r.a5.relato.motivo === 'nao_serviu', 'A5 a condensada não é íntegra: fica a de antes')
  t(r.a6c === 0 && r.a6.relato.motivo === 'sem_tempo' && n(r.a6) === 100, 'A6 sem tempo no maxDuration: nenhuma chamada, fica a de antes')
  t(r.a7c === 1 && r.a7.relato.motivo === 'erro' && n(r.a7) === 100, 'A7 erro na chamada: fica a de antes')
  t(r.a8.relato.motivo === 'nao_serviu' && n(r.a8) === 100, 'A8 resposta vazia: fica a de antes')
  t(!r.a9.relato.adotada && n(r.a9) === 100 && r.a9.relato.motivo === 'abaixo_do_piso' && r.a9.relato.piso === 81, 'A9 [revisor] condensada abaixo do piso: fica a de antes (o portão recusaria)')
  t(!r.a10.relato.adotada && r.a10.relato.motivo === 'abaixo_do_piso', 'A10 o piso conta como o portão (contarPiso, o menor)')
  t(!r.a11.relato.adotada && n(r.a11) === 100 && r.a11.relato.motivo === 'nome_ou_numero_novo' && r.a11.relato.novos?.includes('Morrow'), 'A11 [revisor] nome próprio novo: fica a de antes')
  t(!r.a12.relato.adotada && n(r.a12) === 100 && r.a12.relato.motivo === 'nome_ou_numero_novo' && r.a12.relato.novos?.includes('1950'), 'A12 [revisor] número novo: fica a de antes')
  t(r.a13.relato.adotada && r.a13.relato.motivo === 'condensada_cabe', 'A13 maiúscula no início da frase não é nome: fica a condensada')
  t(r.a14.relato.adotada, 'A14 nome e número que o original tem (1950 = 1,950): fica a condensada')
  t(JSON.stringify(r.n1) === '[]', 'N1 rótulos de seção, deixas [Pexels] e nome no início de frase não contam como novos')
  t(JSON.stringify(r.n2) === '["Oslo","2001"]', 'N2 nome e número novos são listados')
  const tb = (x) => x.escrito?.teto_em_blocos_0912
  // 30/12: descarta a versão ruim, mas o original de 110 palavras também precisa caber.
  const originalAparado = x => x.status === 200 && x.escrito.words <= tb(x).teto &&
    x.escrito.fits === (x.escrito.words >= tb(x).piso) && x.script.includes(PAYOFF) &&
    x.script.replace(/\[[^\]]*\]/g, '').split(/[.?!\n]/).every(f =>
      LONGO.replace(/\[[^\]]*\]/g, '').includes(f.trim()))
  t(r.b1.status === 200 && r.b1.condensacoes === 1 && r.b1.script === CABE && tb(r.b1)?.adotada === true && tb(r.b1)?.motivo === 'condensada_cabe' && tb(r.b1)?.antes >= 108 && tb(r.b1)?.depois <= tb(r.b1)?.teto && tb(r.b1)?.depois >= tb(r.b1)?.piso, 'B1 rota 30 s em blocos, 110 palavras: UMA condensação, sai a que cabe em [piso, teto], rastro no script_written')
  t(tb(r.b1)?.teto >= 80 && tb(r.b1)?.teto <= 86 && tb(r.b1)?.piso >= 78 && tb(r.b1)?.piso <= tb(r.b1)?.teto, 'B1 piso e teto são os da régua calibrada de 30 s (~81–83)')
  t(r.b2.condensacoes === 1 && originalAparado(r.b2) && tb(r.b2)?.motivo === 'acima_do_teto', 'B2 [revisor] a condensada ainda passa do teto: sai a primeira aparada')
  t(r.b3.condensacoes === 1 && originalAparado(r.b3) && tb(r.b3)?.adotada === false, 'B3 a condensada é mais longa: sai a primeira aparada')
  t(r.b4.condensacoes === 1 && originalAparado(r.b4) && tb(r.b4)?.adotada === false && tb(r.b4)?.motivo === 'nao_serviu', 'B4 a condensada perde a revelação do PAYOFF: sai a primeira aparada (íntegra vence)')
  t(r.b5.condensacoes === 0 && r.b5.script === CABE && tb(r.b5)?.motivo === 'cabe', 'B5 dentro do teto: nenhuma chamada a mais')
  t(r.b6.condensacoes === 0 && r.b6.script === LONGO && tb(r.b6) === undefined, 'B6 90 s (não vai em blocos): nada muda, sem rastro')
  t(r.b7.condensacoes === 0 && r.b7.script === LONGO && tb(r.b7) === undefined, 'B7 outro motor (cinematic_veo) a 30 s: nada muda, sem rastro')
  t(r.b8.condensacoes === 0 && r.b8.script === LONGO && tb(r.b8) === undefined, 'B8 conta que não vai em blocos (grátis, fora da casa) a 30 s: nada muda')
  t(r.b9.condensacoes === 1 && originalAparado(r.b9) && tb(r.b9)?.motivo === 'abaixo_do_piso', 'B9 [revisor] rota: condensada abaixo do piso, sai a primeira aparada')
  t(r.b10.condensacoes === 1 && originalAparado(r.b10) && tb(r.b10)?.motivo === 'nome_ou_numero_novo', 'B10 [revisor] rota: condensada com nome novo, sai a primeira aparada')
  t(r.b11.condensacoes === 1 && originalAparado(r.b11) && tb(r.b11)?.motivo === 'nome_ou_numero_novo', 'B11 [revisor] rota: condensada com número novo, sai a primeira aparada')
  return c.every(Boolean)
}

console.log('KINEO-ESCRITOR-TETO-BLOCOS-0912 — código real')
const real = await suite()
const verde = checar(real, true)
for (const [duration,engine,wanted] of [[15,'cinematic_ai',true],[35,'cinematic_ai',true],[60,'cinematic_ai',true],[15,'seedance',true],[90,'cinematic_ai',false],[15,'cinematic_veo',false]]) {
  const res = await postar({body:pedido(duration,engine,'A pilot waits at a station. A paper plane lands in her palm.'),primeiro:CABE,email:'test@example.invalid'})
  const system = res.chamadas[0]?.system
  ok(!!system && system.includes('Never preview a later action') === wanted, 'chronology '+duration+' '+engine)
}

const muta = (rel, de, para) => { const s = fonte(rel); if (s.split(de).length !== 2) throw new Error('âncora do mutante ausente/ambígua: ' + de.slice(0, 80)); return s.replace(de, para) }
const MUTANTES = [
  ['a rota não condensa', 'route', '    if (faixaNossa) {\n      const inteiro0912 = script', '    if (false) {\n      const inteiro0912 = script'],
  ['o teto da rota não é o da régua', 'route', '        teto: faixaNossa.max,', '        teto: faixaNossa.max + 500,'],
  ['o piso da rota não é o da régua', 'route', '        piso: faixaNossa.min,', '        piso: faixaNossa.min - 500,'],
  ['a rota não confere a integridade', 'route', '        integra: (t) => !looksLikeModelRefusal(t) &&', '        integra: (t) => true || !looksLikeModelRefusal(t) &&'],
  ['a rota não confere a revelação', 'route', ' && aparaGuardaARevelacao(inteiro0912, t) && !finalFracoDoRoteiro(t),', ' && !finalFracoDoRoteiro(t),'],
  ['a rota não adota a condensada', 'route', '      script = r0912.script\n', '      void r0912.script\n'],
  ['sem rastro no script_written', 'route', '...(tetoNoEscritor0912 ? { teto_em_blocos_0912: tetoNoEscritor0912 } : {}),', ''],
  ['condensa sem passar do teto', 'lib', "  if (!(antes > a.teto)) return { script: a.script, relato: relato({ motivo: 'cabe' }) }", "  if (!(antes > 0)) return { script: a.script, relato: relato({ motivo: 'cabe' }) }"],
  ['adota acima do teto', 'lib', "  if (depois > a.teto) return fica('acima_do_teto')\n", ''],
  ['ignora o piso', 'lib', "  if ((a.contarPiso ?? a.contar)(texto) < a.piso) return fica('abaixo_do_piso')\n", ''],
  ['o piso conta pelo maior', 'lib', '  if ((a.contarPiso ?? a.contar)(texto) < a.piso)', '  if (a.contar(texto) < a.piso)'],
  ['ignora nomes e números novos', 'lib', '  if (novos.length > 0) return fica(', '  if (false) return fica('],
  ['ignora nomes novos', 'lib', "      if (i > 0 && w !== 'I' &&", "      if (false && i > 0 && w !== 'I' &&"],
  ['ignora números novos', 'lib', '  for (const n of numeros(limpo(condensada))) if (!numerosDoOriginal.has(n)) novos.push(n)\n', ''],
  ['início de frase conta como nome', 'lib', "      if (i > 0 && w !== 'I' &&", "      if (i >= 0 && w !== 'I' &&"],
  ['rótulos e deixas contam', 'lib', "const limpo = (t: string) => String(t ?? '').replace(/\\[[^\\]]*\\]/g, ' ').replace(/^\\s*[A-Z][A-Z0-9 ]*(\\([^)]*\\))?\\s*:/gm, ' ')", "const limpo = (t: string) => String(t ?? '')"],
  ['ignora a integridade', 'lib', "  if (!a.integra(texto)) return fica('nao_serviu')\n", ''],
  ['ignora o prazo', 'lib', "  if (prazo == null) return { script: a.script, relato: relato({ motivo: 'sem_tempo' }) }", ''],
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
