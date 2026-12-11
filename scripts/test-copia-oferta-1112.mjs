import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const panel = 'components/VideoQualityFailurePanel.tsx'
const confirmation = 'lib/growth/checkoutSuccessFirstFilm.ts'
const wall = 'lib/growth/wallV1.ts'

function verify(replacements = {}) {
  const load = offlineModules({ replacements })
  const firstFilm = load(confirmation).checkoutSuccessFirstFilmCopy()
  assert.match(firstFilm.body, /Standard.*Kling 4\.0/)
  assert.doesNotMatch(firstFilm.body, /H3|Seedance/)
  assert(firstFilm.href.startsWith('/studio?') && !/autoanalyze|create_intent/.test(firstFilm.href))
  assert.equal(load(wall).wallV1EngineLabel('cinematic_ai', 'seedance'), 'Standard')
  for (const [locale, wording] of [['en', 'narrated film'], ['es', 'video narrado'], ['hi', 'नैरेशन वाला वीडियो']]) {
    const { default: Failure } = offlineModules({
      replacements, mocks: { 'components/InterfaceLanguage.tsx': { useInterfaceLanguage: () => locale } },
    })(panel)
    for (const canEdit of [true, false]) {
      const render = (guidance) => renderToStaticMarkup(React.createElement(Failure, {
        failure: { canEdit, noDebit: true, generationId: 'fixture-attempt' },
        exit: { guidance, wordsToAdd: 4, acceptedScenes: 0 }, onEdit() {},
      }))
      const html = render('engine_or_format')
      assert(html.includes(wording) && html.includes('fixture-attempt'))
      assert.doesNotMatch(html, /MiniMax H3|Kling 3/)
      assert.equal(html.includes('<button'), canEdit)
      assert(!render('add_words').includes(wording))
    }
  }
}
verify()
for (const [file, before, after] of [
  [panel, 'You can edit your idea for a narrated film without an on-camera presenter.', 'You can try MiniMax H3 for a narrated film.'],
  [confirmation, 'Start with Standard or choose Kling 4.0', 'Start with MiniMax H3 or choose Kling 4.0'],
  [wall, "return 'Standard'", "return 'MiniMax H3 Turbo'"],
]) {
  const original = source(file)
  assert(original.includes(before))
  assert.throws(() => verify({ [file]: original.replace(before, after) }), assert.AssertionError)
}
console.log('PASS · checkout, credit wall and the real failure panel in EN/ES/HI; three mutants detected')

