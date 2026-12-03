import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { moduleAt } from './gpt-5h-test-support.mjs'

const prior = 'd52e9246ff3bc4431581d224ea1a8fd87de60ce1'
const flag = 'lib/cinematic/filme15sSemH30212.ts'
const go = 'app/go/[token]/page.tsx'
const llms = 'app/llms.txt/route.ts'
const intro = 'lib/seo/trafego2310.ts'
const citations = 'lib/growth/citationAnswers.ts'
const story = 'lib/growth/storyVideoPage.ts'
const capacity = 'lib/growth/postVideoCapacity.ts'
const previous = Object.fromEntries([go, llms, intro, citations, story].map(file => [
  file, execFileSync('git', ['show', prior + ':' + file], { encoding: 'utf8' }),
]))
const facts = await moduleAt('lib/kineoFacts.ts')
const handoff = await moduleAt('lib/gptHandoff.ts')
const token = 'a'.repeat(32)
const script = 'A new world waits beyond the moving lights.'
const link = '/api/gpt/handoff/go?token=' + token
const chain = 'Gemini Omni Flash 1.2 first, with Kling 4.0 as backup and MiniMax H3 Turbo as the last fallback'
const modePattern = /(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/
const pathKeys = ['script', 'invideo', 'budget', 'horror']

async function read(mode, overrides = {}) {
  const release = source(flag)
  assert.match(release, modePattern)
  let row = { token, channel: 'chatgpt_plugin', script, language: 'en', words: 8, duration_sec: 15, aspect: '9:16', engine_hint: 'seedance' }
  const get = () => null
  const phase = overrides[go] ?? source(go)
  assert.ok(phase.includes("from 'next/headers'"))
  const build = offlineModules({
    globals: { Response, fetch: () => { throw Error('No external network') } },
    replacements: {
      ...overrides,
      [go]: phase.replace("from 'next/headers'", "from '@/lib/serverEvents'"),
      [flag]: release.replace(modePattern, (_, prefix) => prefix + "'" + mode + "'"),
    },
    mocks: {
      'lib/kineoFacts.ts': facts,
      'lib/gptHandoff.ts': handoff,
      'lib/gptHandoffStore.ts': {
        findHandoff: async () => ({ status: 'found', row }),
        isLikelyBot: () => false,
        markHandoffViewed: async () => {},
      },
      'lib/serverEvents.ts': { headers: () => ({ get }), cookies: () => ({ get }), writeServerEvent: async () => {} },
      'lib/supabase/server.ts': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
      'components/PostFilmCreatorOffer.tsx': { __esModule: true, default: () => null },
    },
  })
  assert.equal(build(flag).FILME_15S_SEM_H3_0212, mode)
  const renderGo = async (input) => {
    row = { ...row, ...input }
    return renderToStaticMarkup(await build(go).default({ params: { token } }))
  }
  const vertical = await renderGo({})
  const landscape = await renderGo({ aspect: '16:9' })
  const long = await renderGo({ duration_sec: 60, aspect: '9:16' })
  const other = await renderGo({ duration_sec: 15, engine_hint: 'kling' })
  const monthly = seconds => build(capacity).getPostVideoCapacity({ tier: 'starter', quality: 'cinematic_ai', seconds })
  const answers = build(citations).CITATION_ANSWERS
  const llmsText = await build(llms).GET().text()
  const from = llmsText.indexOf('## Make a Film')
  const until = llmsText.indexOf('## Does Kineo make videos and ads')
  assert.ok(from >= 0 && until > from)
  return {
    vertical, landscape, long, other, monthly15: { ...monthly(15) }, monthly60: { ...monthly(60) },
    description: build(story).STORY_VIDEO_COPY.description,
    workflows: pathKeys.map(id => [...answers[id].workflow]),
    intro: llmsText.slice(from, until),
  }
}
function check(out) {
  assert.ok(out.intro.includes(chain) && out.intro.includes('35 credits'))
  assert.doesNotMatch(out.intro, /reference film uses.*credits at 15 seconds/)
  for (const steps of out.workflows) assert.ok(steps.some(step => step.includes(chain) && step.includes('35 credits')))
  assert.equal(out.monthly15.status, 'ready')
  assert.equal(out.monthly15.engineName, 'Standard')
  assert.equal(out.monthly60.engineName, 'MiniMax H3 Turbo')
  assert.match(out.description, /A 60-second film uses MiniMax H3 Turbo for 35 credits/)
  assert.ok(out.vertical.includes(chain) && out.vertical.includes('Paid Standard without a star photo'))
  assert.doesNotMatch(out.vertical, /MiniMax H3 Turbo engine/)
  assert.match(out.landscape, /MiniMax H3 Turbo engine/)
  assert.match(out.long, /MiniMax H3 Turbo engine/)
  assert.doesNotMatch(out.other, /Standard film|Gemini Omni Flash/)
  for (const html of [out.vertical, out.landscape, out.long, out.other]) {
    assert.ok(html.includes(script) && html.includes(link))
  }
}

for (const mode of ['off', 'internal']) assert.deepEqual(await read(mode), await read(mode, previous))
check(await read('public'))
for (const file of [go, llms, intro, citations, story]) {
  const mutated = await read('public', { [file]: previous[file] })
  assert.throws(() => check(mutated), assert.AssertionError, file)
}
for (const [file, old, replacement] of [
  [go, "engine === 'seedance' ? standardFilm15Offer(row.duration_sec, frame.aspect) : null", 'standardFilm15Offer(row.duration_sec, frame.aspect)'],
  [capacity, "? 'Standard'", '? nomePublicoDoMotor(engine)'],
]) {
  const text = source(file)
  const mutant = text.replace(old, replacement)
  assert.notEqual(mutant, text, file)
  const result = await read('public', { [file]: mutant })
  assert.throws(() => check(result), assert.AssertionError, file)
}
console.log('M2 e M4: os motores do handoff e da capacidade mensal permanecem separados.')
console.log('Resíduos editoriais: OFF/internal idênticos, handoff 15/60 e 9:16/16:9, texto da narração/link intactos; cinco mutantes mortos.')
