// Local, no network: real href builders plus Studio URL reader/Generate bodies.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { loadLocal, roundTrip, studioActions, beforePublicControls } from './diagnose-studio-continuation.mjs'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const root = path.resolve(import.meta.dirname, '..')
const { buildStudioSeriesReviewHref, isStudioSeriesReview, carryStudioSeriesReview } = loadLocal('lib/navigation/studioSeriesReview.ts')
const { buildSeriesContinuationHref } = loadLocal('lib/seriesContinuation.ts')
let checks = 0
function check(name, fn) { fn(); checks++; console.log('OK ' + name) }
const parse = (href) => new URL(href, 'https://example.invalid')
// 11/12 closed fast/H3 and 90 seconds for new films. Preserve the old
// adapter proof on the exact previous Studio and repeat it on the real UI.
const previous = beforePublicControls()
for (const source of ['studio_milestone', 'studio_video_tile']) {
  for (const topic of ['A submarine beneath the ice.', '¿Quién dejó la señal? Un misterio en Japón.', 'A ship & a signal = an unanswered question.']) {
    check(source + ' preserves canonical topic through review and Generate', () => {
      const legacy = parse(buildSeriesContinuationHref(topic, source))
      const url = parse(buildStudioSeriesReviewHref(topic, source))
      assert.equal(url.pathname, '/studio')
      assert.equal(url.searchParams.get('prompt'), legacy.searchParams.get('prompt'))
      for (const flag of ['autoanalyze', 'studio', 'create_intent', 'renderId', 'generationId']) assert.equal(url.searchParams.get(flag), null)
      assert.equal(url.searchParams.get('engine'), 'fast', 'canonical fallback remains compatible with legacy callers')
      for (const historical of [true, false]) {
        const { arrived, output, reviewFocus } = roundTrip(url.pathname + url.search, {
          scriptMode: 'verbatim', duration: 90, engine: historical ? 'h3' : 'seedance', preset: 'dolly', aspect: '1:1'
        }, {}, historical ? previous : undefined)
        assert.equal(reviewFocus, 1)
        assert.equal(arrived.scriptMode, 'ai')
        assert.equal(arrived.duration, 35)
        assert.equal(arrived.engine, historical ? 'fast' : 'seedance')
        assert.equal(output.get('engine'), arrived.engine)
        assert.equal(arrived.preset, null)
        assert.equal(arrived.aspect, '9:16')
        assert.equal(output.get('prompt'), legacy.searchParams.get('prompt'))
        assert.equal(output.get('series'), '1')
        assert.equal(output.get('continuation_source'), source)
        assert.equal(output.get('duration'), '35')
        assert.equal(output.get('script_mode'), 'ai')
        assert.equal(output.has('look'), false)
        assert.equal(output.get('intent_campaign'), 'studio_series_review_v1')
      }
    })
  }
}
check('manual edits after arrival win', () => {
  const href = buildStudioSeriesReviewHref('A submarine beneath the ice.', 'studio_video_tile')
  const script = 'HOOK\n¿Quién llamó?\nPAYOFF\nEra el capitán.'
  for (const [engine, duration, actions] of [['h3', 90, previous], ['hollywood', 60, undefined], ['seedance', 45, undefined]]) {
    const { output } = roundTrip(href, {}, { prompt: script, scriptMode: 'verbatim', duration, engine, aspect: '1:1' }, actions)
    assert.equal(output.get('prompt'), script)
    assert.equal(output.get('script_mode'), 'verbatim')
    assert.equal(output.get('duration'), String(duration))
    assert.equal(output.get('engine'), engine)
    assert.equal(output.get('aspect'), '1:1')
    assert.equal(output.get('series'), '1')
    assert.equal(output.get('continuation_source'), 'studio_video_tile')
  }
})
check('current Studio rejects stale choices and preserves an allowed origin', () => {
  const topic = 'A submarine beneath the ice.'
  const href = buildStudioSeriesReviewHref(topic, 'studio_milestone')
  for (const stale of [{ engine: 'h3' }, { engine: 'fast' }, { duration: 90 }]) {
    assert.equal(roundTrip(href, {}, stale, undefined, true).output, null)
  }
  const seeded = buildStudioSeriesReviewHref(topic, 'studio_milestone', { quality: 'cinematic_ai' })
  const allowed = roundTrip(seeded, { engine: 'hollywood' })
  assert.equal(allowed.arrived.engine, 'seedance')
  assert.equal(allowed.output.get('engine'), 'seedance')
  assert.equal(allowed.output.get('duration'), '35')
  const old = parse(href)
  old.searchParams.set('engine', 'h3')
  old.searchParams.set('duration', '90')
  const capped = roundTrip(old.pathname + old.search)
  assert.equal(capped.arrived.engine, 'seedance')
  assert.equal(capped.output.get('duration'), '60')
})
check('mutants fail by behavior, not a missing dependency', () => {
  const studio = fs.readFileSync(path.join(root, 'app/(dashboard)/studio/StudioClient.tsx'), 'utf8')
  const href = buildStudioSeriesReviewHref('A submarine beneath the ice.', 'studio_video_tile')
  const mutate = (from, to) => {
    assert.equal(studio.split(from).length, 2, 'unique mutation anchor: ' + from)
    return studioActions(studio.replace(from, to))
  }
  const lost = roundTrip(href, {}, {}, mutate('carryStudioSeriesReview(new URLSearchParams(searchSignature), q)', 'void 0'))
  assert.equal(lost.output.has('series'), false)
  assert.equal(lost.output.has('continuation_source'), false)
  const anchor = 'duration > MAX_NEW_FILM_SECONDS || !isPublicFilmEngine(engine)'
  for (const [replacement, edit] of [['!isPublicFilmEngine(engine)', { duration: 90 }], ['duration > MAX_NEW_FILM_SECONDS', { engine: 'h3' }]]) {
    const actions = mutate(anchor, replacement)
    assert.throws(() => roundTrip(href, {}, edit, actions, true), /blocked request granted spend consent/)
  }
})
for (const topic of [null, undefined, '', '   ']) {
  check('empty topic falls back without phantom series: ' + String(topic), () => assert.equal(buildStudioSeriesReviewHref(topic, 'studio_milestone'), '/studio'))
}
for (const params of [new URLSearchParams(), new URLSearchParams('series=1&continuation_source=done_screen&prompt=Ready'), new URLSearchParams('studio_continuation=topic-v1&series=1&continuation_source=evil&prompt=Ready')]) {
  check('unrelated/authored/invalid links are not this adapter', () => {
    assert.equal(isStudioSeriesReview(params), false)
    const target = new URLSearchParams('prompt=untouched&duration=90&script_mode=verbatim')
    carryStudioSeriesReview(params, target)
    assert.equal(target.toString(), 'prompt=untouched&duration=90&script_mode=verbatim')
  })
}
check('both real JSX href callers execute the adapter', () => {
  const source = ts.createSourceFile('StudioClient.tsx', fs.readFileSync(path.join(root, 'app/(dashboard)/studio/StudioClient.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const calls = []
  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === 'href' && node.initializer && ts.isJsxExpression(node.initializer)) {
      const call = node.initializer.expression
      if (call && ts.isCallExpression(call) && call.expression.getText(source) === 'buildStudioSeriesReviewHref') calls.push(call)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  assert.equal(calls.length, 2)
  for (const call of calls) {
    const expression = ts.transpileModule('const href = ' + call.getText(source), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText
    const video = { title: 'A submarine beneath the ice.' }
    const href = new Function('buildStudioSeriesReviewHref', 'myVids', 'v', expression + '\nreturn href;')(buildStudioSeriesReviewHref, [video], video)
    assert.equal(parse(href).pathname, '/studio')
    assert.equal(parse(href).searchParams.get('duration'), '35')
  }
})
check('35s preservation matches real compositor default option', () => {
  const text = fs.readFileSync(path.join(root, 'app/(dashboard)/generate/GenerateClient.tsx'), 'utf8')
  const source = ts.createSourceFile('GenerateClient.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let first
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'DURATION_OPTIONS') first = node.initializer.elements[0].properties.find((p) => p.name.getText(source) === 'value').initializer.text
    ts.forEachChild(node, visit)
  }
  visit(source)
  assert.equal(parse(buildStudioSeriesReviewHref('A submarine beneath the ice.', 'studio_milestone')).searchParams.get('duration'), first)
})
console.log(checks + ' acceptance checks passed; browser, preview approval and deployment still pending.')
