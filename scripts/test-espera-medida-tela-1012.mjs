import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const source = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8')
const { renderWaitStageFootnoteForDuration } = createOfflineLoader()('lib/renderWaitCopy.ts')
const standard = "Usually ready in 5–10 minutes. Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link."
const fast = 'Typically ready in ~3 min. Keeping this tab open is fastest — if you close it, we finish the film and email you the link.'

function check(text) {
  const stage = text.match(/className="gv-card render-workspace-primary[\s\S]*?<PremiereStage[\s\S]*?footnote=\{([^}]+)\}/)?.[1]
  assert.ok(stage, 'Mounted footnote in the main render stage')
  const footnote = (mode, duration, pendingFilm = null, filmagemLenta = false, recuperandoLongo = false) =>
    runInNewContext(stage, { mode, duration, renderWaitStageFootnoteForDuration, pendingFilm, filmagemLenta, recuperandoLongo })
  assert.equal(footnote('cinematic_ai', 35, null, false, true),
    'We’re still filming your scenes. You can leave this page and find the finished film in your Library.', 'Recovery keeps filming without a time promise')
  for (const duration of [15,30,35,45,60]) {
    assert.equal(footnote('cinematic_ai', duration, {note:'wait'}), 'wait', 'No email promise before confirmation')
  }
  assert.equal(footnote('cinematic_ai', 15), renderWaitStageFootnoteForDuration(15, standard), 'Measured cinematic film')
  for (const duration of [35, 60, 90, undefined]) {
    assert.equal(footnote('cinematic_ai', duration), standard, 'Unmeasured duration keeps the existing copy')
  }
  assert.equal(footnote('cinematic_ai', 15, null, true), standard, 'Slow engine keeps the wide range')
  for (const mode of ['fast', 'creator']) assert.equal(footnote(mode, 15), fast, 'Fast and Creator keep their own copy')
  assert.equal(footnote('avatar', 15), standard, 'Unmeasured mode keeps the existing copy')
}

check(source)
for (const [target, replacement, reason] of [
  ['footnote={recuperandoLongo ?', 'footnote={false ?', /Recovery keeps filming/],
  ["mode === 'cinematic_ai' && !filmagemLenta ? duration : null,", 'duration,', /Slow engine|Unmeasured mode/],
  ["mode === 'cinematic_ai' && !filmagemLenta ? duration : null,", "mode === 'cinematic_ai' && !filmagemLenta ? 15 : null,", /Unmeasured duration/],
  ["mode === 'cinematic_ai' && !filmagemLenta ? duration : null,", "mode === 'cinematic_ai' ? duration : null,", /Slow engine/],
]) {
  const mutant = source.replace(target, replacement)
  assert.notEqual(mutant, source)
  assert.throws(() => check(mutant), reason)
}
console.log('PASS · espera de 15 s e recuperação do longo · 4/4 mutantes')
