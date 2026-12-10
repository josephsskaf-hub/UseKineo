import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { offlineModules } from './gpt24h-offline-support.mjs'

const require = createRequire(import.meta.url)
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp')
const { resolveRobots } = require('next/dist/build/webpack/loaders/metadata/resolve-route-data')
const load = offlineModules({ mocks: { 'lib/gptHandoff.ts': { LLMS_TXT_PATH: '/llms.txt' } } })
const robots = load('app/robots.ts').default()
assert.equal(robots.rules.length, 3)
for (const rule of robots.rules) {
  for (const path of ['/signup?', '/login?']) assert.ok(rule.disallow.includes(path), path)
  for (const path of ['/signup', '/login', '/_next/static/css/app.css', '/v/example/opengraph-image']) {
    assert.ok(!rule.disallow.some(prefix => path.startsWith(prefix)), path)
  }
}
const serialized = resolveRobots(robots)
assert.equal((serialized.match(/^Disallow: \/signup\?$/gm) ?? []).length, 3)
assert.equal((serialized.match(/^Disallow: \/login\?$/gm) ?? []).length, 3)
const rules = await require('../next.config.js').headers()
const header = rules.find(policy => policy.source === '/v/:id/opengraph-image')
assert.deepEqual(header.headers, [{ key: 'X-Robots-Tag', value: 'noindex' }])
const pattern = pathToRegexp(header.source)
assert.ok(pattern.test('/v/example/opengraph-image'))
for (const path of ['/v/example', '/made-with-kineo/example/opengraph-image', '/_next/static/css/app.css']) {
  assert.ok(!pattern.test(path), path)
}
assert.ok(rules.some(policy => policy.source === '/dev/home-3d/:path*'))
console.log('robots.txt e X-Robots-Tag: variantes de autenticação e imagem corretas, controles CSS/URL pública intactos')
