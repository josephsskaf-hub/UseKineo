import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'

const read = name => fs.readFileSync(name, 'utf8')
const flag = read('lib/siteNovoSalvia0712.ts')
const pricing = read('app/pricing/PricingClient.tsx')
const home = read('app/KineoLanding.tsx')
const limitSource = read('lib/analyzeLimits.ts')

function evaluate(source, dependencies = {}) {
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const result = {}
  const localRequire = createRequire(import.meta.url)
  new Function('exports', 'require', js)(result, name => dependencies[name] ?? localRequire(name))
  return result
}

function release(source, landing, plans) {
  assert.equal(evaluate(source).SITE_NOVO_SALVIA_0712, false)
  assert.match(landing, /const editionHome = SITE_NOVO_SALVIA_0712 && !watchPreview/)
  assert.match(landing, /editionHome && <HomeIdeaBox/)
  assert.match(plans, /SITE_NOVO_SALVIA_0712 \? 'edition-palette edition-pricing ' : ''/)
  assert.match(plans, /SITE_NOVO_SALVIA_0712 && <style/)
}
function requireFailure(label, check) {
  assert.throws(check, assert.AssertionError, label + ' has to fail')
  console.log('Mutante morto · ' + label)
}
release(flag, home, pricing)
requireFailure('chave publicada', () => release(flag.replace('= false', '= true'), home, pricing))
requireFailure('Home fora da chave', () => release(flag, home.replace('editionHome && <HomeIdeaBox', 'true && <HomeIdeaBox'), pricing))
requireFailure('Pricing fora da chave', () => release(flag, home, pricing.replace("SITE_NOVO_SALVIA_0712 ? 'edition-palette", "true ? 'edition-palette")))

const limits = evaluate(limitSource)
const helper = read('lib/create/homeFilmIdea.ts')
function passage(source) {
  const deps = on => ({
    '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: on },
    '@/lib/analyzeLimits': limits,
  })
  const off = evaluate(source, deps(false)), on = evaluate(source, deps(true))
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k) }
  const href = '/create/film?intent_campaign=home_3_cards_1910'
  const text = '  “Keep the narration verbatim.”\n' + 'A'.repeat(limits.analyzePromptMaxChars('ai') - 35)
  assert.equal(off.stageHomeFilmIdea(href, text, storage, 100, null), null)
  for (const owner of [null, 'demo-a']) {
    const url = on.stageHomeFilmIdea(href, text, storage, 100, owner)
    assert.ok(url && !url.includes('narration'))
    const hash = url.slice(url.indexOf('#'))
    assert.equal(on.takeHomeFilmIdea(hash, owner === null, storage, 200, owner), text)
    assert.equal(on.takeHomeFilmIdea(hash, owner === null, storage, 200, owner), null)
    const other = on.stageHomeFilmIdea(href, text, storage, 100, owner).split('#')[1]
    assert.equal(on.takeHomeFilmIdea('#' + other, false, storage, 200, 'demo-b'), null)
    const expired = on.stageHomeFilmIdea(href, text, storage, 100, owner).split('#')[1]
    assert.equal(on.takeHomeFilmIdea('#' + expired, true, storage, 301000, owner), null)
  }
  assert.equal(on.stageHomeFilmIdea(href, 'x'.repeat(limits.analyzePromptMaxChars('ai') + 1), storage, 100, null), null)
}
passage(helper)
requireFailure('identidade ignorada', () => passage(helper.replace('saved.owner === owner && ', '')))
console.log('Chave fechada, limite da análise, rascunho, expiração e titular conferidos.')

