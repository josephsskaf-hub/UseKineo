import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const page = fs.readFileSync(new URL('../app/(auth)/signup/page.tsx', import.meta.url), 'utf8')
const handler = page.match(/  async function handleSignup\(e: React\.FormEvent\) \{[\s\S]*?\n  \}/)?.[0]
assert.ok(handler)
const compiled = ts.transpile(handler, { target: ts.ScriptTarget.ES2022 })
const destination = '/create/cartoon?draft=offline-test'
const user = { id: 'test-account', identities: [{}] }

async function submit(response) {
  const result = { requests: [], posts: [], steps: [] }
  const form = {
    email: 'test@example.invalid', password: 'offline-test',
    supabase: { auth: { signUp: async input => {
      result.requests.push(input)
      if (response instanceof Error) throw response
      return response
    } } },
    window: { location: { origin: 'https://example.invalid', search: '', assign: url => { result.url = url } } },
    fetch: async url => { result.posts.push(url) },
    setLoading: value => { result.loading = value },
    setSuccess: value => { result.success = value },
    setError: value => { result.error = value },
    trackCheckoutAuthStep: step => result.steps.push(step),
    trackOrganicMethod() {}, isDisposableEmail: () => false,
    activationRedirectFromSearch: () => destination, destinoDaIdeia: url => url,
    organicHandoffRef: { current: null }, trackSignupSource() {},
  }
  await vm.runInNewContext(compiled + '\nhandleSignup({preventDefault(){}})', form)
  assert.equal(result.requests.length, 1)
  assert.equal(new URL(result.requests[0].options.emailRedirectTo).searchParams.get('next'), destination)
  return result
}

const signed = await submit({ data: { user, session: { user } }, error: null })
assert.equal(signed.url, destination)
assert.ok(signed.steps.includes('completed'))
assert.ok(signed.posts.includes('/api/auth/activation-completed'))
for (const identities of [[{}], []]) {
  const pending = await submit({ data: { user: { ...user, identities }, session: null }, error: null })
  assert.equal(pending.success, true)
  assert.equal(pending.loading, false)
  assert.equal(pending.url, undefined)
  assert.deepEqual(pending.posts, [])
}
for (const response of [new Error('offline'), { error: { message: 'Retry later' }, data: null }, { data: { user: null, session: null }, error: null }]) {
  const failure = await submit(response)
  assert.ok(failure.error)
  assert.equal(failure.loading, false)
  assert.equal(failure.success, undefined)
  assert.equal(failure.url, undefined)
  assert.deepEqual(failure.posts, [])
}
console.log('6 email signup paths passed with mocked transport')
