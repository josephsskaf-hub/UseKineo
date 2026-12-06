// Guardião offline: KINEO-ATRIBUICAO-CONTEUDO-0612 (Faixa 1 · campo de medição)
// Prova que as 20 famílias reais de conteúdo/SEO (incluindo os 10 nichos do seoLote0112,
// /guides/*, /ai-ugc-ads/*, /how-much-do-instagram-reels-pay e /how-much-does-tiktok-pay)
// entram em CONTENT_LANDING_SEGMENTS e viram ai_assistant_likely em pouso limpo (sem
// referrer/utm), sem jamais incluir rotas de produto, login, checkout ou conector.
import { existsSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import vm from 'node:vm'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
let ts
try {
  ts = require('typescript')
} catch {
  ts = require('C:/kineo/node_modules/typescript')
}

const ACQ_PATH = resolve(root, 'lib/acquisitionSource.ts')
const rawSource = readFileSync(ACQ_PATH, 'utf8').replace(/\r\n/g, '\n')

function loadAcq(src) {
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  vm.runInNewContext(js, { module: mod, exports: mod.exports, URL, URLSearchParams })
  return mod.exports
}

const ADDED_20 = [
  'ai-baby-podcast-videos',
  'ai-bedtime-story-video-generator',
  'ai-bible-story-video-generator',
  'ai-finance-shorts-generator',
  'ai-halloween-video',
  'ai-history-shorts-generator',
  'ai-horror-story-video-generator',
  'ai-kids-cartoon-videos',
  'ai-mythology-shorts-generator',
  'ai-psychology-facts-video-generator',
  'ai-space-documentary-generator',
  'ai-stoicism-video-generator',
  'ai-true-crime-shorts-generator',
  'ai-ugc-ads',
  'comment-to-video',
  'desenho-infantil-3d-com-ia',
  'guides',
  'how-much-do-instagram-reels-pay',
  'how-much-does-tiktok-pay',
  'videos-bebe-podcast-ia',
]

const FORBIDDEN_PRODUCT = [
  '/',
  '/pricing',
  '/create/film',
  '/signup',
  '/login',
  '/studio',
  '/ads',
  '/partners',
  '/claude-connector',
  '/made-with-kineo',
  '/v/abc123',
  '/a/partner1',
]

let ok = 0
let fail = 0
function check(label, cond) {
  if (cond) {
    ok++
    console.log(`PASS: ${label}`)
  } else {
    fail++
    console.error(`FAIL: ${label}`)
  }
}

const A = loadAcq(rawSource)

// 1. Todas as 20 pastas existem em app/
const missingDirs = ADDED_20.filter((seg) => !existsSync(resolve(root, 'app', seg)))
check(`todas as 20 rotas novas existem em app/ (faltando: ${missingDirs.join(', ') || 'nenhuma'})`, missingDirs.length === 0)

// 2. Todas as 20 rotas (e filhas como /guides/foo, /ai-ugc-ads/bar) classificam como ai_assistant_likely sem referrer/utm
const cleanHits = ADDED_20.every(
  (seg) =>
    A.isContentLandingPath(`/${seg}`) === true &&
    A.inferAiAssistantLikely({ path: `/${seg}`, rawReferrer: '', search: '' }) === 'ai_assistant_likely'
)
check('20/20 famílias novas viram ai_assistant_likely em pouso limpo', cleanHits)

check(
  'rotas filhas (/guides/ai-shorts, /ai-ugc-ads/for-ecommerce) também viram ai_assistant_likely',
  A.inferAiAssistantLikely({ path: '/guides/ai-shorts', rawReferrer: '', search: '' }) === 'ai_assistant_likely' &&
    A.inferAiAssistantLikely({ path: '/ai-ugc-ads/for-ecommerce', rawReferrer: '', search: '' }) === 'ai_assistant_likely'
)

// 3. Com referrer ou utm/click-id, a origem explícita continua vencendo
const blockedBySignal = ADDED_20.every(
  (seg) =>
    A.inferAiAssistantLikely({ path: `/${seg}`, rawReferrer: 'https://www.google.com/', search: '' }) === null &&
    A.inferAiAssistantLikely({ path: `/${seg}`, rawReferrer: '', search: '?utm_source=chatgpt.com' }) === null &&
    A.inferAiAssistantLikely({ path: `/${seg}`, rawReferrer: '', search: '?gclid=test123' }) === null
)
check('referrer, utm ou click-id sempre vencem nas 20 famílias novas', blockedBySignal)

// 4. Nenhuma rota de produto/login/conector/vitrine entra
const productSafe = FORBIDDEN_PRODUCT.every(
  (p) => A.isContentLandingPath(p) === false && A.inferAiAssistantLikely({ path: p, rawReferrer: '', search: '' }) === null
)
check('rotas de produto/login/checkout/conector/vitrine continuam fora', productSafe)

// 5. Mutantes — remover qualquer um dos grupos críticos precisa falhar
const mutants = [
  ['remover nicho seoLote0112 (ai-horror-story-video-generator)', "  'ai-horror-story-video-generator', // KINEO-ATRIBUICAO-CONTEUDO-0612 (seoLote0112)\n", '', '/ai-horror-story-video-generator'],
  ['remover guides', "  'guides', // KINEO-ATRIBUICAO-CONTEUDO-0612\n", '', '/guides/any-guide'],
  ['remover how-much-do-instagram-reels-pay', "  'how-much-do-instagram-reels-pay', // KINEO-ATRIBUICAO-CONTEUDO-0612\n", '', '/how-much-do-instagram-reels-pay'],
  ['remover ai-ugc-ads', "  'ai-ugc-ads', // KINEO-ATRIBUICAO-CONTEUDO-0612\n", '', '/ai-ugc-ads/beauty'],
]
for (const [name, from, to, probePath] of mutants) {
  const applied = rawSource.includes(from)
  const mutated = applied ? loadAcq(rawSource.replace(from, to)) : null
  const killed = applied && mutated.inferAiAssistantLikely({ path: probePath, rawReferrer: '', search: '' }) === null
  check(`mutante "${name}" detectado e morto`, killed)
}

console.log(`\nResumo: ${ok} PASS, ${fail} FAIL`)
if (fail > 0) process.exit(1)
