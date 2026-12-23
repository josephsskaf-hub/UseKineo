// Só um parâmetro com função muda a página de planos. Marca de origem, medida ou chave desconhecida, não.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const source = readFileSync('lib/growth/purchasePath0312.ts', 'utf8')
const load = (text) => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))
const marcas = ['gclid', 'gad_source', 'gad_campaignid', 'gbraid', 'wbraid', 'dclid', 'srsltid', 'gclsrc', '_gl', '_ga', 'msclkid', 'fbclid', 'ttclid', 'oppref', 'utm_source', 'utm_term', 'ref',
  'campaignid', 'adgroupid', 'keyword', 'matchtype', 'device', 'creative', 'network', 'placement', 'loc_physical_ms', 'mc_cid', 'x', 'chave-nova', 'toString']
const comFuncao = [{ tier: 'pro' }, { promo: 'FIRST50' }, { preview: 'valor' }, { draft: 'a' }, { resume: '1' }, { checkout: 'cancelled' }, { checkout_error: 'a' }, { checkout_resume: 'unavailable' },
  { checkout_setup_failure_version: '1' }, { already_subscribed: '1' }, { error: 'auth' }, { token: 'a' }, { mp: 'failed' }, { tema: 'a' }, { for: 'team' }, { src: 'autopilot' },
  { editor_attempt: 'a' }, { episode_review: 'a' }, { plan_fit_planned_engine: 'a' }, { pf_engine: 'a' }, { tap_origin: 'pricing' }, { from: 'cartoon' }, { from: 'scene_preview' }]
let n = 0
function conferir({ visitorPlanEntry }) {
  const igual = (a, b, m) => { assert.equal(a, b, m); n++ }
  igual(visitorPlanEntry({}), 'basic', 'limpa')
  igual(visitorPlanEntry({ from: 'home_plans' }), 'starter', 'vinda da home')
  igual(visitorPlanEntry({ intent_campaign: 'home_news_bar_k4' }), 'starter', 'vinda da faixa')
  for (const base of [{}, { from: 'home_plans' }, { billing: 'annual' }, { billing: 'monthly' }]) {
    const limpa = visitorPlanEntry(base)
    for (const m of marcas) igual(visitorPlanEntry({ ...base, [m]: 'T' }), limpa, m + ' mudou a página')
    igual(visitorPlanEntry({ ...base, ...Object.fromEntries(marcas.map((m) => [m, ['T', 'U']])) }), limpa, 'todas juntas')
  }
  for (const q of comFuncao) for (const extra of [{}, { gclid: 'T' }, { gad_source: '1', keyword: 'a' }]) igual(visitorPlanEntry({ ...q, ...extra }), undefined, JSON.stringify(q))
}
conferir(await load(source))
const total = n
// Contraprovas: a regra velha e uma regra que ignora tudo precisam reprovar.
const linha = 'if (Object.keys(query).some(key => PLAN_FUNCTIONAL_PARAM.test(key))) return undefined'
assert.equal(source.split(linha).length, 2)
for (const troca of ["if (Object.keys(query).some(key => key !== 'from' && key !== 'billing' && !key.startsWith('utm_') && key !== 'gclid')) return undefined", '']) {
  const m = await load(source.replace(linha, troca))
  assert.throws(() => conferir(m), assert.AssertionError)
}
console.log(`PASS ${total} casos · 2 contraprovas`)
