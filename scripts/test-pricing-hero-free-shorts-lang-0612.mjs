// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /free-shorts-generator/[lang]
// Sem preço literal, rótulos localizados (de/fr/es/pt + fallback), texto citado intacto, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/free-shorts-generator/[lang]/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TopicGeneratorForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /href="\/pricing"[\s\S]{0,80}data-kineo="hero-pricing-shortcut"/.test(hero)
  const hasDeFr = hero.includes("de: 'Pläne & Preise ansehen →'") && hero.includes("fr: 'Voir les offres et tarifs →'")
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(hero)
  const keepsLead = code.includes('{L.lead}') && code.includes('<CitationFilmFacts0312')
  return { hasPricingLink, hasDeFr, noLiteralPrice, keepsLead }
}

const real = validate(src)
const mut = validate(src.replace('data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e TopicGeneratorForm)', real.hasPricingLink],
  ['rótulos localizados de/fr presentes', real.hasDeFr],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['L.lead e CitationFilmFacts0312 preservados intactos', real.keepsLead],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
