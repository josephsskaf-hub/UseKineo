// Current Standard table and the isolated 24/10 reader must both be correct.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { semIdiomasFormatos2410 } from './test-support/desfaz-idiomas-formatos-2410.mjs'

const file = 'lib/durationByEngine.ts'
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const now = source(file)
const digest = text => createHash('sha256').update(text).digest('hex')
const before = '46209b34c5897e137fffeef0a158114c412e8962f918955c2e909b3874c6431b'
assert.match(source('lib/standardDurations.ts'), /STANDARD_DURATIONS = \[15, 30, 35, 45, 60\] as const/)
assert.match(source('lib/seo/citacoesRotina1711.ts'), /STANDARD_FILM_NAME = GEMINI_OMNI_NOME_PUBLICO_2511/)
assert.match(now, /if \(k === 'h3_max_turbo'\) return 'MiniMax H3 Turbo'\n  return STANDARD_FILM_NAME/)
assert.match(now, /SEEDANCE_DURATIONS = \[\.\.\.STANDARD_DURATIONS, 90\]/)
for (const eol of ['\n', '\r\n']) {
  const input = now.replaceAll('\n', eol)
  const output = semIdiomasFormatos2410(input, file)
  const lf = output.replaceAll('\r\n', '\n')
  assert.equal(digest(lf), before)
  assert.equal(output, lf.replaceAll('\n', eol))
  assert.equal(semIdiomasFormatos2410(input, file.replace('/', '\\')), output)
  assert.equal(semIdiomasFormatos2410(output, file), output)
  assert.equal(semIdiomasFormatos2410(input, 'lib/other.ts'), input)
}
for (const marker of ['return STANDARD_FILM_NAME', '...STANDARD_DURATIONS, 90', 'Kling 4.0. Pick', 'verticalStandard15 =', 'Nothing was charged.', 'const words = narrationWordCount', 'KINEO-MOTORES-SAEM-0511']) {
  assert.ok(now.includes(marker), marker)
  for (const value of ['', marker + marker]) {
    const mutated = now.replace(marker, () => value)
    assert.throws(() => semIdiomasFormatos2410(mutated, file), /desfaz-|durationByEngine/)
  }
}
assert.throws(() => semIdiomasFormatos2410(now + '// unrelated\n', file), /desfaz-|durationByEngine/)
console.log('Standard duration receipt validated including LF, CRLF, idempotence and mutations')
