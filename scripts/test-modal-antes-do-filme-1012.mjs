import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const policy = read('lib/growth/firstFilmReadyGate1012.ts')
const viewed = '00000000-0000-4000-8000-000000000071'
const idle = { state: 'none' }

function check(source) {
  const exports = {}
  runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports })
  const { shouldHoldTrialModal, firstFilmRenderHoldsCreditsWall, firstFilmReadyKey } = exports
  const history = completedCount => ({ completedCount, historyReliable: true })
  assert.equal(shouldHoldTrialModal(history(0), viewed, idle), true, 'zero completed films keeps the modal closed')
  assert.equal(shouldHoldTrialModal(history(1), null, idle), true, 'completion without the ready view keeps the modal closed')
  assert.equal(shouldHoldTrialModal(history(2), null, idle), true, 'two deliveries without any view keep the modal closed')
  assert.equal(shouldHoldTrialModal(history(2), viewed, idle), false, 'local film receipt releases the modal')
  assert.equal(shouldHoldTrialModal({ ...history(2), readyFilmId: viewed }, null, idle), false, 'server receipt releases the modal on a new device')
  assert.equal(shouldHoldTrialModal(history(2), '1', idle), true, 'legacy marker contains no film identity')
  assert.equal(shouldHoldTrialModal(null, viewed, idle), true, 'failed history does not release the hold')
  assert.equal(shouldHoldTrialModal(history(2), viewed, { state: 'rendering' }), true, 'verified playback does not interrupt an active render')
  assert.equal(shouldHoldTrialModal(history(2), viewed, { ...idle, degraded: true }), true, 'failed active read does not release the hold')
  for (const phase of ['generating', 'fal_polling', 'avatar_polling', 'clips_ready', 'composing']) {
    assert.equal(firstFilmRenderHoldsCreditsWall(phase), true, `no price wall during ${phase}`)
  }
  assert.equal(firstFilmRenderHoldsCreditsWall('failed', 0), false, 'an ended render releases the immediate wall guard')
  assert.notEqual(firstFilmReadyKey('00000000-01'), firstFilmReadyKey('00000000-02'), 'scope by full account identity')
}

check(policy)
for (const [target, change, reason] of [
  ['(history.completedCount ?? 0) < 1', '(history.completedCount ?? 0) < 0', /zero completed films/],
  ['return !readyFilmId(readyViewedFilm) && !readyFilmId(history.readyFilmId)', 'return false', /completion without the ready view/],
  ["phase === 'composing'", 'false', /no price wall during composing/],
]) {
  const mutant = policy.replace(target, change)
  assert.notEqual(mutant, policy)
  assert.throws(() => check(mutant), reason)
}

const modal = read('components/TrialDowngradeModal.tsx')
assert.match(modal, /const path = usePathname\(\)\s*if \(!path \|\| \['\/studio\/create', '\/studio\/create\/', '\/generate', '\/generate\/'\]\.includes\(path\)\) return null\s*return <EligibleTrialDowngradeModal/)
const editor = read('app/(dashboard)/generate/GenerateClient.tsx')
const layout = read('app/(dashboard)/layout.tsx')
assert.match(modal, /history\?\.owner !== actor \|\| shouldHoldTrialModal\(history, readyViewed, render\)[\s\S]*setOpen\(true\)/)
assert.match(modal, /detail\?\.actor === actor && film\) setReadyViewed\(film\)/)
assert.match(layout, /<TrialDowngradeModal key=\{user.id\}[^>]*actor=\{user.id\}/)
assert.match(editor, /trackEvent\('video_ready_viewed',[\s\S]*?rememberReadyView\(initialUserId, publicVideoId\)/)
const wall = editor.slice(editor.indexOf('function openOutOfCreditsModal('), editor.indexOf('function handleAnalyzeGuarded('))
const hold = wall.indexOf('if (firstFilmRenderHoldsCreditsWall(phase)) return')
assert(hold >= 0 && hold < wall.indexOf('window.location.assign(') && hold < wall.indexOf('setShowUpgradeModal(true)'), 'a proteção atua antes de navegar ou mostrar o aviso')
assert.doesNotMatch(editor, /<UpgradeModal|<UrgencyModal/)
assert.match(editor, /resumedRenderRef.current \|\| firstFilmRenderHoldsCreditsWall\(phase\) \|\| legacyDurationNeedsReview\) return/)
console.log('PASS · fim de teste após a entrega vista · 3/3 mutantes')
