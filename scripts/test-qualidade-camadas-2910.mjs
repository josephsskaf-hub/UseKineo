// KINEO-QUALIDADE-REGRESSOES-2910 — offline proof of the exact historical layer.
// The live quality/cast contracts remain covered by test-qualidade-todos-motores-
// 2910 and test-elenco-marcador-2910 against RAW product sources.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { QUALIDADE_ELENCO_2910 as manifest, semQualidadeElenco2910, deltaQualidadeElenco2910Exato } from './test-support/desfaz-qualidade-elenco-2910.mjs'
import { semAdsCena95Pacing2110 } from './test-support/desfaz-ads-cena-95-pacing-2110.mjs'
import { semElencoEpoca2710 } from './test-support/desfaz-consertos-2710.mjs'

const lf = s => s.replace(/\r\n/g, '\n')
const git = (...args) => lf(execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }))
// The integration committed three unrelated advertising changes between
// the reviewed base and the quality patch. Verify the exact hunk against
// the integrated Git parent before projecting it onto the reviewed tree.
const delivered = 'ac43dddefbd4da61ff26f106a57941554267ce7e'
const beforeIntegration = '8f414f5ab2077e7b9c7921016613bac5345c8ff5'
function reviewed(file) {
  const integrated = git('show', delivered + ':' + file)
  if (!['lib/ads/cena/escolhaPlan.ts', 'lib/ads/cena/escolhaStills.ts', 'lib/ads/v2Advance.ts'].includes(file)) return integrated
  let prior = integrated
  let projected = git('show', manifest.base + ':' + file)
  for (const h of manifest.scope[file].hunks) {
    assert.equal(prior.split(h.after).length, 2, 'one reviewed block in integration: ' + file)
    assert.equal(projected.split(h.before).length, 2, 'one target at reviewed base: ' + file)
    prior = prior.replace(h.after, () => h.before)
    projected = projected.replace(h.before, () => h.after)
  }
  assert.equal(prior, git('show', beforeIntegration + ':' + file), 'integration contains only the reviewed change: ' + file)
  return projected
}
let sources = 0, rejectedMutants = 0
for (const [file, entry] of Object.entries(manifest.scope)) {
  const raw = reviewed(file), base = git('show', `${manifest.base}:${file}`)
  assert.equal(semQualidadeElenco2910(raw, file), base, `whole historical source restored: ${file}`)
  assert.equal(semQualidadeElenco2910(base, file), base, `idempotent baseline: ${file}`)
  assert.equal(semQualidadeElenco2910(raw.replace(/\n/g, '\r\n'), file), base.replace(/\n/g, '\r\n'), `CRLF: ${file}`)
  assert.ok(deltaQualidadeElenco2910Exato(raw, base, file), `exact authorized delta: ${file}`)
  assert.ok(!deltaQualidadeElenco2910Exato(raw, base + '\n// unrelated upstream edit\n', file))
  const changed = raw + '\n// unexpected change outside reviewed layer\n'
  assert.throws(() => semQualidadeElenco2910(changed, file), /fonte divergente/, file)
  assert.ok(!deltaQualidadeElenco2910Exato(changed, base, file), `path gate rejects extra edit: ${file}`)
  // Change the real changed hunk while retaining the task markers: no marker-based approval.
  const partial = raw.replace(entry.hunks[0].after, entry.hunks[0].after + '\nvoid 0;\n')
  assert.throws(() => semQualidadeElenco2910(partial, file), /fonte divergente/, file)
  rejectedMutants += 2; sources++
}
for (const file of Object.keys(manifest.addedSources)) {
  const raw = reviewed(file)
  assert.equal(git('ls-tree', '--name-only', manifest.base, '--', file), '', `new file absent in historical base: ${file}`)
  assert.ok(deltaQualidadeElenco2910Exato(raw, null, file))
  assert.ok(!deltaQualidadeElenco2910Exato(raw + '\nvoid 0;\n', null, file))
  assert.ok(!deltaQualidadeElenco2910Exato(raw, raw, file), 'existing upstream module never excluded as new')
  rejectedMutants++; sources++
}
assert.equal(semQualidadeElenco2910('unrelated source', 'lib/unrelated.ts'), 'unrelated source')
assert.ok(!deltaQualidadeElenco2910Exato('KINEO-QUALIDADE-TODOS-MOTORES-2910', null, 'lib/cinematic/unreviewed.ts'))
for (const file of ['lib/ads/cena/plan.ts', 'lib/ads/cena/pipeline95.ts']) {
  const raw = reviewed(file), base = git('show', `${manifest.base}:${file}`)
  assert.equal(semAdsCena95Pacing2110(raw, file), semAdsCena95Pacing2110(base, file), `entire idiomas/pacing historical chain preserved: ${file}`)
}
const route = 'app/api/generate-video-cinematic/route.ts'
const rawRoute = reviewed(route), baseRoute = git('show', `${manifest.base}:${route}`)
assert.equal(semElencoEpoca2710(semQualidadeElenco2910(rawRoute, route), route), semElencoEpoca2710(baseRoute, route), 'ElencoEpoca rollback retains the exact same upstream result')
console.log(`ok qualidade/camadas: ${sources} reviewed sources; ${rejectedMutants} altered/partial-source mutants rejected; unchanged historical chains and CRLF`)
