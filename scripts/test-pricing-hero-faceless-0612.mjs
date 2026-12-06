// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /faceless-video-generator
// Sem preço literal, sem migração de tema escuro, sem alterar texto citado, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/faceless-video-generator/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TopicGeneratorForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"/.test(hero)
  const shortcutMatch = hero.match(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/)
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(shortcutMatch ? shortcutMatch[0] : '')
  const keepsHeroCta = hero.includes('Generate a faceless video') && hero.includes('{CARD_ENTRY_COPY.ctaLong}')
  return { hasPricingLink, noLiteralPrice, keepsHeroCta }
}

const real = validate(src)
const mut = validate(src.replace(/<Link\s+href="\/pricing"\s+data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/, ''))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e TopicGeneratorForm)', real.hasPricingLink],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CTAs originais da 1ª dobra preservados intactos', real.keepsHeroCta],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
