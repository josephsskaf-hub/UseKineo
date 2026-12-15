import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const { accountWords } = createOfflineLoader()('lib/auth/accountWords.ts')
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const page = fs.readFileSync(new URL('../app/(auth)/signup/page.tsx', import.meta.url), 'utf8')
const handler = page.match(/  async function handleSignup\(e: React\.FormEvent\) \{[\s\S]*?\n  \}/)?.[0]
assert.ok(handler)
const compiled = ts.transpile(handler, { target: ts.ScriptTarget.ES2022 })
const destination = '/create/cartoon?draft=offline-test'
const user = { id: 'test-account', identities: [{}] }

const parsed = ts.createSourceFile('signup.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
function confirmationView(node) {
  if (ts.isConditionalExpression(node) && ts.isJsxExpression(node.parent) && node.condition.getText(parsed) === 'success') return node.whenTrue
  return ts.forEachChild(node, confirmationView)
}
const view = confirmationView(parsed)
assert.ok(view)
const markup = ts.transpileModule('const output = ' + view.getText(parsed) + '; output', {
  fileName: 'view.tsx', compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
}).outputText
const html = renderToStaticMarkup(vm.runInNewContext(markup, {
  words: accountWords('en'), React, Link: 'a', destinoDaIdeia: url => url, activationRedirect: destination, savedProductDestination: null, savedCreation: null,
  checkoutResolution: null, email: 'test@example.invalid', loginHref: '/login?redirect=%2Fcreate%2Fcartoon',
}))
assert.match(html, /If confirmation is required/)
assert.match(html, /return to this tab/)
assert.match(html, />Sign in<|>Back to Sign In</i)
assert.match(html, /href="\/login\?redirect=%2Fcreate%2Fcartoon"/)
assert.doesNotMatch(html, /User already registered|We sent a confirmation/)

async function submit(response) {
  const result = { requests: [], posts: [], steps: [] }
  const form = { language: 'de',
    email: 'test@example.invalid', password: 'offline-test',
    bindHomeFilmEmailSignup() {},
    rememberEmailLogin() { result.remembered = true },
    supabase: { auth: { signInWithPassword: async () => ({data:{session:null}}), signUp: async input => {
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
    signupLandingCallback: url => url, pinSignupLanding: () => undefined, // Storage blocked in this fixture.
    trackOrganicMethod() {}, isDisposableEmail: () => false,
    activationRedirectFromSearch: () => destination, destinoDaIdeia: url => url,
    organicHandoffRef: { current: null }, trackSignupSource() {},
  }
  await vm.runInNewContext(compiled + '\nhandleSignup({preventDefault(){}})', form)
  assert.equal(!!result.remembered, !!response?.data?.session && !response.error)
  assert.equal(result.requests.length, 1)
  assert.equal(result.requests[0].options.data.ui_language, 'de')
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
for (const code of ['email_exists', 'user_already_exists']) {
  const duplicate = await submit({ data: null, error: { code, message: 'User already registered' } })
  assert.equal(duplicate.success, true)
  assert.equal(duplicate.error, null)
  assert.equal(duplicate.loading, false)
  assert.equal(duplicate.url, undefined)
  assert.deepEqual(duplicate.posts, [])
}
for (const response of [new Error('offline'), { error: { message: 'Retry later' }, data: null }, { data: { user: null, session: null }, error: null }]) {
  const failure = await submit(response)
  assert.ok(failure.error)
  assert.equal(failure.loading, false)
  assert.equal(failure.success, undefined)
  assert.equal(failure.url, undefined)
  assert.deepEqual(failure.posts, [])
}
console.log('8 email signup paths passed with mocked transport')
