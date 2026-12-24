// Filme pronto: com oferta na tela, o botão de luz cheia é o dela; o download continua à vista, logo abaixo do título.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const ler = (p) => fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const css = ler('components/fluxoA/filmeReal.css')
const estreia = ler('components/premiere/Premiere.tsx')
const revela = ler('app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx')
const tela = ler('app/(dashboard)/generate/GenerateClient.tsx')
const oferta = ler('components/FilmReadyFullVersionUpsell.tsx')

const regras = (texto) => [...texto.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]])
const comOferta = ':has(.done-ready-offer [data-cta-primario])'
export function provas(texto) {
  const r = regras(texto)
  const download = r.filter(([s]) => s.includes('done-download-primary'))
  const quieto = download.filter(([s]) => s.includes(comOferta))
  assert.ok(quieto.some(([, c]) => /background:rgba\(44,52,57/.test(c)), 'com oferta, o download não usa a luz cheia')
  assert.ok(quieto.every(([, c]) => !/var\(--luz\)|display:none|visibility|opacity:0|clip-path/.test(c)), 'o download nunca some nem volta à luz cheia')
  assert.ok(quieto.some(([, c]) => /min-height:52px/.test(c)), 'o download continua um botão de 52 px')
  assert.ok(quieto.every(([, c]) => !/\border:/.test(c)), 'o download continua o primeiro botão da linha')
  assert.ok(download.some(([s, c]) => !s.includes(comOferta) && /background:var\(--luz\)/.test(c)), 'sem oferta, o download guarda a luz cheia')
  const compra = r.filter(([s]) => s.includes('film15-full-version-upsell') && s.includes('>a[data-cta-primario]'))
  assert.ok(compra.some(([, c]) => /background:var\(--luz\)/.test(c) && /min-height:64px/.test(c)), 'a oferta leva a luz cheia')
}
provas(css)
// Contraprovas: cada defeito é percebido
assert.throws(() => provas(css.replaceAll('background:rgba(44,52,57,.86)!important; color:var(--ink)!important', 'background:var(--luz)!important')))
assert.throws(() => provas(css.replaceAll(comOferta, '')))
assert.throws(() => provas(css + `\nmain .kc-delivery${comOferta} a.done-download-primary { display:none; }`))
// As âncoras do CSS existem na tela
assert.match(tela, /className="done-ready-offer"/)
assert.match(oferta, /data-kineo="film15-full-version-upsell"/)
assert.match(oferta, /data-cta-primario=""/)
for (const parte of ['films', 'billing', 'guarantee', 'first-month']) assert.ok(oferta.includes(`film15-full-version-${parte}`), parte)
// A tela aberta pelo e-mail: mesmo princípio, com o download e os eventos de sempre
assert.match(estreia, /const downloadClass = props\.quietDownload \? s\.btn : `\$\{s\.btn\} \$\{s\.btnPrimary\}`/)
assert.equal(estreia.split('className={downloadClass}').length - 1, 3, 'os três caminhos do download')
assert.match(revela, /quietDownload=\{!retryOwner && \(oferta === 'full_version' \|\| oferta === 'next_film'\)\}/)
assert.match(revela, /downloadHref=\{film\.url\}/)
console.log('ok: oferta antes do download no filme pronto')
