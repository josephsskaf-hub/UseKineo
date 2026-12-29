#!/usr/bin/env node
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const out = mkdtempSync(join(tmpdir(), 'kineo-text-to-video-intent-'))
const requireCompiled = createRequire(join(out, 'entry.cjs'))
const read = (path) => readFileSync(join(root, path), 'utf8')
const localTsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc')
const tsc = existsSync(localTsc)
  ? localTsc
  : join(root, '..', '..', '..', 'node_modules', 'typescript', 'bin', 'tsc')

let checks = 0
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1 }
const ok = (value, message) => { assert.ok(value, message); checks += 1 }
const includes = (source, needle, message) => ok(source.includes(needle), message)

function verifyFilmDurationControls() {
  const React = requireFromRepo('react')
  const { renderToStaticMarkup } = requireFromRepo('react-dom/server')
  const { loader } = requireFromRepo('./docs/recreate-0911/test-recreate.cjs')
  const wrapperFile = 'app/text-to-video-shorts/TextToVideoIntentForm.tsx'
  const topicPath = 'app/youtube-shorts-from-topic/TopicGeneratorForm'
  const topicFile = topicPath + '.tsx'
  const stubs = {
    react: { ...React, useState: initial => [initial, () => {}], useRef: current => ({ current }), useEffect() {} },
    '@/lib/analytics': {},
    '@/components/AccountActorContext': { useAccountActor: () => null },
  }

  function renderedTopic(props, overrides) {
    const TopicForm = loader(stubs, overrides)(topicFile).default
    const html = renderToStaticMarkup(React.createElement(TopicForm, props))
    return html.match(/name="duration" value="(\d+)"/)?.[1]
  }

  function forwardedOptIn(mode, props, overrides) {
    let seen
    const load = loader({
      ...stubs,
      react: { ...stubs.react, useState: () => [{ name: 'duration-check:mode', owner: null, value: mode }, () => {}] },
      ['@/' + topicPath]: { __esModule: true, default: input => { seen = input.deferUntimedIdeaToFilm; return null } },
    }, overrides)
    renderToStaticMarkup(React.createElement(load(wrapperFile).default, { formId: 'duration-check', ...props }))
    return seen
  }

  const idea = { scriptMode: 'ai', duration: 45, deferUntimedIdeaToFilm: true, initialTopic: 'A fox visits a lighthouse' }
  equal(renderedTopic(idea), undefined, 'idea without a time leaves the duration to Film')
  equal(renderedTopic({ ...idea, initialTopic: 'Make a 15-second Short about a fox' }), '45', 'explicit text retains the existing handoff')
  equal(renderedTopic({ ...idea, reviewInStudio: true }), '45', 'citation review retains the configured handoff')
  equal(forwardedOptIn('idea', { deferUntimedIdeaToFilm: true }), true, 'the public idea opts in')
  equal(forwardedOptIn('finished_script', { deferUntimedIdeaToFilm: true }), false, 'literal mode stays outside the opt-in')
  equal(forwardedOptIn('idea', { deferUntimedIdeaToFilm: true, topicOptions: { duration: 60 } }), false, 'custom topic options stay outside the opt-in')
  equal(forwardedOptIn('idea', {}), false, 'other callers stay outside the opt-in by default')

  const topic = read(topicFile)
  const forced = topic.replace('return hasRequestedDuration ? configuredDuration : undefined', 'return configuredDuration')
  ok(forced !== topic, 'the forced-duration mutant has a real target')
  ok(renderedTopic(idea, { [topicFile]: forced }) !== undefined, 'the idea check catches the forced-duration mutant')
  const wrapper = read(wrapperFile)
  const broadened = wrapper.replace('deferUntimedIdeaToFilm && !isFinishedScript && !topicOptions', 'deferUntimedIdeaToFilm')
  ok(broadened !== wrapper, 'the broadened opt-in mutant has a real target')
  ok(forwardedOptIn('finished_script', { deferUntimedIdeaToFilm: true }, { [wrapperFile]: broadened }) !== false &&
    forwardedOptIn('idea', { deferUntimedIdeaToFilm: true, topicOptions: { duration: 60 } }, { [wrapperFile]: broadened }) !== false,
  'the opt-in checks catch loss of both the literal and custom-option guards')
}

try {
  execFileSync(process.execPath, [
    tsc,
    join(root, 'lib', 'growth', 'textToVideoIntent.ts'),
    join(root, 'lib', 'growth', 'answerEngineCreationRouter.ts'),
    join(root, 'lib', 'creationHandoff.ts'),
    '--outDir', out,
    '--module', 'commonjs',
    '--target', 'es2022',
    '--moduleResolution', 'node',
    '--skipLibCheck',
  ], { stdio: 'pipe' })
  writeFileSync(join(out, 'package.json'), JSON.stringify({ type: 'commonjs' }))

  const intent = requireCompiled(join(out, 'growth', 'textToVideoIntent.js'))
  const answerRouter = requireCompiled(join(out, 'growth', 'answerEngineCreationRouter.js'))
  const handoff = requireCompiled(join(out, 'creationHandoff.js'))

  equal(intent.TEXT_TO_VIDEO_CAMPAIGN, 'push58_text_to_video_shorts', 'existing campaign remains stable')
  equal(intent.TEXT_TO_VIDEO_INPUT_MODES.length, 2, 'router has exactly two truthful input modes')
  equal(intent.getTextToVideoInputMode(null).id, 'idea', 'legacy visitors keep the established AI default')
  equal(intent.getTextToVideoInputMode('unknown').id, 'idea', 'unknown input modes fail closed to AI')

  const idea = intent.getTextToVideoInputMode('idea')
  equal(idea.scriptMode, 'ai', 'idea mode explicitly requests AI authoring')
  equal(idea.duration, 45, 'idea mode keeps the established 45-second default')
  const script = intent.getTextToVideoInputMode('finished_script')
  equal(script.scriptMode, 'verbatim', 'finished script explicitly requests verbatim handling')
  equal(script.duration, 35, 'finished script uses the proven 35-second target')

  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes.length, 2, 'answer engines receive the same two choices')
  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.campaign, intent.TEXT_TO_VIDEO_CAMPAIGN, 'answer-engine campaign is the real campaign')
  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes[0].scriptMode, idea.scriptMode, 'idea fact derives the UI mode')
  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes[0].durationSeconds, null, 'idea fact leaves the length to Film')
  includes(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes[0].behavior, 'Review the length in Film', 'idea fact explains where to check the length')
  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes[1].scriptMode, script.scriptMode, 'script fact derives the UI mode')
  equal(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.modes[1].durationSeconds, script.duration, 'script fact derives the UI duration')
  includes(answerRouter.ANSWER_ENGINE_CREATION_ROUTER.path, '#try-text-to-video-mode-heading', 'machine route lands on the visible decision')

  for (const mode of intent.TEXT_TO_VIDEO_INPUT_MODES) {
    const publicQuery = new URLSearchParams({
      prompt: mode.id === 'idea' ? 'Why the ocean glows at night' : 'HOOK: The ocean lit up. PAYOFF: It was alive.',
      create_intent: 'fast',
      intent_campaign: intent.TEXT_TO_VIDEO_CAMPAIGN,
      script_mode: mode.scriptMode,
      duration: String(mode.duration),
    })
    const authDestination = new URLSearchParams({ welcome: '1' })
    handoff.carryCreationHandoff(publicQuery, authDestination)
    const activation = handoff.resolveActivationCreationContract(authDestination)
    equal(activation.scriptMode, mode.scriptMode, `${mode.id}: mode survives signup`)
    equal(activation.duration, mode.duration === 45 ? 35 : mode.duration, `${mode.id}: signup preserves canonical duration and repairs the retired 45-second target`)
    equal(activation.structureFirst, mode.scriptMode === 'ai', `${mode.id}: writer policy matches the choice`)
  }

  const page = read('app/text-to-video-shorts/page.tsx')
  const router = read('app/text-to-video-shorts/TextToVideoIntentForm.tsx')
  const sharedForm = read('app/youtube-shorts-from-topic/TopicGeneratorForm.tsx')
  const facts = read('lib/kineoFacts.ts')
  const llms = read('app/llms.txt/route.ts')
  includes(page, "import TextToVideoIntentForm from './TextToVideoIntentForm'", 'production page imports the router')
  equal(page.split('<TextToVideoIntentForm').length - 1, 1, 'production page renders one router')
  includes(page, 'formId={FORM_ID} deferUntimedIdeaToFilm', 'only this public entry opts into the Film duration')
  includes(page, 'const target = mode.durationSeconds', 'the on-page comparison uses the same public target as the facts')
  ok(!page.includes('<TopicGeneratorForm'), 'production page no longer sends both input types through one implicit mode')
  includes(router, 'TEXT_TO_VIDEO_INPUT_MODES.map', 'both allow-listed choices render from one source')
  includes(router, 'aria-pressed={active}', 'mode buttons expose their selected state')
  includes(router, "useCampoDaAba<TextToVideoInputMode>(formId + ':mode', 'idea')", 'legacy AI path remains the default')
  includes(router, "examples={isFinishedScript ? [] : topicOptions?.examples ?? IDEA_EXAMPLES}", 'idea examples cannot masquerade as finished scripts')
  includes(router, 'scriptMode={selected.scriptMode}', 'selected mode reaches the real form')
  includes(router, 'duration={topicOptions ? topicOptions.duration : selected.duration}', 'selected duration reaches the real form')
  includes(router, 'analyticsVariant={topicOptions?.analyticsVariant ?? TEXT_TO_VIDEO_INTENT_VARIANT}', 'submissions are versioned without a new event name')
  includes(sharedForm, 'script_mode: scriptMode', 'existing submit telemetry records the allow-listed mode')
  includes(sharedForm, 'duration_seconds: duration', 'existing submit telemetry records the bounded duration')
  includes(sharedForm, 'variant: analyticsVariant', 'existing submit telemetry records the experiment variant')
  includes(sharedForm, 'name="script_mode" value={scriptMode}', 'script mode is carried in the signup GET')
  includes(sharedForm, 'name="duration" value={duration}', 'duration is carried in the signup GET')
  ok(!router.includes('trackEvent('), 'selection alone is not inflated into a conversion event')
  ok(!sharedForm.includes('prompt: topic'), 'telemetry never stores the topic or script')
  includes(facts, 'creationRouter: typeof ANSWER_ENGINE_CREATION_ROUTER', '/api/facts contract exposes the shared router')
  includes(facts, '...ANSWER_ENGINE_CREATION_ROUTER', '/api/facts payload derives from the executable router')
  includes(llms, 'ANSWER_ENGINE_CREATION_ROUTER.modes.map', '/llms.txt renders the executable modes instead of copying them')
  includes(llms, "mode.durationSeconds === null ? ' with the starting length selected in Film.'", '/llms.txt explains the editor-selected length')
  includes(llms, 'Choose the creation path from what the user already has', '/llms.txt labels the decision for answer engines')
  verifyFilmDurationControls()

  const preview = join(root, 'docs', 'previews', 'TEXT-TO-VIDEO-INTENT-ROUTER-2026-08-28.html')
  ok(existsSync(preview), 'required before/after preview exists')
  const previewSource = read('docs/previews/TEXT-TO-VIDEO-INTENT-ROUTER-2026-08-28.html')
  for (const label of ['BEFORE · DESKTOP', 'AFTER · DESKTOP', 'BEFORE · MOBILE', 'AFTER · MOBILE']) {
    includes(previewSource, label, `preview includes ${label}`)
  }

  console.log(`text-to-video-intent-router: ${checks}/${checks} checks passed`)
} finally {
  rmSync(out, { recursive: true, force: true })
}
