// Offline. Test only synthetic inputs. Never print the internal account list.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { readCanonicalStringArray, isInternalMeasurementEmail } from './measurement-helpers.mjs'

const fake = new URL('file:///synthetic-only.ts')
const read = fs.readFileSync
let text = ''
try {
  fs.readFileSync = (url,...args) => url === fake ? text : read(url,...args)
  const values = () => readCanonicalStringArray(fake, 'LIST')
  text = "const ADMIN = ('A' as const); export const LIST = [ADMIN, 'B'] as const"
  assert.deepEqual(values(), ['A', 'B'])
  for (const source of [
    "let ADMIN = 'A'; export const LIST = [ADMIN]",
    "const ADMIN = call(); export const LIST = [ADMIN]",
    "export const LIST = [ADMIN]; const ADMIN = 'A'",
    "function f() { const ADMIN = 'x' }; export const LIST = [ADMIN]",
    "const OTHER = 'x'; const ADMIN = OTHER; export const LIST = [ADMIN]",
    "export const LIST = [unknownValue]",
    "export const LIST = ['a', ...x]",
    "export const LIST = [process.env.X]",
  ]) {
    text = source
    assert.throws(values, /must contain string literals only/)
  }
} finally {
  fs.readFileSync = read
}
const exact = readCanonicalStringArray('INTERNAL_EXACT_EMAILS')
assert.ok(exact.length && exact.every(value => isInternalMeasurementEmail(value.toUpperCase())))
console.log('PASS. All exact internal exclusions loaded. Mutable or computed sources rejected.')
