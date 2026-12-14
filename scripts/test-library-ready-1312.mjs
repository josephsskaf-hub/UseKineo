// Offline replay of the ready pill, RSC refresh and Screening Room selection.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const read = path => readFileSync(path, 'utf8')
const lib = read('components/library/LibraryCinema0912.tsx')
const pill = read('components/ActiveRenderPill.tsx')
function compile(src, scope = {}) {
  const out = {}
  const js = ts.transpileModule(src, {compilerOptions: {module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022}}).outputText
  new Function('exports', ...Object.keys(scope), js)(out, ...Object.values(scope))
  return out
}
const store = compile(read('lib/library/libraryReady1312.ts'))
const ready = compile(read('lib/growth/firstFilmReadyGate1012.ts'))
const part = (src, start, end) => {
  const i = src.indexOf(start), j = src.indexOf(end, i)
  assert.ok(i > -1 && j > i, start)
  return src.slice(i,j)
}
let clear
const { signal } = compile('export function signal(pathname,probe){' +
  part(pill, 'const finishedId =', 'const [tick,') + '}', {
  ...store,...ready, useEffect: fn => { clear = fn() }
})
let calls = 0, chosen = null
const ref = {current:null}
const { render } = compile(
  part(lib, 'function filmPlayableUrl', 'function filmStateLabel') +
  'export function render(films){const filteredFilms = films;'+
  part(lib,'const router = useRouter()', '// Use the same calendar')+
  part(lib,'const activeFilm = useMemo', 'const lookupId =')+
  'return activeFilm?.id}', {
    ...store, useSyncExternalStore: (_,read) => read(),
    useRouter:()=>({refresh(){calls++}}), useEffect:fn=>fn(), useRef:()=>ref,
    useMemo:fn=>fn(), useState:init=>[chosen ?? init,()=>{}],
  })
const id = '12345678-1111-2222-3333-abcdef123456'
const old = {id:'old',status:'completed',video_url:'old.mp4'}
const done = {state:'completed',videoId:id}
let hints = 0
const stop = store.libraryReadyStore.subscribe(()=>hints++)
for (const [path,probe] of [['/create/film',done],['/library',null],['/library',{state:'rendering'}],
    ['/library',{state:'failed'}],['/library',{...done,videoId:'wrong'}]]) {
  signal(path,probe)
  assert.equal(render([old]),'old')
}
assert.equal(hints,0)
assert.equal(calls,0)
signal('/library',done)
assert.equal(hints,1)
assert.equal(render([old]),'old')
assert.equal(calls,1)
render([old])
assert.equal(calls,1)
const films = [{id,status:'completed',video_url:'new.mp4'},old]
assert.equal(render(films),id)
chosen = 'old'
assert.equal(render(films),'old')
assert.match(lib,/onPlay=\{\(\) => setSelectedId\(activeFilm\.id\)\}/)
ref.current = null
render(films)
assert.equal(calls,1)
assert.equal(store.needsLibraryRefresh([{id,status:'rendering'}],id,null),true)
assert.equal(store.needsLibraryRefresh([{id,status:'completed'}],id,null),true)
assert.equal(store.needsLibraryRefresh([{id,status:'completed',enhanced_url:'hd.mp4'}],id,null),false)
assert.equal(store.needsLibraryRefresh([],id,'old'),true)
stop()
clear()
assert.equal(store.libraryReadyStore.read(),null)
assert.equal(hints,1)
console.log('OK — authenticated ready hint, single refresh, new film, retained playback, pending rows, cleanup')
