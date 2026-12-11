// Guardião offline (Faixa 2): atalho visível para /pricing na 1ª dobra de /gerador-de-shorts-gratis
// Sem preço literal, rótulo em português, CitationDirectAnswer e BuyCreatorCta intactos, com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(resolve(root, 'app/gerador-de-shorts-gratis/page.tsx'), 'utf8').replace(/\r\n/g, '\n')
const fold = readFileSync(resolve(root, 'components/seo/ArrivalFold.tsx'), 'utf8')

function validate(code, layout) {
  const link = code.match(/<Link href="\/pricing"[^\n]*data-kineo="hero-pricing-shortcut"[^\n]*<\/Link>/)?.[0] ?? ''
  const hasPricingLink = Boolean(link) && /<ArrivalFold[^\n]+form=\{topicForm\}[^\n]+plans=\{<>\{pricing\}/.test(code)
  const form = layout.indexOf('className="kpl-arrival-idea">{form}')
  const plans = layout.indexOf('className="kpl-arrival-plans">{plans}')
  const pricingFollowsForm = form >= 0 && plans > form && layout.includes('"title" "film" "idea" "plans"')
  const hasPtLabel = link.includes('Ver planos e preços →')
  const noLiteralPrice = !/\$\d|R\$\s*\d|\d+\s*(?:USD|EUR|\/mês)/i.test(link)
  const keepsCitation = code.includes('<CitationDirectAnswer page="portuguese" />') && code.includes('<BuyCreatorCta')
  return { hasPricingLink, pricingFollowsForm, hasPtLabel, noLiteralPrice, keepsCitation }
}

const real = validate(src, fold)
const mut = validate(src.replace('data-kineo="hero-pricing-shortcut"', 'data-kineo="removed"'), fold)
const wrongOrder = validate(src, fold.replace('"title" "film" "idea" "plans"', '"title" "film" "plans" "idea"'))
const checks = [
  ['atalho /pricing presente na primeira tela', real.hasPricingLink],
  ['atalho aparece depois do formulário', real.pricingFollowsForm],
  ['rótulo em português presente', real.hasPtLabel],
  ['atalho /pricing sem preço literal escrito', real.noLiteralPrice],
  ['CitationDirectAnswer e BuyCreatorCta preservados intactos', real.keepsCitation],
  ['mutante removendo o atalho falha', mut.hasPricingLink === false],
  ['mutante antecipando planos falha', wrongOrder.pricingFollowsForm === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
