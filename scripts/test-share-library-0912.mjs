#!/usr/bin/env node
// KINEO-SHARE-LIBRARY-0912 — guardião + mutantes do menu Share da Library.
// Dono 09/12: "melhora o botao share, deixa ele mais atualizados aos lugares que podemos mandar hoje".
// Protege: (R1) nenhum link sai para /history (a Library do dono); (R2) o link só existe com a página publicada pelo
// clique da pessoa; (R3) as redes de hoje estão lá, com URLs de compartilhar corretas; (R4) "postar" não posta sozinho:
// abre a página de envio e baixa o MP4; (R5) o botão Share abre o menu.
// Rodar: node scripts/test-share-library-0912.mjs

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ts = createRequire(join(ROOT, 'package.json'))('typescript')
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '')

const LIB = 'lib/library/shareDestinos0912.ts'
const MENU = 'components/library/ShareMenu0912.tsx'
const UI = 'components/library/LibraryCinema0912.tsx'
const CSS = 'components/library/libraryCinema0912.css'

function loadLib(src) {
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  const m = { exports: {} }
  new Function('module', 'exports', out)(m, m.exports)
  return m.exports
}

const URL_PUB = 'https://www.usekineo.com/v/6a8eb58c-324e-45c0-9d1a-0b8a4f1c2e3d?utm_source=kineo_user'

function verify(files = {}) {
  const src = (rel) => files[rel] ?? read(rel)
  const lib = loadLib(src(LIB))
  const menu = src(MENU)
  const ui = src(UI)
  const css = src(CSS)

  // R1 — link só para a página pública /v/<uuid>, nunca para /history.
  assert.equal(lib.isShareableFilmUrl(URL_PUB), true, 'R1 public /v/ link accepted')
  assert.equal(lib.isShareableFilmUrl('https://www.usekineo.com/history#v-6a8eb58c-324e-45c0-9d1a-0b8a4f1c2e3d'), false, 'R1 /history refused')
  assert.ok(!/history#v-/.test(ui) && !/history#v-/.test(menu), 'R1 no /history share link in the UI')

  // R2 — o link nasce do caminho publicado e só com a página publicada; publicar é um clique explícito.
  assert.ok(menu.includes('const path = published ? buildPublishedVideoSharePath(film.id) : null'), 'R2 link only when published')
  assert.ok(menu.includes("fetch('/api/video/visibility'") && menu.includes("source: 'my_videos'"), 'R2 publish via owner route')
  assert.ok(/Create public link/.test(menu) && /anyone with the link can watch/.test(menu) && /remove it anytime/.test(menu), 'R2 button says what happens')
  assert.ok(menu.includes("setVisibility('unpublish')"), 'R2 can remove the page')
  assert.ok(menu.includes(') : linkOk ? ('), 'R2 grid only with a valid public link')

  // R3 — destinos de hoje e URLs certas.
  const ids = lib.LINK_DESTINOS.map((d) => d.id)
  for (const id of ['whatsapp', 'telegram', 'x', 'facebook', 'linkedin', 'reddit', 'threads', 'bluesky', 'email']) assert.ok(ids.includes(id), `R3 link destination ${id}`)
  const posts = lib.POST_DESTINOS.map((d) => d.id)
  for (const id of ['tiktok', 'youtube', 'instagram']) assert.ok(posts.includes(id), `R3 post destination ${id}`)
  const t = lib.shareText('Deep in the Amazon')
  const h = (id) => lib.buildLinkShareHref(id, URL_PUB, t)
  const enc = encodeURIComponent(URL_PUB)
  assert.ok(h('whatsapp').startsWith('https://wa.me/?text=') && h('whatsapp').includes(enc), 'R3 whatsapp')
  assert.ok(h('telegram') === `https://t.me/share/url?url=${enc}&text=${encodeURIComponent(t)}`, 'R3 telegram')
  assert.ok(h('x').startsWith('https://x.com/intent/post?') && h('x').includes(`url=${enc}`), 'R3 x')
  assert.ok(h('facebook') === `https://www.facebook.com/sharer/sharer.php?u=${enc}`, 'R3 facebook')
  assert.ok(h('linkedin') === `https://www.linkedin.com/sharing/share-offsite/?url=${enc}`, 'R3 linkedin')
  assert.ok(h('reddit').startsWith('https://www.reddit.com/submit?url=' + enc), 'R3 reddit')
  assert.ok(h('threads').startsWith('https://www.threads.com/intent/post?text=') && h('threads').includes(enc), 'R3 threads')
  assert.ok(h('bluesky').startsWith('https://bsky.app/intent/compose?text=') && h('bluesky').includes(enc), 'R3 bluesky')
  assert.ok(h('email').startsWith('mailto:?subject=') && h('email').includes(enc), 'R3 email')
  assert.ok(t.includes('Kineo') && !/free|\$|guarantee/i.test(t), 'R3 honest share text')
  assert.ok(lib.shareText('x'.repeat(200)).length < 140, 'R3 long title trimmed')

  // R4 — postar: abre a página de envio no mesmo toque e baixa o MP4; o texto diz que a pessoa posta.
  assert.ok(/window\.open\(dest\.uploadUrl[^)]*\)\s*\n\s*void onDownload\(\)/.test(menu), 'R4 open upload page then download')
  assert.ok(/You post it\./.test(menu), 'R4 says the person posts')
  for (const d of lib.POST_DESTINOS) assert.ok(/^https:\/\/www\.(tiktok|youtube|instagram)\.com\//.test(d.uploadUrl), `R4 upload url ${d.id}`)

  // R5 — o Share abre o menu, montado na Library, com estilo de celular.
  assert.ok(/function handleShare\(f: CinemaFilm\) \{[\s\S]{0,200}setShareId\(f\.id\)/.test(ui), 'R5 share opens menu')
  assert.ok(ui.includes('<ShareMenu0912') && ui.includes('published={isPublished(shareFilm)}'), 'R5 menu mounted with published state')
  assert.ok(css.includes('.kshare0912-backdrop') && /@media \(max-width: 600px\)[\s\S]*\.kshare0912-backdrop/.test(css), 'R5 mobile sheet')
}

verify()

const sub = (rel, a, b) => {
  const s = read(rel)
  assert.equal(s.split(a).length, 2, 'mutation anchor ' + a)
  return { [rel]: s.replace(a, b) }
}
const mutants = [
  ['link to /history', () => sub(UI, 'setShareId(f.id)', 'setShareId(f.id); void `/history#v-${f.id}`'), 'R1'],
  ['link without publish', () => sub(MENU, 'const path = published ? buildPublishedVideoSharePath(film.id) : null', 'const path = buildPublishedVideoSharePath(film.id)'), 'R2'],
  ['accepts any url', () => sub(LIB, 'return /^\\/v\\/[0-9a-f-]{36}$/i.test(u.pathname)', 'return true'), 'R1'],
  ['telegram broken', () => sub(LIB, 'https://t.me/share/url?url=', 'https://t.me/share?url='), 'R3'],
  ['threads dropped', () => sub(LIB, "  { id: 'threads', label: 'Threads', color: '#c9c9c9' },\n", ''), 'R3'],
  ['auto download only', () => sub(MENU, "    window.open(dest.uploadUrl, '_blank', 'noopener,noreferrer')\n", ''), 'R4'],
  ['share back to native sheet', () => sub(UI, '    setShareId(f.id)\n', '    void navigator.share?.({ url: location.href })\n'), 'R5'],
]
let mortos = 0
for (const [nome, make, reg] of mutants) {
  try {
    verify(make())
    console.error(`MUTANTE VIVO: ${nome}`)
  } catch (err) {
    if (err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(reg)) mortos++
    else if (err?.code === 'ERR_ASSERTION' && !String(err.message).startsWith('mutation anchor')) mortos++
    else throw err
  }
}
assert.equal(mortos, mutants.length, `${mortos}/${mutants.length} mutantes mortos`)
console.log(`PASS test-share-library-0912 · R1–R5 + ${mortos}/${mutants.length} mutantes mortos`)
