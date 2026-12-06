// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra dos 10 nichos vivos de seoLote0112
// (components/NichoLote0112Page.tsx), sem preço literal e preservando H1, CTA principal e FAQPage intactos, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'components/NichoLote0112Page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const headerStart = code.indexOf('<header ')
  const headerEnd = code.indexOf('</header>')
  const hero = headerStart !== -1 && headerEnd > headerStart ? code.slice(headerStart, headerEnd) : ''
  const hasPricingLink = /<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/.test(hero)
  const shortcutMatch = hero.match(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/)
  const shortcutText = shortcutMatch ? shortcutMatch[0] : ''
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(shortcutText)
  const keepsMainCta = hero.includes('placement="hero"') && hero.includes('{NICHO_LOTE_0112_CTA}')
  const keepsFaqSchema = code.includes("'@type': 'FAQPage'")
  return { hasPricingLink, noLiteralPrice, keepsMainCta, keepsFaqSchema }
}

const real = validate(src)
const mutMissing = validate(src.replace(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/, ''))
const mutPrice = validate(src.replace('See plans &amp; pricing →', 'Plans from $9/mo →'))

const checks = [
  ['atalho /pricing presente na 1ª dobra (<header>) de NichoLote0112Page (10 nichos vivos)', real.hasPricingLink],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CTA principal hero e schema FAQPage preservados intactos', real.keepsMainCta && real.keepsFaqSchema],
  ['mutante removendo o atalho /pricing falha', mutMissing.hasPricingLink === false],
  ['mutante inserindo preço literal ($9/mo) falha', mutPrice.noLiteralPrice === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
