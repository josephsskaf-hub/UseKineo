// JANELA-PRONTO-2512 — a janela "Your film is ready" traz o nome do filme, o que o arquivo diz de si e os próximos capítulos. Offline, sem rede e sem filme de cliente.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
let casos = 0
const caso = async (nome, f) => { try { await f() } catch (e) { e.message = `${nome}: ${e.message}`; throw e } casos++ }

const eventos = []
const mocks = {
  react: React, 'react/jsx-runtime': require('react/jsx-runtime'), './film-ready-notice-1112.css': {}, './filmDirections.css': {},
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => (t) => t },
  '@/lib/analytics': { trackEvent: (n, d) => { eventos.push([n, d]) }, trackClosedEvent: (n, d) => { eventos.push([n, d]) } },
  '@/lib/filmReadySignal1312': { signalFilmReady: () => {} },
  '@/components/originals/InviteSlot': { __esModule: true, default: () => null }, '@/components/originals/EpisodeArt': { EpisodeArt: () => null }, '@/lib/originals/story': { artwork: () => null, filmStory: () => null, ORIGINALS_PREVIEW: false },
  '@/lib/proximoEpisodioCliente': { abrirProximoEpisodio: async (p) => { eventos.push(['abriu', p]) }, proximoEpisodioOcupado: () => false, useProximoEpisodioEmVoo: () => null },
  './useStoryStills': { useStoryStills: () => [] },
}
const puro = createOfflineLoader()
/** O componente de verdade, com JSX. As regras puras (.ts) também são as de verdade; só a borda é de mentira. */
function tela(arquivo, muda = (t) => t) {
  const exports = {}, js = ts.transpileModule(muda(readFileSync(arquivo, 'utf8').replace(/\r/g, '')), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  new Function('exports', 'require', js)(exports, (n) => { if (Object.hasOwn(mocks, n)) return mocks[n]; if (n.startsWith('@/lib/')) return puro(n.slice(2) + '.ts'); throw new Error('import fora do teste: ' + n) })
  return exports
}
const { FilmReadyNotice, filmFacts } = tela('components/video/FilmReadyNotice1112.tsx')
const FilmDirections = tela('components/library/FilmDirections.tsx').default
const id = '00000000-0000-4000-8000-000000000123'

await caso('os dados saem do arquivo', () => {
  const f = (duration, videoWidth, videoHeight) => filmFacts({ duration, videoWidth, videoHeight })
  assert.deepEqual(f(15.04, 1080, 1920), { line: '15 s · 9:16 · 1080p', wide: false }); assert.deepEqual(f(34.7, 720, 1280), { line: '35 s · 9:16 · 720p', wide: false })
  assert.deepEqual(f(30, 1920, 1080), { line: '30 s · 16:9 · 1080p', wide: true }); assert.equal(f(15, 1080, 1080).line, '15 s · 1:1 · 1080p'); assert.equal(f(15, 2160, 3840).line, '15 s · 9:16 · 4K')
  assert.equal(f(NaN, 1080, 1920).line, '9:16 · 1080p'); assert.equal(f(Infinity, 1080, 1920).line, '9:16 · 1080p'); assert.equal(f(15, 400, 1000).line, '15 s'); assert.equal(f(15, 0, 0), null)
})
const janela = (p = {}) => renderToStaticMarkup(React.createElement(FilmReadyNotice, { src: 'https://x/f.mp4', poster: null, videoId: id, title: 'The Paper Boat', onClose() {}, onWatch() {}, onDownload() {}, ...p }))
await caso('o nome do filme é o título, e a notícia vem acima', () => { const h = janela(); assert.match(h, /<h2 dir="auto">The Paper Boat<\/h2>/); assert(h.indexOf('Your film is ready') < h.indexOf('The Paper Boat')); assert.equal(h.split('Your film is ready').length, 2) })
await caso('sem nome, a notícia é o título, uma vez só', () => { for (const title of [undefined, null, '', '   ']) { const h = janela({ title }); assert.match(h, /<h2 dir="auto">Your film is ready<\/h2>/); assert.equal(h.split('Your film is ready').length, 2) } })
await caso('Watch, Download, Library e fechar estão lá', () => { const h = janela(); for (const x of ['film-ready-watch', 'data-ready-download', 'aria-label="Close"', `/library?v=${id}`]) assert(h.includes(x), x) })
await caso('nada é dito do arquivo antes de ele responder', () => assert(!/\d+ s ·|1080p|720p/.test(janela())))
await caso('sem próximo passo, o bloco não existe', () => { assert(!janela().includes('film-ready-next')); assert(janela({ next: 'x' }).includes('film-ready-next')) })
await caso('o nome comprido ou de fora do inglês não quebra a janela', () => { for (const title of ['A'.repeat(300), 'הסירה מנייר', 'छोटे कछुए को']) assert(janela({ title }).includes(title)) })

const EPS = [2, 3, 4, 5].map(n => ({ n, title: `Title ${n}`, seed: `Episode ${n}: the boat drifts further out to sea at night.`, rotulo: `Episode ${n}` }))
const dentro = (p = {}) => React.createElement(FilmDirections, { videoId: id, title: 'The Paper Boat', surface: 'delivery', duration: 15, language: 'en', engine: 'seedance', ...p })
await caso('dentro da janela saem três capítulos e o texto da pessoa, sem repetir nome e instrução', () => {
  const h = renderToStaticMarkup(dentro({ episodios: EPS, onPick() {} })), pagina = renderToStaticMarkup(dentro({ episodios: EPS }))
  assert.equal(h.split('<strong dir="auto">').length - 1, 3); assert(h.includes('Write my own')); assert(!h.includes('kd-reel') && !h.includes('kd-intro')); assert(pagina.includes('kd-reel') && pagina.includes('kd-intro'))
})
/** Anda na árvore de elementos do componente sem navegador: hooks de mentira, efeitos na hora. */
function monta(props) {
  const efeitos = [], real = { useEffect: React.useEffect, useRef: React.useRef, useState: React.useState, useId: React.useId }
  Object.assign(React, { useEffect: (f) => { efeitos.push(f) }, useRef: (v) => ({ current: v ?? {} }), useState: (v) => [v, () => {}], useId: () => 'i' })
  try { return { arvore: FilmDirections(props), efeitos } } finally { Object.assign(React, real) }
}
const links = (no, achados = []) => { if (Array.isArray(no)) no.forEach(n => links(n, achados)); else if (no && typeof no === 'object' && no.props) { if (no.type === 'a') achados.push(no); links(no.props.children, achados) } return achados }
// SERIE-NO-PRONTO-2512: com a série já escrita, as três fotos levam aos episódios de verdade, na janela e na página.
function provaDaSerie(Peca) {
  const com = (p = {}) => React.createElement(Peca, { videoId: id, title: 'The Paper Boat', surface: 'delivery', duration: 15, language: 'en', engine: 'seedance', ...p })
  const h = renderToStaticMarkup(com({ onPick() {}, episodios: EPS })), hrefs = [...h.matchAll(/<a[^>]*href="([^"]*)"[^>]*data-episodio-pronto="(\d)"/g)].map(m => [new URL(m[1].replaceAll('&amp;', '&'), 'https://x.test'), Number(m[2])])
  assert.deepEqual(hrefs.map(([, n]) => n), [2, 3, 4]); assert(h.includes('<strong dir="auto">Title 2</strong><small>Episode 2</small>')); assert(h.includes('Write my own'))
  assert.equal(hrefs[0][0].searchParams.get('prompt'), EPS[0].seed); assert.equal(hrefs[0][0].searchParams.get('series_parent'), id)
  for (const episodios of [undefined, [], EPS.slice(0, 2)]) { const semSerie = renderToStaticMarkup(com({ onPick() {}, episodios })); assert(!semSerie.includes('data-episodio-pronto')); assert.equal(semSerie,'') }
}
await caso('com a série escrita, as fotos levam aos episódios', () => provaDaSerie(FilmDirections))
await caso('filme pronto: espera sem títulos, três escolhas distintas ou nenhuma', () => {
  const continuacao = { aguardando:false, rascunho:'TITLE 3!', abrir(){}, falhou:false }
  for (const onPick of [undefined, () => {}]) {
    const tela = props => renderToStaticMarkup(dentro({ onPick, continuacao, poster:'/boat.webp', ...props }))
    for (const props of [{}, { episodios:EPS, continuacao:{...continuacao, aguardando:true} }]) {
      const h = tela(props)
      assert.equal(h, '')
    }
    for (const episodios of [[],EPS.slice(0,2)]) assert.equal(tela({ episodios }), '')
    const h = tela({ episodios:EPS })
    assert.match(h, /<button[^>]*data-episodio-pronto="2"[^>]*>[\s\S]*TITLE 3!/)
    assert.doesNotMatch(h,/Title 3/)
    assert.match(h,/Title 2[\s\S]*Title 4/)
    assert.equal(h.split('data-episodio-pronto=').length-1,3)
    assert.equal(tela({episodios:EPS,continuacao:{...continuacao,rascunho:undefined}}).split('series_parent='+id).length-1,4)
  }
})
await caso('o toque no episódio é contado na janela e na página', () => {
  for (const [onPick, lugar] of [[(c) => { assert.equal(c, 2) }, 'ready_window'], [undefined, 'ready_page']]) { eventos.length = 0; links(monta({ videoId: id, title: 'The Paper Boat', surface: 'delivery', duration: 15, language: 'en', engine: 'seedance', episodios: EPS, onPick }).arvore)[1].props.onClick({}); assert.deepEqual(eventos, [['season_episode_clicked', { episode: 3, placement: lugar }]]) }
})
for (const [nome, de, para] of [['ignora a série', 'if (ep && hrefEp) return', 'if (false && ep && hrefEp) return'], ['perde o filme de origem', '{ ...setup, prompt: ep.seed }', "{ ...setup, parentVideoId: '', prompt: ep.seed }"], ['buraco com série curta', 'episodios.length >= 3', 'episodios.length >= 1']])
  await caso('contraprova: ' + nome, () => { const ruim = tela('components/library/FilmDirections.tsx', (t) => { assert.equal(t.split(de).length, 2); return t.replace(de, () => para) }).default; assert.throws(() => provaDaSerie(ruim)) })
await caso('a escolha é medida pela janela e abre o mesmo capítulo da página', () => {
  const escolhas = [], { arvore } = monta({ videoId: id, title: 'The Paper Boat', surface: 'delivery', duration: 15, language: 'en', engine: 'seedance', episodios: EPS, onPick: (c) => escolhas.push(c) }), as = links(arvore)
  assert.equal(as.length, 4); eventos.length = 0; as[1].props.onClick({ preventDefault() {} }); as[3].props.onClick({ preventDefault() {} })
  assert.deepEqual(escolhas, [2, 'custom']); assert.equal(eventos.filter(([n]) => n === 'season_episode_clicked').length, 1); assert.equal(eventos.filter(([n]) => n === 'film_next_step_clicked').length, 1)
})
await caso('a impressão "shown" continua sendo só da página', () => {
  const antes = globalThis.IntersectionObserver, doc = globalThis.document; let vigias = 0
  globalThis.IntersectionObserver = class { constructor() { vigias++ } observe() {} disconnect() {} }; globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  try {
    for (const f of monta({ videoId: id, title: 'T', surface: 'delivery', episodios:EPS, onPick() {} }).efeitos) f()
    assert.equal(vigias, 1)
    for (const f of monta({ videoId: id, title: 'T', surface: 'delivery', episodios:EPS }).efeitos) f()
    assert.equal(vigias, 3)
  } finally { globalThis.IntersectionObserver = antes; globalThis.document = doc }
})

// Os quadros do filme: um decodificador por filme, por mais lugares que os mostrem.
function palcoDosQuadros() {
  const videos = [], sets = []
  const documento = { createElement: (t) => t === 'video' ? (videos.push({ duration: 15, videoWidth: 1080, videoHeight: 1920, parado: 0, removeAttribute() {}, load() { this.parado++ }, set currentTime(v) { this.t = v } }), videos.at(-1)) : { getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:' + Math.random() } }
  class Vigia { constructor(f) { this.f = f; sets.push(this) } observe() { this.f([{ isIntersecting: true }]) } disconnect() {} }
  const janela = { IntersectionObserver: Vigia, setTimeout: () => 1, clearTimeout() {} }
  let vaga
  const R = { useState: () => { const v = vaga; return [v.valor, (x) => { v.valor = x }] }, useEffect: (f) => { vaga.fim ??= f() ?? (() => {}) } }
  const { useStoryStills } = createOfflineLoader({ mocks: { react: R }, globals: { window: janela, document: documento, navigator: {}, IntersectionObserver: Vigia } })('components/library/useStoryStills.ts')
  const usa = (fonte) => { const v = { valor: undefined }; const le = () => { vaga = v; return useStoryStills({ current: {} }, fonte) }; le(); return { le, sai: () => v.fim() } }
  return { videos, usa, quadro: (v) => v.onseeked?.(), abre: (v) => v.onloadedmetadata?.() }
}
await caso('dois lugares, um decodificador, os mesmos quadros', () => {
  const p = palcoDosQuadros(), a = p.usa('f.mp4'), b = p.usa('f.mp4'); assert.equal(p.videos.length, 1); p.abre(p.videos[0]); for (let i = 0; i < 3; i++) p.quadro(p.videos[0])
  assert.equal(a.le().length, 3); assert.deepEqual(a.le(), b.le()); assert.equal(p.videos[0].parado, 1); const c = p.usa('f.mp4'); assert.equal(p.videos.length, 1); assert.deepEqual(c.le(), a.le())
})
await caso('fechar a janela não tira os quadros da página', () => { const p = palcoDosQuadros(), a = p.usa('f.mp4'), b = p.usa('f.mp4'); p.abre(p.videos[0]); p.quadro(p.videos[0]); a.sai(); assert.equal(p.videos[0].parado, 0); p.quadro(p.videos[0]); p.quadro(p.videos[0]); assert.equal(b.le().length, 3) })
await caso('ninguém olhando: para, e um lugar novo começa de novo', () => { const p = palcoDosQuadros(), a = p.usa('f.mp4'); p.abre(p.videos[0]); a.sai(); assert.equal(p.videos[0].parado, 1); p.usa('f.mp4'); assert.equal(p.videos.length, 2) })
await caso('filmes diferentes não se misturam', () => { const p = palcoDosQuadros(), a = p.usa('a.mp4'), b = p.usa('b.mp4'); assert.equal(p.videos.length, 2); p.abre(p.videos[0]); p.quadro(p.videos[0]); assert.equal(a.le().length, 1); assert.equal(b.le().length, 0) })
await caso('filme que falhou antes do primeiro quadro ganha outra chance', () => { const p = palcoDosQuadros(); p.usa('f.mp4'); p.videos[0].onerror(); p.usa('f.mp4'); assert.equal(p.videos.length, 2) })

const pagina = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8').replace(/\r/g, ''), css = readFileSync('components/video/film-ready-notice-1112.css', 'utf8')
await caso('a página entrega o nome e os capítulos dela', () => { assert.match(pagina, /<FilmReadyNotice\n\s+src=\{finalVideoUrl\} poster=\{null\} videoId=\{publicVideoId\} title=\{analysis\?\.title\}/); assert.match(pagina, /next=\{episode2Seed && continuacao && episodiosDoPronto\?\.length && !continuacao\.aguardando \? <FilmDirections/); assert.match(pagina, /action: 'next', choice, video_id: publicVideoId/) })
await caso('fechada, a janela não ocupa a tela; com movimento reduzido, não anima', () => { assert(css.includes('.film-ready-notice[open]{display:grid')); assert(!/\.film-ready-notice\{[^}]*display:/.test(css)); assert.match(css, /prefers-reduced-motion:reduce\)\{\.film-ready-notice\[open\]\{animation:none\}/) })
await caso('a frase nova existe nas oito línguas', () => { for (const f of ['he.ts', ...['de', 'es', 'fr', 'it', 'nl', 'pl', 'ru'].map(l => `mais/${l}.ts`)]) assert.match(readFileSync('lib/ui/interface/' + f, 'utf8'), /'Saved in your Library': '[^']{8,}'/, f) })
if (process.argv.includes('--fotos')) {
  const { fotosDoPronto } = await import('./test-support/fotos-pronto-3012.mjs')
  await fotosDoPronto({tela,janela,id,EPS,React,renderToStaticMarkup})
}
console.log(`JANELA-PRONTO-2512: ${casos} casos certos`)
