#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(root, 'package.json'))
const ts = requireFromRepo('typescript')
const source = (rel) => readFileSync(join(root, rel), 'utf8').replace(/\r\n/g, '\n') // KINEO-LEVA-REBASE-2610: normalize EOL without relaxing whole-source pins.

function loadTs(rel) {
  const output = ts.transpileModule(source(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: join(root, rel),
  }).outputText
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output)(
    (id) => { throw new Error(`unexpected import ${id}`) }, module, module.exports,
  )
  return module.exports
}

let checks = 0
const ok = (value, message) => { assert.ok(value, message); checks++ }
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); checks++ }

const goals = loadTs('lib/growth/onboardingGoals.ts')
equal(goals.HOME_WELCOME_GOAL_CAMPAIGN, 'growth_home_welcome_goal_router_20260828', 'campaign is isolated')
equal(goals.ONBOARDING_GOALS.length, 3, 'home reuses the same bounded goal set')

for (const goal of goals.ONBOARDING_GOALS) {
  const href = goals.buildHomeWelcomeGoalHref(goal)
  const parsed = new URL(href, 'https://www.usekineo.com')
  equal(parsed.pathname, '/studio', `${goal.id}: opens the visible Studio cockpit first`)
  equal(parsed.searchParams.get('engine'), 'seedance', `${goal.id}: first trial proof opens on Seedance`)
  equal(parsed.searchParams.get('prompt'), goal.topic, `${goal.id}: starter idea survives URL encoding`)
  equal(parsed.searchParams.get('onboarding_goal'), goal.id, `${goal.id}: goal remains attributable`)
  equal(parsed.searchParams.get('intent_campaign'), goals.HOME_WELCOME_GOAL_CAMPAIGN, `${goal.id}: campaign remains attributable`)
  ok(!parsed.searchParams.has('create_intent'), `${goal.id}: choosing never auto-starts a render`)
  ok(!parsed.searchParams.has('autoanalyze'), `${goal.id}: choosing never starts analysis behind the cockpit`)
  ok(!parsed.searchParams.has('welcome'), `${goal.id}: Studio does not reopen the onboarding modal`)
}

const page = source('app/page.tsx')
const landing = source('app/KineoLanding.tsx')
const component = source('components/HomeWelcomeGoalRouter.tsx')
const css = source('components/HomeWelcomeGoalRouter.module.css')
const studio = source('app/(dashboard)/studio/StudioClient.tsx')
const machine = source('app/(dashboard)/generate/GenerateClient.tsx')
const preview = source('docs/previews/HOME-WELCOME-OUTCOME-SELECTOR-V3-2026-09-01.html')
const frozen = (sha, file) => execFileSync('git', ['show', `${sha}:${file}`], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).replace(/\r\n/g, '\n')

ok(page.includes("firstSearchParam(searchParams, 'welcome') === '1'"), 'email signup handoff shows the router')
ok(page.includes("firstSearchParam(searchParams, 'signup') === '1'"), 'OAuth/modal signup handoff also shows the router')
ok(page.includes('showWelcomeGoalRouter={showWelcomeGoalRouter}'), 'server passes only a serializable boolean')
// KINEO-VITRINE-APROVADOS-2026-09-16 (fundador): primeira tela = os quatro motores validados; H3 e Omni em manutenção saem dela.
ok(frozen('2c918543', 'app/KineoLanding.tsx').includes("const order = ['cinematic_ai', 'cinematic_kling', 'cinematic_veo', 'cinematic_hollywood']"), 'fixed16/09 fixture preserves the original approved engine order')
ok(landing.includes('<HomeFeaturedFilms />') && source('components/HomeFeaturedFilms.tsx').includes('heroOnly featuredCount={4}'), 'approved24/09 film gallery is mounted before the router')
equal(source('lib/ui/homeFeaturedFilms.ts'), frozen('1c078ed01', 'lib/ui/homeFeaturedFilms.ts'), 'current four-film selection and playlists retain their approved main bytes')
// A declaração do fragmento não é a posição de montagem (home de 23/12).
const hero = landing.indexOf('<HomeFeaturedFilms />')
const endHero = landing.indexOf('</header>', hero)
const welcome = landing.indexOf('const boasVindas = <>')
const router = landing.indexOf('<HomeWelcomeGoalRouter />')
ok(hero > 0 && endHero > hero && landing.indexOf('{!homeZero && boasVindas}') > endHero &&
  welcome > 0 && router > welcome && router < landing.indexOf('</>', welcome), 'router renders after the four-video hero')
ok(landing.includes('planos={homeZero ? <><Kling4TrialNotice surface="home" />{boasVindas}{planosZero}</> : null}'), 'new home keeps the conditional handoff before plans')
ok(landing.includes('{showWelcomeGoalRouter ? <HomeWelcomeGoalRouter /> : null}'), 'React conditional is explicit')
ok(component.includes("'use client'"), 'router can measure the real human handoff')
ok(component.includes("trackEvent('viral_onboarding_viewed'"), 'view is measured with the established event')
ok(component.includes("trackEvent('viral_onboarding_primary_clicked'"), 'primary click is measured with the established event')
ok(component.includes("trackEvent('viral_onboarding_goal_selected'"), 'every explicit outcome selection is measured')
ok(component.includes('HOME_FIRST_WIN_VIEW_MARKER'), 'view event is latched once per tab')
ok(component.includes('useState<OnboardingGoalId | null>(null)'), 'the view starts neutral instead of silently selecting creator')
ok(!component.includes('selected_goal: DEFAULT_ONBOARDING_GOAL.id'), 'a view is never mislabeled as a creator choice')
ok(component.includes('ONBOARDING_GOALS.map'), 'all three bounded outcomes are selectable')
ok(component.includes('aria-pressed={active}'), 'the outcome selector exposes its current state')
ok(component.includes('selectedGoal ? ('), 'the exact brief appears only after a human choice')
ok(component.includes('buildHomeWelcomeGoalHref(selectedGoal)'), 'one contextual CTA owns the handoff after selection')
ok(component.includes('no credits are spent'), 'safety boundary is visible')
ok(component.includes('role="list"') && component.includes('role="listitem"'), 'choices expose accessible list semantics')
ok(css.includes('.goalGrid') && css.includes('.brief') && css.includes('.primaryAction'), 'selector, preview and handoff have explicit hierarchy')
ok(css.includes('@media (max-width: 700px)') && css.includes('.goalGrid'), 'mobile stacks all three outcomes')
ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'motion preference is respected')
ok(studio.includes("const p = sp.get('prompt')") && studio.includes('if (p) setPrompt(p)'), 'real Studio caller reads the carried idea')
ok(studio.includes("const e = sp.get('engine')") && studio.includes('if (isPublicFilmEngine(e) && !ENGINES.find((x) => x.key === e)?.paused) { userPickedEngineRef.current = true; setEngine(e) }'), 'real Studio caller selects the requested engine')
ok(studio.includes("const onboardingGoal = sp.get('onboarding_goal')"), 'Studio reads the bounded goal attribution')
ok(studio.includes("q.set('onboarding_goal', onboardingGoalRef.current)"), 'Studio preserves the goal into the machine handoff')
ok(machine.includes("const goal = searchParams?.get('onboarding_goal')"), 'generation machine receives goal attribution')
ok(machine.includes('sessionStorage.setItem(PUSH27_ONBOARDING_GOAL_SESSION_KEY, goal)'), 'goal survives asynchronous terminal events')
ok(preview.includes('Before · creator-first card'), 'preview contains the measured zero-click hierarchy')
ok(preview.includes('After · choose outcome, then preview'), 'preview contains the new two-step hierarchy')
ok(preview.includes('Desktop') && preview.includes('Mobile 390px'), 'preview includes both required viewports')

console.log(`home welcome goal router: ${checks}/${checks} checks passed`)
