// Exercise the Next handlers, metadata and token store with no network or credentials.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const file = path => new URL('../../' + path, import.meta.url).href
const load = path => import(file(path) + '?oauth2912')
const nextServer = file('node_modules/next/server.js')

function memoryStore() {
  const tables = { mcp_oauth_clients: [], mcp_oauth_codes: [], mcp_oauth_tokens: [] }
  return {
    tables,
    from(name) {
      const rows = tables[name]
      assert.ok(rows, 'Unexpected table ' + name)
      const filters = []
      let insert, update, single = false
      function run() {
        const result = rows.filter(row => filters.every(match => match(row)))
        if (insert) {
          const row = { ...insert, id: rows.length + 1, created_at: new Date().toISOString(), used_at: null, revoked_at: null }
          rows.push(row)
          return { data: row, error: null }
        }
        if (update) for (const row of result) Object.assign(row, update)
        return { count: result.length, data: single ? structuredClone(result[0] ?? null) : result, error: null }
      }
      return {
        select() { return this },
        insert(obj) { insert = obj; return this },
        update(obj) { update = obj; return this },
        maybeSingle() { single = true; return this },
        eq(k, v) { filters.push(row => row[k] === v); return this },
        is(k, v) { return this.eq(k, v) },
        not(k, op, v) { assert.equal(op, 'is'); filters.push(row => row[k] !== v); return this },
        gte(k, v) { filters.push(row => row[k] >= v); return this },
        or(expr) {
          const conditions = expr.split(',').map(cond => cond.split('.eq.'))
          filters.push(row => conditions.some(([k, v]) => row[k] === v))
          return this
        },
        then(res, rej) { return Promise.resolve(run()).then(res, rej) },
      }
    },
  }
}

export async function testPluginOauth() {
  const world = globalThis.__oauth2912 = { db: memoryStore(), events: [], trials: [], user: null }
  const mocks = {
    '@/lib/mcp/studioOauthStore': "export * from '" + file('lib/mcp/studioOauthStore.ts') + "?oauth2912'; export const studioAdmin = () => globalThis.__oauth2912.db",
    '@supabase/supabase-js': 'export const createClient = () => { throw Error("No service access in offline test") }',
    '@/lib/supabase/server': 'const session = async () => ({ data: { user: globalThis.__oauth2912.user } }); export const createClient = () => ({ auth: { getUser: session, exchangeCodeForSession: session } })',
    '@/lib/serverEvents': 'export const writeServerEvent = async e => globalThis.__oauth2912.events.push(e)',
    '@/lib/mcp/studioTools': 'export const STUDIO_AUTH_EVENT = "auth", STUDIO_TOKEN_EVENT = "token", recordStudioEvent = async () => { throw Error("Unexpected Studio event") }',
    // The existing signup handlers are real. The grant stays behind the same
    // server boundary as on the site, with the user's actual session identity.
    'next/headers': 'export const cookies = () => ({get: () => undefined})',
    '@/lib/auth/lastSignIn': 'export const callbackMethod = () => null, LAST_LOGIN_COOKIE = "last", LAST_LOGIN_AGE = 0',
    '@/lib/growth/landingUtmAllowlist': 'export const removeIncompleteBusinessAgentTag = params => params',
    '@/lib/create/homeFilmSignupReceipt': 'export const HOME_FILM_CALLBACK_COOKIE = "film", homeFilmDraftFromPath = () => null',
    '@/lib/growth/checkoutOAuthFailureHandoff': 'export const buildCheckoutOAuthFailureHandoff = () => ({})',
    '@/lib/growth/checkoutAuthSessionBridge': 'export const CHECKOUT_AUTH_SESSION_COOKIE = "checkout", CHECKOUT_AUTH_SESSION_BRIDGE_VERSION = "test", normalizeEventSessionId = () => null',
    '@/lib/siteNovoSplit0812': 'export const SITE_NOVO_VISITOR_COOKIE = "site", siteNovoMetadata = () => ({})',
    '@/lib/growth/signupLandingSession': 'export const signupLandingCookie = () => null, signupLandingFromCookies = () => null',
    '@/lib/affiliateSignupFinalization': 'export const AFFILIATE_ATTRIBUTION_COOKIE_NAMES = [], finalizeAffiliateSignupAttribution = async () => ({clearCookies: false})',
    '@/lib/freeFilmPolicy': 'export const paisDoRequest = () => "BR"',
    '@/lib/trialFingerprint': 'export const trialFingerprintFromHeaders = () => "test-device"',
    '@/lib/reverseTrial': 'export const maybeActivateReverseTrial = async input => { globalThis.__oauth2912.trials.push(input); return { activated: false, reason: "offline" } }',
  }
  const hook = registerHooks({
    resolve(spec, context, next) {
      if (spec.startsWith('file:') && spec.endsWith('?oauth2912')) return { url: spec, shortCircuit: true }
      if (!context.parentURL?.endsWith('?oauth2912')) return next(spec, context)
      if (Object.hasOwn(mocks, spec)) return { url: 'oauth2912:' + encodeURIComponent(spec), shortCircuit: true }
      if (spec === 'next/server') return { url: nextServer, shortCircuit: true }
      if (spec.startsWith('@/')) return { url: file(spec.slice(2) + '.ts') + '?oauth2912', shortCircuit: true }
      return next(spec, context)
    },
    load(url, context, next) {
      if (url.startsWith('oauth2912:')) return { format: 'module', source: mocks[decodeURIComponent(url.slice('oauth2912:'.length))], shortCircuit: true }
      return next(url, context)
    },
  })
  const before = { PLUGIN_REVIEW_3012: process.env.PLUGIN_REVIEW_3012, PLUGIN_REVIEW_DEMO_USER_ID: process.env.PLUGIN_REVIEW_DEMO_USER_ID, PLUGIN_FILMA_2912: process.env.PLUGIN_FILMA_2912, MCP_STUDIO_LIVE: process.env.MCP_STUDIO_LIVE }
  try {
    const { NextRequest } = await import(nextServer)
    const route = path => load('app/' + path + '/route.ts')
    const as = await route('.well-known/oauth-authorization-server')
    const root = await route('.well-known/oauth-protected-resource')
    const prm = await route('.well-known/oauth-protected-resource/api/mcp/chatgpt')
    const oauth = await load('lib/mcp/studioOauth.ts')
    const store = await load('lib/mcp/studioOauthStore.ts')
    const plugin = await load('lib/mcp/pluginOauth.ts')
    const register = await route('api/mcp/chatgpt/oauth/register')
    const authorize = await route('api/mcp/chatgpt/oauth/authorize')
    const token = await route('api/mcp/chatgpt/oauth/token')
    const revoke = await route('api/mcp/chatgpt/oauth/revoke')
    const www = 'https://www.usekineo.com'
    const host = 'https://plugin.usekineo.com'
    const resource = host + '/api/mcp/chatgpt'
    const studio = www + '/api/mcp/studio'
    const base = www + '/api/mcp/chatgpt/oauth'
    const callback = 'https://chatgpt.com/connector_platform_oauth_redirect'
    const scope = 'kineo:video'
    const get = url => new NextRequest(url, { headers: { host: new URL(url).host } })
    const post = (url, body, cookie = '') => new NextRequest(url, {
      method: 'POST',
      headers: { host: new URL(url).host, cookie, 'content-type': typeof body === 'string' ? 'application/json' : 'application/x-www-form-urlencoded' },
      body: typeof body === 'string' ? body : new URLSearchParams(body).toString(),
    })
    const dcr = uris => register.POST(post(base + '/register', JSON.stringify({ redirect_uris: uris, client_name: 'arbitrary name' })))

    // Exercise the actual review routes with the live plugin disabled.
    process.env.PLUGIN_FILMA_2912 = 'off'
    process.env.PLUGIN_REVIEW_3012 = 'internal'
    delete process.env.PLUGIN_REVIEW_DEMO_USER_ID
    const reviewPath = 'api/mcp/chatgpt/review'
    const audience = host + '/' + reviewPath
    const reviewAS = await route('.well-known/oauth-authorization-server/' + reviewPath)
    const reviewPRM = await route('.well-known/oauth-protected-resource/' + reviewPath)
    const metadata = async (kind, endpoint) => {
      const u = host + '/.well-known/oauth-' + kind + '/' + reviewPath
      assert.equal((await endpoint.GET(get(u.replace(host,www)))).status,404)
      return (await endpoint.GET(get(u))).json()
    }
    const discovery = await metadata('protected-resource', reviewPRM)
    assert.equal(discovery.resource, audience)
    assert.deepEqual(discovery.authorization_servers, [audience])
    const issuer = await metadata('authorization-server', reviewAS)
    assert.equal(issuer.issuer, audience)
    assert.equal(issuer.authorization_response_iss_parameter_supported, true)
    assert.deepEqual(issuer.code_challenge_methods_supported, ['S256'])
    const reviewOAuth = www + '/' + reviewPath + '/oauth/'
    const endpoint = async (verb, field) => {
      assert.equal(issuer[field + '_endpoint'], reviewOAuth + verb)
      return route(reviewPath + '/oauth/' + verb)
    }
    const registration = await endpoint('register','registration')
    const consentRoute = await endpoint('authorize','authorization')
    const exchangeRoute = await endpoint('token','token')
    const revocation = await endpoint('revoke','revocation')
    const enroll = uri => registration.POST(post(issuer.registration_endpoint, JSON.stringify({ redirect_uris:[uri] })))
    assert.equal((await enroll(callback + '/')).status,400)
    const registered = await (await enroll(callback)).json()
    assert.ok(oauth.matchesOauthClient(registered.client_id,true,true))
    assert.ok(!oauth.matchesOauthClient(registered.client_id,true,false))
    assert.ok(!oauth.matchesOauthClient(registered.client_id,false,false))
    const proof = 'P'.repeat(54)
    const fields = {client_id:registered.client_id, redirect_uri:callback, resource:audience, scope, response_type:'code',
      state:'review', code_challenge_method:'S256',code_challenge:oauth.pkceChallengeOf(proof)}
    const begin = (extra={}) => consentRoute.GET(get(issuer.authorization_endpoint+'?'+new URLSearchParams({...fields,...extra})))
    const location = res => new URL(res.headers.get('location'))
    assert.equal(location(await begin({resource})).searchParams.get('error'),'invalid_target')
    const resumeReview = location(await begin()).searchParams.get('redirect')
    assert.equal(new URL(resumeReview,www).pathname,'/'+reviewPath+'/oauth/authorize')
    assert.equal(new URL(resumeReview,www).searchParams.get('resource'),audience)
    const { INTERNAL_EXACT_EMAILS } = await load('lib/internalAccounts.ts')
    world.user = {id:'reviewer',email:['test-person','example.invalid'].join('@')}
    world.db.auth = { admin: { getUserById: async () => ({data:{user:world.user},error:null}) } }
    const denied = location(await begin())
    assert.equal(denied.searchParams.get('iss'),audience)
    assert.equal(denied.searchParams.get('error'),'access_denied')
    assert.equal(denied.searchParams.has('code'),false)
    assert.match(denied.searchParams.get('error_description'),/not authorized/)
    world.user.email = INTERNAL_EXACT_EMAILS[0]
    assert.equal((await begin()).status,200)
    world.user.email = ['example','example.invalid'].join('@')
    process.env.PLUGIN_REVIEW_DEMO_USER_ID = world.user.id
    const page = await begin()
    const markup = await page.text()
    assert.ok(markup.includes('action="/'+reviewPath+'/oauth/authorize"'))
    const nonce = markup.match(/name="nonce" value="([^"]+)"/)[1]
    const accept = () => consentRoute.POST(post(issuer.authorization_endpoint,{...fields,nonce,action:'allow'},page.headers.get('set-cookie').split(';')[0]))
    delete process.env.PLUGIN_REVIEW_DEMO_USER_ID
    assert.equal(location(await accept()).searchParams.get('error'),'access_denied')
    process.env.PLUGIN_REVIEW_DEMO_USER_ID = world.user.id
    const redirect = location(await accept())
    assert.equal(redirect.searchParams.get('iss'),audience)
    assert.equal(redirect.searchParams.get('state'),fields.state)
    assert.equal(redirect.origin+redirect.pathname,callback)
    const authorization = {grant_type:'authorization_code',client_id:fields.client_id,resource:audience,
      redirect_uri:callback,code:redirect.searchParams.get('code'),code_verifier:proof}
    const issue = body => exchangeRoute.POST(post(issuer.token_endpoint,body))
    assert.equal((await issue({...authorization,resource})).status,400)
    const reviewPair = await (await issue(authorization)).json()
    assert.ok(reviewPair.access_token && reviewPair.refresh_token)
    const renewal = {grant_type:'refresh_token',client_id:fields.client_id,resource:audience,refresh_token:reviewPair.refresh_token}
    process.env.PLUGIN_FILMA_2912 = 'public'
    assert.equal((await token.POST(post(base+'/token',{...renewal,resource}))).status,401)
    assert.equal((await revoke.POST(post(base+'/revoke',{token:reviewPair.access_token}))).status,200)
    assert.equal((await store.findByAccess(world.db,reviewPair.access_token)).revoked_at,null)
    delete process.env.PLUGIN_REVIEW_DEMO_USER_ID
    assert.equal((await issue(renewal)).status,400)
    process.env.PLUGIN_REVIEW_DEMO_USER_ID = world.user.id
    const renewed = await (await issue(renewal)).json()
    assert.ok(renewed.access_token)
    assert.equal((await revocation.POST(post(issuer.revocation_endpoint,{token:renewed.access_token}))).status,200)
    assert.ok((await store.findByAccess(world.db,renewed.access_token)).revoked_at)
    world.user = null
    world.events.length = 0
    world.db = memoryStore()
    console.log('PASS · review-only issuer, DCR, callback, consent, internal/demo identity, denial, token isolation and revocation')

    // 05/11: never inherit Studio discovery when the package is anonymous.
    process.env.MCP_STUDIO_LIVE = 'true'
    for (const mode of ['off', 'true', 'PUBLIC']) {
      process.env.PLUGIN_FILMA_2912 = mode
      for (const metadata of [as, root, prm]) assert.equal(metadata.GET(get(host)).status, 404)
      assert.equal((await dcr([callback])).status, 404)
    }
    process.env.PLUGIN_FILMA_2912 = 'internal'
    assert.equal(root.GET(get(www)).status, 404)
    assert.equal(prm.GET(get(www)).status, 404)
    assert.equal((await as.GET(get(www)).json()).issuer, www)
    process.env.MCP_STUDIO_LIVE = 'off'
    assert.equal(as.GET(get(www)).status, 404)
    const info = await as.GET(get(host)).json()
    const protectedInfo = await prm.GET(get(host)).json()
    assert.deepEqual(await root.GET(get(host)).json(), protectedInfo)
    assert.equal(protectedInfo.resource, resource)
    assert.deepEqual(protectedInfo.authorization_servers, [host])
    assert.equal(info.issuer, host)
    assert.equal(info.authorization_response_iss_parameter_supported, true)
    assert.equal(info.authorization_endpoint, base + '/authorize')
    assert.equal(info.token_endpoint, base + '/token')
    assert.equal(info.registration_endpoint, base + '/register')
    assert.deepEqual(info.code_challenge_methods_supported, ['S256'])
    assert.ok(plugin.pluginAuthenticateHeader().includes(host + '/.well-known/oauth-protected-resource/api/mcp/chatgpt'))
    assert.ok(!JSON.stringify([info, protectedInfo]).includes('/api/mcp/studio'))
    for (const invalid of [[callback + '/'], [callback + '?q=1'], [callback, 'https://example.org'], ['http://localhost:1321/callback']]) {
      assert.equal((await dcr(invalid)).status, 400)
    }
    const reg = await dcr([callback])
    assert.equal(reg.status, 201)
    const client = await reg.json()
    assert.equal(client.scope, scope)
    assert.ok(oauth.isPluginClientId(client.client_id))
    const verifier = 'A'.repeat(54)
    const request = {
      client_id: client.client_id, redirect_uri: callback, resource, scope, response_type: 'code',
      code_challenge: oauth.pkceChallengeOf(verifier), code_challenge_method: 'S256', state: 'a+b=2:x',
    }
    const open = (fields = {}) => authorize.GET(get(info.authorization_endpoint + '?' + new URLSearchParams({ ...request, ...fields })))
    const returned = (response, error) => {
      assert.equal(response.status, 302)
      const location = new URL(response.headers.get('location'))
      assert.equal(location.origin + location.pathname, callback)
      assert.equal(location.searchParams.get('iss'), info.issuer)
      assert.equal(location.searchParams.get('state'), request.state)
      assert.equal(location.searchParams.get('error'), error)
      assert.equal(location.searchParams.has('code'), !error)
      return location.searchParams.get('code')
    }
    assert.equal((await open({ redirect_uri: callback + '?x' })).status, 400)
    returned(await open({ resource: studio }), 'invalid_target')
    returned(await open({ scope: 'kineo:studio' }), 'invalid_scope')
    returned(await open({ code_challenge_method: 'plain' }), 'invalid_request')
    const loginResponse = await open()
    const login = new URL(loginResponse.headers.get('location'))
    assert.equal(login.origin + login.pathname, www + '/login')
    assert.equal(login.searchParams.get('utm_source'), 'kineo_chatgpt_plugin')
    assert.ok(!login.searchParams.has('source'), 'source=chatgpt_plugin would hide email signup')
    const { resolveAuthRedirect } = await load('lib/authRedirect.ts')
    const { destinoDaIdeia } = await load('lib/growth/ideiaPousaNoStudio.ts')
    const next = login.searchParams.get('redirect')
    assert.equal(destinoDaIdeia(resolveAuthRedirect(next)), next)
    assert.equal(new URL(next, www).pathname, '/api/mcp/chatgpt/oauth/authorize')
    world.user = { id: 'outside', email: 'test-person@example.org' }
    returned(await open(), 'access_denied')
    process.env.PLUGIN_FILMA_2912 = 'public'
    const now = new Date().toISOString()
    Object.assign(world.user, { created_at: now, last_sign_in_at: now })
    const email = await route('api/auth/activation-completed')
    const activation = await email.POST(post(www + '/api/auth/activation-completed', JSON.stringify({ destination: next })))
    assert.equal(activation.status, 200)
    assert.equal(world.events[0].name, 'email_signup_completed')
    const authCallback = await route('auth/callback')
    const completion = await authCallback.GET(get(www + '/auth/callback?code=test&next=' + encodeURIComponent(next)))
    const resume = new URL(completion.headers.get('location'))
    assert.equal(resume.searchParams.get('signup'), '1')
    assert.equal(resume.searchParams.get('state'), request.state)
    assert.equal(world.events[1].name, 'auth_callback_completed')
    assert.equal(world.trials.length, 2)
    for (const [i, trial] of world.trials.entries()) {
      assert.equal(world.events[i].metadata.destination_path, '/api/mcp/chatgpt/oauth/authorize')
      assert.deepEqual(trial, { userId: world.user.id, email: world.user.email, userCreatedAt: now, fingerprintHash: 'test-device', country: 'BR' })
    }
    world.events.length = 0
    const consent = await authorize.GET(get(resume.href))
    assert.equal(consent.status, 200)
    const html = await consent.text()
    assert.ok(!html.includes('arbitrary name'))
    assert.ok(html.includes('action="/api/mcp/chatgpt/oauth/authorize"'))
    const hidden = Object.fromEntries([...html.matchAll(/type="hidden" name="([^"]+)" value="([^"]*)"/g)].map(([, k, v]) => [k, v]))
    const cookie = consent.headers.get('set-cookie').split(';')[0]
    const allow = (fields = {}, nonceCookie = cookie) => authorize.POST(post(info.authorization_endpoint, { ...hidden, action: 'allow', ...fields }, nonceCookie))
    returned(await allow({}, ''), 'invalid_request')
    returned(await allow({ code_challenge: oauth.pkceChallengeOf('B'.repeat(54)) }), 'invalid_request')
    returned(await allow({ action: 'deny' }), 'access_denied')
    world.user.id = 'different'
    returned(await allow(), 'invalid_request')
    world.user.id = 'outside'
    assert.equal(world.db.tables.mcp_oauth_codes.length, 0)
    const code = returned(await allow(), null)
    const grant = { grant_type: 'authorization_code', code, client_id: client.client_id, redirect_uri: callback, resource, code_verifier: verifier }
    const exchange = fields => token.POST(post(info.token_endpoint, fields))
    assert.equal((await exchange({ ...grant, resource: studio })).status, 400)
    assert.equal((await exchange({ ...grant, resource: '' })).status, 400)
    const result = await exchange(grant)
    assert.equal(result.status, 200)
    const tokens = await result.json()
    const access = await store.findByAccess(world.db, tokens.access_token)
    assert.equal(access.user_id, world.user.id)
    assert.ok(plugin.pluginTokenScope(access.scope))
    assert.ok(!oauth.studioTokenScope(access.scope))
    assert.ok(!plugin.pluginTokenScope('kineo:studio'))
    assert.ok(!plugin.pluginTokenScope('kineo:studio kineo:video'))
    const refresh = { grant_type: 'refresh_token', client_id: client.client_id, resource, refresh_token: tokens.refresh_token }
    assert.equal((await exchange({ ...refresh, resource: studio })).status, 400)
    const rotated = await exchange(refresh)
    assert.equal(rotated.status, 200)
    assert.equal((await exchange(refresh)).status, 400)
    const pair = await rotated.json()
    assert.equal(world.events.length, 1)
    assert.equal(world.events[0].name, 'chatgpt_plugin_logged_in')
    assert.deepEqual(world.events[0].metadata, { channel: 'chatgpt_plugin' })
    assert.equal((await exchange(grant)).status, 400)
    assert.ok((await store.findByAccess(world.db, pair.access_token)).revoked_at)
    assert.equal((await revoke.POST(post(info.revocation_endpoint, { token: pair.access_token }))).status, 200)
    console.log('  ok  OAuth do plugin · isolamento de 05/11, login, cadastro, PKCE, consentimento, iss, rotação e reuso')
  } finally {
    hook.deregister()
    delete globalThis.__oauth2912
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}
