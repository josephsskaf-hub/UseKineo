// Guardião offline: /pricing segue secundário, após o formulário no heroV2.
// Sem preço literal no atalho, sem alterar o texto citado pelo ChatGPT, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/text-to-video-shorts/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

const shortcut = /<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/

function validate(code) {
  const formIdx = code.indexOf('<TextToVideoIntentForm')
  const shortcutText = code.match(shortcut)?.[0] ?? ''
  const hasPricingLink = shortcutText !== '' && formIdx >= 0 && code.indexOf('{heroV2 && pricingShortcut}') > formIdx
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(shortcutText)
  const keepsCitation = code.includes('<CitationDirectAnswer page="text" />') && code.includes('<BuyCreatorCta')
  return { hasPricingLink, noLiteralPrice, keepsCitation }
}

const real = validate(src)
const mut = validate(src.replace(shortcut, ''))
const misplaced = validate(src.replace('{heroV2 && pricingShortcut}', '').replace('<TextToVideoIntentForm', '{heroV2 && pricingShortcut}<TextToVideoIntentForm'))
const checks = [
  ['atalho /pricing depois do formulário no heroV2', real.hasPricingLink],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CitationDirectAnswer e BuyCreatorCta preservados intactos', real.keepsCitation],
  ['mutante removendo o atalho /pricing falha', mut.hasPricingLink === false],
  ['mutante recolocando o atalho antes do formulário falha', misplaced.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
