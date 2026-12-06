// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /text-to-video-shorts
// Sem preço literal no atalho, sem alterar o texto citado pelo ChatGPT, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/text-to-video-shorts/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TextToVideoIntentForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/.test(hero)
  const shortcutMatch = hero.match(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/)
  const shortcutText = shortcutMatch ? shortcutMatch[0] : ''
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(shortcutText)
  const keepsCitation = code.includes('<CitationDirectAnswer page="text" />') && code.includes('<BuyCreatorCta')
  return { hasPricingLink, noLiteralPrice, keepsCitation }
}

const real = validate(src)
const mut = validate(src.replace(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/, ''))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e formulário)', real.hasPricingLink],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CitationDirectAnswer e BuyCreatorCta preservados intactos', real.keepsCitation],
  ['mutante removendo o atalho /pricing falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
