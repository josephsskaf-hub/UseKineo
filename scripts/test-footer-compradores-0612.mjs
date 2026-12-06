// Guardião offline (Faixa 2): Footer.tsx irriga /ai-video-generator/for/story-videos (#1 comprador) e as 4 portas
// localizadas indexadas (de/fr/es/pt), sem jamais linkar idiomas fora do índice (hi/ur/it/nl/pl/tr/ru/uk/ar/id/vi), com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const footer = readFileSync(resolve(root, 'components/Footer.tsx'), 'utf8').replace(/\r\n/g, '\n')

const REQUIRED = [
  '/ai-video-generator/for/story-videos',
  '/free-shorts-generator/de',
  '/free-shorts-generator/fr',
  '/generador-de-shorts-gratis',
  '/gerador-de-shorts-gratis',
]
const FORBIDDEN_LANGS = ['/free-shorts-generator/hi', '/free-shorts-generator/ur', '/free-shorts-generator/it', '/free-shorts-generator/nl', '/free-shorts-generator/pl', '/free-shorts-generator/tr', '/free-shorts-generator/ru', '/free-shorts-generator/ar', '/free-shorts-generator/id', '/free-shorts-generator/vi']

function validate(code) {
  const allRequired = REQUIRED.every((href) => code.includes(`href: '${href}'`))
  const noForbidden = FORBIDDEN_LANGS.every((href) => !code.includes(href))
  const keepsPartners = code.includes("href: '/partners'") && code.includes("href: '/pricing'")
  return { allRequired, noForbidden, keepsPartners }
}

const real = validate(footer)
const mutMissing = validate(footer.replace("href: '/free-shorts-generator/de'", "href: '/removed'"))
const mutForbidden = validate(footer + "\n{ href: '/free-shorts-generator/hi', label: 'HI' }")
const checks = [
  ['5 links compradores presentes no Footer (story-videos + de/fr/es/pt)', real.allRequired],
  ['nenhum idioma fora do índice (hi/ur/it/nl/pl/tr/ru/ar/id/vi) no Footer', real.noForbidden],
  ['links existentes (/partners, /pricing) preservados', real.keepsPartners],
  ['mutante removendo /free-shorts-generator/de falha', mutMissing.allRequired === false],
  ['mutante adicionando /free-shorts-generator/hi falha', mutForbidden.noForbidden === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
