import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const localized = /^\/(de|fr|es)(?:\/|$)/
const intended = /^\/ai-video-generator\/for\/[^/]+$/
const controls = ['/', '/pricing', '/text-to-video-shorts', '/how-much-do-instagram-reels-pay']

function rootLang(html) {
  return html.match(/<html\b[^>]*\slang=["']([^"']+)["']/i)?.[1]
}

function verify(before, after) {
  const originalPaths = before.routes.filter(path => intended.test(path)).sort()
  const newPaths = after.routes.filter(path => intended.test(path)).sort()
  assert.ok(originalPaths.length >= 129, 'base does not contain the 129 published intent routes')
  assert.deepEqual(newPaths, originalPaths, 'intent prerender routes changed')

  const originalLocalized = before.routes.filter(path => localized.test(path)).sort()
  const newLocalized = after.routes.filter(path => localized.test(path)).sort()
  assert.deepEqual(newLocalized, originalLocalized, 'localized prerender routes changed')
  for (const expected of ['de', 'fr', 'es']) {
    assert.ok(newLocalized.some(path => path.match(localized)[1] === expected), 'missing localized routes: ' + expected)
  }

  let checkedEnglish = 0
  for (const path of [...new Set([...controls, ...newPaths])]) {
    const source = before.html(path)
    if (source === undefined && controls.includes(path)) continue
    const target = after.html(path)
    assert.ok(source && target, 'missing built English HTML: ' + path)
    assert.ok(target === source, 'English HTML changed: ' + path)
    if (before.status?.(path) >= 400) continue
    assert.equal(rootLang(source), 'en', 'unexpected language in base: ' + path)
    assert.equal(rootLang(target), 'en', 'English language regressed: ' + path)
    checkedEnglish++
  }
  for (const path of newLocalized) {
    const source = before.html(path) ?? ''
    const target = after.html(path) ?? ''
    const status = before.status?.(path) ?? 200
    assert.equal(after.status?.(path) ?? 200, status, 'localized status changed: ' + path)
    if (status !== 200) {
      assert.ok(target === source, 'non-200 HTML changed: ' + path)
      continue
    }
    assert.equal(rootLang(target), path.match(localized)[1], 'localized HTML language: ' + path)
    const normalizeLang = html => html.replace(/<html\b[^>]*>/i, tag => tag.replace(/\slang=["'][^"']+["']/i, ' lang="test"'))
    assert.ok(normalizeLang(target) === normalizeLang(source), 'localized HTML beyond language changed: ' + path)
  }

  return { intentPrerendered: newPaths.length, localizedPrerendered: newLocalized.length, checkedEnglish }
}

function build(directory) {
  const root = resolve(directory)
  const manifest = JSON.parse(readFileSync(join(root, 'prerender-manifest.json'), 'utf8'))
  const file = (path, suffix) => join(root, 'server', 'app', (path === '/' ? 'index' : path.slice(1)) + suffix)
  return {
    routes: Object.keys(manifest.routes),
    html(path) {
      const target = file(path, '.html')
      return existsSync(target) ? readFileSync(target, 'utf8') : undefined
    },
    status(path) {
      const target = file(path, '.meta')
      return existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')).status ?? 200 : 200
    },
  }
}

if (process.argv[2] === '--self-test') {
  const intents = Array.from({ length: 129 }, (_, index) => '/ai-video-generator/for/fixture-' + index)
  const routes = [...intents, '/de/beispiel', '/fr/exemple', '/es/ejemplo', '/', '/pricing']
  const base = { routes, html: () => '<!doctype html><html lang="en"><main>text</main></html>' }
  const next = { routes, html: path => base.html().replace('lang="en"', `lang="${path.match(localized)?.[1] ?? 'en'}"`) }
  assert.equal(verify(base, next).intentPrerendered, 129)
  assert.throws(() => verify(base, { ...next, html: base.html }), /localized HTML language/)
  assert.throws(() => verify(base, { ...next, routes: routes.slice(1) }), /intent prerender routes changed/)
  assert.throws(() => verify(base, { ...next, html: path => path === '/pricing' ? '<html lang="fr">' : next.html(path) }), /English HTML changed/)
  assert.throws(() => verify(base, { ...next, html: path => next.html(path).replace('text', 'changed') }), /English HTML changed/)
  assert.throws(() => verify(base, { ...next, html: path => localized.test(path) ? next.html(path).replace('text', 'changed') : next.html(path) }), /localized HTML beyond language changed/)
  console.log('PASS control and five negative cases')
} else {
  const [before, after] = process.argv.slice(2)
  assert.ok(before && after, 'Usage: node scripts/check-html-lang-ssr-1012.mjs BASE_NEXT CANDIDATE_NEXT')
  console.log(JSON.stringify(verify(build(before), build(after))))
}
