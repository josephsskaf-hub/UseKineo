// Complemento de D60 e D66. Não substitui nem aposenta nenhum dos dois.
// A prova usa o catálogo e os predicados reais em arquivos separados. Só o
// reconhecimento da conta interna é simulado, com endereços reservados.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const launch = 'lib/engineLaunch.ts'
const access = 'lib/engineLaunchAccess.ts'
const internal = 'house@example.invalid'
const publicUser = 'visitor@example.invalid'
function world(file, before, after) {
  let changes = 0
  const load = createOfflineLoader({
    mocks: { '@/lib/internalAccounts': { isInternalEmail: mail => mail === internal } },
    source: (path, text) => {
      if (path !== file) return text
      assert.equal(text.split(before).length, 2, 'mutante sem âncora única')
      assert.notEqual(before, after)
      ++changes
      return text.replace(before, after)
    }
  })
  const catalog = load(launch)
  const rules = load(access)
  assert.equal(changes, file ? 1 : 0)
  return { catalog, rules }
}
function verifyList({ catalog: c }) {
  assert.equal(c.VIDEO_ENGINE_COUNT_WORD, 'Two')
  assert.equal(c.VIDEO_ENGINE_COUNT_SENTENCE_START, 'Two')
  assert.equal(c.VIDEO_ENGINE_LIST_COPY, 'Gemini Omni Flash 1.2 and Kling 4.0')
  assert.equal(c.enginePaused('avatar'), null)
  assert.equal(c.enginePaused('presenter'), null)
}
function verifyRules({ catalog: c, rules: r }) {
  assert.equal(c.AVATAR_PUBLIC, false)
  assert.equal(c.KINEO1_PUBLIC, false)
  assert.equal(r.avatarVisible(internal), true)
  assert.equal(r.kineo1Visible(internal), true)
  for (const mail of [null, undefined, publicUser]) {
    assert.equal(r.avatarVisible(mail), false)
    assert.equal(r.kineo1Visible(mail), false)
  }
  for (const hasPaid of [true, false, null]) for (const usedFast of [true, false, null]) for (const boughtPack of [true, false, null]) {
    assert.equal(r.kineo1Visible(publicUser, { hasPaid, usedFast, boughtPack }),
      (hasPaid === true && usedFast === true) || boughtPack === true)
  }
}
const current = world()
verifyList(current)
verifyRules(current)
const fail = () => { throw Error('leitura indevida') }
const resolve = current.rules.resolveKineo1Flag
assert.equal(await resolve(internal, fail, fail), true)
for (const paid of [false, null, undefined]) assert.equal(await resolve(publicUser, () => paid, fail), false)
for (const usedFast of [true, false]) for (const boughtPack of [true, false]) {
  let reads = 0
  assert.equal(await resolve(publicUser, () => true, async () => { ++reads; return { usedFast, boughtPack } }), usedFast || boughtPack)
  assert.equal(reads, 1)
}
await assert.rejects(resolve(publicUser, () => true, fail), /leitura indevida/)
for (const [before, after] of [
  ['return AVATAR_PUBLIC || isInternalEmail(email)', 'return true'],
  ['(l.hasPaid === true && l.usedFast === true)', '(l.usedFast === true)'],
  [' || l.boughtPack === true', ''],
  ['if (KINEO1_PUBLIC || isInternalEmail(email)) return true', 'return true'],
]) {
  const mutated = world(access, before, after)
  assert.throws(() => verifyRules(mutated), assert.AssertionError)
}
for (const flag of ['KINEO1_PUBLIC', 'AVATAR_PUBLIC']) {
  const changed = world(launch, 'export const ' + flag + ' = false', 'export const ' + flag + ' = true')
  assert.equal(changed.rules.avatarVisible(publicUser), flag === 'AVATAR_PUBLIC')
  assert.equal(changed.rules.kineo1Visible(publicUser), flag === 'KINEO1_PUBLIC')
}
const extra = world(launch, '[GEMINI_OMNI_NOME_PUBLICO_2511, PREMIUM_FILM_ENGINE_OFFER_NAME]', "[GEMINI_OMNI_NOME_PUBLICO_2511, PREMIUM_FILM_ENGINE_OFFER_NAME, 'Avatar']")
assert.equal(extra.catalog.VIDEO_ENGINE_COUNT_WORD, 'Three')
assert.match(extra.catalog.VIDEO_ENGINE_LIST_COPY, / and Avatar$/)
assert.throws(() => verifyList(extra), assert.AssertionError)
console.log('OK · acesso e vitrine atuais, legado, leituras e mutantes de D60/D66')
