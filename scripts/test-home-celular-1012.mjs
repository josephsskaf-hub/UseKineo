import assert from 'node:assert/strict'
import { React, offlineModules, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const file = 'components/home/HomeMobileDetails.tsx'
const markup = source(file)
const landing = source('app/KineoLanding.tsx')
const style = source('components/home/homeMobileStyle.ts')

function verify(disclosureSource = markup) {
  const load = offlineModules({ replacements: { [file]: disclosureSource } })
  const html = renderToStaticMarkup(React.createElement(load(file).default, {
    label: 'Formats, credits and common questions',
    children: React.createElement('p', { id: 'faq' }, 'Keep this existing answer in the HTML.'),
  }))
  assert.match(html, /<details class="home-mobile-disclosure"><summary>/, 'SSR disclosure closed before hydration')
  assert.match(html, /<p id="faq">Keep this existing answer in the HTML\.<\/p>/, 'citation text survives the disclosure')
}

verify()
assert.match(landing, /const MobileDetails = editionHome \? HomeMobileDetails : HomeWideDetails/)
assert.equal((landing.match(/<MobileDetails label=/g) ?? []).length, 6)
// 23/12: na home nova o resumo já mora dentro do bloco "About Kineo" e abre direto; na antiga segue atrás da sua própria porta.
assert.match(landing, /const resumoKineo = <>\s*<div className="wrap"><CitationDirectAnswer page="home" \/><\/div>\s*<\/>/)
assert.match(landing, /const sobreKineo = homeZero \? resumoKineo : <MobileDetails label=\{<UiLabel>About Kineo<\/UiLabel>\}>\{resumoKineo\}<\/MobileDetails>/)
assert.match(style, /@media \(max-width: 759px\)/)
const opened = markup.replace('className="home-mobile-disclosure" ref=', 'className="home-mobile-disclosure" open ref=')
assert.notEqual(opened, markup)
assert.throws(() => verify(opened), /SSR disclosure closed before hydration/)
console.log('PASS home móvel · bloco fechado no SSR e texto preservado · 1/1 mutante')
