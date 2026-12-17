// Offline behavior checks only: no network, secrets, customer records or generation.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import './test-library-organization-1612.mjs'
import { renderPage } from './preview-ux-complete.mjs'
let checks=0
const check=(condition,label)=>{assert.ok(condition,label);checks++}
const examples='app/examples/ExamplesGallery.tsx',videos=[{id:'nature',title:'Lituya Bay',engine:'h3',badge:'MINIMAX H3',videoUrl:'/offline.mp4'},{id:'story',title:'The night train',engine:'kling',badge:'KLING 2.5',videoUrl:'/offline.mp4'}]
const filtered=renderPage(examples,false,{objective:'Nature'},{videos})
check(filtered.includes('Lituya Bay')&&!filtered.includes('The night train'),'topic filter changes actual displayed collection')
const reset=[];renderPage(examples,false,{objective:'Nature',query:'no match',captureControls:reset},{videos})
check(reset.some(c=>c.props.onClick?.toString().includes("setObjective('all')")),'empty state clears theme together with engine/search')
const imagePage='app/(dashboard)/images/ImagesClient.tsx'
const empty=renderPage(imagePage,false,{galleryLoading:false})
check(empty.includes('No sample yet')&&!empty.includes('Illustrative references'),'missing samples are honest')
const sample=renderPage(imagePage,false,{galleryLoading:false,items:[{id:'own',url:'/own.png',model:'dev'}]})
check(sample.includes('Your latest result')&&sample.includes('/own.png'),'real own result supplies reference')
check(!fs.readFileSync(examples,'utf8').includes('preload="auto"'),'no hidden next-clip full download')
const mobile=fs.readFileSync('components/MobileCreationShortcut.tsx','utf8')
check(mobile.includes('scrollIntoView')&&!mobile.includes('fetch('),'mobile shortcut only opens existing review, no spending handler')
const copy=JSON.parse(fs.readFileSync('lib/ui/refinementCopy.json','utf8'))
for(const [lang,dict] of Object.entries(copy))for(const key of ['Favorites','No sample yet','Framing preview','Review and generate','All themes','Turn into video'])check(Boolean(dict[key]),`${lang}: ${key}`)
console.log(`${checks} refinement behavior checks passed; offline only.`)
