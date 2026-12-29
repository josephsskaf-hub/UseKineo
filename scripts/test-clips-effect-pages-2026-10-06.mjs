import { loader as loadRoutes } from './test-support/recreate-loader-2912.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const FILE='lib/clips/clipEffectPages.ts'
const dict=JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json','utf8'))
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')
function load(mutation=null,off=false,paused=false){
  return createOfflineLoader({
    mocks:{
      '@/lib/ui/refinementCopy.json':dict,
      ...(paused?{'@/lib/engineLaunch':{enginePaused:()=>({})}}:{}),
    },
    source:(file,text)=>{
      if(file===FILE&&off)text=text.replace('CLIP_EFFECT_PAGES_PUBLIC = true','CLIP_EFFECT_PAGES_PUBLIC = false')
      return mutation&&file===FILE?text.replace(mutation[0],mutation[1]):text
    },
  })(FILE)
}
function check(data) {
  const effects=data.publicEffectPages(),entries=data.effectSitemapEntries()
  for(const slug of ['restore-old-photo','bring-to-life']){
    assert.equal(data.effectPage(slug),null)
    assert.ok(!entries.some(e=>e.url.includes('/effects/'+slug)))
  }
  assert.equal(effects.length,26)
  assert.equal(entries.length,416) // 26 efeitos × 16 línguas
  assert.equal(new Set(entries.map(e=>e.url)).size,416)
  assert.equal(data.effectPage('product_360'),null)
  assert.equal(data.effectPage('cartoon-3d'),null)
  assert.equal(data.effectLanguage('invalid'),null)
  assert.equal(data.effectPage('melt').key,'melt')
  assert.equal(data.effectPage('product-360').key,'product_360')
  const titles=new Set()
  for(const effect of effects){
    const slug=data.effectSlug(effect)
    assert.ok(fs.existsSync('public'+effect.preview.video))
    assert.ok(fs.existsSync('public'+effect.preview.poster))
    const guest=new URL(data.effectDestination(effect,false),'https://www.usekineo.com')
    assert.equal(guest.pathname,'/signup')
    const destination=new URL(guest.searchParams.get('redirect'),'https://www.usekineo.com')
    assert.equal(destination.pathname,'/clips')
    assert.equal(destination.searchParams.get('effect'),effect.key)
    assert.equal(destination.searchParams.get('clip_origin'),'effect_page')
    assert.equal(data.effectDestination(effect,true),destination.pathname+destination.search)
    assert.deepEqual(Object.keys(data.effectPageCard(effect)).sort(),['engine','key','preview','sub','title'])
    for(const language of data.EFFECT_PAGE_LANGUAGES){
      const expected=data.EFFECT_BASE+data.effectPagePath(slug,language)
      const meta=data.effectMetadata(effect,language)
      assert.ok(meta.title.absolute.includes(dict[language][effect.title]))
      assert.ok(meta.description.includes(dict[language][effect.sub]))
      assert.equal(meta.alternates.canonical,expected)
      assert.equal(meta.openGraph.url,expected)
      assert.equal(meta.openGraph.images[0].url,data.EFFECT_BASE+effect.preview.poster)
      const indexable=['en','de','es','pt','fr']
      const expectedAlternates=Object.fromEntries(indexable.map(code=>[code,data.EFFECT_BASE+data.effectPagePath(slug,code)]))
      expectedAlternates['x-default']=data.EFFECT_BASE+data.effectPagePath(slug,'en')
      assert.deepEqual({...meta.alternates.languages},expectedAlternates,'Exact indexable effect hreflang')
      assert.ok(entries.some(e=>e.url===expected))
      titles.add(meta.title.absolute)
      for(const key of [...data.EFFECT_PAGE_COPY,effect.title,effect.sub]){
        assert.ok(typeof dict[language][key]==='string'&&dict[language][key].trim(),language+': '+key)
      }
    }
  }
  assert.ok(titles.size>=130,'Specific translated titles')
}
check(load())
const alternateAnchor='languages: alternatesDasLinguasIndexadas(effectAlternates(effectSlug(effect)))'
assert.equal(read(FILE).split(alternateAnchor).length,2,'Unique HTML alternate anchor')
const withNonIndexable=load([alternateAnchor,'languages: { ...alternatesDasLinguasIndexadas(effectAlternates(effectSlug(effect))), it: EFFECT_BASE + effectPagePath(effectSlug(effect), "it") }'])
assert.throws(()=>check(withNonIndexable),{code:'ERR_ASSERTION',message:/^Exact indexable effect hreflang/})
console.log('Mutant rejected: non-indexable effect hreflang')
assert.equal(load(null,true).publicEffectPages().length,0)
assert.equal(load(null,true).effectSitemapEntries().length,0)
assert.equal(load(null,true).effectPage('melt'),null)
assert.equal(load(null,false,true).publicEffectPages().length,0)
const client=read('app/effects/EffectPageClient.tsx')
assert.ok(!/\.credits|clipCreditCost|\bprice\b/.test(client),'No price on effect page/card')
assert.ok(client.includes('effectDestination(effect, signedIn)'))
assert.ok(client.includes('effectText(language, text)'))
assert.ok(client.includes('interfaceLanguageIsRtl(language)'))
assert.ok(read('app/effects/EffectPage.tsx').includes('signedIn={!!user}'))
assert.ok(read('app/effects/[slug]/page.tsx').includes("effectMetadata(effect, 'en')"))
assert.ok(read('app/effects/[slug]/[lang]/page.tsx').includes('effectMetadata(effect, language)'))
assert.ok(read('app/sitemap.ts').includes('...effectSitemapEntries(),'))
const media=read('app/effects/EffectPreview.tsx')
assert.ok(media.includes('src={visible ? video : undefined}'))
assert.ok(media.includes("document.visibilityState === 'visible'"))
assert.ok(media.includes('prefers-reduced-motion: reduce'))
// Build the feeds in memory. The only video rows available to this test are public static examples.
const routes=loadRoutes({
  '@/lib/publicVideos':{ PUBLIC_BASE_URL:'https://www.usekineo.com',SITEMAP_MAX_VIDEOS:0,listIndexablePublicVideos:async()=>[] },
  '@/lib/madeWithKineoServer':{listShowcaseSitemapFilms:async()=>[]},
  '@supabase/supabase-js':{createClient(){throw Error('unexpected database access')}},
})
const gone=/\/(?:effects\/|recreate\/effect-)(?:restore-old-photo|bring-to-life)(?:[^a-z-]|$)/
const clean=value=>assert.doesNotMatch(JSON.stringify(value),gone)
const live='https://www.usekineo.com/ai-photo-to-video'
const sitemap=routes('app/sitemap').default()
const urls=sitemap.map(row=>row.url)
assert.ok(urls.includes(live))
clean(sitemap)
const documents={}
for(const path of ['llms.txt','shorts-ideas.xml','video-sitemap.xml','made-with-kineo/sitemap.xml']){
  const response=await routes('app/'+path+'/route').GET()
  assert.equal(response.status,200)
  const text=await response.text()
  assert.ok(text.length>100)
  clean(text)
  documents[path]=text
}
assert.ok(documents['llms.txt'].includes(live))
const index=routes('lib/indexnow')
const xml='<urlset>'+sitemap.map(({url,lastModified})=>'<url><loc>'+url+'</loc><lastmod>'+String(lastModified ?? '')+'</lastmod></url>').join('')+'</urlset>'
const entries=[...index.parseSitemapXml(xml),...index.parseSitemapXml(documents['made-with-kineo/sitemap.xml'])]
const previous={'https://www.usekineo.com/effects/restore-old-photo':'2026-12-10','https://www.usekineo.com/effects/bring-to-life':'2026-12-10'}
const list=index.normalizeIndexNowUrls(index.changedSinceSnapshot(entries,previous,Date.now())).urlList
clean(list)
assert.ok(list.includes(live))
for(const signed of [false,true]){
  const cards=routes('lib/trending/trendingNow').clipEffectCards(new Date(),signed,['bring_to_life','restore_old_photo'])
  assert.ok(cards.length>0)
  clean(cards)
  clean(routes('lib/homeGaleriaItems').galeriaItems(signed))
}
for(const slug of ['restore-old-photo','bring-to-life']) assert.throws(()=>clean([...list,'https://www.usekineo.com/effects/'+slug+'/pt']),assert.AssertionError)
console.log('PASS sitemap, llms, feeds, gallery, trends and local IndexNow candidates',list.length)

const variants=[
 ['retired effect in catalogue', 'CLIP_EFFECTS.filter(effect =>', "[...CLIP_EFFECTS, clipEffectByKey('restore_old_photo')!].filter(effect =>"],
 ['wrong handoff', "'/clips?'", "'/studio?'"],
 ['wrong effect key', 'effect: effect.key,', "effect: 'melt',"],
 ['same metadata for every page', 'effectText(language, effect.title) +', "'All clips' +"],
 ['English-only sitemap', 'EFFECT_PAGE_LANGUAGES.map(language => ({', "['en'].map(language => ({"],
 ['underscore URLs', "effect.key.replaceAll('_', '-')", 'effect.key'],
]
for(const [name,from,to] of variants){
  assert.ok(read(FILE).includes(from),'Anchor: '+name)
  assert.throws(()=>check(load([from,to])),undefined,'Mutant: '+name)
  console.log('Mutant rejected: '+name)
}
assert.ok(read(FILE).includes('CLIP_EFFECT_PAGES_PUBLIC && CLIPS_PUBLIC && CLIP_EFFECTS_PUBLIC'))
assert.notEqual(load(['CLIP_EFFECT_PAGES_PUBLIC && CLIPS_PUBLIC && CLIP_EFFECTS_PUBLIC','true'],true).effectSitemapEntries().length,0,'Off-switch mutant detected')
console.log('PASS: 26 effect pages × 16 languages, six exact HTML alternates, real previews, SEO, signup handoff, price-free cards, 8 mutants.')

