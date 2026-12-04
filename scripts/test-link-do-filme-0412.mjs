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
assert.ok(route.indexOf('if (!row)') < route.indexOf('filmLinkGroup(user.id, row.published_at'))
const component = read('components/growth/FilmLinkAfterDownload.tsx')
assert.match(component, /await readGroup\(videoId, signal\) !== 'invite'/)
assert.ok(component.indexOf('await navigator.clipboard.writeText') < component.indexOf("trackEvent('post_download_link_copied'"))
console.log('OK · convite por autor, consentimento, download recebido, oferta anterior, URL e atribuição. Quatro mutantes mortos.')

async function exerciseGet({owner=odd, requestOwner=odd, published='2026-12-04', media='https://example.invalid/film.mp4', final=null, enabled=true, status='completed'}={}) {
  const row={id:even,user_id:owner,status,published_at:published,video_url:media,final_video_url:final}
  const filters={}
  let projection
  const query={select(s){projection=s;return this},eq(k,v){filters[k]=v;return this},abortSignal(){return this},async maybeSingle(){
    assert.ok(projection.includes('video_url') && projection.includes('final_video_url'))
    return {data:Object.entries(filters).every(([k,v])=>row[k]===v)?row:null,error:null}
  }}
  const load=createOfflineLoader({source:(f,s)=>f===file&&enabled?s.replace('LINK_DO_FILME_0412 = false','LINK_DO_FILME_0412 = true'):s,
    globals:{AbortSignal},mocks:{
      'next/server':{NextResponse:{json:(body,{status})=>({status,body})}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:requestOwner?{id:requestOwner}:null}})}})},
      '@/lib/madeWithKineoServer':{showcaseAdminClient:()=>({from:()=>query}),SHOWCASE_VIDEO_COLUMNS:'video_url,id'},
      '@/lib/serverEvents':{},
    }})
  return load('app/api/video/showcase/route.ts').GET({url:'http://fixture.invalid/api/video/showcase?videoId='+even+'&linkAfterDownload=1'})
}
assert.equal((await exerciseGet()).body.group,'invite')
assert.equal((await exerciseGet({requestOwner:null})).status,401)
assert.equal((await exerciseGet({requestOwner:even})).status,404)
assert.equal((await exerciseGet({owner:even,requestOwner:even})).body.group,'control')
for(const input of [{media:null},{media:'  '},{published:null},{enabled:false},{status:'failed'}]) assert.equal((await exerciseGet(input)).body.group,null)
assert.equal((await exerciseGet({media:null,final:'https://example.invalid/final.mp4'})).body.group,'invite')
console.log('GET real: visitante, outro titular, privado, sem mídia, mídia final, controle, convite e chave OFF.')
