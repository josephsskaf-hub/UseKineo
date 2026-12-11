import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const policy = read('lib/growth/firstFilmReadyGate1012.ts')

function check(source) {
  const exports = {}
  runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports })
  const { shouldHoldTrialModal, firstFilmRenderHoldsCreditsWall, firstFilmReadyKey } = exports
  const history = completedCount => ({ completedCount, historyReliable: true })
  assert.equal(shouldHoldTrialModal(history(0), false), true, 'zero completed films keeps the modal closed')
  assert.equal(shouldHoldTrialModal(history(1), false), true, 'completion without the ready view keeps the modal closed')
  assert.equal(shouldHoldTrialModal(history(1), true), false, 'the ready view releases the first-film hold')
  assert.equal(shouldHoldTrialModal(history(2), false), false, 'established accounts keep the existing modal')
  assert.equal(shouldHoldTrialModal(null, true), true, 'failed history does not release the hold')
  for (const phase of ['generating', 'fal_polling', 'avatar_polling', 'clips_ready', 'composing']) {
    assert.equal(firstFilmRenderHoldsCreditsWall(phase, 0), true, `no price wall during ${phase}`)
    assert.equal(firstFilmRenderHoldsCreditsWall(phase, 2), false, 'another film keeps the existing behavior')
  }
  assert.equal(firstFilmRenderHoldsCreditsWall('composing', null), true, 'history can still be loading during the render')
  assert.equal(firstFilmRenderHoldsCreditsWall('failed', 0), false, 'an ended render releases the immediate wall guard')
  assert.notEqual(firstFilmReadyKey('00000000-01'), firstFilmReadyKey('00000000-02'), 'scope by full account identity')
}

check(policy)
for (const [target, change, reason] of [
  ['completed <= 0', 'completed < 0', /zero completed films/],
  ['(completed === 1 && !readyViewed)', 'false', /completion without the ready view/],
  ["phase === 'composing'", 'false', /no price wall during composing/],
]) {
  const mutant = policy.replace(target, change)
  assert.notEqual(mutant, policy)
  assert.throws(() => check(mutant), reason)
}

const modal = read('components/TrialDowngradeModal.tsx')
const editor = read('app/(dashboard)/generate/GenerateClient.tsx')
const layout = read('app/(dashboard)/layout.tsx')
assert.match(modal, /shouldHoldTrialModal\(history, readyViewed\)[\s\S]*setOpen\(true\)/)
assert.match(modal, /detail === actor\) setReadyViewed\(true\)/)
assert.match(layout, /<TrialDowngradeModal key=\{user.id\}[^>]*actor=\{user.id\}/)
assert.match(editor, /trackEvent\('video_ready_viewed',[\s\S]*?rememberReadyView\(initialUserId\)/)
assert.match(editor, /showUpgradeModal && !firstFilmRenderHoldsCreditsWall\(phase, filmsDelivered\)/)
assert.match(editor, /resumedRenderRef.current \|\| firstFilmRenderHoldsCreditsWall\(phase, filmsDelivered\)\) return/)
console.log('PASS · fim de teste após a entrega vista · 3/3 mutantes')
