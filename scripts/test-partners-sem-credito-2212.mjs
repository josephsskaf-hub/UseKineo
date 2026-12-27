// KINEO-PARTNERS-SEM-CREDITO-2212 — a /partners não promete crédito a parceiro enquanto o pacote está desligado.
//
// Dono, 09/12: "0 creditos pra afiliados eu qus dizer". A página seguia dizendo 25 + 25 créditos ("email us after you join")
// e os afiliados cobravam. Este guardião DESENHA a página de verdade (SSR, módulos reais) nos dois estados do interruptor:
//   desligado (como está no ar): nenhuma palavra de cortesia, pacote, crédito extra ou motor aberto a parceiro, no texto
//     visível, no JSON-LD e nas descrições de busca; o único "N credits" é o do filme grátis; a FAQ responde "No.";
//   ligado (só na memória do teste): os números e a entrega voltam sozinhos, todos de lib/partnerPack.ts.
// Cada ponto da página que lê o interruptor tem um mutante que o ignora e precisa ficar vermelho.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const require = createRequire(import.meta.url)
const { parse } = require('next/dist/compiled/node-html-parser')
const PAGE = 'app/partners/page.tsx'
const PACK = 'lib/partnerPack.ts'
const mocks = {
  'components/ConsentManager.tsx': { PrivacyChoicesLink: () => null },
  'components/CostCalculatorLink.tsx': { __esModule: true, default: () => null },
}
const read = (rel) => source(rel).replace(/\r\n/g, '\n')
const once = (rel, from, to) => {
  const src = read(rel)
  assert.equal(src.split(from).length, 2, 'alvo único: ' + from.slice(0, 80))
  return { [rel]: src.replace(from, () => to) }
}

function draw(replacements = {}) {
  const load = offlineModules({ mocks, replacements })
  const mod = load(PAGE)
  const dom = parse(renderToStaticMarkup(React.createElement(mod.default)))
  const ld = JSON.parse(dom.querySelector('script[type="application/ld+json"]').textContent)
  dom.querySelectorAll('style, script').forEach((n) => n.remove())
  return {
    pack: load(PACK),
    trial: load('lib/credits/vitrine2701.ts').TRIAL_CREDITS_SHOWN, // KINEO-CREDITO-POR-SEGUNDO-2612 — o do filme grátis de quem chega no dia em que o teste roda
    pct: load('lib/affiliateCommission.ts').AFFILIATE_COMMISSION_PCT,
    visible: dom.textContent.replace(/\s+/g, ' '),
    ld: ld.mainEntity.map((q) => q.name + ' ' + q.acceptedAnswer.text).join('\n'),
    meta: [mod.metadata.description, mod.metadata.openGraph.description].join('\n'),
    faq: Object.fromEntries(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])),
    chips: dom.querySelectorAll('.partners-chips li').map((li) => li.textContent.trim()),
    steps: dom.querySelectorAll('#how-it-works .partners-card').map((c) => c.textContent.replace(/\s+/g, ' ').trim()),
  }
}

const PROMISE = /courtesy|partner pack|demo pack|more credits|email us after you join|creator-level|paid-plan engine access|(Seedance 2\.5|Studio Ads)[^.]{0,40}\bopen\b/i
const ASK = 'Do partners get free credits?'

function checkOff(replacements) {
  const p = draw(replacements)
  assert.equal(p.pack.PARTNER_PACK_LIVE, false, 'interruptor: o pacote está desligado por decisão do dono')
  for (const [where, text] of [['texto visível', p.visible], ['JSON-LD', p.ld], ['descrições de busca', p.meta]]) {
    assert.ok(!PROMISE.test(text), `${where}: promete o pacote desligado ("${text.match(PROMISE)?.[0]}")`)
    const others = [...text.matchAll(/\b(\d+) credits\b/g)].map((m) => Number(m[1])).filter((n) => n !== p.trial)
    assert.deepEqual(others, [], `${where}: crédito que não é o do filme grátis`)
  }
  assert.equal(p.faq[ASK], `No. The program pays commission, not credits. You create with your own Kineo account, like any other customer, and you earn ${p.pct} of each eligible payment from the people you refer. If you are on a paid plan, joining does not change it.`, 'FAQ: resposta direta sobre crédito')
  assert.ok(p.visible.includes(p.faq[ASK]), 'FAQ: a resposta aparece na tela, não só no JSON-LD')
  assert.ok(p.chips.includes(`${p.pct} recurring commission`), 'etiquetas do topo: a comissão entra no lugar da cortesia')
  assert.equal(p.steps.length, 3, 'passos: seguem três')
  assert.ok(p.steps[1].startsWith('2Share your link or say your coupon'), 'passo 2: link e cupom')
  assert.ok(!/undefined|NaN|\[object|\s,|\.\./.test(p.meta + p.steps.join(' ')), 'texto sem buraco depois do corte')
}

function checkOn(extra = {}) {
  const on = read(PACK).replace('export const PARTNER_PACK_LIVE = false', 'export const PARTNER_PACK_LIVE = true')
  const p = draw({ [PACK]: on, ...extra })
  const { PARTNER_PACK_STAGE1_CREDITS: one, PARTNER_PACK_STAGE2_CREDITS: two, PARTNER_PACK_DAYS: days } = p.pack
  assert.equal(p.pack.PARTNER_PACK_LIVE, true, 'interruptor ligado só na memória do teste')
  assert.ok(p.faq[ASK].startsWith('Yes.') && p.faq[ASK].includes(`${one} credits`) && p.faq[ASK].includes(`${days} days`) && p.faq[ASK].includes(`${two} more`), 'ligado: FAQ com os números da fonte')
  assert.ok(p.chips.includes('Courtesy Creator account'), 'ligado: etiqueta da cortesia volta')
  assert.ok(p.steps[1].includes(`${one} credits`) && p.steps[2].includes(`${two} more credits`), 'ligado: passos 2 e 3 com os números da fonte')
  assert.ok(/courtesy Creator account/i.test(p.meta), 'ligado: descrições de busca com a cortesia')
  assert.ok(p.faq['Can I test Kineo first?'].includes('demo pack'), 'ligado: pacote de demonstração na resposta do teste')
  assert.ok(!/email us after you join/i.test(p.visible + p.ld), 'ligado: entrega na hora, nunca por e-mail')
}

checkOff()
console.log('PASS desligado: nenhum crédito prometido a parceiro (texto, JSON-LD e descrições de busca)')
checkOn()
console.log('PASS ligado (só na memória): os números voltam de lib/partnerPack.ts')

const mutants = [
  ['descrição da busca', "No follower minimum,${PARTNER_PACK_LIVE ? ", 'No follower minimum,${true ? '],
  ['descrição da rede', "No follower minimum. ${PARTNER_PACK_LIVE ? ", 'No follower minimum. ${true ? '],
  ['FAQ do crédito', "{ q: 'Do partners get free credits?', a: PARTNER_PACK_LIVE ? ", "{ q: 'Do partners get free credits?', a: true ? "],
  ['FAQ do teste grátis', 'need a paid plan.${PARTNER_PACK_LIVE ? ', 'need a paid plan.${true ? '],
  ['passo 2', '    PARTNER_PACK_LIVE\n      ? {', '    true\n      ? {'],
  ['passo 3', 'with your link or coupon.${PARTNER_PACK_LIVE ? ', 'with your link or coupon.${true ? '],
  ['texto do topo', "You get {PARTNER_PACK_LIVE ? ", 'You get {true ? '],
  ['etiqueta do topo', "<li>{PARTNER_PACK_LIVE ? ", '<li>{true ? '],
]
for (const [name, from, to] of mutants) {
  assert.throws(() => checkOff(once(PAGE, from, to)), (e) => e.code === 'ERR_ASSERTION', 'mutante deveria cair: ' + name)
  console.log('PASS mutante morto: ' + name + ' ignora o interruptor')
}
assert.throws(() => checkOff({ [PACK]: read(PACK).replace('export const PARTNER_PACK_LIVE = false', 'export const PARTNER_PACK_LIVE = true') }), /interruptor/, 'ligar o pacote sem decisão do dono deveria cair')
console.log('PASS mutante morto: pacote ligado na fonte sem decisão do dono')
assert.throws(() => checkOn(once(PAGE, "a: PARTNER_PACK_LIVE ? `Yes. If your account has no paid plan, your partner pack gives you ${PARTNER_PACK_STAGE1_CREDITS} credits", 'a: PARTNER_PACK_LIVE ? `Yes. If your account has no paid plan, your partner pack gives you 99 credits')), /números da fonte/, 'número digitado deveria cair')
console.log('PASS mutante morto: número do pacote digitado na página')
console.log('PASS test-partners-sem-credito-2212')
