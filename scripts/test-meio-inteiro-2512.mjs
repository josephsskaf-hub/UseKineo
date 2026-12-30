// KINEO-MEIO-INTEIRO-2512 — o roteiro de 15 s em 3 partes não perde o meio no corte de tamanho. Medido no ar em 25/12: com 3 partes, o corte tirava o único bloco do
// meio em 16 de 24 ideias. Aqui a rota real roda offline, com um escritor de mentira e histórias inventadas: a versão que cabe vence, o corte guarda o meio, o texto
// longo é encurtado inteiro, e o meio só sai quando não há outra saída. Ligado para todos em 25/12, depois de medido no ar com a conta da casa.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/generate-script/route.ts', CORTE = 'lib/shortFilmScript.ts', PARTES = 'lib/roteiroTresPartes2512.ts'
const CASA = createOfflineLoader({})('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]

// ── as versões do escritor de mentira ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const r = (gancho, meio, fim) => `HOOK: [Pexels: baker at night] ${gancho}\n${meio ? `MICRO REWARD 1: [Pexels: empty basket] ${meio}\n` : ''}PAYOFF: [Pexels: shop door] ${fim}`
const CABE32 = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'The key opens the empty shop next door, and it is hers.')
const LONGO39 = r('A shy baker leaves one warm loaf outside her door every single night.', 'One cold morning the basket is empty except for a small brass key.', 'The key opens the empty shop next door, and the shop is hers.')
const CABE43 = r('A shy baker leaves one warm loaf outside her door every single night.', 'One cold morning the basket is empty except for a small brass key.', 'The key opens the empty shop next door, and the letter inside says the shop is hers.')
const LONGO52 = r('A shy baker in a quiet old town leaves one warm loaf outside her door every single night.', 'One cold grey morning the little basket is empty except for a small and heavy brass key.', 'The key opens the empty shop next door, and the letter inside says the shop is hers.')
const SEM_MEIO = r('A shy baker in an old town leaves one warm loaf outside her door every single night.', '', 'The key opens the empty shop next door, and the letter says it is hers.')
const TRES31 = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'The key opens the empty shop next door, it is hers.')
const TRES34 = r('A shy baker leaves one warm loaf outside every night.', 'One cold morning the old basket holds only a small brass key.', 'The key opens the empty shop next door, and it is hers.')
const CURTO30 = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'The key opens the empty shop next door, now hers.')
const TRES33 = r('A shy baker leaves one warm loaf outside every night.', 'One cold morning the basket holds only a small brass key.', 'The key opens the empty shop next door, and it is hers.')
const ABERTO32 = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'Holding the key, she wonders what door it might open one day.')
const QUATRO = 'HOOK: [Pexels: baker] A shy baker leaves one warm loaf outside every night.\nMICRO REWARD 1: [Pexels: basket] One morning the basket is empty.\nMICRO REWARD 2: [Pexels: key] It holds only a small brass key.\nPAYOFF: [Pexels: door] The key opens the empty shop next door.'
const IDEIA = 'A shy baker leaves one loaf outside every night.'

/** A rota real, offline. `escreve(vez, ultimo)` devolve as versões de cada chamada; a apara e a reescrita têm textos próprios. */
async function postar({ medir, email = CASA, plano = { plan: 'pro', has_paid: true }, primeira, segunda = primeira, apara = segunda[0], reescrita = segunda, muda = null, language = 'en', demora = 0 }) {
  const chamadas = [], eventos = []
  let agora = Date.now()
  class Relogio extends Date { constructor(...a) { a.length ? super(...a) : super(agora) } static now() { return agora } }
  const consulta = (tabela) => {
    const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => ({ data: tabela === 'profiles' ? plano : null, error: null }), then: (ok) => ok({ count: 0, data: [], error: null }) }
    return q
  }
  const load = createOfflineLoader({
    evaluationTimeoutMs: 60000,
    env: { KINEO_REVERSE_TRIAL_ENABLED: 'true', KLING4_PAID_LIVE: 'true' },
    globals: { setTimeout, clearTimeout, AbortController, Date: Relogio },
    mocks: {
      'next/server': { NextResponse: { json: (b, init) => ({ body: b, status: init?.status ?? 200 }) }, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-guardiao', email } } }) }, from: consulta }) },
      '@/app/api/admin/_shared/mrr': { isPayingPlan: () => false },
      '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35000, openai: { chat: { completions: { create: async (req, opts) => {
        const system = req.messages.find((m) => m.role === 'system')?.content ?? '', ultimo = req.messages.at(-1)?.content ?? ''
        if (!req.messages.some((m) => String(m.content).includes('Write a viral YouTube Short script about this topic'))) return { choices: [{ message: { content: '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] }
        const tipo = /must lose \d+ words/.test(ultimo) ? 'apara' : /^Your script had problems/.test(ultimo) ? 'segunda' : req.messages.length > 2 ? 'reescrita' : 'primeira'
        chamadas.push({ tipo, n: req.n, system, ultimo, prazo: opts?.timeout, comeca: agora }); agora += demora
        const textos = tipo === 'apara' ? [apara] : tipo === 'reescrita' ? reescrita : tipo === 'segunda' ? segunda : primeira
        return { choices: textos.slice(0, req.n ?? 1).map((content) => ({ message: { content } })) }
      } } } } },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) }, '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), isTrialActive: () => false, TRIAL_ENTITLEMENT_COLUMNS: 'plan' },
    },
    source: (rel, src) => (muda && rel === muda[0] ? src.split(muda[1]).join(muda[2]) : src),
  })
  const res = await load('@/' + ROTA).POST({ json: async () => ({ topic: IDEIA, language, targetSeconds: 15, engine: 'cinematic_ai', align_short_plan: true, ...(medir ? { medir_escritor: medir } : {}) }), headers: new Headers() })
  const script = String(res.body?.script ?? ''), partes = (script.match(/^(?:HOOK|MICRO REWARD \d|PAYOFF)/gm) ?? []).join('|')
  const palavras = script.replace(/\[[^\]]*\]/g, ' ').replace(/^(?:HOOK|MICRO REWARD \d|PAYOFF):/gm, ' ').trim().split(/\s+/).filter(Boolean).length
  return { status: res.status, script, partes, palavras, chamadas, tipos: chamadas.map((c) => c.tipo).join(','), escrito: eventos.find((e) => e.name === 'script_written')?.metadata }
}
const TRES = 'HOOK|MICRO REWARD 1|PAYOFF', GRATIS = { gratis: true, tres_partes: true }, PORTA = { tres_partes: true }

async function suite(muda = null) {
  const p = (a) => postar({ ...a, muda })
  // 1. cliente, grátis e pagante: três versões e a regra nova; o campo da medição não muda nada para ele
  for (const medir of [undefined, GRATIS]) {
    const c = await p({ medir, email: 'cliente@example.org', plano: { plan: 'free', has_paid: false }, primeira: [LONGO39, QUATRO, CABE32] })
    assert.equal(c.status, 200); assert.equal(c.chamadas[0].n, 3); assert.match(c.chamadas[0].system, /THREE MOMENTS/); assert.match(c.chamadas[0].system, /and 31 to 32 in total/)
    assert.deepEqual([c.partes, c.palavras, c.escrito.short_film_parts], [TRES, 32, 3]); assert.equal(c.escrito.tres_partes, 'tres_partes_2512_v2'); assert.equal(c.escrito.medida_da_casa, undefined)
  }
  // 2. a casa mede como no primeiro filme grátis: 3 versões, orçamento por parte, e vence a que cabe com as 3 partes (não a de 4, nem a longa)
  const melhor = await p({ medir: GRATIS, primeira: [LONGO39, QUATRO, CABE32] })
  assert.equal(melhor.chamadas[0].n, 3); assert.match(melhor.chamadas[0].system, /THREE MOMENTS/); assert.match(melhor.chamadas[0].system, /HOOK 10 to 11, MICRO REWARD 1 10 to 11, PAYOFF 10 to 11, and 31 to 32 in total/)
  assert.deepEqual([melhor.partes, melhor.palavras, melhor.escrito.short_film_parts, melhor.escrito.medida_da_casa], [TRES, 32, 3, true]); assert.equal(melhor.tipos, 'primeira')
  const perto = await p({ medir: GRATIS, primeira: [TRES34, CABE32, TRES34] }); assert.deepEqual([perto.palavras, perto.tipos], [32, 'primeira']) // as duas fecham a história: vence a que cabe
  // 3. todas longas, duas vezes: a apara encurta o roteiro INTEIRO, com o meio
  const aparado = await p({ medir: GRATIS, primeira: [LONGO39, LONGO39, LONGO39], apara: CABE32 })
  assert.deepEqual([aparado.partes, aparado.palavras], [TRES, 32]); assert.match(aparado.tipos, /^primeira,segunda,apara/); assert.match(aparado.chamadas.at(-1).ultimo, /MICRO REWARD 1: 13 words now/)
  // 4. nem a apara serviu: no filme grátis fica o roteiro inteiro, um pouco acima (a rota do filme aceita até 56)
  const inteiro = await p({ medir: GRATIS, primeira: [LONGO39, LONGO39, LONGO39] })
  assert.deepEqual([inteiro.partes, inteiro.palavras], [TRES, 39])
  // 5. faixa de quem já passou do primeiro filme (40 a 44, sem rede acima do teto): encurta com o meio; se nada couber, aí sim o meio sai e o filme não trava
  const porta = await p({ medir: PORTA, primeira: [LONGO52, LONGO52, LONGO52], apara: CABE43 })
  assert.match(porta.chamadas[0].system, /HOOK 13 to 15, MICRO REWARD 1 13 to 15, PAYOFF 13 to 15, and 40 to 44 in total/); assert.deepEqual([porta.partes, porta.palavras], [TRES, 43])
  const semSaida = await p({ medir: PORTA, primeira: [LONGO52, LONGO52, LONGO52] })
  assert.equal(semSaida.status, 200); assert.ok(semSaida.palavras <= 44, 'passou do teto sem rede: ' + semSaida.palavras); assert.equal(semSaida.escrito.short_film_parts, 2)
  // 6. o escritor esqueceu o meio: pede de novo
  const esqueceu = await p({ medir: GRATIS, primeira: [SEM_MEIO, SEM_MEIO, SEM_MEIO], segunda: [CABE32, CABE32, CABE32] })
  assert.match(esqueceu.tipos, /^primeira,segunda/); assert.equal(esqueceu.partes, TRES)

  // 7. [revisão 08:48] a 1ª versão sem o meio não vence a 2ª com o meio, mesmo com menos palavras; acima da faixa, a apara encurta a 2ª
  for (const boa of [TRES31, TRES34]) {
    const v = await p({ medir: GRATIS, primeira: [SEM_MEIO, SEM_MEIO, SEM_MEIO], segunda: [boa, boa, boa], apara: CABE32 })
    assert.equal(v.partes, TRES); assert.ok(v.palavras >= 31 && v.palavras <= 32, 'fora da faixa: ' + v.palavras); assert.equal(v.escrito.short_film_parts, 3)
  }
  // 8. a nova tentativa cabe nos 60 s da rota em qualquer idioma: a 1ª chamada gastou 35 s
  for (const language of ['en', 'es', 'de']) {
    const v = await p({ medir: GRATIS, primeira: [SEM_MEIO, SEM_MEIO, SEM_MEIO], segunda: [TRES31, TRES31, TRES31], language, demora: 35_000 }), inicio = v.chamadas[0].comeca
    assert.ok(v.chamadas.length >= 1 && v.chamadas.every((c) => c.comeca - inicio + c.prazo <= 60_000), language + ': passou de 60 s ' + v.chamadas.map((c) => c.comeca - inicio + c.prazo))
  }
  // 9. quando o meio sai por falta de saída, o registro diz
  assert.equal(semSaida.escrito.short_film_cut, 'sentences'); assert.ok(semSaida.escrito.short_film_blocks_dropped.includes('MICRO REWARD 1'))

  // 10. o corte, sozinho: sem o pedido, byte a byte o de sempre; com ele, uma frase do meio fica
  const F = createOfflineLoader({ source: (rel, src) => (muda && rel === muda[0] ? src.split(muda[1]).join(muda[2]) : src) })('@/' + CORTE)
  const conta = (t) => t.replace(/\[[^\]]*\]/g, ' ').replace(/^(?:HOOK|MICRO REWARD \d|PAYOFF):/gm, ' ').trim().split(/\s+/).filter(Boolean).length, a = { maxWords: 44, minWords: 40, hardMaxWords: 44, countWords: conta }
  const antes = F.fitShortFilmScript(LONGO52, a), depois = F.fitShortFilmScript(LONGO52, { ...a, guardaMeio: true })
  assert.deepEqual([...antes.droppedBlocks], ['MICRO REWARD 1']); assert.deepEqual([...depois.droppedBlocks], []); assert.equal(depois.overCeiling, true); assert.equal(depois.words, 52)
  assert.deepEqual({ ...F.fitShortFilmScript(LONGO52, { ...a, guardaMeio: false }) }.script, antes.script)
  const duas = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket is empty. It holds only a small brass key from an unknown friend of hers.', 'The key opens the empty shop next door, and the letter inside says the shop is hers.')
  const corta = F.fitShortFilmScript(duas, { ...a, maxWords: 40, minWords: 30, hardMaxWords: 40, guardaMeio: true }); assert.deepEqual([...corta.droppedBlocks], []); assert.ok(corta.words <= 40 && /MICRO REWARD 1/.test(corta.script)) // sai a segunda frase do meio, não o meio
  // 11. muitas frases (mais de 16 que podem sair): o caminho rápido também guarda o meio e fica dentro da faixa
  const nomes = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], muitas = r(nomes.map((x) => x + ' bakers walked home.').join(' '), nomes.slice(1).map((x) => x + ' keys fell down.').join(' '), 'The shop was hers.')
  const rapido = F.fitShortFilmScript(muitas, { countWords: conta, maxWords: 40, minWords: 20, hardMaxWords: 40, guardaMeio: true })
  assert.ok(rapido.words >= 20 && rapido.words <= 40, 'fora da faixa: ' + rapido.words); assert.equal(rapido.overCeiling, false); assert.match(rapido.script, /MICRO REWARD 1: .*keys fell down/)

  // 12. KINEO-FIM-FECHADO-2512: entre as versões inteiras, vence a que conta o que aconteceu, mesmo com duas palavras a mais; se nenhuma conta, pede de novo e a fechada vence
  const fecha = await p({ medir: GRATIS, primeira: [ABERTO32, TRES34, ABERTO32], apara: CABE32 }); assert.match(fecha.script, /and it is hers/)
  const passa = await p({ medir: GRATIS, primeira: [CURTO30, TRES33, CURTO30], apara: 'x' }); assert.equal(passa.palavras, 33) // uma a mais vale mais que uma a menos
  const deNovo = await p({ medir: GRATIS, primeira: [ABERTO32, ABERTO32, ABERTO32], segunda: [TRES31, TRES31, TRES31] }); assert.match(deNovo.tipos, /^primeira,segunda/); assert.match(deNovo.script, /it is hers/); assert.match(deNovo.chamadas[1].ultimo, /LAST sentence of the PAYOFF must be the concrete answer/)
  const teimoso = await p({ medir: GRATIS, primeira: [ABERTO32, ABERTO32, ABERTO32] }); assert.equal(teimoso.status, 200); assert.equal(teimoso.partes, TRES)
  assert.match(melhor.chamadas[0].system, /The PAYOFF closes the story/)
  const P2 = createOfflineLoader({ source: (rel, src) => (muda && rel === muda[0] ? src.split(muda[1]).join(muda[2]) : src) })('@/' + PARTES)
  for (const aberto of ['Holding the key, she wonders what doors it might unlock.', 'They jot down the notes, eager to solve the enigma.', 'She wonders.', 'The mystery of the lake remains.', 'Con la mappa in mano, il pescatore sorride, sognando un’avventura.', 'La niña se pregunta quién la escribió.', 'Il se demande où mène la porte.', 'Er fragt sich, wer es war.', 'Das Rätsel bleibt.', 'A velha se pergunta quem era.', 'Who knows.', 'As the notes fade, listeners wonder if they’ve heard a glimpse of the future.', 'Il pescatore sorride, immaginando l’avventura che lo attende.', 'He smiles, imagining the adventures ahead.', 'A new clue deepens the mystery.', 'The baker realizes it unlocks a new world of possibilities.', 'La niña sonríe, imaginando el viaje.'])
    assert.equal(P2.fimAberto2512(aberto), true, 'fim aberto passou: ' + aberto)
  for (const fechado of ['The baker unlocks a door, discovering a secret bakery.', "It's a song from the future, yet unreleased today.", 'The driver learns they share the same dream of a sunny escape.', 'Le ronronnement peut aussi aider à réduire le stress chez les humains.', 'It shows the wonders of the deep.', 'The children look at the snow in wonder.', 'The adventure ends at the old pier.', 'Er wartet auf den Zug, und der Zug kommt.', 'El tren que esperaba por fin llega.', 'They decide to walk home together.', 'If you listen closely, you could hear the ice crack.', 'Archaeologists found honey in ancient tombs, still safe to eat today.', 'Deshalb fühlt sich die Welt nach dem Schneefall so ruhig an.', '', null])
    assert.equal(P2.fimAberto2512(fechado), false, 'fim fechado recusado: ' + fechado)
}
await suite()
const MUTANTES = [
  [PARTES, 'fora <= FOLGA_DO_FIM_2512 && a.fecha?.(t) !== false ? 1 : 0', '1'],
  [PARTES, 'const FOLGA_DO_FIM_2512 = 4', 'const FOLGA_DO_FIM_2512 = 0'],
  [PARTES, 'const PESO_DA_FALTA_2512 = 3', 'const PESO_DA_FALTA_2512 = 1'],
  [PARTES, '"\\\\bwonder(?:s|ed|ing)\\\\b(?! of\\\\b)",', ''],
  [PARTES, ".normalize('NFD')", ''],
  [ROTA, " ?? (tresPartes2512 && fimAberto2512(ultimaFraseDoRoteiro(script)) ? 'sem_resposta' : null)", ''],
  [ROTA, 'tresPartes2512 && fimAberto2512(ultimaFraseDoRoteiro(t)) ? 0 : 1', '1'],
  [ROTA, ', fecha: (t) => !fimAberto2512(ultimaFraseDoRoteiro(t)) })', ' })'],
  [CORTE, 'lim.meios.every((b) => tiradas[b] === frasesPorBloco[b])', 'false'],
  [CORTE, '.filter((k) => k !== ficaDoMeio)', ''],
  [PARTES, "TRES_PARTES_2512: ModoTresPartes2512 = 'public'", "TRES_PARTES_2512: ModoTresPartes2512 = 'off'"],
  [PARTES, "partes === 'HOOK|MICRO REWARD 1|PAYOFF' ? 1 : 0", '0'],
  [PARTES, ', -fora, -i]', ', 0, -i]'],
  [PARTES, '${orcamentoDasTresPartes2512(faixa)}', ''],
  [ROTA, "typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email)", "typeof body.medir_escritor === 'object'"],
  [ROTA, '        temperature: 0.7,\n        ...(tresPartes2512 ? { n: CANDIDATOS_2512 } : {}), // KINEO-MEIO-INTEIRO-2512\n', '        temperature: 0.7,\n'],
  [ROTA, 'hardMaxWords: tetoDuroFilmeCurto, ...(tresPartes2512 ? { guardaMeio: true } : {}) }) // KINEO-MEIO-INTEIRO-2512', 'hardMaxWords: tetoDuroFilmeCurto })'],
  [ROTA, 'if (faixaK4 && (!faixaK4Pago || tresPartes2512) && longoParaOFilmeCurto(script)) {', 'if (faixaK4 && !faixaK4Pago && longoParaOFilmeCurto(script)) {'],
  [ROTA, 'if (tresPartes2512 && palavrasDoFilmeCurto(script) > tetoDuroFilmeCurto) {', 'if (false) {'],
  [ROTA, 'const estrutura = faltaNoFilmeCurto(t).length === 0', "const estrutura = missingElements(t).filter((m) => m === 'HOOK' || m === 'PAYOFF').length === 0"],
  [ROTA, 'noTamanho || tresPartes2512 ? prazoDaNovaTentativa(', 'noTamanho ? prazoDaNovaTentativa('],
  [ROTA, "      if (semSaida.cut !== 'none') corteDoFilmeCurto = semSaida.cut\n", ''],
  [ROTA, 'droppedBlocks: [...fimDoFilmeCurto.droppedBlocks, ...semSaida.droppedBlocks]', 'droppedBlocks: fimDoFilmeCurto.droppedBlocks'],
  [CORTE, '.filter(({ u }) => u !== fica)', ''],
  [ROTA, " || (tresPartes2512 && m === 'MICRO REWARD')", ''],
  [ROTA, 'if (medir2512?.gratis === true) return false', 'if (false) return false'],
]
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
// seis por vez: todas juntas, cada uma com a rota inteira aberta, passavam da memória do Node
const resultado = []
for (let i = 0; i < MUTANTES.length; i += 6) resultado.push(...await Promise.all(MUTANTES.slice(i, i + 6).map(async (m) => {
  assert.equal(lf(m[0]).split(m[1]).length, 2, 'contraprova sem alvo único: ' + m[1].slice(0, 90))
  try { await suite(m); return m[1] } catch { return null }
})))
assert.deepEqual(resultado.filter(Boolean), [], 'contraprova sobreviveu')
console.log(`ok: o meio da história fica (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
