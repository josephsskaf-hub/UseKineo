#!/usr/bin/env node
/**
 * Guardião offline — KINEO-REPLY-TO-CAIXA-VIVA-1012
 *
 * Prova (sem rede, sem banco, sem envio de e-mail) que:
 *  1. Nenhum arquivo em app/ ou lib/ define reply_to / replyTo / REPLY_TO como
 *     'hello@usekineo.com' (caixa inexistente no Google Workspace, já documentada
 *     em send-regua-primeiro-filme/route.ts:36-38 e test-volta-1211.mjs:161).
 *  2. Todo envio via Resend em app/ ou lib/ que fixa `from` com `hello@usekineo.com`
 *     declara `reply_to` explícito (não deixa o cliente de e-mail responder para o
 *     remetente morto, como acontecia em checkoutReminder2611Server.ts).
 *  3. Os 25 arquivos corrigidos nesta entrega apontam reply_to para
 *     'support@usekineo.com', mantendo o header `from` intacto (DKIM/SPF) e
 *     preservando 'joseph@usekineo.com' no ramo não-film_long de send-failure-recovery.
 *  4. 8 mutantes reais são mortos pelo guardião.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')

const FIXED_25 = [
  'app/api/admin/send-abandon-recovery/route.ts',
  'app/api/admin/send-avatar-launch/route.ts',
  'app/api/admin/send-free-upsell/route.ts',
  'app/api/admin/send-hotlead-blast/route.ts',
  'app/api/admin/send-pack-offer/route.ts',
  'app/api/admin/send-stalled-rescue/route.ts',
  'app/api/cron/resume-parked-renders/route.ts',
  'app/api/cron/send-activation-nudge/route.ts',
  'app/api/cron/send-blackout-winback/route.ts',
  'app/api/cron/send-cap-hit/route.ts',
  'app/api/cron/send-credits-back/route.ts',
  'app/api/cron/send-episode2/route.ts',
  'app/api/cron/send-failure-recovery/route.ts',
  'app/api/cron/send-momentum-nudge/route.ts',
  'app/api/cron/send-post-nudge/route.ts',
  'app/api/cron/send-recovery/route.ts',
  'app/api/cron/send-trial-eve-notice/route.ts',
  'app/api/cron/send-video-ready/route.ts',
  'app/api/cron/send-video-rescue/route.ts',
  'app/api/cron/trial-lifecycle-emails/route.ts',
  'app/api/lead-capture/route.ts',
  'app/api/stripe/webhook/route.ts',
  'lib/growth/winbackFilm60s.ts',
  'lib/lifecycle/checkoutReminder2611Server.ts',
  'lib/lifecycle/regionFirstFilmEmail.ts',
]

const FROM_HELLO_PRESERVED = [
  'app/api/admin/send-hotlead-blast/route.ts',
  'app/api/cron/send-episode2/route.ts',
  'app/api/cron/send-video-ready/route.ts',
  'app/api/cron/trial-lifecycle-emails/route.ts',
  'app/api/stripe/webhook/route.ts',
  'lib/growth/winbackFilm60s.ts',
  'lib/lifecycle/checkoutReminder2611Server.ts',
  'lib/lifecycle/regionFirstFilmEmail.ts',
]

function walkTs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkTs(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

function loadRepoMap() {
  const files = [...walkTs(path.join(ROOT, 'app')), ...walkTs(path.join(ROOT, 'lib'))]
  const map = new Map()
  for (const full of files) {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/')
    map.set(rel, fs.readFileSync(full, 'utf8'))
  }
  return map
}

// Regras puras aplicadas sobre um mapa relPath -> código (permite rodar mutantes em memória).
function assertInvariants(filesMap) {
  const blindReplyRe = /(?:reply_to|replyTo|REPLY_TO)[^\n\r]*hello@usekineo\.com/i
  const resendSendRe = /fetch\(\s*(?:['"]https:\/\/api\.resend\.com\/emails['"]|RESEND_URL)/

  for (const [rel, src] of filesMap.entries()) {
    // 1. Zero reply_to / replyTo / REPLY_TO apontando para caixa cega hello@usekineo.com
    const blindMatch = src.match(blindReplyRe)
    assert.equal(
      blindMatch,
      null,
      `[${rel}] reply_to aponta para caixa cega hello@usekineo.com: ${blindMatch?.[0] ?? ''}`,
    )

    // 2. Todo envio Resend que usa remetente fixo hello@usekineo.com precisa declarar reply_to explícito
    const usesHardcodedHelloFrom = /hello@usekineo\.com/.test(src) && resendSendRe.test(src)
    if (usesHardcodedHelloFrom) {
      const lines = src.split(/\r?\n/)
      for (let i = 0; i < lines.length; i++) {
        if (resendSendRe.test(lines[i])) {
          const block = lines.slice(i, i + 25).join('\n')
          // Só verifica POST de envio (ignora GET de listagem)
          if (/method:\s*['"]POST['"]/.test(block)) {
            assert.match(
              block,
              /\breply_to\s*:/,
              `[${rel}:${i + 1}] envio Resend com from hello@usekineo.com sem reply_to explícito`,
            )
          }
        }
      }
    }
  }

  // 3. Os 25 arquivos corrigidos precisam apontar reply_to / REPLY_TO para support@usekineo.com
  const liveSupportReplyRe = /(?:reply_to|REPLY_TO)[^\n\r]*['"]support@usekineo\.com['"]/
  for (const rel of FIXED_25) {
    const src = filesMap.get(rel)
    assert.ok(src, `[${rel}] arquivo esperado ausente`)
    assert.match(
      src,
      liveSupportReplyRe,
      `[${rel}] deve direcionar reply_to/REPLY_TO para support@usekineo.com`,
    )
  }

  // 4. send-failure-recovery preserva joseph@usekineo.com para casos fora de film_long
  const failureSrc = filesMap.get('app/api/cron/send-failure-recovery/route.ts')
  assert.match(
    failureSrc,
    /reply_to:\s*a\.kind === 'film_long' \? 'support@usekineo\.com' : 'joseph@usekineo\.com'/,
    'send-failure-recovery deve manter joseph@usekineo.com no ramo não-film_long',
  )

  // 5. Header `from` (DKIM/SPF) permanece intacto com hello@usekineo.com nos arquivos-chave
  for (const rel of FROM_HELLO_PRESERVED) {
    const src = filesMap.get(rel)
    assert.match(
      src,
      /hello@usekineo\.com/,
      `[${rel}] header from com hello@usekineo.com (DKIM/SPF) deve permanecer intacto`,
    )
  }
}

const repo = loadRepoMap()
assert.ok(repo.size > 100, `esperado >100 arquivos TS em app/ e lib/, achei ${repo.size}`)
assertInvariants(repo)
console.log(`PASS base: ${repo.size} arquivos TS em app/ e lib/ · 25/25 arquivos corrigidos · 0 reply_to cegos`)

// ── Mutantes reais ───────────────────────────────────────────────────────────
function mutate(baseMap, rel, target, replacement) {
  const src = baseMap.get(rel)
  assert.ok(src, `mutante: arquivo não encontrado ${rel}`)
  const count = src.split(target).length - 1
  assert.equal(count, 1, `mutante: âncora deve aparecer 1x em ${rel}, achei ${count}`)
  const next = new Map(baseMap)
  next.set(rel, src.replace(target, replacement))
  return next
}

const mutants = [
  [
    'M1: send-video-ready volta para reply_to hello@',
    () => mutate(
      repo,
      'app/api/cron/send-video-ready/route.ts',
      "          reply_to: 'support@usekineo.com',",
      "          reply_to: 'hello@usekineo.com',",
    ),
  ],
  [
    'M2: send-episode2 volta para reply_to hello@',
    () => mutate(
      repo,
      'app/api/cron/send-episode2/route.ts',
      "from: FROM_EMAIL, to: [c.email], reply_to: 'support@usekineo.com',",
      "from: FROM_EMAIL, to: [c.email], reply_to: 'hello@usekineo.com',",
    ),
  ],
  [
    'M3: trial-lifecycle-emails volta para reply_to hello@',
    () => mutate(
      repo,
      'app/api/cron/trial-lifecycle-emails/route.ts',
      "          reply_to: 'support@usekineo.com',",
      "          reply_to: 'hello@usekineo.com',",
    ),
  ],
  [
    'M4: send-hotlead-blast volta para REPLY_TO hello@',
    () => mutate(
      repo,
      'app/api/admin/send-hotlead-blast/route.ts',
      "const REPLY_TO = 'support@usekineo.com'",
      "const REPLY_TO = 'hello@usekineo.com'",
    ),
  ],
  [
    'M5: stripe/webhook volta para reply_to hello@',
    () => mutate(
      repo,
      'app/api/stripe/webhook/route.ts',
      "                  reply_to: 'support@usekineo.com',",
      "                  reply_to: 'hello@usekineo.com',",
    ),
  ],
  [
    'M6: winbackFilm60s volta para WINBACK_FILM_60S_REPLY_TO hello@',
    () => mutate(
      repo,
      'lib/growth/winbackFilm60s.ts',
      "export const WINBACK_FILM_60S_REPLY_TO = 'support@usekineo.com' as const",
      "export const WINBACK_FILM_60S_REPLY_TO = 'hello@usekineo.com' as const",
    ),
  ],
  [
    'M7: checkoutReminder2611Server omite reply_to (volta a cair em hello@)',
    () => mutate(
      repo,
      'lib/lifecycle/checkoutReminder2611Server.ts',
      "          from: 'Kineo Team <hello@usekineo.com>', reply_to: 'support@usekineo.com', to: [letter.to], subject: letter.subject,",
      "          from: 'Kineo Team <hello@usekineo.com>', to: [letter.to], subject: letter.subject,",
    ),
  ],
  [
    'M8: send-failure-recovery perde joseph@usekineo.com no ramo não-film_long',
    () => mutate(
      repo,
      'app/api/cron/send-failure-recovery/route.ts',
      "reply_to: a.kind === 'film_long' ? 'support@usekineo.com' : 'joseph@usekineo.com',",
      "reply_to: 'support@usekineo.com',",
    ),
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    assertInvariants(build())
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
