// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /gerador-de-shorts-gratis
// Sem preço literal, rótulo em português, CitationDirectAnswer e BuyCreatorCta intactos, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/gerador-de-shorts-gratis/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TopicGeneratorForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /href="\/pricing"[\s\S]{0,80}data-kineo="hero-pricing-shortcut"/.test(hero)
  const hasPtLabel = hero.includes('Ver planos e preços →')
  const noLiteralPrice = !/\$\d|R\$\s*\d|\d+\s*(?:USD|EUR|\/mês)/i.test(hero)
  const keepsCitation = code.includes('<CitationDirectAnswer page="portuguese" />') && code.includes('<BuyCreatorCta')
  return { hasPricingLink, hasPtLabel, noLiteralPrice, keepsCitation }
}

const real = validate(src)
const mut = validate(src.replace('data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e TopicGeneratorForm)', real.hasPricingLink],
  ['rótulo em português presente', real.hasPtLabel],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CitationDirectAnswer e BuyCreatorCta preservados intactos', real.keepsCitation],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
