// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /chatgpt-to-youtube-shorts
// Sem preço literal, sem migração de tema escuro, sem alterar o texto citado pelo ChatGPT/Google, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/chatgpt-to-youtube-shorts/page.tsx'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const h1Idx = code.indexOf('<h1 ')
  const formIdx = code.indexOf('<TopicGeneratorForm')
  const hero = h1Idx !== -1 && formIdx > h1Idx ? code.slice(h1Idx, formIdx) : ''
  const hasPricingLink = /href="\/pricing"[\s\S]{0,80}data-kineo="hero-pricing-shortcut"/.test(hero)
  const shortcutMatch = hero.match(/<Link[\s\S]*?href="\/pricing"[\s\S]*?data-kineo="hero-pricing-shortcut"[\s\S]*?<\/Link>/)
  const noLiteralPrice = !/\$\d|\d+\s*(?:USD|EUR|\/mo|\/month)/i.test(shortcutMatch ? shortcutMatch[0] : '')
  const keepsCitationLead = code.includes('You asked ChatGPT for a Short and it gave you words.') && code.includes('Paste my ChatGPT script')
  return { hasPricingLink, noLiteralPrice, keepsCitationLead }
}

const real = validate(src)
const mut = validate(src.replace('data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'))
const checks = [
  ['atalho /pricing presente na 1ª dobra (entre H1 e TopicGeneratorForm)', real.hasPricingLink],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['parágrafo citado e CTA de colar roteiro preservados intactos', real.keepsCitationLead],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
