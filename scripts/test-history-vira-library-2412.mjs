// /history opens the Library: the address keeps its parameters, the film it asks for opens still, and finished clips stay reachable.
// Run: node scripts/test-history-vira-library-2412.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), ts = require('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const fontes = { config: le('next.config.js'), library: le('components/library/LibraryCinema0912.tsx'), pagina: le('app/(dashboard)/library/page.tsx'), estante: le('components/library/RecreateShelf.tsx'), anuncio: le('app/(dashboard)/ads/new/AdsWizardClient.tsx') }

async function confere(a) {
  const m = { exports: {} }
  new Function('module', 'exports', 'require', 'process', '__dirname', a.config)(m, m.exports, require, process, process.cwd())
  const regras = (await m.exports.redirects()).filter(r => r.source === '/history')
  assert.equal(regras.length, 1)
  // No query in the destination: Next passes every parameter on. Temporary: one line brings the old list back.
  assert.deepEqual([regras[0].destination, regras[0].permanent, regras[0].has], ['/library', false, undefined])

  const efeito = a.library.match(/\n  useEffect\(\(\) => \{\n(    const url = new URL\(window\.location\.href\)\n[\s\S]*?)\n  \}, \[\]\)/)?.[1]
  assert.ok(efeito, 'the Library reads the address on arrival')
  const roda = new Function('window', 'films', 'setSelectedId', 'setAberta', ts.transpile(efeito, { target: ts.ScriptTarget.ES2022 }))
  const chega = endereco => {
    const r = { id: null, aberta: false, barra: null, mexeu: 0 }, estado = { do: 'Next' }
    roda({ location: { href: 'https://site.test' + endereco }, history: { state: estado, replaceState: (s, _, u) => { assert.equal(s, estado); r.mexeu++; r.barra = String(u).replace('https://site.test', '') } } },
      [{ id: 'filme-1' }, { id: 'filme-2' }], v => { r.id = v }, v => { r.aberta = v })
    return r
  }
  assert.deepEqual(chega('/library?v=filme-2&utm_source=stranded_ready'), { id: 'filme-2', aberta: true, barra: '/library?utm_source=stranded_ready', mexeu: 1 })
  assert.deepEqual(chega('/library#v-filme-1'), { id: 'filme-1', aberta: true, barra: '/library', mexeu: 1 })
  assert.deepEqual(chega('/library?v=de-outra-conta&utm_medium=email'), { id: null, aberta: false, barra: '/library?utm_medium=email', mexeu: 1 })
  for (const quieto of ['/library', '/library?utm_source=lifecycle&share=x', '/library#planos']) assert.deepEqual(chega(quieto), { id: null, aberta: false, barra: null, mexeu: 0 }, quieto)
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
  ['the old list comes back', troca('config', "{ source: '/history', destination: '/library', permanent: false },", '')],
  ['the browser keeps it forever', troca('config', "'/library', permanent: false }", "'/library', permanent: true }")],
  ['the email parameter is ignored', troca('library', "url.searchParams.get('v') ??", '')],
  ['the old anchor is ignored', troca('library', "?? /^#v-(.+)$/.exec(url.hash)?.[1]", '')],
  ['opens with a film that is not there', troca('library', 'if (films.some((f) => f.id === id)) {', '{')],
  ['reload opens it again', troca('library', "url.searchParams.delete('v')", '')],
  ['drops the campaign', troca('library', "url.searchParams.delete('v')", "url.search = ''")],
  ['the ad link loses its film', troca('anuncio', '`/library?v=${videoId}`', '`/history#v-${videoId}`')],
  ['the clips disappear', troca('pagina', '          <RecreateShelf naLibrary />\n', '')],
]
for (const [nome, f] of estraga) await assert.rejects(async () => confere(f(fontes)), undefined, `not caught: ${nome}`)
console.log(`/history opens the Library with its address · ${estraga.length} mutations detected.`)
