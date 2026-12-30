// Guardião offline CAIXA-SHORTS-PAY-0912 (#7 da auditoria 09/12):
// Prova via SSR real (`renderToStaticMarkup`) + 5 mutantes:
//   R1: Em `/how-much-do-youtube-shorts-pay`, a caixa de ideia curta ("Make your Short from one sentence"),
//       pré-preenchida com tema de dinheiro, aparece logo depois da 1ª resposta e ANTES de "See plans & pricing".
//   R2: Liga no fluxo escrever-antes-do-login (`action="/api/citations/film-entry"`, `intent_campaign="conv3012_how-much-do-youtube-shorts-pay"`),
//       com 1 único `<form>` e texto citado pelo ChatGPT + JSON-LD preservados.
//   R3: Não altera `/how-much-do-instagram-reels-pay` (proibido mexer até 13/12).
//   R4: Zero preço literal no hero e zero promessa de MiniMax H3.
//   R5: 5 mutantes mortos. Zero rede, zero banco, zero gasto.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const PAY_PAGE = 'app/how-much-do-youtube-shorts-pay/page.tsx'
const REELS_PAGE = 'app/how-much-do-instagram-reels-pay/page.tsx'
const HERO = 'components/seo/Topo3PioresHero0712.tsx'
const FORM = 'app/youtube-shorts-from-topic/TopicGeneratorForm.tsx'

const plain = ({ children }) => React.createElement('div', null, children)
const mocks = {
  'components/Footer.tsx': { __esModule: true, default: plain },
  'components/seo/GoogleCreatorDoor.tsx': { __esModule: true, default: plain },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, ...rest }) => React.createElement('a', rest, children) },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: () => React.createElement('header', null, 'Nav'), PaginaClaraCards: plain, PaginaClaraVitrine: plain },
  'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: () => React.createElement('div', null, 'calc') },
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw new Error('SSR must not request auth') } },
}

const cryptoLine = "import { createHash } from 'node:crypto'"
const gh = source('lib/gptHandoff.ts')
const baseDeps = {
  'lib/gptHandoff.ts': gh.replace(cryptoLine, "const createHash = () => { throw new Error('Hash outside SSR') }"),
  'lib/create/publicEditorRelease.ts': 'export const PUBLIC_CREATE_EDITORS = false',
}

function verify(replacements = {}) {
  const heroSrc = replacements[HERO] ?? source(HERO)
  assert.equal(/\$\d/.test(heroSrc), false, 'R4 sem preço literal no hero')
  assert.doesNotMatch(heroSrc, /MiniMax|H3\s+Turbo/i, 'R4 sem promessa de MiniMax H3')

  const load = offlineModules({ mocks, replacements: { ...baseDeps, ...replacements } })
  const payHtml = renderToStaticMarkup(React.createElement(load(PAY_PAGE).default))

  // R1: Ordem: 1ª resposta -> caixa de ideia com uma frase pronta -> See plans & pricing
  const answerIdx = payHtml.indexOf('class="cena-lead">YouTube Shorts pay an estimated $0.03 to $0.10 per 1,000')
  const ideaSlotIdx = payHtml.indexOf('data-kineo="shorts-pay-idea-first"')
  const formIdx = payHtml.indexOf('<form ')
  const pricingIdx = payHtml.indexOf('data-kineo="hero-pricing-shortcut"')
  assert.ok(answerIdx > 0, 'R1 1ª resposta preservada')
  assert.ok(ideaSlotIdx > 0 && answerIdx > ideaSlotIdx, 'R1 1ª resposta dentro da abertura')
  assert.ok(formIdx > answerIdx && formIdx - answerIdx < 400, 'R1 caixa de ideia logo após a 1ª resposta')
  assert.ok(pricingIdx > formIdx, 'R1 "See plans & pricing" movido para baixo da caixa de ideia')
  assert.ok(payHtml.includes('Make your Short from one sentence'), 'R1 rótulo da caixa de uma frase')
  assert.ok(payHtml.includes('data-cena="home"') && /<textarea [^>]*>The small bank fee most people never notice\.<\/textarea>/.test(payHtml), 'R1 caixa com uma frase pronta')

  // R2: Fluxo escrever-antes-do-login e 1 único formulário
  assert.equal((payHtml.match(/<form\b/g) || []).length, 1, 'R2 exatamente 1 formulário na página')
  assert.ok(payHtml.includes('action="/api/citations/film-entry"'), 'R2 handoff escrever-antes-do-login preservado')
  assert.ok(payHtml.includes('name="script_mode" value="ai"'), 'R2 endpoint recebe o modo obrigatório de ideia')
  assert.ok(payHtml.includes('name="intent_campaign" value="conv3012_how-much-do-youtube-shorts-pay"'), 'R2 campanha conv3012_how-much-do-youtube-shorts-pay preservada')
  assert.ok(payHtml.includes('"@type":"FAQPage"') && payHtml.includes('"@type":"Article"'), 'R2 JSON-LD preservado')

  // R3: /how-much-do-instagram-reels-pay abre com a primeira tela dela (25/12), sem a marca da página de Shorts
  const reelsHtml = renderToStaticMarkup(React.createElement(load(REELS_PAGE).default))
  assert.equal(reelsHtml.includes('data-kineo="shorts-pay-idea-first"'), false, 'R3 Reels não recebe shorts-pay-idea-first')
  const reelsForm = reelsHtml.indexOf('<form '), reelsAnswer = reelsHtml.indexOf('Instagram publishes no fixed payout')
  assert.ok(
    reelsAnswer > 0 && reelsAnswer < reelsForm && reelsForm < reelsHtml.indexOf('data-kineo="hero-pricing-shortcut"'),
    'R3 Reels: a resposta curta, a caixa e só depois o preço',
  )
}

verify()

const sub = (file, a, b) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(a).length, 2, `anchor único em ${file}: ${a}`)
  return { [file]: s.replace(a, b) }
}

const MUTANTS = [
  ['M1 recoloca See plans acima da caixa -> falha R1', sub(HERO, "const formFirst = pageKey === 'howMuchDoYoutubeShortsPay'", 'const formFirst = false')],
  ['M2 tira a abertura com a frase pronta -> falha R1', sub('components/seo/AberturasDeBusca.tsx', '<TopicGeneratorForm {...form} desenha={caixa => <AberturaDaPagina {...tela} caixa={caixa} />} />', '<TopicGeneratorForm {...form} />')],
  ['M3 quebra action do fluxo escrever-antes-do-login -> falha R2', sub(FORM, "reviewInStudio ? '/api/citations/film-entry'", "reviewInStudio ? '/broken'")],
  ['M4 tira a resposta curta da primeira tela de Instagram Reels -> falha R3', sub(REELS_PAGE, 'resposta="Instagram publishes no fixed payout', 'resposta="Read below')],
  ['M5 apaga rótulo da caixa -> falha R1', sub(PAY_PAGE, "label: 'Make your Short from one sentence'", "label: 'Other'")],
  ['M6 tira modo obrigatório -> falha R2', sub(PAY_PAGE, '      scriptMode="ai"\n', '')],
]

for (const [label, rep] of MUTANTS) {
  let caught = false
  try {
    verify(rep)
  } catch {
    caught = true
  }
  assert.equal(caught, true, `mutante deveria falhar: ${label}`)
  console.log('PASS mutante · ' + label)
}

console.log(`PASS test-caixa-shorts-pay-0912 · R1–R4 + ${MUTANTS.length}/${MUTANTS.length} mutantes mortos`)
