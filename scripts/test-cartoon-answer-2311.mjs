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
// Depois da publicação das citações, fixe a comparação da oferta na base que já contém o catálogo vigente.
const beforeOffer=Object.fromEntries([PAGE,MAP,DATA,PATHS].map(f=>[f,execFileSync('git',['show',`ef87fcf4c:${f}`],{encoding:'utf8'})]))
const oldMap=sitemap(beforeOffer)
// KINEO-SEO-LOTE-0112 [dono 01/12 ~19:15: "A: 6 comparações + 10 nichos"] — reancorado com motivo: o sitemap ganhou exatamente as 16
// URLs ligadas do lote (lista em lib/seo/seoLote0112.ts). Elas saem da comparação com a base e têm de aparecer uma vez cada;
// qualquer outra URL ou data que mude continua vermelha.
const LOTE0112=make()('lib/seo/seoLote0112.ts').SEO_LOTE_0112_LIGADAS_PATHS.map(p=>'https://www.usekineo.com'+p)
assert.equal(LOTE0112.length,16,'lote 0112: 16 URLs ligadas')
const semLote=m=>m.filter(x=>!LOTE0112.includes(x.url))
function verify(rep={}){
 const l=make(rep),d=l(DATA).LOTE1_NICHES.cartoon.answer,html=renderToStaticMarkup(l(PAGE).default({params:{niche:'cartoon'}})),visible=html.replace(/<script[\s\S]*?<\/script>/g,'')
 assert.equal(d.reviewedIso,'2026-12-10','real answer review day')
 assert.equal(d.reviewed,'December 10, 2026','human date agrees with ISO')
 assert.match(visible,/<time datetime="2026-12-10">December 10, 2026<\/time>/i,'machine date visible in reviewed label')
 assert.ok(clean(visible).includes(d.q)&&clean(visible).includes(d.a),'answer is visible without client JavaScript')
 const original=old(DATA).LOTE1_NICHES.cartoon
 const current=l(DATA).LOTE1_NICHES.cartoon
 const retained=Array.from(original.sections).flatMap(section=>Array.from(section.paragraphs)).filter(p=>!p.startsWith('If you already have the full narration'))
 assert.deepEqual(paragraphs(html).filter(p=>retained.includes(p)),retained,'all unaffected editorial paragraphs retained in order')
 assert.ok(paragraphs(html).includes(original.faq[1].a),'character consistency answer retained')
 const updatedRow=row=>/^(First film|Paid plans|Film trial|Cartoon editor)/.test(row)
 assert.deepEqual(rows(html).filter(row=>!updatedRow(row)),rows(oldHtml).filter(row=>!updatedRow(row)),'all unaffected table rows retained')
 assert.ok(rows(html).some(row=>row.startsWith('Film trialAn eligible account')),'trial row is conditional')
 assert.ok(rows(html).some(row=>row.startsWith('Cartoon editorCartoon generation uses credits from a paid plan')),'Cartoon row discloses paid credits')
 assert.match(current.faq[0].a,/Cartoon editor uses paid plan credits/)
 const map=sitemap(rep),url='https://www.usekineo.com/free-ai-shorts/cartoon'
 assert.equal(map.filter(x=>x.url===url).length,1,'one canonical cartoon entry')
 assert.equal(map.find(x=>x.url===url).lastModified,'2026-12-10T12:00:00.000Z','cartoon carries its review date')
 // KINEO-CITACOES-PUBLIC-2411: a virada para 'public' acrescenta exatamente as 4 URLs aprovadas (3 formatos + anúncio pela foto); nada some.
 const approved=['/ai-video-generator/for/cartoon-videos','/ai-video-generator/for/animated-story-videos','/ai-video-generator/for/animal-story-videos','/ai-ugc-ads/product-photo-ads'].map(p=>'https://www.usekineo.com'+p)
 assert.ok(approved.every(u=>map.filter(x=>x.url===u).length===1),'the four approved public citation URLs present once')
 assert.ok(LOTE0112.every(u=>map.filter(x=>x.url===u).length===1),'lote 0112: as 16 ligadas uma vez cada')
 assert.deepEqual(semLote(map).map(x=>x.url),oldMap.map(x=>x.url),'offer does not insert or remove routes')
 const revisedByFluxo = new Set(['/ai-video-generator/for/story-videos', '/free-ai-shorts/horror', '/free-shorts-generator/de', '/free-shorts-generator/fr', '/generador-de-shorts-gratis', '/how-much-do-instagram-reels-pay'].map(p => 'https://www.usekineo.com' + p))
 const outsideCartoon = entries => entries.filter(x => x.url !== url && !approved.includes(x.url))
 const expected = outsideCartoon(oldMap).map(entry => entry.url === 'https://www.usekineo.com/ai-short-film-generator'
   ? { ...entry, lastModified: '2026-12-10T12:00:00.000Z' }
   : revisedByFluxo.has(entry.url)
   ? { ...entry, lastModified: '2026-12-03T18:47:00.000Z' }
   : entry)
 assert.deepEqual(outsideCartoon(semLote(map)), expected, 'only Short Film and the six explicitly reviewed routes may advance outside Cartoon')
}
verify()
const sub=(file,from,to)=>{const s=source(file).replace(/\r\n/g,'\n');assert.equal(s.split(from).length,2,'exact mutation anchor');return{[file]:s.replace(from,to)}}
const mutants=[
 ['old answer review day',()=>sub(PATHS,"CARTOON_ANSWER_REVIEWED_ISO = '2026-12-10'","CARTOON_ANSWER_REVIEWED_ISO = '2026-10-12'")],
 ['stale cartoon sitemap',()=>sub(MAP,'e.url === `${BASE}/free-ai-shorts/cartoon` ? new Date(`${CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : LOTE1_LAST_MODIFIED','LOTE1_LAST_MODIFIED')],
 ['all niche dates refreshed',()=>sub(MAP,'CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : LOTE1_LAST_MODIFIED','CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : new Date(`${CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`)')],
 ['machine date removed',()=>sub(PAGE,'<time dateTime={lote1.answer.reviewedIso}>{lote1.answer.reviewed}</time>','<span>{lote1.answer.reviewed}</span>')],
 ['answer removed',()=>sub(PAGE,'{lote1.answer.a}</p>','</p>')],
]
for(const [name,makeMutant]of mutants){const rep=makeMutant();assert.throws(()=>verify(rep),undefined,name+' must fail')}
console.log('PASS cartoon: visible ISO/text date, content/table retention, selective sitemap; '+mutants.length+' mutations rejected. Real contrast is checked in the browser proof.')
