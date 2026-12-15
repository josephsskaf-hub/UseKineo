#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
let checks = 0
const check = (value, message) => { assert.ok(value, message); checks++ }
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); checks++ }
const deepEqual = (actual, expected, message) => {
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, message)
  checks++
}

function executeTs(file, mocks = {}) {
  const compiled = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const moduleBox = { exports: {} }
  vm.runInNewContext(compiled, {
    module: moduleBox,
    exports: moduleBox.exports,
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      throw new Error(`unmocked import ${id}`)
    },
    URL,
    URLSearchParams,
    RegExp,
  }, { filename: file })
  return moduleBox.exports
}

const handoff = executeTs('lib/creationHandoff.ts')
const authRedirect = executeTs('lib/authRedirect.ts')
const exampleRemix = executeTs('lib/growth/exampleRemix.ts')
const proof = executeTs('lib/growth/signupCreationPreview.ts', {
  '@/lib/creationHandoff': handoff,
  '@/lib/authRedirect': authRedirect,
})
const editorReturn = executeTs('lib/auth/editorReturn.ts', {'@/lib/authRedirect': authRedirect,'@/lib/create/homeFilmSignupReceipt':executeTs('lib/create/homeFilmSignupReceipt.ts')})
const creationPasswordRecovery = executeTs('lib/growth/creationPasswordRecoveryHandoff.ts', {
  '@/lib/authRedirect': authRedirect,
  '@/lib/auth/editorReturn': editorReturn,
  '@/lib/growth/signupCreationPreview': proof,
})
const creationOAuthFailure = executeTs('lib/growth/creationOAuthFailureHandoff.ts', {
  '@/lib/authRedirect': authRedirect,
  '@/lib/auth/editorReturn': editorReturn,
  '@/lib/growth/signupCreationPreview': proof,
})
const freeScriptHandoff = executeTs('lib/growth/freeScriptSignupHandoff.ts')
const preview = (values) => proof.buildSignupCreationPreview(new URLSearchParams(values))

equal(preview({}), null, 'no prompt produces no saved-work promise')
equal(preview({ prompt: '   ' }), null, 'whitespace prompt produces no saved-work promise')

const idea = preview({ prompt: 'Explain why the Moon has phases' })
equal(idea?.kind, 'idea', 'plain topic is classified as an idea')
equal(idea?.heading, 'Your idea is waiting', 'idea receives honest heading')
check(idea?.description.includes('pick up where you left off'), 'idea describes continuity')
equal(idea?.excerpt.join(''), 'Explain why the Moon has phases', 'idea excerpt preserves authored text')

const verbatim = preview({ prompt: 'A complete paragraph without markers.', script_mode: 'verbatim' })
equal(verbatim?.kind, 'script', 'explicit verbatim handoff is a script')

const generated = preview({
  prompt: [
    'HOOK: The lighthouse flashed after its keeper vanished.',
    'MICRO REWARD 1: The logbook ended mid-sentence.',
    'ESCALATION: Ships still saw the light for three nights.',
    'PAYOFF: The mechanism had no fuel left.',
  ].join('\n'),
})
equal(generated?.kind, 'script', 'marker-rich home preview is recognized without script_mode')
equal(generated?.excerpt.length, 3, 'preview shows at most three authored lines')
check(generated?.excerpt[0].startsWith('HOOK:'), 'preview keeps the hook label')
check(generated?.excerpt[2].startsWith('ESCALATION:'), 'preview keeps order while clipping line count')

const oneMarker = preview({ prompt: 'HOOK: A raw topic with only one accidental label' })
equal(oneMarker?.kind, 'idea', 'one marker alone does not overclaim a full script')

const long = preview({ prompt: 'x'.repeat(1000) })
check(long?.excerpt.length === 1, 'single long prompt remains one preview line')
check((long?.excerpt[0].length ?? 0) <= 120, 'each preview line is bounded')
check(long?.excerpt[0].endsWith('…'), 'clipped preview declares truncation')

const many = preview({ prompt: Array.from({ length: 8 }, (_, i) => `Line ${i + 1}: ${'word '.repeat(24)}`).join('\n') })
check((many?.excerpt.join('').length ?? 0) <= 280, 'total preview text is bounded')
check((many?.excerpt.length ?? 0) <= 3, 'total preview line count is bounded')

const hostile = '<img src=x onerror=alert(1)>'
equal(preview({ prompt: hostile })?.excerpt[0], hostile, 'helper returns plain text without interpreting markup')
check(!read('lib/growth/signupCreationPreview.ts').includes('dangerouslySetInnerHTML'), 'render contract never requests raw HTML')
check(!read('lib/growth/signupCreationPreview.ts').toLowerCase().includes('supabase'), 'preview helper has no Supabase dependency')
check(!read('lib/growth/signupCreationPreview.ts').includes('/api/'), 'preview helper has no API dependency')

const remixRedirect = exampleRemix.exampleRemixHref({
  slug: 'north-sentinel-island',
  referencePrompt: 'Create a fast-paced faceless Short about North Sentinel Island, with a strong curiosity hook.',
  topic: 'ice caves & volcanoes',
})
const remixPreview = proof.buildExampleRemixSignupPreview(remixRedirect)
equal(remixPreview?.kind, 'idea', 'example remix remains an editable AI idea')
check(remixPreview?.excerpt.join(' ').includes('ice caves & volcanoes'), 'nested auth redirect visibly confirms the visitor topic')
const encodedSignup = new URL(`/signup?${new URLSearchParams({ redirect: remixRedirect })}`, 'https://www.usekineo.com')
check(proof.buildExampleRemixSignupPreview(encodedSignup.searchParams.get('redirect'))?.excerpt.join(' ').includes('ice caves & volcanoes'), 'real nested signup encoding preserves punctuation')
const unicodeRedirect = exampleRemix.exampleRemixHref({
  slug: 'north-sentinel-island',
  referencePrompt: 'Create a fast-paced faceless Short about North Sentinel Island, with a strong curiosity hook.',
  topic: 'vulcões "Azuis" #7 at 50%',
})
const unicodeSignup = new URL(`/signup?${new URLSearchParams({ redirect: unicodeRedirect })}`, 'https://www.usekineo.com')
check(proof.buildExampleRemixSignupPreview(unicodeSignup.searchParams.get('redirect'))?.excerpt.join(' ').includes('vulcões "Azuis" #7 at 50%'), 'double encoding preserves Unicode, quotes, hash and percent')
equal(proof.buildExampleRemixSignupPreview('/studio/create?prompt=private'), null, 'generic creation redirect cannot claim example-remix proof')
equal(proof.buildExampleRemixSignupPreview('//evil.example/studio/create?prompt=x'), null, 'external redirect cannot become a saved-work preview')
equal(proof.buildExampleRemixSignupPreview('/\\evil.example/studio/create?prompt=x'), null, 'backslash redirect cannot become a saved-work preview')
for (const [label, changed] of [
  ['path', remixRedirect.replace('/studio/create?', '/studio/create-evil?')],
  ['intent', remixRedirect.replace('create_intent=example_remix', 'create_intent=fast')],
]) {
  equal(proof.buildExampleRemixSignupPreview(changed), null, `${label} mismatch fails closed`)
}
check(
  JSON.stringify(proof.buildExampleRemixSignupPreview('/studio/create?prompt=ice+caves&create_intent=example_remix')) ===
    JSON.stringify(preview({ prompt: 'ice caves' })),
  'analytics parameters are not an authority for whether saved work is visible',
)
const blankRemix = new URL(remixRedirect, 'https://kineo.local')
blankRemix.searchParams.set('prompt', '   ')
equal(proof.buildExampleRemixSignupPreview(`${blankRemix.pathname}${blankRemix.search}`), null, 'blank nested prompt cannot claim saved work')
equal(handoff.readCreationHandoff(new URL(remixRedirect, 'https://kineo.local').searchParams).createIntent, null, 'example-remix marker never authorizes automatic creation')
const authPreview = (values) => proof.buildSignupCreationPreviewFromAuthParams(new URLSearchParams(values))
const loginPreview = (values) => proof.buildLoginCreationPreviewFromAuthParams(new URLSearchParams(values))
check(authPreview({ redirect: remixRedirect })?.excerpt.join(' ').includes('ice caves & volcanoes'), 'outer signup query recovers the nested remix proof')
equal(authPreview({ reason: 'checkout', redirect: remixRedirect }), null, 'checkout wins even when a valid remix redirect is present')
equal(authPreview({ redirect: '/pricing', prompt: 'do not promise this' }), null, 'unrelated internal redirect suppresses top-level saved-work copy')
check(
  JSON.stringify(authPreview({ redirect: '//evil.example', prompt: 'safe direct idea' })) ===
    JSON.stringify(preview({ prompt: 'safe direct idea' })),
  'invalid redirect cannot suppress the direct creation handoff',
)

const publicCreationRedirect = handoff.buildAuthenticatedCreationRedirect({
  prompt: 'Why the Door to Hell is still burning',
  campaign: 'seo_engine_kineo-1',
  createIntent: 'fast',
})
check(publicCreationRedirect, 'real public launcher builds an authenticated creation destination')
const creatorTopic = 'Marés & navegação: who sailed past #7?'
const creatorRedirect = handoff.buildAuthenticatedCreationRedirect({
  prompt: creatorTopic, campaign: handoff.FOR_CREATORS_CAMPAIGN, createIntent: 'trial_best',
})
for (const build of [proof.buildSignupCreationPreviewFromAuthParams, proof.buildLoginCreationPreviewFromAuthParams]) {
  const edit = new URL(build(new URLSearchParams({ redirect: creatorRedirect })).editIdeaHref, 'https://kineo.local')
  equal(edit.pathname + edit.hash, '/for-creators#channel-idea', 'channel owners can edit their idea from either auth page')
  equal(edit.searchParams.get('prompt'), creatorTopic, 'editing preserves accented text and reserved URL characters')
  equal(build(new URLSearchParams({ redirect: publicCreationRedirect })).editIdeaHref, undefined, 'other campaigns keep their own destination')
}
equal(proof.buildAuthenticatedCreationSignupPreview(publicCreationRedirect)?.kind, 'idea', 'canonical public creation is recognized as an idea')
check(
  authPreview({ redirect: publicCreationRedirect })?.excerpt.join(' ').includes('Door to Hell'),
  'signup visibly confirms the topic preserved by a public engine launcher',
)
for (const [label, changed] of [
  ['missing welcome marker', publicCreationRedirect.replace('welcome=1&', '')],
  ['wrong path', publicCreationRedirect.replace('/studio/create?', '/studio?')],
  ['unknown intent', publicCreationRedirect.replace('create_intent=fast', 'create_intent=example_remix')],
  ['blank campaign', publicCreationRedirect.replace('intent_campaign=seo_engine_kineo-1', 'intent_campaign=')],
  ['extra parameter', `${publicCreationRedirect}&autoanalyze=1`],
  ['duplicate prompt', `${publicCreationRedirect}&prompt=shadow`],
]) {
  equal(proof.buildAuthenticatedCreationSignupPreview(changed), null, `${label} cannot claim public creation proof`)
}
equal(proof.buildAuthenticatedCreationSignupPreview('//evil.example/studio/create?welcome=1&prompt=x&create_intent=fast&intent_campaign=seo'), null, 'external public creation redirect fails closed')
equal(authPreview({ reason: 'checkout', redirect: publicCreationRedirect }), null, 'checkout stays sovereign over public creation proof')

const generatedScriptPrompt = [
  'HOOK: The lighthouse flashed after its keeper vanished.',
  'MICRO REWARD 1: The logbook ended mid-sentence.',
  'ESCALATION: Ships still saw the light for three nights.',
  'PAYOFF: The mechanism had no fuel left.',
].join('\n')
const generatedScriptSignupHref = freeScriptHandoff.buildFreeScriptSignupHref([
  { label: 'HOOK', text: 'The lighthouse flashed after its keeper vanished.' },
  { label: 'FACT 1', text: 'The logbook ended mid-sentence.' },
  { label: 'FACT 3', text: 'Ships still saw the light for three nights.' },
  { label: 'PAYOFF', text: 'The mechanism had no fuel left.' },
], { source: 'seo', medium: 'organic', campaign: 'push22_script_generator' })
const generatedScriptSignup = new URL(generatedScriptSignupHref, 'https://www.usekineo.com')
const generatedScriptRedirect = generatedScriptSignup.searchParams.get('redirect')
check(generatedScriptSignup.pathname === '/signup', 'real free-script builder targets signup')
equal(generatedScriptSignup.searchParams.get('handoff_kind'), null, 'visual marker cannot leak into the outer auth query')
check(generatedScriptRedirect?.includes('handoff_kind=free_script'), 'real CTA builder nests the proof marker inside its Studio destination')
check(generatedScriptRedirect?.includes('autoanalyze=1'), 'real CTA builder preserves the existing Studio analysis handoff')
equal(
  new URL(generatedScriptRedirect ?? '/', 'https://kineo.local').searchParams.get('prompt'),
  generatedScriptPrompt,
  'real CTA builder preserves the generated script exactly',
)
const generatedScriptPreview = authPreview({ redirect: generatedScriptRedirect })
equal(generatedScriptPreview?.kind, 'script', 'free script generator receives the saved-script proof')
check(generatedScriptPreview?.excerpt[0].startsWith('HOOK:'), 'generated script proof visibly keeps the visitor hook')
equal(authPreview({ redirect: generatedScriptRedirect.replace('&handoff_kind=free_script', '') }), null, 'missing handoff marker fails closed')
equal(authPreview({ redirect: generatedScriptRedirect.replace('handoff_kind=free_script', 'handoff_kind=unknown') }), null, 'unknown handoff marker fails closed')
equal(authPreview({ redirect: generatedScriptRedirect.replace('autoanalyze=1', 'autoanalyze=0') }), null, 'non-analyzing destination cannot claim generated-script proof')
equal(authPreview({ redirect: generatedScriptRedirect.replace('/studio/create?', '/studio/create-evil?') }), null, 'generated-script proof requires the exact creation path')
equal(authPreview({ redirect: `${generatedScriptRedirect}&create_intent=fast` }), null, 'visual proof cannot authorize automatic creation')
equal(authPreview({ reason: 'checkout', redirect: generatedScriptRedirect }), null, 'checkout stays sovereign over generated-script proof')
equal(
  authPreview({ redirect: '/studio/create?prompt=HOOK%3A+one+label&autoanalyze=1&handoff_kind=free_script' }),
  null,
  'one marker cannot overclaim an idea as a generated script',
)
equal(proof.buildFreeScriptSignupPreview('//evil.example/studio/create?prompt=x'), null, 'external redirect cannot become generated-script proof')
equal(proof.buildFreeScriptSignupPreview('/\\evil.example/studio/create?prompt=x'), null, 'backslash redirect cannot become generated-script proof')
equal(handoff.readCreationHandoff(new URL(generatedScriptRedirect, 'https://kineo.local').searchParams).createIntent, null, 'free-script marker never authorizes automatic creation')

equal(
  creationPasswordRecovery.CREATION_PASSWORD_RECOVERY_VERSION,
  'creation_password_recovery_handoff_v1',
  'password recovery handoff has a stable version',
)
const remixRecovery = creationPasswordRecovery.readCreationPasswordRecoveryContext(remixRedirect)
equal(remixRecovery?.destination, remixRedirect, 'password recovery keeps the exact remix destination')
equal(remixRecovery?.kind, 'example_remix', 'password recovery classifies the allow-listed remix')
check(remixRecovery?.preview.excerpt.join(' ').includes('ice caves & volcanoes'), 'recovery keeps the escaped remix preview')
const scriptRecovery = creationPasswordRecovery.readCreationPasswordRecoveryContext(generatedScriptRedirect)
equal(scriptRecovery?.destination, generatedScriptRedirect, 'password recovery keeps the exact free-script destination')
equal(scriptRecovery?.kind, 'free_script', 'password recovery classifies the allow-listed script')
const publicCreationRecovery = creationPasswordRecovery.readCreationPasswordRecoveryContext(publicCreationRedirect)
equal(publicCreationRecovery?.destination, publicCreationRedirect, 'password recovery keeps the exact public creation destination')
equal(publicCreationRecovery?.kind, 'public_creation', 'password recovery classifies the canonical public creation')

for (const [kind, context, destination] of [
  ['example remix', remixRecovery, remixRedirect],
  ['free script', scriptRecovery, generatedScriptRedirect],
  ['public creation', publicCreationRecovery, publicCreationRedirect],
]) {
  for (const pathname of ['/forgot-password', '/reset-password', '/login']) {
    const href = creationPasswordRecovery.buildCreationPasswordRecoveryHref(pathname, context)
    const parsed = new URL(href, 'https://www.usekineo.com')
    equal(parsed.pathname, pathname, `${pathname} remains same-origin during ${kind} recovery`)
    equal(parsed.searchParams.get('reason'), 'saved_creation', `${pathname} carries only the dedicated ${kind} recovery reason`)
    equal(parsed.searchParams.get('redirect'), destination, `${pathname} round-trips the exact validated ${kind} destination`)
    equal(
      creationPasswordRecovery.readCreationPasswordRecoveryFromSearch(parsed.search)?.destination,
      destination,
      `${pathname} restores the validated ${kind} recovery context`,
    )
  }
}
equal(
  creationPasswordRecovery.buildCreationPasswordRecoveryHref('/forgot-password', null),
  '/forgot-password',
  'generic password recovery remains unchanged',
)
equal(
  creationPasswordRecovery.readCreationPasswordRecoveryFromSearch(`?reason=checkout&redirect=${encodeURIComponent(remixRedirect)}`),
  null,
  'checkout reason can never be reclassified as saved creation',
)
equal(
  creationPasswordRecovery.readCreationPasswordRecoveryFromSearch(`?redirect=${encodeURIComponent(remixRedirect)}`),
  null,
  'an unmarked password recovery query cannot claim saved creation',
)
equal(
  creationPasswordRecovery.readCreationPasswordRecoveryFromSearch(
    `?code=single-use-pkce-code&reason=saved_creation&redirect=${encodeURIComponent(generatedScriptRedirect)}`,
  )?.destination,
  generatedScriptRedirect,
  'PKCE code can coexist with the saved-creation recovery query',
)
for (const [label, destination] of [
  ['missing', null],
  ['empty', ''],
  ['generic creation', '/studio/create?prompt=private'],
  ['checkout', '/api/stripe/checkout?tier=pro&billing=monthly'],
  ['pricing', '/pricing?prompt=private'],
  ['absolute external', 'https://evil.example/studio/create?prompt=private'],
  ['external', '//evil.example/studio/create?prompt=private'],
  ['backslash', '/\\evil.example/studio/create?prompt=private'],
  ['control character', '/studio/create?prompt=private\n&create_intent=example_remix'],
  ['bad remix marker', remixRedirect.replace('create_intent=example_remix', 'create_intent=fast')],
  ['bad script analysis', generatedScriptRedirect.replace('autoanalyze=1', 'autoanalyze=0')],
  ['executable script', `${generatedScriptRedirect}&create_intent=fast`],
  ['excessive URL', `${remixRedirect}&padding=${'x'.repeat(17000)}`],
]) {
  equal(
    creationPasswordRecovery.readCreationPasswordRecoveryContext(destination),
    null,
    `${label} cannot become a creation password-recovery handoff`,
  )
}
const recoveryHelperSource = read('lib/growth/creationPasswordRecoveryHandoff.ts')
check(!/analytics|trackEvent|supabase|storage/i.test(recoveryHelperSource), 'recovery helper has no analytics, Supabase or storage dependency')
check(!/telemetry/i.test(recoveryHelperSource), 'recovery helper cannot serialize visitor content into telemetry')

check(loginPreview({ redirect: remixRedirect })?.excerpt.join(' ').includes('ice caves & volcanoes'), 'login recovers the allow-listed example remix proof')
equal(loginPreview({ redirect: remixRedirect })?.eyebrow, 'Saved before sign-in', 'login proof names the correct auth boundary')
equal(loginPreview({ redirect: generatedScriptRedirect })?.kind, 'script', 'login recovers the allow-listed generated script proof')
check(loginPreview({ redirect: publicCreationRedirect })?.excerpt.join(' ').includes('Door to Hell'), 'login recovers the canonical public creation proof')
equal(loginPreview({ reason: 'checkout', redirect: generatedScriptRedirect }), null, 'checkout remains sovereign on login')
equal(loginPreview({ redirect: '/studio/create?prompt=private' }), null, 'generic creation redirect cannot claim login proof')
equal(loginPreview({ redirect: '/pricing', prompt: 'do not promise this' }), null, 'unrelated login redirect cannot claim saved work')
equal(loginPreview({ redirect: '//evil.example', prompt: 'do not promise this' }), null, 'invalid login redirect cannot fall through to top-level prompt')
equal(loginPreview({ prompt: 'not transported by login' }), null, 'top-level login prompt cannot claim a handoff the login does not transport')

const remixFailure = creationOAuthFailure.buildCreationOAuthFailureHandoff(remixRedirect)
const remixFailureLogin = new URL(remixFailure.loginPath ?? '/', 'https://www.usekineo.com')
equal(remixFailureLogin.pathname, '/login', 'failed remix OAuth returns to login')
equal(remixFailureLogin.searchParams.get('error'), 'oauth_failed', 'failed remix OAuth keeps the existing error marker')
equal(remixFailureLogin.searchParams.get('redirect'), remixRedirect, 'failed remix OAuth keeps the exact allow-listed destination')
equal(remixFailure.telemetry.saved_creation_kind, 'example_remix', 'remix failure records only its bounded kind')
equal(remixFailure.telemetry.has_saved_creation, true, 'remix failure records saved-work presence')
deepEqual(remixFailure.telemetry, {
  creation_oauth_failure_handoff_version: 'creation_oauth_failure_handoff_v1',
  has_saved_creation: true,
  saved_creation_kind: 'example_remix',
}, 'remix failure telemetry cannot gain visitor content or redirect fields')

const scriptFailure = creationOAuthFailure.buildCreationOAuthFailureHandoff(generatedScriptRedirect)
const scriptFailureLogin = new URL(scriptFailure.loginPath ?? '/', 'https://www.usekineo.com')
equal(scriptFailureLogin.searchParams.get('redirect'), generatedScriptRedirect, 'failed script OAuth keeps the exact allow-listed destination')
equal(scriptFailure.telemetry.saved_creation_kind, 'free_script', 'script failure records only its bounded kind')
const publicCreationFailure = creationOAuthFailure.buildCreationOAuthFailureHandoff(publicCreationRedirect)
const publicCreationFailureLogin = new URL(publicCreationFailure.loginPath ?? '/', 'https://www.usekineo.com')
equal(publicCreationFailureLogin.searchParams.get('redirect'), publicCreationRedirect, 'failed public creation OAuth keeps the exact canonical destination')
equal(publicCreationFailure.telemetry.saved_creation_kind, 'public_creation', 'public creation failure records only its bounded kind')

for (const [label, destination] of [
  ['missing', null],
  ['generic', '/studio/create?prompt=private'],
  ['checkout', '/api/stripe/checkout?tier=pro&billing=monthly'],
  ['pricing', '/pricing?prompt=private'],
  ['external', '//evil.example/studio/create?prompt=private'],
  ['backslash', '/\\evil.example/studio/create?prompt=private'],
  ['bad remix marker', remixRedirect.replace('create_intent=example_remix', 'create_intent=fast')],
  ['bad script analysis', generatedScriptRedirect.replace('autoanalyze=1', 'autoanalyze=0')],
  ['executable script', `${generatedScriptRedirect}&create_intent=fast`],
]) {
  const result = creationOAuthFailure.buildCreationOAuthFailureHandoff(destination)
  equal(result.loginPath, null, `${label} cannot gain a saved-work OAuth return`)
  equal(result.telemetry.has_saved_creation, false, `${label} cannot claim saved work in telemetry`)
  equal(result.telemetry.saved_creation_kind, null, `${label} exposes no creation kind`)
}
check(!JSON.stringify(remixFailure.telemetry).includes('ice caves'), 'OAuth failure telemetry never contains the visitor topic')
check(!JSON.stringify(scriptFailure.telemetry).includes('lighthouse'), 'OAuth failure telemetry never contains the visitor script')

const callbackRoute = read('app/auth/callback/route.ts')
check(callbackRoute.includes("await import('@/lib/growth/creationOAuthFailureHandoff')"), 'callback loads the FLUXO helper only on failure')
check(callbackRoute.includes('if (!failureHandoff.telemetry.is_checkout_destination)'), 'checkout is rejected before creation recovery runs')
check(callbackRoute.includes('failureHandoff.loginPath = creationFailureHandoff.loginPath'), 'valid creation recovery feeds the existing redirect path')
check(callbackRoute.includes('...(creationFailureTelemetry ?? {})'), 'callback records only the bounded creation telemetry')
check(callbackRoute.includes('NextResponse.redirect(new URL(failureHandoff.loginPath, origin))'), 'existing checkout redirect integration remains unchanged')
check(!callbackRoute.includes('saved_creation_redirect:'), 'callback telemetry has no raw saved-work destination')

const {offlineModules: runProduct} = await import('./gpt24h-offline-support.mjs')
const routeFreeScript = runProduct()('lib/create/entry.ts').publicCreateCtaHref
const destinationForEditor = new URL(routeFreeScript(generatedScriptSignup.pathname + generatedScriptSignup.search), 'https://www.usekineo.com')
equal(destinationForEditor.pathname, '/create/film', 'finished script opens the public film editor')
equal(destinationForEditor.searchParams.get('ideia'), new URL(generatedScriptSignup.searchParams.get('redirect'),'https://www.usekineo.com').searchParams.get('prompt'), 'finished script survives intact')
equal(destinationForEditor.searchParams.get('script_mode'), 'verbatim', 'finished script stays verbatim')
check(!destinationForEditor.searchParams.has('autoanalyze'), 'opening editor cannot generate')
const freeScriptClient = read('app/free-script-generator/FreeScriptClient.tsx')
check(freeScriptClient.includes("from '@/lib/growth/freeScriptSignupHandoff'"), 'real free-script client imports the tested handoff builder')
check(/const createShortHref = publicCreateCtaHref\(buildFreeScriptSignupHref\(\s*lines,/.test(freeScriptClient), 'real free-script CTA uses the tested handoff builder result')
check(!freeScriptClient.includes('handoff_kind'), 'proof marker has no duplicate or dead-code copy in the client')
check(!/free_script_to_signup_clicked[\s\S]{0,500}(?:prompt|script):\s*(?:script|lines)/.test(freeScriptClient), 'free-script analytics never emits visitor content')

const signup = read('app/(auth)/signup/page.tsx')
const login = read('app/(auth)/login/page.tsx')
const forgotPassword = read('app/(auth)/forgot-password/page.tsx')
const resetPassword = read('app/(auth)/reset-password/page.tsx')
const savedCreationCard = read('components/AuthSavedCreationCard.tsx')
check(signup.includes('buildSignupCreationPreviewFromAuthParams,'), 'real signup imports the auth-query preview contract')
check(signup.includes('return buildSignupCreationPreviewFromAuthParams(params)'), 'real signup executes the auth-query preview contract')
check(signup.includes('saved_creation_proof: Boolean(savedCreationProof)'), 'signup measures whether saved-work proof was actually available')
check(signup.includes('saved_creation_kind: savedCreationProof?.kind ?? null'), 'signup measures only the bounded idea/script kind')
check(signup.includes("back || savedCreation ? words('continue')"), 'auth heading offers to continue saved work')
check(signup.includes("back ? words('draft') : savedCreation"), 'auth copy explains continuity')
check(signup.includes('<AuthSavedCreationCard preview={savedCreation} />'), 'signup uses the shared saved-work card')
check(signup.includes("!checkoutResolution && savedCreation && (") && signup.includes("words('again')"), 'email-confirmation state preserves reassurance')
check(signup.indexOf('{savedCreation && (') < signup.indexOf('<GoogleSignInButton'), 'proof appears before the first auth action')
check(signup.includes('carryCreationHandoff(params, activationParams)'), 'existing transport remains authoritative')
check(signup.includes('if (prompt) return `/studio/create?${activationParams.toString()}`'), 'saved work still lands on direct creation surface')
check(!signup.includes('signup_creation_handoff_viewed'), 'incident-safe delivery adds no new analytics write')
check(login.includes('buildLoginCreationPreviewFromAuthParams,'), 'real login imports its fail-closed auth-query preview contract')
check(login.includes('return buildLoginCreationPreviewFromAuthParams(params)'), 'real login executes its redirect-only preview contract')
check(/<AuthSavedCreationCard\s+preview=\{savedCreation\}/.test(login), 'login renders the shared saved-work card')
check(login.indexOf('{savedCreation && (') < login.indexOf('<GoogleSignInButton'), 'login proof appears before the first auth action')
check(!login.includes('login_creation_handoff_viewed'), 'login proof adds no new analytics write')
check(login.includes('const isCheckoutRecoveryReason'), 'login makes raw checkout reason sovereign before creation recovery')
check(login.includes("buildCreationPasswordRecoveryHref('/forgot-password'"), 'login carries allow-listed saved work into recovery')
check(signup.includes('const creationPasswordRecoveryContext = isCheckoutResume'), 'signup keeps checkout sovereign before creation recovery')
check(signup.includes("buildCreationPasswordRecoveryHref('/forgot-password'"), 'signup already-registered recovery keeps allow-listed saved work')
check(forgotPassword.includes('const creationContext = checkoutContext'), 'forgot-password resolves checkout before saved creation')
check(forgotPassword.includes("buildCreationPasswordRecoveryHref('/reset-password'"), 'Supabase reset URL carries the validated saved creation')
check(forgotPassword.includes('Saved before password reset'), 'forgot-password uses recovery-specific saved-work copy')
check(resetPassword.includes('const creationContext = checkoutContext'), 'reset-password resolves checkout before saved creation')
check(resetPassword.includes('window.location.assign(creationContext.destination)'), 'successful reset resumes the exact saved creation')
check(
  resetPassword.indexOf('window.location.assign(context.destination)') < resetPassword.indexOf('window.location.assign(creationContext.destination)') &&
    resetPassword.indexOf('window.location.assign(creationContext.destination)') < resetPassword.indexOf("router.push('/studio')"),
  'reset success order is checkout, then saved creation, then generic Studio',
)
check(resetPassword.includes("buildCreationPasswordRecoveryHref('/forgot-password'"), 'expired reset retry keeps saved creation context')
check(resetPassword.includes("buildCreationPasswordRecoveryHref('/login'"), 'reset sign-in return keeps saved creation context')
check(resetPassword.includes('Saved through password reset'), 'reset uses recovery-specific saved-work copy')
check(!forgotPassword.includes('useSearchParams'), 'forgot-password avoids a Next CSR bailout')
check(!resetPassword.includes('useSearchParams'), 'reset-password avoids a Next CSR bailout')
check(savedCreationCard.includes('aria-labelledby={headingId}'), 'shared saved-work card has an accessible label')
check(savedCreationCard.includes('aria-label={words(preview.kind)}'), 'shared excerpt exposes an accessible description')
check(!savedCreationCard.includes('dangerouslySetInnerHTML'), 'shared card keeps React text escaping')

const home = read('app/HomeTopicForm.tsx')
check(home.includes('buildActivationPrompt(lines)'), 'home still hands off the generated script')
check(home.includes("prompt,"), 'home signup URL still carries the generated script')
check(home.includes("fetch('/api/demo-script'"), 'home still delivers value before auth')

const visualPath = 'docs/previews/SIGNUP-SAVED-CREATION-2026-08-28.html'
check(fs.existsSync(path.join(root, visualPath)), 'self-contained visual comparison exists')
const visual = read(visualPath)
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE', 'SCRIPT', 'IDEA']) {
  check(visual.includes(label), `visual comparison includes ${label.toLowerCase()}`)
}
check(!/https?:\/\//i.test(visual), 'visual comparison has no external dependency')

const freeScriptVisualPath = 'docs/previews/FLUXO-FREE-SCRIPT-SIGNUP-PROOF-2026-09-04.html'
const freeScriptVisualPngPath = 'docs/previews/FLUXO-FREE-SCRIPT-SIGNUP-PROOF-2026-09-04.png'
check(fs.existsSync(path.join(root, freeScriptVisualPath)), 'free-script before/after HTML exists')
check(fs.existsSync(path.join(root, freeScriptVisualPngPath)), 'free-script before/after PNG exists')
const freeScriptVisual = read(freeScriptVisualPath)
const freeScriptVisualUpper = freeScriptVisual.toUpperCase()
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE']) {
  check(freeScriptVisualUpper.includes(label), `free-script visual includes ${label.toLowerCase()}`)
}
check(freeScriptVisual.includes('Your script is ready to continue'), 'free-script visual includes the real after heading')
check(!/https?:\/\//i.test(freeScriptVisual), 'free-script visual has no external dependency')
check(fs.statSync(path.join(root, freeScriptVisualPngPath)).size > 1000, 'free-script visual PNG is non-empty')

const loginVisualPath = 'docs/previews/FLUXO-LOGIN-SAVED-CREATION-2026-09-04.html'
const loginVisualPngPath = 'docs/previews/FLUXO-LOGIN-SAVED-CREATION-2026-09-04.png'
check(fs.existsSync(path.join(root, loginVisualPath)), 'login before/after HTML exists')
check(fs.existsSync(path.join(root, loginVisualPngPath)), 'login before/after PNG exists')
const loginVisual = read(loginVisualPath)
const loginVisualUpper = loginVisual.toUpperCase()
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE']) {
  check(loginVisualUpper.includes(label), `login visual includes ${label.toLowerCase()}`)
}
check(loginVisual.includes('Saved before sign-in'), 'login visual includes the real proof eyebrow')
check(!/https?:\/\//i.test(loginVisual), 'login visual has no external dependency')
check(fs.statSync(path.join(root, loginVisualPngPath)).size > 1000, 'login visual PNG is non-empty')

const oauthFailureVisualPath = 'docs/previews/FLUXO-OAUTH-FAILURE-SAVED-WORK-2026-09-04.html'
const oauthFailureVisualPngPath = 'docs/previews/FLUXO-OAUTH-FAILURE-SAVED-WORK-2026-09-04.png'
check(fs.existsSync(path.join(root, oauthFailureVisualPath)), 'OAuth-failure before/after HTML exists')
check(fs.existsSync(path.join(root, oauthFailureVisualPngPath)), 'OAuth-failure before/after PNG exists')
const oauthFailureVisual = read(oauthFailureVisualPath)
const oauthFailureVisualUpper = oauthFailureVisual.toUpperCase()
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE', 'OAUTH FAILURE']) {
  check(oauthFailureVisualUpper.includes(label), `OAuth-failure visual includes ${label.toLowerCase()}`)
}
check(oauthFailureVisual.includes('Saved before sign-in'), 'OAuth-failure visual includes the real proof eyebrow')
check(!/https?:\/\//i.test(oauthFailureVisual), 'OAuth-failure visual has no external dependency')
check(fs.statSync(path.join(root, oauthFailureVisualPngPath)).size > 1000, 'OAuth-failure visual PNG is non-empty')

const passwordRecoveryVisualPath = 'docs/previews/FLUXO-PASSWORD-RECOVERY-SAVED-WORK-2026-09-04.html'
const passwordRecoveryVisualPngPath = 'docs/previews/FLUXO-PASSWORD-RECOVERY-SAVED-WORK-2026-09-04.png'
check(fs.existsSync(path.join(root, passwordRecoveryVisualPath)), 'password-recovery before/after HTML exists')
check(fs.existsSync(path.join(root, passwordRecoveryVisualPngPath)), 'password-recovery before/after PNG exists')
const passwordRecoveryVisual = read(passwordRecoveryVisualPath)
const passwordRecoveryVisualUpper = passwordRecoveryVisual.toUpperCase()
for (const label of ['BEFORE', 'AFTER', 'DESKTOP', 'MOBILE', 'FORGOT PASSWORD', 'SET NEW PASSWORD', 'CHECK INBOX', 'PASSWORD UPDATED']) {
  check(passwordRecoveryVisualUpper.includes(label), `password-recovery visual includes ${label.toLowerCase()}`)
}
check(passwordRecoveryVisual.includes('Saved before password reset'), 'forgot visual includes the real recovery eyebrow')
check(passwordRecoveryVisual.includes('Saved through password reset'), 'reset visual includes the real recovery eyebrow')
check(!/https?:\/\//i.test(passwordRecoveryVisual), 'password-recovery visual has no external dependency')
check(fs.statSync(path.join(root, passwordRecoveryVisualPngPath)).size > 1000, 'password-recovery visual PNG is non-empty')

console.log(`PASS — ${checks}/${checks} signup saved-creation checks`)
