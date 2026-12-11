import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const pricing = readFileSync('app/pricing/PricingClient.tsx', 'utf8')
const generator = readFileSync('app/free-script-generator/page.tsx', 'utf8')

function check(source) {
  const mount = source.match(/\{([^{}\n]+) && <ExitIntentOffer allowed=\{([^}\n]+)\} \/>\}/)
  assert.ok(mount, 'Exit offer retains its outer gate and visit permission')
  const [ , gate, permission ] = mount
  for (const enabled of [true, false]) {
    for (const eligible of [true, false]) {
      const context = { PRICING_EXIT_INTENT_1012: enabled, ofertaUnica0112: { exitIntent: eligible } }
      assert.equal(runInNewContext(gate, context), enabled, 'Pricing flag gates mounting')
      assert.equal(runInNewContext(permission, context), eligible, 'Existing visit eligibility survives')
    }
  }
  assert.match(generator, /<ExitIntentOffer variant="free" \/>/)
  assert.doesNotMatch(generator, /PRICING_EXIT_INTENT_1012/)
}

check(pricing)
const bypass = pricing.replace('{PRICING_EXIT_INTENT_1012 && <ExitIntentOffer', '{true && <ExitIntentOffer')
assert.notEqual(bypass, pricing)
assert.throws(() => check(bypass), /Pricing flag gates mounting/)
console.log('PASS · botão de saída isolado ao Pricing · 1/1 mutante')
