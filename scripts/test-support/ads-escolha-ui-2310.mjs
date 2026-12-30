// KINEO-ADS-ESCOLHA-2310 — actual client component, in-memory hooks/transports; no browser, DB, credentials or provider.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { semAdsEscolhaPublico2410 } from './desfaz-ads-escolha-publico-2410.mjs' // KINEO-ADS-ESCOLHA-PUBLICO-2410 — old UI contracts run after exact layer restoration.
import { createOfflineLoader } from './offline-ts-loader.mjs' // KINEO-IDIOMAS-FORMATOS-2410 — resolve actual shared pure modules through the existing isolated loader.

const require = createRequire(import.meta.url)
const ts = require('typescript')
const React = require('react')
const COMPONENT = 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx'
const SIMPLE = 'app/(dashboard)/ads/v2/AdsV2Simple.tsx'
const CATALOG = 'lib/ads/cena/escolhaCatalog.ts'
const BASE = '36a5286aa9bc8aa16e8b4c72edc42fbf1d1ac7a7'
const ID = '00000000-0000-4000-8000-000000000001'
const FORM = { foto: 'https://offline.invalid/product.jpg', frase: 'Stride; leve.', oferta: 'Oferta digitada', beneficios: 'Leve.', cta: 'Conheça o Stride.', language: 'pt', formato: 'product', voice_mode: 'narrated', rota: '', presenter_id: 'amara', category: 'footwear', scenario_id: 'footwear_beach' }
const STILLS = [1, 2, 3, 4].map(n => ({ id: `still-${n}`, url: `https://offline.invalid/${n}.jpg`, reasons: ['Mãos: confira.'] }))
const compilerOptions = { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }

function compile(text, file) {
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.ES2020, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  assert.equal(ast.parseDiagnostics.length, 0, `UI source must parse: ${file}`)
  return ts.transpileModule(text, { compilerOptions }).outputText
}
// The same purchase source always compiles to the same code: compile it once per run, not once per mounted client.
const purchaseCode = new Map()
function compilePurchase(text) {
  if (!purchaseCode.has(text)) purchaseCode.set(text, ts.transpileModule(text, { compilerOptions }).outputText)
  return purchaseCode.get(text)
}
function nodeText(node) {
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (node == null || typeof node === 'boolean') return ''
  return typeof node === 'object' ? nodeText(node.props?.children) : String(node)
}
function walk(node, result = []) {
  if (Array.isArray(node)) for (const child of node) walk(child, result)
  else if (node && typeof node === 'object' && node.props) { result.push(node); walk(node.props.children, result) }
  return result
}

/** Reads RAW sources relative to the caller's workspace, optionally applying an explicit source mutation. Never runs on import. */
export async function runEscolhaUiProof({ source = text => text, current: rawCurrent = false, scenario = null } = {}) {
  const read = file => source(rawCurrent ? readFileSync(resolve(process.cwd(), file), 'utf8') : semAdsEscolhaPublico2410(readFileSync(resolve(process.cwd(), file), 'utf8'), file), file)
  const pure = createOfflineLoader({ source: (file, text) => source(rawCurrent ? text : semAdsEscolhaPublico2410(text, file), file) }) // KINEO-IDIOMAS-FORMATOS-2410 — current:true retains every current language/format source.
  const componentCode = compile(read(COMPONENT), COMPONENT)
  const catalog = pure(CATALOG) // KINEO-APRESENTADORES-2410 — current catalog has a reviewed JSON dependency; execute its real imports.
  const tiers = pure('lib/ads/v2Tiers.ts') // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — v2Tiers agora importa a política do Kling 4; com new Function este suporte morria antes de renderizar
  const checks = []
  const check = (value, message) => { assert.ok(value, message); checks.push(message) }
  let creditReturnCode = null
  /** The real credit-return hook on this fixture's hooks. Only the account is absent, so it keeps and restores nothing. */
  const creditReturn = hooks => {
    creditReturnCode ??= compile(read('lib/create/useCreditReturn.ts'), 'lib/create/useCreditReturn.ts')
    const module = { exports: {} }
    new Function('require', 'module', 'exports', creditReturnCode)(id => id === 'react' ? hooks : { useAccountActor: () => null }, module, module.exports)
    return module.exports
  }

  function client({ form = FORM, saved = null, owner = 'user-a:owner-a', query = '', lang = 'pt', internalControls = true, sampleAvailable = false, initialSample = false, onAskStartOver = undefined, availability = null } = {}) { // KINEO-FLUXO2-0411 — + onAskStartOver (A), + availability (B)
    const states = [], refs = [], effects = [], responses = [], requests = [], timers = new Map()
    const storageKey = `kineo:ads-escolha:v1:${owner}`
    const storage = new Map(saved ? [[storageKey, JSON.stringify(saved)]] : [])
    let formIndex = -1, stateIndex = 0, refIndex = 0, effectIndex = 0, pending = [], changed = false, tree, timerId = 0
    const hooks = {
      ...React,
      useState(initial) {
        const index = stateIndex++
        if (initial && typeof initial === 'object' && 'foto' in initial) formIndex = index
        if (!(index in states)) states[index] = index === formIndex && form ? structuredClone(form) : initial // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — form: null = o estado inicial real da tela
        return [states[index], value => { const next = typeof value === 'function' ? value(states[index]) : value; if (next !== states[index]) { states[index] = next; changed = true } }]
      },
      useRef(value) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: value }) },
      useEffect(callback, dependencies) {
        const index = effectIndex++, old = effects[index]
        if (!old || !dependencies || dependencies.some((value, n) => value !== old.dependencies?.[n])) pending.push(() => { old?.cleanup?.(); effects[index] = { dependencies, cleanup: callback() } })
      },
    }
    const purchaseModules = createOfflineLoader({ mocks: { react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'), '@/lib/analytics': { trackEvent: async () => true }, '@/lib/checkoutTelemetry': { useCheckoutLaunch() { throw new Error('checkout_launcher_not_exercised_offline') } } }, source: (file, text) => file.endsWith('.tsx') ? compilePurchase(source(text, file)) : source(text, file) }) // KINEO-COMPRA-AVULSA-2410 — execute actual purchase module/component exports; transport boundaries stay offline.
    const textModules = createOfflineLoader({ mocks: { react: hooks, '@/components/pricing/AnnualOfferCountdown': { useWelcomeOffers: () => ({ monthly: { deadlineMs: null, percentOff: 0 } }) }, '@/components/AccountActorContext': { useAccountActor: () => null } } })
    const localRequire = id => id === 'react' ? hooks
      : id === '@/lib/create/useTextoPublico' ? textModules(id)
      : id === 'react-dom' ? { createPortal: value => value }
      : id === '@/components/Kling4PaidNotice' ? { __esModule: true, default: () => null, useKling4PaidAvailability: () => availability } // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — offline = motor pago desligado, como o guardião do Black Friday
      : id === '@/lib/analytics' ? { trackEvent: async () => true }
      : id === '@/components/billing/BuyCreditsEntry' ? { __esModule: true, default: ({ fallback = null }) => fallback } // the shared credits entry has its own guards (test-saldo-telas-2812); offline there is no answer from the account
      : id === '@/components/pricing/usePrimeiroMes' ? textModules(id) // Real hooks, no campaign while plans are closed.
      : id === '@/components/InterfaceLanguage' ? { UiLabel: ({ children }) => children, useInterfaceLanguage: () => 'en', useUiCopy: () => (s) => s }
      : id === '@/lib/create/useCreditReturn' ? creditReturn(hooks)
      : id === '@/lib/credits/regraNaTela2701' ? { useCreditosDosPlanos: () => pure('@/lib/checkoutPricing').TIER_CREDITS } // KINEO-CREDITO-VITRINE-2612
        : id.includes('escolhaCatalog') ? catalog
          : id.includes('v2Tiers') ? tiers
          : id === '@/lib/oneTimeItem' || id === '@/components/OneTimeItemOffer' ? purchaseModules(id === '@/components/OneTimeItemOffer' ? id + '.tsx' : id) // KINEO-COMPRA-AVULSA-2410 — explicit whitelist; current:true retains the complete raw purchase layer.
          : id === '@/lib/ads/bfCampaign' || id === '@/lib/textLanguage' || id.includes('escolhaShots') || id.includes('checkoutPricing') ? pure(id) // KINEO-BF-CAMPAIGN-2810 — execute the pure template contract in the current editor.
          : id.includes('uploadFootage') ? { uploadFootage() { throw new Error('upload_not_exercised_offline') }, AdsUploadError: class extends Error {} }
            : id.includes('interfaceLanguage') ? { INTERFACE_LANGUAGE_OPTIONS: [{ code: 'pt', native: 'Português' }, { code: 'en', native: 'English' }] }
              : id.startsWith('@/') ? pure(id) // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — os módulos puros que a tela importou depois deste suporte
                : require(id)
    const transport = async (url, options = {}) => {
      requests.push({ url, body: options.body ? JSON.parse(options.body) : null })
      const response = responses.shift()
      assert.ok(response, 'unexpected unstubbed UI transport')
      return { ok: response[0] >= 200 && response[0] < 300, status: response[0], json: async () => response[1] }
    }
    const module = { exports: {} }, browserEvents = new EventTarget() // KINEO-COMPRA-AVULSA-2410 — real event target at the browser boundary for focus cleanup.
    new Function('require', 'module', 'exports', 'fetch', 'localStorage', 'window', componentCode)(localRequire, module, module.exports, transport,
      { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
      { location: { search: query, href: `https://offline.invalid/ads/v2${query}` }, history: { replaceState() {} }, addEventListener: browserEvents.addEventListener.bind(browserEvents), removeEventListener: browserEvents.removeEventListener.bind(browserEvents), setTimeout: callback => { timers.set(++timerId, callback); return timerId }, clearTimeout: id => timers.delete(id) }) // KINEO-COMPRA-AVULSA-2410 — current raw UI also listens when checkout returns in another tab.
    function render() {
      for (let round = 0; round < 8; round++) {
        changed = false; stateIndex = refIndex = effectIndex = 0; pending = []
        tree = module.exports.default({ lang, internalControls, sampleAvailable, initialSample, ownerKey: owner, resume: true, onBalance: async () => {}, onAskStartOver })
        for (const effect of pending) effect()
        if (!changed) return tree
      }
      throw new Error('UI hook fixture did not settle')
    }
    async function settle() { for (let n = 0; n < 12; n++) await Promise.resolve(); render() }
    async function click(label) {
      const button = walk(tree).find(node => node.type === 'button' && nodeText(node).includes(label))
      assert.ok(button && !button.props.disabled, `enabled UI button: ${label}`)
      button.props.onClick(); await settle()
    }
    async function poll() { const callback = [...timers.values()].at(-1); assert.ok(callback, 'UI poll must be scheduled'); callback(); await settle() }
    return { get states() { return [states[formIndex], ...states.slice(formIndex + 2)] // public field state follows editorForm
     }, responses, requests, storage, storageKey, timers, render, click, poll, settle, nodes: () => walk(tree) } // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — + settle: o plano e as fotos agora são um clique, a segunda chamada parte do efeito
  }

  if (scenario) return scenario({ client, read, check, nodeText, walk, compile }) // KINEO-ADS-ESCOLHA-PUBLICO-2410 — new raw UI proof reuses only the offline hook boundary.
  const ui = client(); ui.render()
  check(ui.requests.length === 0, 'UI does not automatically plan or render')
  // KINEO-ADS-PRODUTO-PRIMEIRO-0411 — o botão único: plano e, em seguida, fotos. As mesmas provas de antes, sobre as duas chamadas.
  ui.responses.push([201, { order_id: ID, stage: 'planned', plan: { script: { narration: 'Narração final.' } } }], [202, { order_id: ID, stage: 'stills', stills: STILLS.slice(0, 1), charged: false }])
  await ui.click('Preparar quatro'); await ui.settle()
  check(ui.requests[0].body.presenter_id === 'amara' && ui.requests[0].body.scenario_id === 'footwear_beach' && ui.requests[0].body.category === 'footwear', 'UI sends the exact chosen person, scene and category')
  check(ui.requests[0].body.rota === 'kling3' && ui.requests[0].body.voice_mode === 'narrated', 'UI normalizes narrated and Kling defaults')
  check(ui.requests[0].body.beneficios[0] === 'Leve.', 'UI preserves typed benefits')
  check(ui.requests[0].body.stage === 'plan' && ui.states[5] === 'Narração final.', 'UI accepts plan201 and shows actual narration')
  check(ui.nodes().filter(node => node.type === 'input' && node.props.name === 'ace-person').every(node => node.props.disabled), 'UI locks the chosen person after planning')
  check(ui.states[1] === 'stills' && ui.requests.length === 2 && ui.requests.at(-1).body.stage === 'stills' && ui.requests.at(-1).body.order_id === ID, 'UI starts stills only and accepts pending202')
  ui.responses.push([200, { order_id: ID, stage: 'choose', stills: STILLS, narration_used: 'A mesma fala.', quality_notes: [{ message: 'Joelho: confira.' }] }])
  await ui.poll()
  check(ui.states[1] === 'choose' && ui.states[3].length === 4, 'UI polling exposes all four stills for choice')
  check(!ui.requests.some(request => request.body?.stage === 'render'), 'UI never starts a video before explicit still choice')
  ui.nodes().find(node => node.type === 'input' && node.props.name === 'ace-still' && node.props.value === 'still-3').props.onChange(); ui.render()
  ui.responses.push([202, { order_id: ID, status_url: `/api/ads/v2/status?order_id=${ID}` }])
  await ui.click('Gerar vídeo com esta foto')
  check(ui.requests.at(-1).body.still_id === 'still-3' && ui.requests.filter(request => request.body?.stage === 'render').length === 1, 'UI sends exactly the selected still to one render request')
  ui.responses.push([200, { order_id: ID, status: 'delivered', video: { video_url: 'https://offline.invalid/result.mp4' }, narration_used: 'A mesma fala.', quality_notes: [{ message: 'Nota real.' }] }])
  await ui.poll()
  check(ui.states[1] === 'delivered' && ui.states[8].endsWith('result.mp4'), 'UI normal status polling shows delivered video')
  check(ui.states[6][0].message === 'Nota real.', 'UI retains human quality notes from the response')
  const saved = JSON.parse(ui.storage.get(ui.storageKey))
  check(!!saved, 'UI persists the order under authenticated user and owner')
  const reload = client({ saved }); reload.render()
  check(reload.states[1] === 'rendering' && reload.states[2] === ID, 'UI reload rechecks a delivered order instead of showing an empty player')
  const other = client({ owner: 'user-b:owner-a' }); other.render()
  check(other.states[2] === '' && other.requests.length === 0, 'UI does not resume another user local order')
  for (const status of [401, 403]) {
    const denied = client({ saved: { ...saved, stage: 'stills', still_id: '' } }); denied.render()
    denied.responses.push([status, { error: 'forbidden' }]); await denied.poll()
    check(denied.states[12] === true && denied.states[2] === '' && denied.storage.size === 0 && denied.timers.size === 0, `UI clears a pending order, storage and polls after auth${status}`)
  }
  const mismatch = client(); mismatch.render(); mismatch.responses.push([400, { error: 'escolha_scenario_category_mismatch' }]); await mismatch.click('Preparar quatro')
  check(mismatch.states[9].includes('outra categoria'), 'UI explains the category mismatch')
  const talking = client({ form: { ...FORM, voice_mode: 'talking' } }); talking.render(); talking.responses.push([201, { order_id: ID, stage: 'planned' }], [202, { order_id: ID, stage: 'stills' }]); await talking.click('Preparar quatro')
  check(talking.requests[0].body.rota === 'veo31', 'UI defaults explicit talking to Veo without changing the voice mode')
  const unsupported = client({ form: { ...FORM, voice_mode: 'talking', rota: 'kling3' } }); unsupported.render()
  check(unsupported.nodes().find(node => node.type === 'button' && nodeText(node).includes('Preparar quatro')).props.disabled, 'UI clearly blocks unsupported Kling native speech language')

  const oldId = '00000000-0000-4000-8000-000000000099'
  const existing = client({ saved, query: `?order=${oldId}` }); existing.render()
  check(existing.states[2] === oldId && existing.requests.length === 0, 'UI explicit order link takes precedence over another locally saved order')
  existing.responses.push([200, { order_id: oldId, status: 'generating', narration_used: 'Fala já paga e preservada.' }]); await existing.poll()
  check(existing.states[1] === 'rendering' && existing.requests.every(request => request.body === null && request.url.includes(oldId)), 'UI existing legacy generating order uses GET status only')
  existing.responses.push([200, { order_id: oldId, status: 'delivered', narration_used: 'Fala já paga e preservada.', video: { video_url: 'https://offline.invalid/existing.mp4' } }]); await existing.poll()
  check(existing.states[1] === 'delivered' && existing.states[8].endsWith('existing.mp4') && existing.states[5] === 'Fala já paga e preservada.' && existing.requests.every(request => request.body === null), 'UI delivers an existing legacy order without any stills or render POST')
  const previousPlan = client({ query: `?order=${oldId}` }); previousPlan.render()
  previousPlan.responses.push([200, { order_id: oldId, status: 'planned' }]); await previousPlan.poll()
  check(previousPlan.states[1] === 'failed' && previousPlan.states[9].includes('versão anterior') && !previousPlan.nodes().some(node => node.type === 'button' && /Preparar quatro|Gerar vídeo com esta foto/u.test(nodeText(node))) && previousPlan.requests.every(request => request.body === null), 'UI old planned order requires a new plan and cannot receive stills or render POST')
  const choiceLink = client({ query: `?order=${ID}` }); choiceLink.render()
  choiceLink.responses.push([200, { order_id: ID, status: 'planned', stage: 'choose', presenter_id: 'sofia', scenario_id: 'perfume_evening', stills: STILLS, selected_still_id: 'still-2', narration_used: 'Fala já planejada.' }]); await choiceLink.poll()
  check(choiceLink.states[1] === 'choose' && choiceLink.states[0].presenter_id === 'sofia' && choiceLink.states[0].scenario_id === 'perfume_evening' && choiceLink.states[0].category === 'perfume' && choiceLink.states[4] === 'still-2', 'UI new choice link restores exact server person, scenario and selected still')
  choiceLink.responses.push([202, { order_id: ID }]); await choiceLink.click('Gerar vídeo com esta foto')
  check(choiceLink.requests.filter(request => request.body).length === 1 && choiceLink.requests.at(-1).body.stage === 'render' && choiceLink.requests.at(-1).body.still_id === 'still-2', 'UI new choice link renders the same order only after explicit confirmation, without replanning')

  const partial = client({ saved: { ...saved, stage: 'stills', stills: [], still_id: '' } }); partial.render()
  partial.responses.push([200, { order_id: ID, stage: 'choose', stills: STILLS.slice(0, 3), charged: false }]); await partial.poll()
  const partialVisible = partial.states[3].length === 3 && partial.states[4] === '' && partial.nodes().some(node => node.type === 'p' && nodeText(node) === '3 fotos ficaram prontas. Você pode escolher uma delas.') && !partial.requests.some(request => request.body?.stage === 'render')
  partial.nodes().find(node => node.type === 'input' && node.props.name === 'ace-still' && node.props.value === 'still-2').props.onChange(); partial.render()
  partial.responses.push([202, { order_id: ID }]); await partial.click('Gerar vídeo com esta foto')
  check(partialVisible && partial.requests.filter(request => request.body?.stage === 'render').length === 1 && partial.requests.at(-1).body.still_id === 'still-2', 'UI partial supplier result explains three stills without auto-selection and renders exactly the explicitly chosen available still')

  const legacy = execFileSync('git', ['show', `${BASE}:${SIMPLE}`], { cwd: process.cwd(), encoding: 'utf8' }).replace(/\r\n/gu, '\n')
  const current = read(SIMPLE).replace(/\r\n/gu, '\n')
  check(legacy.split('export function AdsV2SimpleSession({')[1] === current.split('function AdsV2SimpleLegacySession({ // KINEO-ADS-ESCOLHA-2310 — original body below, unchanged.')[1], 'UI preserves the original legacy session body byte for byte')
  const ast = ts.createSourceFile(SIMPLE, current, ts.ScriptTarget.ES2020, true, ts.ScriptKind.TSX)
  const wrapper = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'AdsV2SimpleSession')
  assert.ok(wrapper, 'actual exported UI wrapper exists')
  const module = { exports: {} }, choice = () => null, previous = () => null
  new Function('require', 'module', 'exports', 'AdsV2Escolha', 'AdsV2SimpleLegacySession', compile(wrapper.getText(ast), SIMPLE))(require, module, module.exports, choice, previous)
  const props = { lang: 'pt', resume: true, escolhaOwnerKey: 'user-a:owner-a', escolhaInternal: false }
  const off = module.exports.AdsV2SimpleSession(props)
  check(off.type === previous && JSON.stringify(off.props) === JSON.stringify(props), 'UI flag off returns the unchanged legacy component and props')
  return { checks: checks.length, assertions: checks, network: 'in-memory transport only', browser: 'not used; no visual claim' }
}

export const ESCOLHA_UI_MUTANTS = Object.freeze([
  { name: 'video_before_choice', file: COMPONENT, from: '{ stage: action, order_id: orderId,', to: "{ stage: action === 'stills' ? 'render' : action, order_id: orderId," },
  { name: 'ignore_selected_still', file: COMPONENT, from: '{ still_id: stillId }', to: '{ still_id: stills[0]?.id }' },
  { name: 'ignore_auth_stop', file: COMPONENT, from: 'if (denied(r.status)) return', to: 'if (false && denied(r.status)) return' },
  { name: 'off_mounts_new_ui', file: SIMPLE, from: 'props.escolhaInternal === true', to: 'props.escolhaInternal !== true' },
])

/** Four source mutants must parse and die in actual behavioral assertions, never at import or unstubbed transport. */
export async function runEscolhaUiMutants() {
  const killed = []
  for (const mutant of ESCOLHA_UI_MUTANTS) {
    const raw = semAdsEscolhaPublico2410(readFileSync(resolve(process.cwd(), mutant.file), 'utf8'), mutant.file)
    assert.equal(raw.split(mutant.from).length - 1, 1, `unique UI mutation anchor: ${mutant.name}`)
    const changed = raw.replace(mutant.from, mutant.to)
    compile(changed, mutant.file)
    let failure
    try { await runEscolhaUiProof({ source: (text, file) => file === mutant.file ? changed : text }) } catch (error) { failure = error }
    assert.equal(failure?.code, 'ERR_ASSERTION', `UI mutant must fail an assertion: ${mutant.name}`)
    assert.ok(!/unstubbed|must parse|Cannot find module|enabled UI button/u.test(failure.message), `UI mutant must die behaviorally: ${mutant.name}: ${failure.message}`)
    killed.push({ name: mutant.name, code: failure.code, assertion: failure.message.split('\n')[0] })
  }
  return { mutants: killed.length, killed }
}
