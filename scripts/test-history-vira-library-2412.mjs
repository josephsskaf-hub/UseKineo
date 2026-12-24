// /history opens the Library: the address keeps its parameters, the film it asks for opens still, and finished clips stay reachable.
// Run: node scripts/test-history-vira-library-2412.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), ts = require('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const fontes = { config: le('next.config.js'), library: le('components/library/LibraryCinema0912.tsx'), pagina: le('app/(dashboard)/library/page.tsx'), estante: le('components/library/RecreateShelf.tsx'), anuncio: le('app/(dashboard)/ads/new/AdsWizardClient.tsx'), antiga: le('app/(dashboard)/history/HistoryClient.tsx') }

async function confere(a) {
  const m = { exports: {} }
  new Function('module', 'exports', 'require', 'process', '__dirname', a.config)(m, m.exports, require, process, process.cwd())
  const regras = (await m.exports.redirects()).filter(r => r.source === '/history')
  assert.equal(regras.length, 1)
  // No query in the destination: Next passes every parameter on. Temporary: one line brings the old list back.
  // ?tools=1 stays: HD, 4K and the YouTube text exist only on the old list, and the Library links to them.
  assert.deepEqual([regras[0].destination, regras[0].permanent, regras[0].has, regras[0].missing], ['/library', false, undefined, [{ type: 'query', key: 'tools' }]])
  assert.match(a.library, /\{own && activeSrc && <a className="la-texto"[^>]*? href=\{`\/history\?tools=1#v-\$\{activeFilm\.id\}`\}>/)
  for (const uso of ['handleEnhance(video)', "handleEnhance(video, '4k')", 'id={`v-${video.id}`}']) assert.ok(a.antiga.includes(uso), uso)

  const efeito = a.library.match(/\n  useEffect\(\(\) => \{\n(    const url = new URL\(window\.location\.href\)\n[\s\S]*?)\n  \}, \[\]\)/)?.[1]
  assert.ok(efeito, 'the Library reads the address on arrival')
  const roda = new Function('window', 'films', 'setSelectedId', 'setAberta', 'filmPlayableUrl', 'trackEvent', 'EMAIL_FILME_UTM_SOURCE', 'EMAIL_FILME_LANDED_EVENT', 'EMAIL_FILME_VERSION', ts.transpile(efeito, { target: ts.ScriptTarget.ES2022 }))
  const chega = endereco => {
    const r = { id: null, aberta: false, barra: null, mexeu: 0 }, medidos = [], estado = { do: 'Next' }
    roda({ location: { href: 'https://site.test' + endereco }, history: { state: estado, replaceState: (s, _, u) => { assert.equal(s, estado); r.mexeu++; r.barra = String(u).replace('https://site.test', '') } } },
      [{ id: 'filme-1', video_url: 'a', status: 'completed' }, { id: 'filme-2', video_url: 'b', status: 'completed' }], v => { r.id = v }, v => { r.aberta = v }, f => f.video_url, (nome, m) => medidos.push([nome, m.video_id, m.found, m.opened]), 'email', 'chegou', 1)
    chega.medidos = medidos
    return r
  }
  assert.deepEqual(chega('/library?v=filme-2&utm_source=stranded_ready'), { id: 'filme-2', aberta: true, barra: '/library?utm_source=stranded_ready', mexeu: 1 })
  assert.deepEqual(chega('/library#v-filme-1'), { id: 'filme-1', aberta: true, barra: '/library', mexeu: 1 })
  assert.deepEqual(chega('/library?v=de-outra-conta&utm_medium=email'), { id: null, aberta: false, barra: '/library?utm_medium=email', mexeu: 1 })
  for (const quieto of ['/library', '/library?utm_source=lifecycle&share=x', '/library#planos']) assert.deepEqual(chega(quieto), { id: null, aberta: false, barra: null, mexeu: 0 }, quieto)
  // Who arrives from the ready email is still counted, and nobody else.
  chega('/library?v=filme-1&utm_source=email')
  assert.deepEqual(chega.medidos, [['chegou', 'filme-1', true, true]])
  chega('/library?v=sumiu&utm_source=email')
  assert.deepEqual(chega.medidos, [['chegou', 'sumiu', false, false]])
  chega('/library?v=filme-1&utm_source=outro')
  assert.deepEqual(chega.medidos, [])
  assert.doesNotMatch(efeito, /\.play\(|player\.current/, 'never plays on arrival')

  // The clips lived only on the old page: they come along, right after the films.
  assert.match(a.pagina, /<LibraryCinema0912[\s\S]*?\/>\n\s*<RecreateShelf naLibrary \/>/)
  assert.match(a.estante, /if \(clipes\.length === 0\) return null/)
  assert.match(a.estante, /\{!naLibrary && <Link href="\/library"/)

  // Inside the app the redirect drops what comes after #, so the link that pointed at one film uses the parameter.
  assert.match(a.anuncio, /videoId \? `\/library\?v=\$\{videoId\}` : '\/library'/)
}

await confere(fontes)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['the old list comes back', troca('config', "{ source: '/history', missing: [{ type: 'query', key: 'tools' }], destination: '/library', permanent: false },", '')],
  ['the browser keeps it forever', troca('config', "'/library', permanent: false }", "'/library', permanent: true }")],
  ['the email parameter is ignored', troca('library', "url.searchParams.get('v') ??", '')],
  ['the old anchor is ignored', troca('library', "?? /^#v-(.+)$/.exec(url.hash)?.[1]", '')],
  ['opens with a film that is not there', troca('library', 'if (film) { setSelectedId', '{ setSelectedId')],
  ['reload opens it again', troca('library', "url.searchParams.delete('v')", '')],
  ['drops the campaign', troca('library', "url.searchParams.delete('v')", "url.search = ''")],
  ['HD and 4K become unreachable', troca('config', "missing: [{ type: 'query', key: 'tools' }], ", '')],
  ['no way to HD and 4K', troca('library', '/history?tools=1#v-', '/history#v-')],
  ['the email arrival stops being counted', troca('library', 'void trackEvent(EMAIL_FILME_LANDED_EVENT', 'void (EMAIL_FILME_LANDED_EVENT')],
  ['the ad link loses its film', troca('anuncio', '`/library?v=${videoId}`', '`/history#v-${videoId}`')],
  ['the clips disappear', troca('pagina', '          <RecreateShelf naLibrary />\n', '')],
]
for (const [nome, f] of estraga) await assert.rejects(async () => confere(f(fontes)), undefined, `not caught: ${nome}`)
console.log(`/history opens the Library with its address · ${estraga.length} mutations detected.`)
