// Guardião offline (Faixa 2): os 10 nichos vivos de seoLote0112 deixam de ser órfãos (0 -> ligados no hub /free-ai-shorts)
// Derivados dinamicamente de NICHOS_LOTE_0112_LIGADOS (desligou lá, some do hub), com mutante.
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const hub = readFileSync(resolve(root, 'app/free-ai-shorts/page.tsx'), 'utf8').replace(/\r\n/g, '\n')
const lote = readFileSync(resolve(root, 'lib/seo/seoLote0112.ts'), 'utf8').replace(/\r\n/g, '\n')

function validate(code) {
  const importsFlag = /import\s+\{\s*NICHOS_LOTE_0112_LIGADOS\s*\}\s+from\s+'@\/lib\/seo\/seoLote0112'/.test(code)
  const rendersSection = code.includes('data-kineo="hub-nichos-lote0112"') && code.includes('NICHOS_LOTE_0112_LIGADOS.map(')
  const linksToRootSlug = /href=\{`\/\$\{slug\}`\}/.test(code)
  const keepsExistingGrid = code.includes('HUB_NICHE_SLUGS.map(') && code.includes('Questions, answered')
  return { importsFlag, rendersSection, linksToRootSlug, keepsExistingGrid }
}

const real = validate(hub)
const mut = validate(hub.replace('data-kineo="hub-nichos-lote0112"', 'data-kineo="removed"'))
const checks = [
  ['hub importa NICHOS_LOTE_0112_LIGADOS (fonte única de ativação)', real.importsFlag],
  ['hub renderiza a grade ligada dinamicamente de NICHOS_LOTE_0112_LIGADOS', real.rendersSection],
  ['cada cartão aponta para /${slug}', real.linksToRootSlug],
  ['grade original e FAQ preservados intactos', real.keepsExistingGrid],
  ['seoLote0112.ts mantém NICHOS_LOTE_0112_LIGADOS exportado', lote.includes('export const NICHOS_LOTE_0112_LIGADOS')],
  ['mutante removendo a seção falha', mut.rendersSection === false],
]
let fail = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`)
  if (!ok) fail++
}
if (fail > 0) process.exit(1)
