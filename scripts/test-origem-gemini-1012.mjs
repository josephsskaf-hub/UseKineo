// Guardião KINEO-ORIGEM-GEMINI-1012 — prova que:
//   R1. Referrers e UTMs do Gemini (gemini.google.com, bard.google.com, com.google.android.apps.bard,
//       vertexaisearch.cloud.google.com) são classificados como 'gemini' (e NÃO engolidos como 'google').
//   R2. Produtos Google específicos (mail.google.com, com.google.android.gm -> 'gmail'; keep.google.com -> 'google-keep')
//       e ccTLDs oficiais do Google Busca (google.de, google.fr, google.es, google.co.uk, google.com.br -> 'google')
//       funcionam corretamente, mantendo accounts.google.com bloqueado ('direct') e domínios forjados fora.
//   R3. Visita sem referrer em página de conteúdo segue 'ai_assistant_likely' (nunca promovida falsamente a 'gemini'),
//       e hasTextFragmentDirective() detecta #:~:text= como booleano auxiliar sem nunca sobrescrever `source`.
//   R4. components/SourceCapture.tsx envia has_text_fragment dentro de try/catch sem alterar precedência de `source`.
//   R5. 8 mutantes reais são mortos (vermelhos).
import { readFileSync } from 'node:fs'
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
const SC_PATH = resolve(root, 'components/SourceCapture.tsx')
const acqRaw = readFileSync(ACQ_PATH, 'utf8').replace(/\r\n/g, '\n')
const scRaw = readFileSync(SC_PATH, 'utf8').replace(/\r\n/g, '\n')

function loadAcq(src) {
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  vm.runInNewContext(js, { module: mod, exports: mod.exports, URL, URLSearchParams })
  return mod.exports
}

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

const A = loadAcq(acqRaw)

// R1. Gemini referrers & UTMs -> 'gemini'
check(
  'R1 referrers Gemini (web, bard, Android app, Vertex grounding) viram gemini',
  A.acquisitionSource({ referrer: 'https://gemini.google.com/' }) === 'gemini' &&
    A.acquisitionSource({ referrer: 'https://bard.google.com/' }) === 'gemini' &&
    A.acquisitionSource({ referrer: 'android-app://com.google.android.apps.bard/' }) === 'gemini' &&
    A.acquisitionSource({ referrer: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc' }) === 'gemini'
)

check(
  'R1 utm_source e landingSessionSourceClass normalizam gemini / apps.bard / vertexaisearch para gemini',
  A.sanitizeAcquisitionUtmSource('gemini') === 'gemini' &&
    A.sanitizeAcquisitionUtmSource('gemini.google.com') === 'gemini' &&
    A.sanitizeAcquisitionUtmSource('com.google.android.apps.bard') === 'gemini' &&
    A.landingSessionSourceClass({ source: 'com.google.android.apps.bard' }, '/') === 'gemini' &&
    A.landingSessionSourceClass({ referrer_host: 'gemini.google.com' }, '/') === 'gemini'
)

// R2. Gmail, Google Keep, ccTLDs do Google Busca, accounts.google.com bloqueado, domínios forjados fora
check(
  'R2 mail.google.com e android gm -> gmail; keep.google.com -> google-keep',
  A.acquisitionSource({ referrer: 'https://mail.google.com/' }) === 'gmail' &&
    A.acquisitionSource({ referrer: 'android-app://com.google.android.gm/' }) === 'gmail' &&
    A.acquisitionSource({ referrer: 'https://keep.google.com/' }) === 'google-keep'
)

check(
  'R2 Google Busca (.com + ccTLDs compradores de/fr/es/co.uk/com.br/ca/au + quicksearchbox) -> google',
  ['https://www.google.com/', 'https://www.google.de/', 'https://www.google.fr/', 'https://www.google.es/', 'https://www.google.co.uk/', 'https://www.google.com.br/', 'https://www.google.ca/', 'https://www.google.com.au/', 'android-app://com.google.android.googlequicksearchbox/']
    .every((ref) => A.acquisitionSource({ referrer: ref }) === 'google')
)

check(
  'R2 accounts.google.com continua bloqueado (direct) e domínios forjados nunca viram gemini nem google',
  A.acquisitionSource({ referrer: 'https://accounts.google.com/' }) === 'direct' &&
    A.acquisitionSource({ referrer: 'https://gemini.google.com.evil.com/' }) === 'gemini.google.com.evil.com' &&
    A.acquisitionSource({ referrer: 'https://evil-google.com/' }) === 'evil-google.com'
)

// R3. Sem referrer em página SEO continua ai_assistant_likely (nunca gemini) + hasTextFragmentDirective
check(
  'R3 pouso limpo em /free-ai-shorts/cartoon continua ai_assistant_likely e nunca gemini',
  A.inferAiAssistantLikely({ path: '/free-ai-shorts/cartoon', rawReferrer: '', search: '' }) === 'ai_assistant_likely' &&
    A.landingSessionSourceClass({}, '/free-ai-shorts/cartoon') === 'ai_assistant_likely'
)

check(
  'R3 hasTextFragmentDirective detecta #:~:text= só no fragmento (#) e ignora query/path',
  A.hasTextFragmentDirective('https://www.usekineo.com/free-ai-shorts/cartoon#:~:text=Kineo', '') === true &&
    A.hasTextFragmentDirective('https://www.usekineo.com/pricing#plans:~:text=Creator', '') === true &&
    A.hasTextFragmentDirective('https://www.usekineo.com/', '#:~:TEXT=Short') === true &&
    A.hasTextFragmentDirective('https://www.usekineo.com/#:~:other=1&text=Kineo', '') === true &&
    A.hasTextFragmentDirective('https://www.usekineo.com/?tag=:~:text=literal', '') === false &&
    A.hasTextFragmentDirective('https://www.usekineo.com/?tag=:~:text=literal#faq', '#faq') === false &&
    A.hasTextFragmentDirective('https://www.usekineo.com/path/:~:text=literal', '') === false &&
    A.hasTextFragmentDirective('https://www.usekineo.com/#:~:text=', '') === false &&
    A.hasTextFragmentDirective('https://www.usekineo.com/', ':~:text=sem-hash') === false &&
    A.hasTextFragmentDirective('https://www.usekineo.com/free-ai-shorts/cartoon#faq', '#faq') === false &&
    A.hasTextFragmentDirective(null, null) === false
)

// R4. SourceCapture.tsx envia has_text_fragment sem alterar source
function verifySourceCapture(src) {
  return (
    src.includes('hasTextFragmentDirective') &&
    src.includes('has_text_fragment: hasTextFragment') &&
    src.includes('const source = referrerHost ?? utmSource ?? inferredSource')
  )
}
check('R4 SourceCapture.tsx envia has_text_fragment preservando precedência de source', verifySourceCapture(scRaw))

// R5. 8 mutantes reais — cada quebra de regra precisa ser detectada e morta
const acqMutants = [
  [
    'M1 voltar .google.com antes de isGeminiHost (engole gemini.google.com como google)',
    "  if (isGeminiHost(host)) return 'gemini'\n  if (host === 'com.google.android.gm' || host === 'mail.google.com') return 'gmail'\n  if (host === 'keep.google.com') return 'google-keep'\n  if (\n    host === 'google.com' ||\n    host.endsWith('.google.com') ||\n    GOOGLE_SEARCH_HOST_RE.test(host) ||\n    host === 'com.google.android.googlequicksearchbox'\n  ) return 'google'",
    "  if (host === 'google.com' || host.endsWith('.google.com') || host === 'com.google.android.googlequicksearchbox') return 'google'\n  if (isGeminiHost(host)) return 'gemini'",
    (M) => M.acquisitionSource({ referrer: 'https://gemini.google.com/' }) !== 'gemini',
  ],
  [
    'M2 remover com.google.android.apps.bard de GEMINI_HOSTS',
    "  'com.google.android.apps.bard',\n",
    '',
    (M) => M.acquisitionSource({ referrer: 'android-app://com.google.android.apps.bard/' }) !== 'gemini',
  ],
  [
    'M3 remover vertexaisearch.cloud.google.com de GEMINI_HOSTS',
    "  'vertexaisearch.cloud.google.com',\n",
    '',
    (M) => M.acquisitionSource({ referrer: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/x' }) !== 'gemini',
  ],
  [
    'M4 remover mail.google.com de gmail',
    "if (host === 'com.google.android.gm' || host === 'mail.google.com') return 'gmail'",
    "if (host === 'com.google.android.gm') return 'gmail'",
    (M) => M.acquisitionSource({ referrer: 'https://mail.google.com/' }) !== 'gmail',
  ],
  [
    'M5 remover GOOGLE_SEARCH_HOST_RE (quebra google.de/google.fr)',
    '    GOOGLE_SEARCH_HOST_RE.test(host) ||\n',
    '',
    (M) => M.acquisitionSource({ referrer: 'https://www.google.de/' }) !== 'google',
  ],
  [
    'M6 remover normalização de gemini em sanitizeAcquisitionUtmSource',
    "  if (token === 'gemini' || isGeminiHost(token)) return 'gemini'\n",
    '',
    (M) => M.landingSessionSourceClass({ source: 'com.google.android.apps.bard' }, '/') !== 'gemini',
  ],
  [
    'M7 quebrar hasTextFragmentDirective retornando sempre false',
    "return directives.split('&').some((part) => part.startsWith('text=') && part.length > 5)",
    'return false',
    (M) => M.hasTextFragmentDirective('https://www.usekineo.com/#:~:text=Kineo', '') === false,
  ],
  [
    'M9 voltar a casar :~:text= fora do fragmento (/?tag=:~:text=literal vira true)',
    "  const hashIdx = value.indexOf('#')\n  if (hashIdx === -1) return false\n  const afterHash = value.slice(hashIdx + 1).toLowerCase()",
    '  const afterHash = value.toLowerCase()',
    (M) => M.hasTextFragmentDirective('https://www.usekineo.com/?tag=:~:text=literal', '') === true,
  ],
]

for (const [name, from, to, isBroken] of acqMutants) {
  const applied = acqRaw.includes(from)
  const mutated = applied ? loadAcq(acqRaw.replace(from, to)) : null
  const killed = applied && isBroken(mutated)
  check(`mutante "${name}" detectado e morto`, killed)
}

const scMutantApplied = scRaw.includes('has_text_fragment: hasTextFragment,')
const scMutantKilled = scMutantApplied && !verifySourceCapture(scRaw.replace('has_text_fragment: hasTextFragment,', ''))
check('mutante "M8 remover has_text_fragment de SourceCapture.tsx" detectado e morto', scMutantKilled)

console.log(`\nResumo: ${ok} PASS, ${fail} FAIL`)
if (fail > 0) process.exit(1)
