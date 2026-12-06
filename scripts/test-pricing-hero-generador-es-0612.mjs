// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /generador-de-shorts-gratis
// Sem preço literal, rótulo em espanhol, texto citado intacto, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/generador-de-shorts-gratis/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TopicGeneratorForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /href="\/pricing"[\s\S]{0,80}data-kineo="hero-pricing-shortcut"/.test(hero)
  const hasEsLabel = hero.includes('Ver planes y precios →')
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mes)/i.test(hero)
  const keepsLead = code.includes('Crea un Short sin aparecer')
  return { hasPricingLink, hasEsLabel, noLiteralPrice, keepsLead }
}

const real = validate(src)
const mut = validate(src.replace('data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e TopicGeneratorForm)', real.hasPricingLink],
  ['rótulo em espanhol presente', real.hasEsLabel],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['título e introdução preservados intactos', real.keepsLead],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
