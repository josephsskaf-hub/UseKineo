import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {offlineModules,React,renderToStaticMarkup,source} from './gpt24h-offline-support.mjs'
const PAGE='app/free-ai-shorts/[niche]/page.tsx',MAP='app/sitemap.ts',DATA='lib/seo/paginasLote1.ts',PATHS='lib/seo/paginasLote1Paths.ts'
const plain=({children})=>React.createElement('div',null,children)
const mocks=Object.fromEntries(['Footer','AgencyVolumeBridge','ExitIntentOffer','StickyFreeShortCTA','Kineo1RetiredNotice','PaidSeedanceBridge','ScriptToSeedanceBridge','BuyCreatorCta','NicheHouseFilm','GeoRodada3Sections'].map(n=>[`components/${n}.tsx`,{__esModule:true,default:plain}]))
mocks['lib/scriptLibrary.ts']={SCRIPT_VERTICAL_SLUGS:[]}
mocks['components/OrganicCtaLink.tsx']={__esModule:true,default:({children,source,placement,...props})=>React.createElement('a',props,children)}
mocks['components/seo/PaginaClara.tsx']={PaginaClaraTopo:plain,PaginaClaraCards:plain,PaginaClaraVitrine:plain}
mocks['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx']={__esModule:true,default:plain}
const cryptoImport="import { createHash } from 'node:crypto'",handoff=source('lib/gptHandoff.ts')
assert.ok(handoff.includes(cryptoImport))
const dependencies={'lib/gptHandoff.ts':handoff.replace(cryptoImport,"const createHash = () => { throw new Error('Unexpected hashing during SSR proof') }")}
const baseline=Object.fromEntries([PAGE,MAP,DATA,PATHS].map(f=>[f,execFileSync('git',['show',`b2c24e671:${f}`],{encoding:'utf8'})]))
// KINEO-CREDITO-POR-SEGUNDO-2612 — the baselines predate the per-second rule: every side is drawn with the rule of the baselines, on any day.
const RULE='lib/credits/regraDaVitrine2612.ts';dependencies[RULE]=source(RULE).replace('regraDeQuemChega(Date.now())',"'filme'");assert.ok(dependencies[RULE].includes("??= 'filme')"),'rule pin anchor')
const make=rep=>offlineModules({mocks,replacements:{...dependencies,...rep}})
const old=make(baseline),oldHtml=renderToStaticMarkup(old(PAGE).default({params:{niche:'cartoon'}}))
const clean=s=>s.replace(/<[^>]+>/g,'').replace(/&#(?:x([a-f\d]+)|(\d+));/ig,(_,h,d)=>String.fromCodePoint(parseInt(h||d,h?16:10))).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim()
const paragraphs=h=>[...h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(x=>clean(x[1]))
const rows=h=>[...h.matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map(x=>clean(x[0]))
// This review predates the separate public 15s editorial stamp, guarded by test-selo-citacoes-0212.
const flag15 = 'lib/cinematic/filme15sSemH30212.ts'
const mode15 = /(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/
const flag15Internal = source(flag15).replace(mode15, (_, assignment) => assignment + "'internal'")
function sitemap(rep={}){const l=make(rep),mapMocks={...mocks,'app/free-ai-shorts/[niche]/page.tsx':{NICHE_SLUGS:l(PAGE).NICHE_SLUGS},'app/alternatives/[competitor]/page.tsx':{COMPETITOR_SLUGS:[]},'lib/publicSurfacePolicy.ts':{CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED:false}};const loadMap=offlineModules({mocks:mapMocks,replacements:{...dependencies,...rep,[flag15]:flag15Internal}});assert.equal(loadMap(flag15).FILME_15S_SEM_H3_0212,'internal');return JSON.parse(JSON.stringify(loadMap(MAP).default()))}
// Compare the full pre-review catalogue, including the route added since 517d824cf.
const beforeOffer=Object.fromEntries([PAGE,MAP,DATA,PATHS].map(f=>[f,execFileSync('git',['show',`771cdac097e5ff05f92817cf71ce0250c37db9b8:${f}`],{encoding:'utf8'})]))
const oldMap=sitemap(beforeOffer)
// KINEO-SEO-LOTE-0112 [dono 01/12 ~19:15: "A: 6 comparações + 10 nichos"] — reancorado com motivo: o sitemap ganhou exatamente as 16
// URLs ligadas do lote (lista em lib/seo/seoLote0112.ts). Elas saem da comparação com a base e têm de aparecer uma vez cada;
// qualquer outra URL ou data que mude continua vermelha.
const LOTE0112=make()('lib/seo/seoLote0112.ts').SEO_LOTE_0112_LIGADAS_PATHS.map(p=>'https://www.usekineo.com'+p)
assert.equal(LOTE0112.length,16,'lote 0112: 16 URLs ligadas')
// 25/12/2026 — the Claude guide is one new public page, approved by the founder. It leaves the comparison with the old list and has to
// appear exactly once; any other added, removed or re-dated address still fails.
const GUIA2512='https://www.usekineo.com/how-to-make-ai-videos-in-claude'
const pluginPages = new Set(['', '/facts', '/chatgpt', '/chatgpt-to-youtube-shorts', '/claude-connector', '/kineo-in-claude', '/how-to-make-ai-videos-in-claude'].map(path => 'https://www.usekineo.com' + path))
const pluginReview = '2027-01-01T00:00:00.000Z'
// 25/12 — saíram do mapa de propósito, e só elas: página por ramo sem anúncio de exemplo e página de data passada (as listas são do código).
const {ADS_SEGMENTS,adsSegmentPath,approvedSegmentExample}=make()('lib/growth/adsSegments.ts')
const FORA_DO_MAPA=new Set(['/ai-halloween-video',...make()('lib/seo/paginasUgc2010.ts').PAGINAS_UGC_FORA_DO_MAPA,...ADS_SEGMENTS.filter(s=>!approvedSegmentExample(s.exampleVideoUrl)).map(s=>adsSegmentPath(s.slug))].map(p=>'https://www.usekineo.com'+p))
const seguem=oldMap.filter(x=>!FORA_DO_MAPA.has(x.url))
function verify(rep={}){
 const l=make(rep),d=l(DATA).LOTE1_NICHES.cartoon.answer,html=renderToStaticMarkup(l(PAGE).default({params:{niche:'cartoon'}})),visible=html.replace(/<script[\s\S]*?<\/script>/g,'')
 assert.equal(d.reviewedIso,'2026-12-30','real answer review day')
 assert.equal(d.reviewed,'December 30, 2026','human date agrees with ISO')
 assert.match(visible,/<time datetime="2026-12-30">December 30, 2026<\/time>/i,'machine date visible in reviewed label')
 assert.ok(clean(visible).includes(d.q)&&clean(visible).includes(d.a),'answer is visible without client JavaScript')
 const original=old(DATA).LOTE1_NICHES.cartoon
 const current=l(DATA).LOTE1_NICHES.cartoon
 assert.ok(clean(visible).includes('How do I make a cartoon series with the same character?'))
 const retained=Array.from(original.sections).flatMap(section=>Array.from(section.paragraphs)).filter(p=>!p.startsWith('Keep the cast small. Generated scenes are rendered shot by shot,')&&!p.startsWith('If you already have the full narration'))
 assert.deepEqual(paragraphs(html).filter(p=>retained.includes(p)),retained,'all unaffected editorial paragraphs retained in order')
 assert.match(current.sections[0].paragraphs[1], /Repeat a short description/)
 assert.ok(paragraphs(html).includes(current.sections[0].paragraphs[1]))
 assert.match(current.faq[1].a, /Small changes.*can happen/)
 assert.ok(paragraphs(html).includes(current.faq[1].a),'limitations visible')
 assert.match(current.faq[2].a,/15, 30, 35, 45, or 60 seconds/)
 assert.ok(visible.includes(current.faq[2].a),'all Standard lengths visible')
 assert.ok(html.match(/<script type="application\/ld\+json">[^<]+/g)?.some(block=>block.includes(current.faq[2].a)),'structured FAQ matches visible durations')
 assert.match(visible,/How do I keep a cartoon character consistent across episodes\?/)
 assert.ok(visible.includes('Edit episode 2') && visible.includes('glowing lantern home'), 'editable second idea in initial HTML')
 const updatedRow=row=>/^(First film|Paid plans|Film trial|Cartoon editor|What you get)/.test(row)
 assert.ok(rows(html).includes('What you getA narrated vertical (9:16) MP4 with optional captions'))
 assert.deepEqual(rows(html).filter(row=>!updatedRow(row)),rows(oldHtml).filter(row=>!updatedRow(row)),'all unaffected table rows retained')
 assert.ok(rows(html).some(row=>/^Film trialFirst \d+-second film free for eligible accounts in supported countries, with a watermark and no card/.test(row)),'trial row is conditional')
 assert.ok(rows(html).some(row=>row.startsWith('Cartoon editorCartoon generation uses credits from a paid plan')),'Cartoon row discloses paid credits')
 assert.match(current.faq[0].a,/Cartoon editor uses paid plan credits/)
 const all=sitemap(rep),map=all.filter(x=>x.url!==GUIA2512),url='https://www.usekineo.com/free-ai-shorts/cartoon'
 assert.equal(all.filter(x=>x.url===GUIA2512).length,1,'the Claude guide is listed once')
 for (const page of pluginPages) {
   assert.deepEqual(all.filter(e => e.url === page).map(e => e.lastModified), [pluginReview], 'plugin review: ' + page)
 }
 assert.equal(map.filter(x=>x.url===url).length,1,'one canonical cartoon entry')
 assert.equal(map.find(x=>x.url===url).lastModified,'2026-12-30T12:00:00.000Z','cartoon carries its review date')
 // KINEO-CITACOES-PUBLIC-2411: a virada para 'public' acrescenta exatamente as 4 URLs aprovadas (3 formatos + anúncio pela foto); nada some.
 const approved=['/ai-video-generator/for/cartoon-videos','/ai-video-generator/for/animated-story-videos','/ai-video-generator/for/animal-story-videos','/ai-ugc-ads/product-photo-ads'].map(p=>'https://www.usekineo.com'+p)
 assert.ok(approved.every(u=>map.filter(x=>x.url===u).length===1),'the four approved public citation URLs present once')
 assert.ok(LOTE0112.every(u=>map.filter(x=>x.url===u).length===1),'lote 0112: as 16 ligadas uma vez cada')
 assert.deepEqual(map.map(x=>x.url),seguem.map(x=>x.url),'offer does not insert or remove routes')
 const reviewed = new Map([
   [url, '2026-12-30T12:00:00.000Z'],
   ['https://www.usekineo.com/ai-video-generator/for/story-videos', '2026-12-30T00:00:00.000Z'],
   ['https://www.usekineo.com/ai-kids-cartoon-videos', '2026-12-30T00:00:00.000Z'],
   ['https://www.usekineo.com/ai-video-with-talking-characters', '2026-12-31T00:00:00.000Z'],
   ...Array.from(pluginPages, page => [page, pluginReview]),
 ])
 const expected = seguem.map(entry => reviewed.has(entry.url) ? { ...entry, lastModified: reviewed.get(entry.url) } : entry)
 assert.deepEqual(map, expected, 'only the reviewed dates may advance over 771cdac09')
}
verify()
const sub=(file,from,to)=>{const s=source(file).replace(/\r\n/g,'\n');assert.equal(s.split(from).length,2,'exact mutation anchor');return{[file]:s.replace(from,to)}}
const mutants=[
 ['old answer review day',()=>sub(PATHS,"CARTOON_ANSWER_REVIEWED_ISO = '2026-12-30'","CARTOON_ANSWER_REVIEWED_ISO = '2026-12-12'")],
 ['stale cartoon sitemap',()=>sub(MAP,'e.url === `${BASE}/free-ai-shorts/cartoon` ? new Date(`${CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : LOTE1_LAST_MODIFIED','LOTE1_LAST_MODIFIED')],
 ['all niche dates refreshed',()=>sub(MAP,'CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : LOTE1_LAST_MODIFIED','CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : new Date(`${CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`)')],
 ['machine date removed',()=>sub(PAGE,'<time dateTime={lote1.answer.reviewedIso}>{lote1.answer.reviewed}</time>','<span>{lote1.answer.reviewed}</span>')],
 ['answer removed',()=>sub(PAGE,'{lote1.answer.a}</p>','</p>')],
 ['Claude guide missing from the sitemap',()=>sub(MAP,"{ path: '/how-to-make-ai-videos-in-claude',","{ path: '/how-to-make-ai-videos-in-claude-2',")],
 ['stale plugin review',()=>sub(MAP,"new Date('2027-01-01')","new Date('2026-12-30')")],
 ['unrelated page re-dated',()=>sub(MAP,"'', '/chatgpt', '/chatgpt-to-youtube-shorts'", "'', '/pricing', '/chatgpt', '/chatgpt-to-youtube-shorts'")],
]
for(const [name,makeMutant]of mutants){const rep=makeMutant();assert.throws(()=>verify(rep),undefined,name+' must fail')}
console.log('PASS cartoon: visible ISO/text date, content/table retention, selective sitemap; '+mutants.length+' mutations rejected. Real contrast is checked in the browser proof.')
