// Guardião KINEO-ATRIBUICAO-IA-1012 — garante que as páginas públicas de conteúdo/SEO
// adicionadas após 06/12 (/ai-photo-to-video, /ai-ugc-video-generator, /anuncios-ugc-com-ia,
// /do-shorts-count-toward-4000-watch-hours, etc.) e as 20 rotas localizadas de país comprador
// (/de/*, /fr/*, /es/*) sejam classificadas como ai_assistant_likely em pouso limpo,
// preservando fora todas as vitrines (/made-with-kineo, /es/made-with-kineo, /pt/made-with-kineo),
// conectores e telas do produto.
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

const ADDED_ROOT_SEGMENTS = [
  'ai-explainer-shorts-generator',
  'ai-faceless-reels-generator',
  'ai-narrated-documentary-shorts',
  'ai-photo-to-video',
  'ai-ugc-video-generator',
  'anuncios-ugc-com-ia',
  'do-shorts-count-toward-4000-watch-hours',
  'script-to-vertical-short-film',
]

const LOCALIZED_BUYER_PAGES = [
  '/de/capcut-alternative-ki-shorts',
  '/de/invideo-alternative-deutsch',
  '/de/ki-erklaervideo-shorts-erstellen',
  '/de/ki-instagram-reels-ohne-gesicht',
  '/de/ki-kurzfilm-aus-skript',
  '/de/ki-story-videos-erstellen',
  '/de/ki-youtube-shorts-ohne-kamera',
  '/fr/alternative-capcut-video-ia',
  '/fr/alternative-invideo-francais',
  '/fr/generateur-court-metrage-ia-script',
  '/fr/generateur-reels-instagram-ia-faceless',
  '/fr/generateur-video-explicative-ia-shorts',
  '/fr/generateur-youtube-shorts-ia-voix-francaise',
  '/fr/video-histoire-ia-faceless',
  '/es/alternativa-capcut-videos-ia',
  '/es/alternativa-invideo-espanol',
  '/es/generador-cortometrajes-ia-guion',
  '/es/generador-reels-instagram-ia-faceless',
  '/es/generador-videos-historia-ia',
  '/es/generador-youtube-shorts-ia-sin-camara',
]

const MUST_STAY_EXCLUDED = [
  '/',
  '/de',
  '/fr',
  '/es',
  '/pt',
  '/de/checkout',
  '/de/pricing',
  '/de/invideo-alternative-deutsch/extra-unknown',
  '/fr/not-an-existing-page',
  '/fr/login',
  '/es/signup',
  '/es/studio',
  '/es/made-with-kineo',
  '/es/made-with-kineo/sample-slug',
  '/pt/made-with-kineo',
  '/pt/made-with-kineo/sample-slug',
  '/made-with-kineo',
  '/claude-connector',
  '/pricing',
  '/create/film',
  '/create/cartoon',
  '/create/ads',
  '/signup',
  '/login',
  '/studio',
  '/ads',
  '/partners',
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

// R0. Todas as rotas adicionadas existem de fato em app/
const missingRoot = ADDED_ROOT_SEGMENTS.filter((seg) => !existsSync(resolve(root, 'app', seg, 'page.tsx')))
const missingLoc = LOCALIZED_BUYER_PAGES.filter((p) => !existsSync(resolve(root, 'app', p.slice(1), 'page.tsx')))
check(`8/8 rotas raiz novas existem em app/ (faltando: ${missingRoot.join(', ') || 'nenhuma'})`, missingRoot.length === 0)
check(`20/20 rotas localizadas DE/FR/ES existem em app/ (faltando: ${missingLoc.join(', ') || 'nenhuma'})`, missingLoc.length === 0)

// R1. Todas as 8 rotas raiz + 20 localizadas viram ai_assistant_likely em pouso limpo (e com trailing slash / query vazia)
const rootHits = ADDED_ROOT_SEGMENTS.every(
  (seg) =>
    A.isContentLandingPath(`/${seg}`) === true &&
    A.isContentLandingPath(`/${seg}/`) === true &&
    A.inferAiAssistantLikely({ path: `/${seg}`, rawReferrer: '', search: '' }) === 'ai_assistant_likely' &&
    A.landingSessionSourceClass({}, `/${seg}`) === 'ai_assistant_likely'
)
check('8/8 rotas raiz novas viram ai_assistant_likely em pouso limpo', rootHits)

const locHits = LOCALIZED_BUYER_PAGES.every(
  (p) =>
    A.isContentLandingPath(p) === true &&
    A.isContentLandingPath(`${p}/`) === true &&
    A.inferAiAssistantLikely({ path: p, rawReferrer: '', search: '' }) === 'ai_assistant_likely' &&
    A.landingSessionSourceClass({}, p) === 'ai_assistant_likely'
)
check('20/20 rotas DE/FR/ES de país comprador viram ai_assistant_likely em pouso limpo', locHits)

// R2. Referrer externo, utm ou click-id sempre vencem
const allNewPaths = [...ADDED_ROOT_SEGMENTS.map((s) => `/${s}`), ...LOCALIZED_BUYER_PAGES]
const signalsWin = allNewPaths.every(
  (p) =>
    A.inferAiAssistantLikely({ path: p, rawReferrer: 'https://www.google.com/', search: '' }) === null &&
    A.inferAiAssistantLikely({ path: p, rawReferrer: '', search: '?utm_source=chatgpt.com' }) === null &&
    A.inferAiAssistantLikely({ path: p, rawReferrer: '', search: '?gclid=abc123' }) === null
)
check('referrer, utm e click-id continuam vencendo nas 28 rotas novas', signalsWin)

// R3. Vitrines (/es/made-with-kineo, /pt/made-with-kineo, /made-with-kineo), raízes nuas (/de, /fr, /es) e telas de produto ficam fora
const excludedSafe = MUST_STAY_EXCLUDED.every(
  (p) =>
    A.isContentLandingPath(p) === false &&
    A.inferAiAssistantLikely({ path: p, rawReferrer: '', search: '' }) === null &&
    A.landingSessionSourceClass({}, p) === 'direct'
)
check('vitrines localizadas, raízes de idioma sem slug e rotas de produto/conector continuam fora', excludedSafe)

// R4. Mutantes reais — cada quebra de regra precisa ser detectada e morta
const mutants = [
  ['remover /ai-photo-to-video', "  'ai-photo-to-video', // KINEO-ATRIBUICAO-IA-1012 (publicada 10/12, KINEO-PHOTO-TO-VIDEO-1012)\n", '', (M) => M.inferAiAssistantLikely({ path: '/ai-photo-to-video', rawReferrer: '', search: '' }) === null],
  ['remover /ai-ugc-video-generator', "  'ai-ugc-video-generator', // KINEO-ATRIBUICAO-IA-1012\n", '', (M) => M.inferAiAssistantLikely({ path: '/ai-ugc-video-generator', rawReferrer: '', search: '' }) === null],
  ['remover /do-shorts-count-toward-4000-watch-hours', "  'do-shorts-count-toward-4000-watch-hours', // KINEO-ATRIBUICAO-IA-1012\n", '', (M) => M.inferAiAssistantLikely({ path: '/do-shorts-count-toward-4000-watch-hours', rawReferrer: '', search: '' }) === null],
  ['remover /de/invideo-alternative-deutsch da lista fechada', "  '/de/invideo-alternative-deutsch',\n", '', (M) => M.inferAiAssistantLikely({ path: '/de/invideo-alternative-deutsch', rawReferrer: '', search: '' }) === null],
  ['trocar lista fechada por prefixo aberto /de/ (vaza /de/checkout)', 'if (LOCALIZED_CONTENT_LANDING_PATHS.has(p)) return true', "if (LOCALIZED_CONTENT_LANDING_PATHS.has(p) || p.startsWith('/de/')) return true", (M) => M.isContentLandingPath('/de/checkout') === true],
  ['trocar lista fechada por prefixo aberto /fr/ e /es/ (vaza /fr/not-an-existing-page e /es/signup)', 'if (LOCALIZED_CONTENT_LANDING_PATHS.has(p)) return true', "if (LOCALIZED_CONTENT_LANDING_PATHS.has(p) || p.startsWith('/fr/') || p.startsWith('/es/')) return true", (M) => M.isContentLandingPath('/fr/not-an-existing-page') === true && M.isContentLandingPath('/es/signup') === true],
]

for (const [name, from, to, isBroken] of mutants) {
  const applied = rawSource.includes(from)
  const mutated = applied ? loadAcq(rawSource.replace(from, to)) : null
  const killed = applied && isBroken(mutated)
  check(`mutante "${name}" detectado e morto`, killed)
}

console.log(`\nResumo: ${ok} PASS, ${fail} FAIL`)
if (fail > 0) process.exit(1)
