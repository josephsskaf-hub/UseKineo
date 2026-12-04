import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/growth/filmLinkAfterDownload.ts'
const read = path => readFileSync(path, 'utf8')
const source = read(file)
const even = '00000000-0000-4000-8000-000000000020'
const odd = '00000000-0000-4000-8000-000000000021'
function check(code) {
  const { filmLinkGroup, downloadedFilmSharePath } = createOfflineLoader({ source: (path, original) => path === file ? code : original })(file)
  for (const [author, group] of [[even, 'control'], [odd, 'invite']]) {
    assert.equal(filmLinkGroup(author, '2026-12-04', 'completed'), null)
    assert.equal(filmLinkGroup(author, '2026-12-04', 'completed', true), group)
    assert.equal(filmLinkGroup(author, null, 'completed', true), null)
    assert.equal(filmLinkGroup(author, '2026-12-04', 'failed', true), null)
  }
  assert.equal(filmLinkGroup('', '2026-12-04', 'completed', true), null)
  const link = new URL(downloadedFilmSharePath(odd, 'ABCD2345'), 'https://www.usekineo.com')
  assert.equal(link.pathname, '/v/' + odd)
  assert.equal(link.searchParams.get('utm_medium'), 'post_download_link')
  assert.equal(link.searchParams.get('ref'), 'ABCD2345')
}
check(source)
for (const [from,to] of [['!enabled || ', ''], ['!publishedAt || ', ''], ["status !== 'completed'", 'false'], ["? 'control' : 'invite'", "? 'invite' : 'control'"]]) {
  const mutant = source.replace(from,to)
  assert.notEqual(mutant, source)
  assert.throws(() => check(mutant), assert.AssertionError)
}
const ready = read('app/(dashboard)/generate/GenerateClient.tsx')
assert.match(ready, /LINK_DO_FILME_0412 && downloadDelivered && publicVideoId && downloadedShowcaseVideoId === publicVideoId && \(\s*<FilmLinkAfterDownload/)
assert.ok(ready.indexOf("renderDownloadUpsell('top')") < ready.indexOf('<FilmLinkAfterDownload key='))
const route = read('app/api/video/showcase/route.ts').split('export async function POST')[0]
assert.ok(route.indexOf(".eq('id', videoId).eq('user_id', user.id)") >= 0)
assert.ok(route.indexOf('if (!row)') < route.indexOf('filmLinkGroup(user.id, row.published_at, row.status)'))
const component = read('components/growth/FilmLinkAfterDownload.tsx')
assert.match(component, /await readGroup\(videoId, signal\) !== 'invite'/)
assert.ok(component.indexOf('await navigator.clipboard.writeText') < component.indexOf("trackEvent('post_download_link_copied'"))
console.log('OK · convite por autor, consentimento, download recebido, oferta anterior, URL e atribuição. Quatro mutantes mortos.')
