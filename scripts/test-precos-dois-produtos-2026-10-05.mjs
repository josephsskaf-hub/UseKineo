// KINEO-PRECOS-DOIS-PRODUTOS-2026-10-05 — guardião do /pricing com dois produtos (Clips — per second · Narrated films —
// per film · quanto cada plano faz). Prova: (1) interruptor PRECOS_DOIS_PRODUTOS_PUBLIC=false e a página de hoje intacta
// (só 3 linhas acrescentadas no PricingClient); (2) cada célula EXECUTADA sai de clipCreditCost / creditCostForDuration,
// nas durações reais/aceitas, com o ≈ US$ no crédito do Creator (TIER_PRICES.basic / TIER_CREDITS.basic) e as contagens
// por plano arredondadas para baixo; (3) só motores que o público pode apertar; (4) acompanha sozinho o Seedance a 35 cr
// (branch do CEO) e a régua de mercado do clipe; (5) render offline da marcação; (6) mutantes.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { root, offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'

const read = (rel) => readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')
let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m) } else { fail++; console.log('  FAIL ' + m) } }

const MODEL = 'lib/pricingTwoProducts.ts'
const COMP = 'components/pricing/TwoProductsPricing.tsx'
const CLIENT = 'app/pricing/PricingClient.tsx'
const CLIP_RELEASE = 'lib/clips/clipLaunch.ts'
const MODEL_SRC = read(MODEL)
const COMP_SRC = read(COMP)
const CLIENT_SRC = read(CLIENT)

/** Problemas do modelo e da marcação (lista vazia = página certa). */
function problems(replacements = {}) {
  const p = []
  const load = offlineModules({ replacements })
  const comp = load(COMP)
  const prices = load('lib/checkoutPricing.ts')
  const clipPricing = load('lib/clips/clipPricing.ts')
  const cat = load('lib/clips/clipCatalog.ts')
  const cost = load('lib/credits/engineCost.ts')
  const dur = load('lib/durationByEngine.ts')
  const launch = load('lib/engineLaunch.ts')
  const m = comp.twoProductsModelForPage()
  const rate = prices.TIER_PRICES.basic.usd / 100 / prices.TIER_CREDITS.basic
  if (Math.abs(m.usdPerCredit - rate) > 1e-12) p.push(`US$/crédito ${m.usdPerCredit} ≠ Creator ${rate}`)
  const listed = cat.CLIP_ENGINE_ORDER.filter((e) => launch.engineOffered(e) && !launch.enginePaused(e) && (e !== 's25' || launch.S25_PUBLIC)) // KINEO-MOTORES-SAEM-0511
  // REANCORADO KINEO-S25-ABRE-2026-10-06: o FILME do Seedance 2.5 está à venda (planos pagos) e o CLIPE dele não (segue só da
  // casa, s25ClipVisible) — a tabela de clipes do visitante segue a régua do clipe; a de filmes, a do motor.
  // A tabela usa CLIP_S25_PUBLIC; a expectativa vem da regra real do servidor para um visitante.
  const { clipS25Visible } = load('lib/clips/clipLaunchAccess.ts')
  if (typeof launch.s25ClipVisible === 'function') p.push('2ª régua do clipe do 2.5 voltou a lib/engineLaunch.ts')
  const clipsListed = listed.filter((e) => e !== 'h3' && e !== 'seedance' && (e !== 's25' || clipS25Visible(null)))
  const filmsListed = listed.filter((e) => e === 'seedance' || e === 'hollywood')
  if (JSON.stringify(m.clips.map((r) => r.engine)) !== JSON.stringify(clipsListed)) p.push(`motores dos clipes ${m.clips.map((r) => r.engine)} ≠ públicos ${clipsListed}`)
  if (JSON.stringify(m.films.map((r) => r.engine)) !== JSON.stringify(filmsListed)) p.push('motores dos filmes ≠ públicos')
  const usdCents = (credits) => Math.round(credits * rate * 100)
  for (const row of m.clips) {
    row.cells.forEach((c, i) => {
      const target = [5, 10][i]
      const real = cat.nearestAcceptedSeconds(cat.CLIP_ENGINES[row.engine].falSeconds, target)
      if (real === null) { if (c !== null) p.push(`${row.engine} clipe ~${target}s inventado`); return }
      if (!c || c.seconds !== real || !cat.offeredSecondsFor(row.engine).includes(real)) { p.push(`${row.engine} clipe ~${target}s: duração ${c && c.seconds} ≠ real ${real}`); return }
      if (c.credits !== clipPricing.clipCreditCost(row.engine, real, false)) p.push(`${row.engine} clipe ${real}s: ${c.credits} ≠ clipCreditCost`)
      if (c.usdCents !== usdCents(c.credits)) p.push(`${row.engine} clipe ${real}s: ≈US$ errado`)
    })
  }
  const shown = (engine, s) => {
    if (!dur.supportedDurationsFor(engine).includes(s)) return false
    if (dur.isSeedance15(engine)) return s >= 35 || launch.SEEDANCE_15S_PUBLIC
    return ![15, 30].includes(s) || launch.DURACOES_CURTAS_PUBLIC
  }
  for (const row of m.films) {
    if (row.cells.length !== 3) p.push('filmes devem ter só colunas 15/30/60 s')
    const quality = clipPricing.CLIP_COSTS[row.engine].filmQuality
    if (row.engine === 'seedance' && row.label !== 'Standard') p.push('falta rótulo Standard')
    if (row.quality !== quality) p.push(`${row.engine}: qualidade do filme ${row.quality} ≠ ${quality}`)
    row.cells.forEach((c, i) => {
      const s = [15, 30, 60][i]
      // KINEO-MOTORES-SAEM-0511 — o filme hollywood é Kling 4.0 na oferta: 15 s = 45, 30 s = 80, 60 s = 150, e nada de 90 s.
      const k4 = row.engine === 'hollywood' ? load('lib/kling4PaidPricing.ts').KLING4_PAID_CREDITS[s] : undefined
      if (!shown(row.engine, s) || k4 === null) { if (c !== null) p.push(`${row.engine} filme ${s}s: mostra duração que o motor não aceita`); return }
      if (!c) { p.push(`${row.engine} filme ${s}s: faltou`); return }
      if (c.credits !== (k4 ?? cost.creditCostForDuration(quality, true, s))) p.push(`${row.engine} filme ${s}s: ${c.credits} ≠ creditCostForDuration`)
      if (c.usdCents !== usdCents(c.credits)) p.push(`${row.engine} filme ${s}s: ≈US$ errado`)
    })
  }
  const clip5 = m.clips.map((r) => r.cells[0]).filter(Boolean).map((c) => c.credits)
  const film60 = m.films.map((r) => r.cells[2]).filter(Boolean).map((c) => c.credits)
  for (const plan of m.plans) {
    const credits = prices.TIER_CREDITS[plan.tier]
    if (plan.credits !== credits) p.push(`${plan.label}: créditos ${plan.credits} ≠ TIER_CREDITS`)
    const want = [Math.floor(credits / Math.min(...clip5)), Math.floor(credits / Math.max(...clip5)), Math.floor(credits / Math.min(...film60)), Math.floor(credits / Math.max(...film60))]
    const got = [plan.clips.cheapest?.count, plan.clips.priciest?.count, plan.films.cheapest?.count, plan.films.priciest?.count]
    if (JSON.stringify(want) !== JSON.stringify(got)) p.push(`${plan.label}: contagens ${got} ≠ ${want} (créditos ÷ custo, para baixo)`)
  }
  if (JSON.stringify(m.plans.map((x) => x.label)) !== JSON.stringify(['Starter', 'Creator', 'Studio'])) p.push('planos fora de ordem/nome')
  // Marcação
  const html = renderToStaticMarkup(React.createElement(comp.default))
  for (const h of ['Clips — per second', 'Narrated films — per film', 'What each plan makes per month']) if (!html.includes(h)) p.push(`marcação sem "${h}"`)
  for (const row of m.films) for (const c of row.cells) if (c && !html.includes(`${c.credits} cr`)) p.push(`marcação sem ${c.credits} cr`)
  if (!html.includes(prices.formatCheckoutMoney('usd', m.films[0].cells.find(Boolean).usdCents))) p.push('marcação sem o ≈ US$')
  if (/MiniMax H3|>90 s<|>90s</i.test(html)) p.push('marcação oferece H3 ou 90 s')
  if (/Omni/.test(html) !== clipsListed.includes('omni')) p.push('marcação mostra motor pausado/interno')
  return { p, m, html }
}

// ─── 1. Interruptor e a página de hoje ───────────────────────────────────────
console.log('1. interruptor')
ok(/^export const PRECOS_DOIS_PRODUTOS_PUBLIC = true\b/m.test(MODEL_SRC), 'PRECOS_DOIS_PRODUTOS_PUBLIC = true (fundador ligou em 05/10)')
// KINEO-PRECOS-CARTAS-2312: a página pública e a prévia fechada têm, cada uma, o seu acordeão "See credits by engine" com as tabelas.
// Só uma das duas é desenhada por visita; em cada uma as tabelas aparecem uma vez, atrás do interruptor e recolhidas.
const tabelasNoLugar = (fonte) => {
  const i = fonte.indexOf('<div className="pc"')
  const atras = '{PRECOS_DOIS_PRODUTOS_PUBLIC ? <TwoProductsPricing regra={regra} /> : null}'
  const acordeao = /<details className="(?:pc-gaveta|pricing-engines)" data-pricing-engines [^\n]*>\s*<summary>See credits by engine<\/summary>\s*<CreditosPorMotor \/>\s*\{PRECOS_DOIS_PRODUTOS_PUBLIC \? <TwoProductsPricing regra=\{regra\} \/> : null\}\s*<\/details>/g
  return i > 0 && [fonte.slice(0, i), fonte.slice(i)].every(p => p.split(atras).length === 2 && p.split('<TwoProductsPricing regra={regra} />').length === 2 && (p.match(acordeao) || []).length === 1) && !/pricing-compare/.test(fonte)
}
ok(tabelasNoLugar(CLIENT_SRC), 'o /pricing só monta as tabelas atrás do interruptor, dentro do acordeão "See credits by engine"')
ok(!tabelasNoLugar(CLIENT_SRC.replaceAll('{PRECOS_DOIS_PRODUTOS_PUBLIC ? <TwoProductsPricing regra={regra} /> : null}', '<TwoProductsPricing regra={regra} />')), 'contraprova: tabelas sem o interruptor reprovam')
ok(!tabelasNoLugar(CLIENT_SRC.replace(/(            <CreditosPorMotor \/>\n)            \{PRECOS_DOIS_PRODUTOS_PUBLIC[^\n]*\n/, '$1')), 'contraprova: página pública sem as tabelas reprova')
ok((CLIENT_SRC.match(/TwoProductsPricing|PRECOS_DOIS_PRODUTOS_PUBLIC/g) || []).length === 7, 'PricingClient: só o import, o interruptor e a linha do bloco em cada página')

// ─── 2-5. Modelo executado e marcação ───────────────────────────────────────
console.log('2. células derivadas')
// KINEO-LIGA-TUDO-2026-10-05 — a base das provas é a régua DESLIGADA (forçada); a ligada é conferida em 'mkt'.
const OFFP = { 'lib/clips/clipPricing.ts': read('lib/clips/clipPricing.ts').replace(/export const CLIP_PRECO_MERCADO_PUBLIC = true[^\r\n]*/, 'export const CLIP_PRECO_MERCADO_PUBLIC = false') }
const real = problems(OFFP)
ok(real.p.length === 0, 'cada célula = clipCreditCost / creditCostForDuration, ≈US$ no Creator, contagens para baixo, só motores públicos' + (real.p.length ? '\n       ' + real.p.join('\n       ') : ''))
const row = (list, e) => list.find((r) => r.engine === e)
ok(row(real.m.films, 'seedance').cells[1] === null && row(real.m.films, 'hollywood').cells[1] !== null, 'filme de 30 s só na estrada hollywood (Seedance 1.5 não aceita 30)')
ok(!row(real.m.clips, 'veo') && !row(real.m.clips, 'kling') && !row(real.m.films, 'veo') && !row(real.m.films, 'kling'), 'Kling 2.5 e Veo 3.1 fora da tabela (KINEO-MOTORES-SAEM-0511)')
// REANCORADO KINEO-S25-ABRE-2026-10-06: o Omni segue pausado (fora das duas tabelas); o Seedance 2.5 voltou só como FILME de plano
// pago — o clipe dele não está à venda para o público.
// REANCORADO KINEO-S25-CLIPES-2026-10-06: a linha do CLIPE do 2.5 segue o interruptor único do clipe (CLIP_S25_PUBLIC) — ligado,
// entra com o preço decidido pelo fundador; desligado, fora (como no s25-abre).
{
  const source = read(CLIP_RELEASE)
  const flag = source.match(/^export const CLIP_S25_PUBLIC = (true|false)\b/m)
  if (!flag) throw new Error('âncora de CLIP_S25_PUBLIC não encontrada')
  const clipOn = flag[1] === 'true'
  const opposite = problems({ ...OFFP, [CLIP_RELEASE]: source.replace(flag[0], `export const CLIP_S25_PUBLIC = ${!clipOn}`) })
  const hasEngine = (rows, engine) => rows.some((r) => r.engine === engine)
  ok(!hasEngine(real.m.clips, 'omni') && !hasEngine(real.m.films, 'omni')
    && hasEngine(real.m.clips, 's25') === clipOn && !hasEngine(real.m.films, 's25')
    && opposite.p.length === 0 && hasEngine(opposite.m.clips, 's25') === !clipOn && !hasEngine(opposite.m.films, 's25'),
    'Omni pausado fora da tabela; o clipe 2.5 acompanha os dois estados do interruptor público, sem voltar a ofertar o filme do motor')
}

console.log('3. acompanha as fontes')
const s35 = problems({ 'lib/credits/engineCost.ts': read('lib/credits/engineCost.ts').replace(/(case 'cinematic_ai':[\s\S]*?)return 25\n/, '$1return 35\n') })
ok(s35.p.length === 0 && row(s35.m.films, 'seedance').cells[2].credits === 35 && row(s35.m.films, 'seedance').cells[0].credits === 10, 'Seedance a 35 cr/60 s (branch do CEO): a tabela segue sozinha (60 s = 35, 15 s = 10 desde KINEO-GEMINI-15S-PUBLICO-0212, dono 02/12; era 9)')
const mkt = problems()
// reancorado KINEO-PRECOS-CLIPES-KLING25-1610 — decisão do fundador 15/10: com o piso de 40% no Creator mensal, a régua ligada dá 8 cr
// ao Kling 3 de 5 s (era 6 com o piso no Studio) — igual à regra de 29/09 desligada. A tabela segue a fonte sem tocar nela.
ok(mkt.p.length === 0 && row(mkt.m.clips, 'hollywood').cells[0].credits === 8 && row(real.m.clips, 'hollywood').cells[0].credits === 8 && !row(mkt.m.clips, 'h3'), 'régua de mercado ligada: o clipe Kling 3 de 5 s segue a 8 cr, com H3 fora da oferta')

console.log('4. marcação')
ok(real.html.includes('data-kineo="two-products-pricing"') && real.html.includes('Clips — per second') && real.html.includes('Narrated films — per film'), 'render offline das duas seções')
ok(!/<button|href="\/api/.test(real.html), 'só leitura: nenhum botão de compra novo (checkout segue nos cards de plano)')

// ─── 6. Mutantes ─────────────────────────────────────────────────────────────
console.log('5. mutantes')
const mut = (file, from, to) => {
  const base = read(file)
  if (!base.includes(from)) throw new Error('mutante não aplicou: ' + from)
  return { [file]: base.replace(from, to) }
}
const MUTANTS = [
  ['filme com preço fixo de 60 s', mut(COMP, "creditCostForDuration('cinematic_ai', true, seconds, regra)", "creditCostForDuration('cinematic_ai', true, 60, regra)")],
  ['volta a coluna de 90 s', mut(MODEL, ' = [15, 30, 60]', ' = [15, 30, 60, 90]')],
  ['volta a oferecer filme H3', mut(COMP, 'filmListed: isPublicFilmEngine', 'filmListed: () => true')],
  ['filme mostra 30 s em todo motor', mut(MODEL, 'if (!offered.includes(seconds)) return null', 'if (false) return null')],
  ['sem filtro de motor público', mut(COMP, "engineListed: (engine) => engineOffered(engine) && !enginePaused(engine) && (engine !== 's25' || S25_PUBLIC)", 'engineListed: () => true')],
  ['contagem arredondada para cima', mut(MODEL, 'count: Math.floor(plan.credits / clipHigh.credits)', 'count: Math.ceil(plan.credits / clipHigh.credits)')],
  ['≈US$ no crédito do Studio', mut(COMP, 'creator: PLANS[1],', 'creator: PLANS[2],')],
  // KINEO-MOTORES-SAEM-0511 — saiu o mutante "clipe na duração do alvo": só o Veo (6 s para o alvo de 5) tinha duração real diferente do alvo, e o Veo saiu da tabela.
  ['clipe com foto cobrado diferente', mut(MODEL, 'cell(seconds, clipCreditCost(engine, seconds, false), usdPerCredit)', 'cell(seconds, clipCreditCost(engine, seconds, false) - 1, usdPerCredit)')],
]
for (const [name, over] of MUTANTS) {
  const { p } = problems({ ...OFFP, ...over })
  ok(p.length > 0, `mutante pego: ${name}`)
}
// KINEO-HIDRATACAO-0511 — KLING4_PAID_LIVE existe no servidor e não no navegador. A tabela tem de sair igual nos dois, senão o React
// refaz a página (#425, Server "45" Client "38", 05/11). Quem protege hoje é o filmOffer constante de KINEO-MOTORES-SAEM-0511.
console.log('6. servidor e navegador escrevem a mesma tabela')
{
  const POLICY = 'lib/kling4PaidPolicy.ts'
  const LIGADO = "export const KLING4_PAID_LIVE = process.env.KLING4_PAID_LIVE === 'true'"
  if (!read(POLICY).includes(LIGADO)) throw new Error('âncora do interruptor sumiu: ' + LIGADO)
  const servidor = { [POLICY]: read(POLICY).replace(LIGADO, 'export const KLING4_PAID_LIVE = true') }
  const tabela = (over) => renderToStaticMarkup(React.createElement(offlineModules({ replacements: over })(COMP).default))
  ok(tabela(servidor) === tabela({}), 'a tabela sai idêntica com o interruptor ligado (servidor) e desligado (navegador)')
  const semOferta = read(COMP).replace("if (engine === 'hollywood') return", "if (engine === 'hollywood' && KLING4_PAID_LIVE) return").replace("import { KLING4_PAID_CREDITS }", "import { KLING4_PAID_LIVE } from '@/lib/kling4PaidPolicy'\nimport { KLING4_PAID_CREDITS }")
  if (semOferta === read(COMP)) throw new Error('mutante de hidratação não aplicou')
  ok(tabela({ ...servidor, [COMP]: semOferta }) !== tabela({ [COMP]: semOferta }), 'mutante pego: sem o filmOffer constante, a tabela volta a ler o interruptor do servidor')
}
// KINEO-LIGA-TUDO-2026-10-05 — o interruptor agora está LIGADO por decisão do fundador; a prova vira: desligá-lo seria pego.
ok(/^export const PRECOS_DOIS_PRODUTOS_PUBLIC = true\b/m.test(MODEL_SRC) && !/^export const PRECOS_DOIS_PRODUTOS_PUBLIC = true\b/m.test(MODEL_SRC.replace(/PRECOS_DOIS_PRODUTOS_PUBLIC = true/, 'PRECOS_DOIS_PRODUTOS_PUBLIC = false')), 'mutante pego: interruptor desligado no código')

console.log(`\n${pass} ok, ${fail} fail`)
process.exit(fail ? 1 : 0)
