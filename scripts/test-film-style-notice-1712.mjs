// Offline. Validate the prompt, style buttons and public Film payload with no real account.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { filmStyleNotice } = load('lib/create/filmStyleNotice.ts')
const { filmEntry } = load('lib/create/publicEditor.ts')
const { pedidoDoStudioSimples } = load('lib/growth/studioSimples.ts')
const { selectedFilmLook } = load('lib/cinematic/filmLook2511Server.ts')
const { deriveStyleAnchor } = load('lib/cinematic/sceneStyle.ts')
const { suggestedFilmLook } = load('lib/cinematic/filmLook2511.ts')
const flat=['2D animation of a fox', 'Animação em 2D de uma raposa', 'Animación en 2D de una zorra',
  'Zeichentrickfilm in 2D', 'Dessin animé en 2D', 'Animazione in 2D']
for(const request of flat) {
  assert.equal(filmStyleNotice('animated3d',request),'flat', request)
  assert.equal(filmStyleNotice('anime',request),null)
}
assert.equal(suggestedFilmLook(flat[0]),'animated3d')
for(const request of ['Live action scene at a pier', 'Photorealistic film of a fox', 'Filme fotorrealista sobre uma raposa']) {
  assert.equal(filmStyleNotice('animated3d',request),'live',request)
  assert.equal(filmStyleNotice('photoreal',request),null)
}
for(const text of ['No 2D animation', 'Não use animação 2D', 'Never use live action footage', 'No quiero animación 2D',
  'A 2D animation poster', '3D cartoon about 2D animation', 'A girl watching a 2D animation', 'A fox walks', 'Manga and 2D animation', '']) {
  assert.equal(filmStyleNotice('animated3d',text),null, text)
}
const path='app/(dashboard)/generate/GenerateClient.tsx'
const tree=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
const items = []
function visit(n){
  if(ts.isVariableDeclaration(n) && n.name.getText(tree)==='cinematicPayload') items.push(n.initializer.getText(tree))
  ts.forEachChild(n,visit)
}
visit(tree)
assert.equal(items.length,1)
const payload = new vm.Script(ts.transpileModule('('+items[0]+')',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText)
let checks=0
for (const [look,idea] of [['anime',flat[0]],['animated3d','Photorealistic film of a fox'],['photoreal','Cartoon of a fox']]) {
  for(const duration of [15,30,35,45,60]) {
    const entry=filmEntry({duration:String(duration),look,ideia:idea,engine:'seedance'},false,true)
    assert.equal(entry.duration,duration)
    assert.equal(entry.text,idea)
    const url = new URL(pedidoDoStudioSimples({motor:'seedance',texto:entry.text,duracao:entry.duration,formato:'9:16',lingua:'en',palavraPorPalavra:false,campanha:'studio_simple',look:entry.look,publicFilm:true}), 'https://example.invalid')
    const body=payload.runInNewContext({ pedidoComoCliente3112: () => ({}),
      requestId:null,freeFilmFrom:null,
      CONTINUACAO_CEDO_2912:load('lib/growth/continuacaoRelease2412.ts').CONTINUACAO_CEDO_2912,hasPaid:false,dispatchedPromptRef:{current:entry.text},
      trimmed:entry.text,filmLook:url.searchParams.get('look'),publicLookEntry:url.searchParams.get('look_source')==='create_film',
      duration,language:'en',aiEngine:'seedance',voiceForFilm:()=>'narrator',hd1080NoFilme:()=>false,voiceModeFields:()=>({}),myVoiceUrl:null,
      useClonedVoice:false,searchParams:null,resumedStyle:()=>undefined,cinematicGenerationId:'offline',aspectRequested:'9:16',scriptMode:'ai',revisao3012:null,
      telaFinal2812:false,originalComTela2812:load('lib/telaDoFim2812.ts').originalComTela2812,ideiaDoPlanoRef:{current:null},
      initialUserId:null,segundaNarracao2912:()=>false,analysis:null,cineBrollScenes:undefined,cineUsable:false,ideiaDoRoteiroRef:{current:null},estrelaRef:{current:null},kidsCartoonId:null,
    },{timeout:2000})
    assert.equal(body.prompt,idea)
    assert.equal(body.duration,duration)
    const selected=selectedFilmLook(body.look,'member@example.invalid',body)
    assert.equal(selected,look)
    assert.equal(deriveStyleAnchor(idea,'',selected).look,look)
    checks++
  }
}
console.log('PASS · style warnings, exclusions, six languages, '+checks+' choices from Film input through the dispatch payload to style resolution.')
