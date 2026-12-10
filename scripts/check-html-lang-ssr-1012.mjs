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
    assert.equal(rootLang(source), 'en', 'unexpected language in base: ' + path)
    assert.equal(rootLang(target), 'en', 'English language regressed: ' + path)
    checkedEnglish++
  }
  for (const path of newLocalized) {
    assert.equal(rootLang(after.html(path) ?? ''), path.match(localized)[1], 'localized HTML language: ' + path)
  }

  return { intentPrerendered: newPaths.length, localizedPrerendered: newLocalized.length, checkedEnglish }
}

function build(directory) {
  const root = resolve(directory)
  const manifest = JSON.parse(readFileSync(join(root, 'prerender-manifest.json'), 'utf8'))
  return {
    routes: Object.keys(manifest.routes),
    html(path) {
      const rel = path === '/' ? 'index' : path.slice(1)
      const file = join(root, 'server', 'app', rel + '.html')
      return existsSync(file) ? readFileSync(file, 'utf8') : undefined
    },
  }
}

if (process.argv[2] === '--self-test') {
  const intents = Array.from({ length: 129 }, (_, index) => '/ai-video-generator/for/fixture-' + index)
  const routes = [...intents, '/de/beispiel', '/fr/exemple', '/es/ejemplo', '/', '/pricing']
  const base = { routes, html: () => '<!doctype html><html lang="en"><main>text</main></html>' }
  const next = { routes, html: path => `<!doctype html><html lang="${path.match(localized)?.[1] ?? 'en'}">` }
  assert.equal(verify(base, next).intentPrerendered, 129)
  assert.throws(() => verify(base, { ...next, html: base.html }), /localized HTML language/)
  assert.throws(() => verify(base, { ...next, routes: routes.slice(1) }), /intent prerender routes changed/)
  assert.throws(() => verify(base, { ...next, html: path => path === '/pricing' ? '<html lang="fr">' : next.html(path) }), /English language regressed/)
  console.log('PASS control and three negative cases')
} else {
  const [before, after] = process.argv.slice(2)
  assert.ok(before && after, 'Usage: node scripts/check-html-lang-ssr-1012.mjs BASE_NEXT CANDIDATE_NEXT')
  console.log(JSON.stringify(verify(build(before), build(after))))
}
