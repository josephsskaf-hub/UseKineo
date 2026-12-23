// A marca que um buscador acrescenta ao link não muda a página de planos que a pessoa recebe.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const js = (p) => ts.transpileModule(readFileSync(p, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const url = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const params = url(js('lib/create/arrivalParams.ts'))
const { visitorPlanEntry } = await import(url(js('lib/growth/purchasePath0312.ts').replace(/from ['"]\.\.\/create\/arrivalParams['"]/, `from '${params}'`)))
let n = 0
const igual = (a, b, m) => { assert.equal(a, b, m); n++ }
const marcas = ['gclid', 'gad_source', 'gad_campaignid', 'gbraid', 'wbraid', 'dclid', 'srsltid', 'gclsrc', '_gl', 'msclkid', 'fbclid', 'ttclid', 'utm_source', 'utm_term']
for (const base of [{}, { from: 'home_plans' }, { billing: 'yearly' }]) {
  const limpa = visitorPlanEntry(base)
  for (const m of marcas) igual(visitorPlanEntry({ ...base, [m]: 'T' }), limpa, `${m} mudou a página com ${JSON.stringify(base)}`)
  igual(visitorPlanEntry({ ...base, ...Object.fromEntries(marcas.map((m) => [m, 'T'])) }), limpa, 'todas as marcas juntas')
}
igual(visitorPlanEntry({}), 'basic')
igual(visitorPlanEntry({ from: 'home_plans' }), 'starter')
// O que tem função continua decidindo a página.
for (const q of [{ tier: 'pro' }, { checkout: 'cancelled' }, { from: 'cartoon' }, { from: 'cartoon', gad_source: '1' }, { tier: 'pro', gclid: 'T' }]) igual(visitorPlanEntry(q), undefined, JSON.stringify(q))
console.log(`PASS ${n}/${n}`)
