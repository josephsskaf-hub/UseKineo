#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — PONTE-LINKS (c) · 7 HREFS DE RODAPÉ DOS 3 E-MAILS (10/12/2026)
// Valida:
//   - send-video-ready (1): usa `lifecycleUrl('/studio', 'video_ready_next')`
//     (exatamente 1 padrão UTM no arquivo, dentro do helper; test-chatgpt-porta verde);
//   - send-failure-recovery (5): usa `composerUrl({ base: APP, path: '/', campaign: 'failure_recovery_footer' })`
//     (já importado e passado aos testes isolados de cada builder);
//   - send-trial-eve-notice (1): usa `lifecycleUrl('/', 'trial_eve_footer')`;
//   - 0 palavras alteradas no texto visível ou versão texto plano (prova byte-a-byte);
//   - 4 mutantes reais mortos.
// Rodar: node scripts/test-ponte-links-c-emails-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { semCreditoVitrine2612 } from './test-support/desfaz-credito-vitrine-2612.mjs' // KINEO-CREDITO-VITRINE-2612

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
const count = (s, needle) => (needle ? s.split(needle).length - 1 : 0)

function stripHelperAndFooterUtms(s) {
  return s
    .replace(
      /\n\nfunction lifecycleUrl\(path: string, campaign: string\): string \{\n  return `\$\{APP\}\$\{path\}\?utm_source=lifecycle&utm_medium=email&utm_campaign=\$\{campaign\}`\n\}/g,
      '',
    )
    .replaceAll(
      'href="${lifecycleUrl(\'/studio\', \'video_ready_next\')}"',
      'href="${APP_URL}/studio"',
    )
    .replaceAll(
      'href="${composerUrl({ base: APP, path: \'/\', campaign: \'failure_recovery_footer\' })}"',
      'href="https://www.usekineo.com"',
    )
    .replaceAll(
      'href="${lifecycleUrl(\'/\', \'trial_eve_footer\')}"',
      'href="https://www.usekineo.com"',
    )
}

function evalLifecycleUrl(src, baseVarName) {
  const m = src.match(/function lifecycleUrl\(path: string, campaign: string\): string \{[\s\S]*?\n\}/)
  if (!m) return null
  const js = m[0].replace('(path: string, campaign: string): string', '(path, campaign)')
  return new Function(baseVarName, `${js}; return lifecycleUrl`)('https://www.usekineo.com')
}

function loadComposerUrl() {
  const js = ts.transpileModule(read('lib/lifecycle/composerUrl.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const mod = { exports: {} }
  new Function('module', 'exports', js)(mod, mod.exports)
  return mod.exports.composerUrl
}

const composerUrl = loadComposerUrl()

function checkLetterC({ readySrc, failSrc, eveSrc, baseReady, baseFail, baseEve }) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }

  // 1) send-video-ready: usa lifecycleUrl existente (sem segundo padrão UTM digitado)
  assert(
    count(readySrc, 'utm_source=lifecycle&utm_medium=email&utm_campaign=') === 1,
    `send-video-ready deve ter exatamente 1 padrão UTM (dentro de lifecycleUrl), veio ${count(readySrc, 'utm_source=lifecycle&utm_medium=email&utm_campaign=')}`,
  )
  assert(
    !readySrc.includes('href="${APP_URL}/studio"'),
    'send-video-ready ainda tem href="${APP_URL}/studio" sem lifecycleUrl',
  )
  assert(
    readySrc.includes('href="${lifecycleUrl(\'/studio\', \'video_ready_next\')}" style="color:#2997ff;">usekineo.com/studio</a>'),
    'send-video-ready sem lifecycleUrl no link /studio',
  )
  const readyFn = evalLifecycleUrl(readySrc, 'APP_URL')
  assert(
    readyFn?.('/studio', 'video_ready_next') === 'https://www.usekineo.com/studio?utm_source=lifecycle&utm_medium=email&utm_campaign=video_ready_next',
    'lifecycleUrl de send-video-ready retornou URL inesperada',
  )

  // 2) send-failure-recovery: 5 rodapés passando por composerUrl (em escopo em todos os builders isolados)
  assert(
    !failSrc.includes('href="https://www.usekineo.com"'),
    'send-failure-recovery ainda tem href="https://www.usekineo.com" sem composerUrl',
  )
  assert(
    !failSrc.includes('lifecycleUrl('),
    'send-failure-recovery não deve chamar lifecycleUrl fora do escopo dos builders isolados',
  )
  const failMatches = failSrc.match(/href="\$\{composerUrl\(\{ base: APP, path: '\/', campaign: 'failure_recovery_footer' \}\)\}" style="color:#2997ff">usekineo\.com<\/a>/g) ?? []
  assert(failMatches.length === 5, `send-failure-recovery esperava 5 rodapés com composerUrl, veio ${failMatches.length}`)
  assert(
    composerUrl({ base: 'https://www.usekineo.com', path: '/', campaign: 'failure_recovery_footer' }) ===
      'https://www.usekineo.com/?utm_source=lifecycle&utm_medium=email&utm_campaign=failure_recovery_footer',
    'composerUrl retornou URL inesperada para rodapé',
  )

  // 3) send-trial-eve-notice: 1 rodapé passando por lifecycleUrl
  assert(
    count(eveSrc, 'utm_source=lifecycle&utm_medium=email&utm_campaign=') === 1,
    `send-trial-eve-notice deve ter exatamente 1 padrão UTM (dentro de lifecycleUrl), veio ${count(eveSrc, 'utm_source=lifecycle&utm_medium=email&utm_campaign=')}`,
  )
  assert(
    !eveSrc.includes('href="https://www.usekineo.com"'),
    'send-trial-eve-notice ainda tem href="https://www.usekineo.com" sem lifecycleUrl',
  )
  assert(
    eveSrc.includes('href="${lifecycleUrl(\'/\', \'trial_eve_footer\')}" style="color:#2997ff">usekineo.com</a>'),
    'send-trial-eve-notice sem lifecycleUrl no rodapé',
  )
  const eveFn = evalLifecycleUrl(eveSrc, 'APP')
  assert(
    eveFn?.('/', 'trial_eve_footer') === 'https://www.usekineo.com/?utm_source=lifecycle&utm_medium=email&utm_campaign=trial_eve_footer',
    'lifecycleUrl de send-trial-eve-notice retornou URL inesperada',
  )

  if (baseReady) assert(stripHelperAndFooterUtms(semCreditoVitrine2612(readySrc, 'app/api/cron/send-video-ready/route.ts')) === stripHelperAndFooterUtms(semCreditoVitrine2612(baseReady, 'app/api/cron/send-video-ready/route.ts')), 'send-video-ready alterou algo além do href lifecycleUrl')
  // CARTA-NAO-MENTE-2912: as cinco linhas que escolhem quem recebe a carta de defeito; o texto e os links seguem iguais
  const daCarta2912 = failSrc.split('\n').filter((l) => /CARTA-NAO-MENTE-2912|defeitoNosso2912|semDefeito/.test(l))
  assert(daCarta2912.length === 5, `esperava 5 linhas da CARTA-NAO-MENTE-2912, veio ${daCarta2912.length}`)
  if (baseFail) assert(stripHelperAndFooterUtms(semCreditoVitrine2612(failSrc.split('\n').filter((l) => !daCarta2912.includes(l)).join('\n'), 'app/api/cron/send-failure-recovery/route.ts')) === stripHelperAndFooterUtms(semCreditoVitrine2612(baseFail, 'app/api/cron/send-failure-recovery/route.ts')), 'send-failure-recovery alterou algo além dos 5 hrefs composerUrl')
  if (baseEve) assert(stripHelperAndFooterUtms(eveSrc) === stripHelperAndFooterUtms(baseEve), 'send-trial-eve-notice alterou algo além do helper e do href')

  return errs
}

const readySrc = read('app/api/cron/send-video-ready/route.ts')
const failSrc = read('app/api/cron/send-failure-recovery/route.ts')
const eveSrc = read('app/api/cron/send-trial-eve-notice/route.ts')

const gitRead = (rel) => {
  try {
    return execFileSync('git', ['show', `origin/main:${rel}`], { cwd: ROOT, encoding: 'utf8' }).replace(/\r\n/g, '\n')
  } catch {
    return null
  }
}

const baseReady = gitRead('app/api/cron/send-video-ready/route.ts')
const baseFail = gitRead('app/api/cron/send-failure-recovery/route.ts')
const baseEve = gitRead('app/api/cron/send-trial-eve-notice/route.ts')

const errC = checkLetterC({ readySrc, failSrc, eveSrc, baseReady, baseFail, baseEve })
if (errC.length) { console.error('✗ LETRA (c) FALHOU:', errC); process.exit(1) }
console.log('✓ Letra (c) passou (7 rodapés com UTM via lifecycleUrl/composerUrl em 3 e-mails, 0 palavras alteradas)')

const MUTANTS = [
  {
    name: 'M1(c): send-video-ready perde lifecycleUrl no rodapé /studio',
    fn: () => checkLetterC({ readySrc: readySrc.replace("lifecycleUrl('/studio', 'video_ready_next')", '${APP_URL}/studio'), failSrc, eveSrc, baseReady, baseFail, baseEve }),
  },
  {
    name: 'M2(c): send-video-ready digita UTM à mão fora de lifecycleUrl (viola test-chatgpt-porta)',
    fn: () => checkLetterC({
      readySrc: readySrc.replace(
        "href=\"${lifecycleUrl('/studio', 'video_ready_next')}\"",
        'href="${APP_URL}/studio?utm_source=lifecycle&utm_medium=email&utm_campaign=video_ready_next"',
      ),
      failSrc,
      eveSrc,
      baseReady,
      baseFail,
      baseEve,
    }),
  },
  {
    name: 'M3(c): send-failure-recovery deixa 1 rodapé sem composerUrl',
    fn: () => checkLetterC({
      readySrc,
      failSrc: failSrc.replace("${composerUrl({ base: APP, path: '/', campaign: 'failure_recovery_footer' })}", 'https://www.usekineo.com'),
      eveSrc,
      baseReady,
      baseFail,
      baseEve,
    }),
  },
  {
    name: 'M4(c): send-trial-eve-notice altera texto visível do e-mail',
    fn: () => checkLetterC({ readySrc, failSrc, eveSrc: eveSrc.replace('No hard feelings either way.', 'No worries either way.'), baseReady, baseFail, baseEve }),
  },
]
for (const m of MUTANTS) {
  const errs = m.fn()
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  console.log(`✓ Mutante morto: ${m.name}`)
}

console.log(`\nPASS · PONTE-LINKS (c) (${MUTANTS.length}/${MUTANTS.length} mutantes mortos)`)
