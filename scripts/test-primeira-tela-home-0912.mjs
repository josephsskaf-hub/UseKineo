// Guardião offline PRIMEIRA-TELA-HOME-0912 (KINEO-PRIMEIRA-TELA-HOME-0912):
// Prova via SSR real (`renderToStaticMarkup`) + 5 mutantes:
//   R1: A 1ª tela da home (`SalviaOpening` via `HomeIdeaBox openingOwner={null}`) entrega:
//       - filme da casa rodando ao fundo (`navio-tempestade-ff52f3d4.mp4`) com selo real (`House film`),
//       - título claro e promessa em uma linha (`data-home-opening-promise`),
//       - caixa de ideia acima da dobra (`data-home-idea-box`, `#edition-idea`, botão `Make my film`),
//       - linha do filme grátis + sem cartão (`SHOWCASE_FREE_FILM_LINE`) VISÍVEL fora de `<details>` (sem precisar abrir Ready ideas).
//   R2: Para conta logada (`signedIn={true}`), a linha do filme grátis não aparece.
//   R3: Zero preço literal, zero menção ao MiniMax H3, zero leitura de país/referrer/geo.
//   R4: Fluxo "escrever antes do login" (`stageHomeFilmIdea`, `showcaseEditorHref('film', signedIn)`, `HOME_IDEA_EVENT`) preservado.
//   R5: 5 mutantes mortos. Zero rede, zero banco, zero gasto.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const SALVIA = 'components/siteNovo/SalviaOpening.tsx'
const BOX = 'components/home/HomeIdeaBox.tsx'
const STYLE = 'components/siteNovo/homeStyle.ts'

const mocks = {
  'components/InterfaceLanguage.tsx': {
    useInterfaceLanguage: () => "en",
    UiLabel: ({ children }) => React.createElement(React.Fragment, null, children),
  },
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {} },
  'lib/siteNovoContext.tsx': { useSiteNovoActive: () => true },
}

function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

function verify(replacements = {}) {
  const salviaSrc = replacements[SALVIA] ?? source(SALVIA)
  const boxSrc = replacements[BOX] ?? source(BOX)
  const styleSrc = replacements[STYLE] ?? source(STYLE)

  const loader = offlineModules({ mocks, replacements })
  const HomeIdeaBox = loader(BOX).default
  const { SHOWCASE_FREE_FILM_LINE } = loader('lib/home/twoDoorsShowcase.ts')
  assert.ok(SHOWCASE_FREE_FILM_LINE && SHOWCASE_FREE_FILM_LINE.includes('No credit card'), 'R1 SHOWCASE_FREE_FILM_LINE ativa')

  const visitorHtml = renderToStaticMarkup(React.createElement(HomeIdeaBox, { signedIn: false, openingOwner: null }))
  const signedInHtml = renderToStaticMarkup(React.createElement(HomeIdeaBox, { signedIn: true, openingOwner: 'user-demo-1' }))

  // R1: Vídeo da casa ao fundo, título + promessa de 1 linha, caixa de ideia e nota grátis FORA de <details>
  assert.ok(visitorHtml.includes('/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4'), 'R1 filme da casa ao fundo presente')
  assert.ok(!visitorHtml.includes('House film') && !/Gemini Omni|edition-credit/.test(visitorHtml), 'R1 sem selo do motor na 1a tela (dono 09/12 21:02)')
  assert.ok(visitorHtml.includes('Turn an idea into') && visitorHtml.includes('a finished AI film.'), 'R1 título claro presente')
  assert.ok(visitorHtml.includes('data-home-opening-promise='), 'R1 promessa em 1 linha presente')
  assert.ok(visitorHtml.includes('narrated 9:16 AI film'), 'R1 promessa explica filme narrado 9:16')
  assert.ok(visitorHtml.includes('data-home-idea-box=') && visitorHtml.includes('id="edition-idea"'), 'R1 caixa de ideia presente')
  assert.ok(visitorHtml.includes('Make my film'), 'R1 botão de ação Make my film presente')

  const ideasIndex = visitorHtml.indexOf('class="edition-extra"')
  assert.ok(ideasIndex > 0 && (visitorHtml.match(/data-home-idea-chip=/g) ?? []).length === 3, 'R1 três ideias prontas presentes')
  const beforeIdeas = visitorHtml.slice(0, ideasIndex)
  const insideIdeas = visitorHtml.slice(ideasIndex)
  assert.doesNotMatch(insideIdeas, /<details/, 'R1 ideias prontas visíveis')
  assert.ok(beforeIdeas.includes(SHOWCASE_FREE_FILM_LINE), 'R1 linha grátis + sem cartão visível acima das ideias')
  assert.ok(beforeIdeas.includes('data-home-idea-free='), 'R1 marcador data-home-idea-free fora das ideias')
  assert.equal(insideIdeas.includes('data-home-idea-free='), false, 'R1 linha grátis não duplicada dentro das ideias')

  // R2: Conta logada não vê a linha de 1º filme grátis
  assert.equal(signedInHtml.includes('data-home-idea-free='), false, 'R2 logado não vê linha de 1º filme grátis')
  assert.equal(signedInHtml.includes(SHOWCASE_FREE_FILM_LINE), false, 'R2 logado não vê texto de filme grátis')

  // R3: Sem preço literal, sem H3, sem cloaking
  const salviaCode = stripComments(salviaSrc)
  const boxCode = stripComments(boxSrc)
  assert.doesNotMatch(salviaCode, /\$\d|\bUSD\b|\bR\$\s*\d/, 'R3 SalviaOpening sem preço literal')
  assert.doesNotMatch(salviaCode, /MiniMax|H3\b/i, 'R3 SalviaOpening sem promessa de H3')
  assert.doesNotMatch(boxCode, /MiniMax|H3\b/i, 'R3 HomeIdeaBox sem promessa de H3')
  assert.doesNotMatch(salviaCode, /document\.referrer|navigator\.(language|userAgent)|\bcountry\b|\bgeo\b/i, 'R3 SalviaOpening sem cloaking')

  // R4: Fluxo escrever-antes-do-login e estilos da promessa/nota grátis presentes
  assert.ok(boxCode.includes("stageHomeFilmIdea(href, texto, sessionStorage, Date.now(), openingOwner, siteNovoActive)"), 'R4 fluxo stageHomeFilmIdea intacto')
  assert.ok(boxCode.includes("showcaseEditorHref('film', signedIn)"), 'R4 destino showcaseEditorHref intacto')
  assert.ok(styleSrc.includes('.edition-promise') && styleSrc.includes('.edition-free-note'), 'R4 estilos de promessa e nota grátis presentes')
}

verify()

const sub = (file, a, b) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(a).length, 2, `anchor único em ${file}: ${a}`)
  return { [file]: s.replace(a, b) }
}

const MUTANTS = [
  ['M1 remove promessa em 1 linha -> falha R1', sub(SALVIA, 'data-home-opening-promise=""', 'data-removed=""')],
  ['M2 esconde freeLine dentro de <details> -> falha R1', sub(BOX, 'freeLine={freeLine}\n    controls={<div className="edition-extra">{!cartoon && scriptControl}{!stage && readyChips}</div>}', 'controls={<details className="edition-extra"><summary><UiLabel>Ready ideas</UiLabel></summary>{!cartoon && scriptControl}{!stage && readyChips}{freeLine}</details>}')],
  ['M3 exibe linha grátis para logado -> falha R2', sub(BOX, 'const freeLine = !signedIn && SHOWCASE_FREE_FILM_LINE ?', 'const freeLine = SHOWCASE_FREE_FILM_LINE ?')],
  ['M4 vaza preço literal $9 -> falha R3', sub(SALVIA, "{cartoon ? 'Make my cartoon' : 'Make my film'}", 'Make my film ($9)')],
  ['M5 vaza promessa MiniMax H3 -> falha R3', sub(SALVIA, 'narrated 9:16 AI film', 'narrated 9:16 MiniMax H3 film')],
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

console.log(`PASS test-primeira-tela-home-0912 · R1–R4 + ${MUTANTS.length}/${MUTANTS.length} mutantes mortos`)
