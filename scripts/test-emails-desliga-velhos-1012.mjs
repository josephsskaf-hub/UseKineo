#!/usr/bin/env node
/**
 * Guardião offline — KINEO-EMAILS-DESLIGA-VELHOS-1012 (Parte 1)
 *
 * Prova (sem rede, sem banco) que:
 *  1. `vercel.json` remove exatamente os 6 crons desligados pela CEO em 10/12:
 *     - `/api/cron/send-video-rescue`
 *     - `/api/admin/send-hotlead-blast?confirm=SEND&segment=auto&limit=25`
 *     - os 4 crons de `/api/admin/send-black-friday-2026?...` (`bf-day`, `bf-night`, `cyber-day`, `cyber-night`)
 *  2. Os demais 50 crons (51 com a rotina da Apple, 23/12; 52 com a devolução por qualidade, 27/12; 53 com a mensagem a novo assinante, 30/12; 55 com o cupom de janeiro pronto antes da virada e conferido no mês, 30/12; 56 com o ensaio diário da casa, 30/12 e 57 com a sonda do motor, 31/12) permanecem idênticos (mesmos paths, schedules e ordem).
 *  3. As 3 rotas de API permanecem no disco (desligamento reversível em 1 commit).
 *  4. 8 mutantes reais são mortos (recolocar cada um dos 6 crons individualmente,
 *     apagar um cron vivo ou alterar um schedule).
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')

const REMOVED_6 = [
  { path: '/api/cron/send-video-rescue', schedule: '0 14 * * *' },
  { path: '/api/admin/send-hotlead-blast?confirm=SEND&segment=auto&limit=25', schedule: '10 13 * * *' },
  { path: '/api/admin/send-black-friday-2026?confirm=SEND&limit=150&run=bf-day', schedule: '*/30 14-23 27 11 *' },
  { path: '/api/admin/send-black-friday-2026?confirm=SEND&limit=150&run=bf-night', schedule: '*/30 0-4 28 11 *' },
  { path: '/api/admin/send-black-friday-2026?confirm=SEND&limit=150&run=cyber-day', schedule: '*/30 14-23 30 11 *' },
  { path: '/api/admin/send-black-friday-2026?confirm=SEND&limit=150&run=cyber-night', schedule: '*/30 0-4 1 12 *' },
]

const EXPECTED_REMAINING_57 = [
  { path: '/api/cron/sonda-do-motor', schedule: '* * * * *' },
  { path: '/api/cron/cliente-fantasma?diaria=1', schedule: '10 8 * * *' }, // CLIENTE-FANTASMA-3012: ensaio diário da casa, não é e-mail
  { path: '/api/cron/quality-refunds', schedule: '37 * * * *' }, // DEVOLUCAO-2712: rotina nova, não é e-mail
  { path: '/api/admin/cupom-de-janeiro', schedule: '7,37 * 1,31 1,12 *' }, // JANEIRO-50-3012: só garante o cupom, não é e-mail
  { path: '/api/admin/cupom-de-janeiro?quando=janeiro', schedule: '7 * 2-30 1 *' },
  { path: '/api/cron/send-month2-annual-offer?confirm=SEND&limit=20', schedule: '29 13 * * *' },
  { path: '/api/cron/remix-reward?confirm=SEND', schedule: '43 * * * *' },
  { path: '/api/admin/send-card-entry-d1?confirm=SEND&limit=30', schedule: '30 12 * * *' },
  { path: '/api/cron/placar-versao-b', schedule: '5 12 * * *' },
  { path: '/api/cron/reset-cinematic-tokens', schedule: '0 0 1 * *' },
  { path: '/api/cron/refresh-viral-now', schedule: '15 5 * * *' },
  { path: '/api/cron/refund-sweep', schedule: '30 * * * *' },
  { path: '/api/cron/send-reminders', schedule: '0 10 * * *' },
  { path: '/api/cron/refresh-niche-trends', schedule: '0 12 * * *' },
  { path: '/api/cron/send-recovery', schedule: '20 * * * *' },
  { path: '/api/cron/send-credits-back', schedule: '25 15 * * *' },
  { path: '/api/cron/send-blackout-winback', schedule: '5,35 * * * *' },
  { path: '/api/cron/send-activation-nudge', schedule: '40 * * * *' },
  { path: '/api/cron/send-cap-hit', schedule: '15,45 * * * *' },
  { path: '/api/cron/send-video-ready', schedule: '10,40 * * * *' },
  { path: '/api/cron/autopilot-generate', schedule: '0 * * * *' },
  { path: '/api/cron/send-post-nudge', schedule: '50 * * * *' },
  { path: '/api/cron/trial-downgrade', schedule: '55 * * * *' },
  { path: '/api/cron/trial-lifecycle-emails', schedule: '25 * * * *' },
  { path: '/api/cron/send-episode2?confirm=SEND', schedule: '20 * * * *' },
  { path: '/api/cron/send-regua-primeiro-filme?confirm=SEND', schedule: '55 * * * *' },
  { path: '/api/wall/refresh', schedule: '45 6 * * *' },
  { path: '/api/cron/submit-indexnow?confirm=SEND', schedule: '35 * * * *' },
  { path: '/api/cron/send-stalled-rescue', schedule: '30 16 * * *' },
  { path: '/api/cron/send-stalled-rescue-fresh', schedule: '25 * * * *' },
  { path: '/api/cron/send-failure-recovery?confirm=SEND', schedule: '0 */2 * * *' },
  { path: '/api/cron/send-trial-eve-notice', schedule: '0 14 * * *' },
  { path: '/api/cron/finish-stranded-renders', schedule: '* * * * *' },
  { path: '/api/cron/finish-orphan-jobs', schedule: '*/10 * * * *' },
  { path: '/api/cron/resume-parked-renders?confirm=SEND', schedule: '3,8,18,28,33,38,43,48,53,58 * * * *' },
  { path: '/api/cron/quality-radar', schedule: '4,19,34,49 * * * *' },
  { path: '/api/cron/quality-radar?digest=1', schedule: '5 11 * * *' },
  { path: '/api/cron/regua-95', schedule: '7,17,27,37,47,57 * * * *' },
  { path: '/api/cron/nota-auto', schedule: '* * * * *' },
  { path: '/api/admin/demo-render', schedule: '*/5 * * * *' },
  { path: '/api/cron/send-oneoff-unlock', schedule: '0 15 * * *' },
  { path: '/api/admin/send-subscriber-idle?confirm=SEND&limit=20', schedule: '40 14 * * *' },
  { path: '/api/cron/send-subscriber-welcome?confirm=SEND', schedule: '11 * * * *' }, // ASSINANTE-VOLTA-3012: a mensagem do Joseph a cada novo assinante
  { path: '/api/admin/send-next-episode-wall?confirm=SEND&limit=30', schedule: '0 11,15,20 * * *' },
  { path: '/api/admin/send-checkout-recovery?confirm=SEND&limit=30', schedule: '30 11,17 * * *' },
  { path: '/api/admin/send-checkout-hot-nudge?confirm=SEND&limit=30', schedule: '6,21,36,51 * * * *' },
  { path: '/api/admin/send-season-letter?confirm=SEND&limit=30', schedule: '45 15,19 * * *' },
  { path: '/api/admin/send-card-declined?confirm=SEND&limit=30', schedule: '0 13 * * *' },
  { path: '/api/admin/send-renewal-declined?etapa=lembrete&confirm=SEND&limit=30', schedule: '13 14,22 * * *' },
  { path: '/api/cron/rescue-vendor-assets', schedule: '23 * * * *' },
  { path: '/api/cron/annual-credit-refill?confirm=SEND', schedule: '50 6 * * *' },
  { path: '/api/cron/apple-annual-refill?confirm=SEND', schedule: '20 7 * * *' }, // KINEO-COMPRA-APPLE-2312: rotina nova, não é e-mail
  { path: '/api/admin/reconcile-dunning?confirm=APPLY', schedule: '47 * * * *' },
  { path: '/api/cron/courtesy-expire?confirm=APPLY', schedule: '23 9 * * *' },
  { path: '/api/cron/ads-v2-advance', schedule: '2-57/5 * * * *' },
  { path: '/api/cron/rapido-ads-clipes', schedule: '* * * * *' },
  { path: '/api/cron/geo-citation-monitor?confirm=SEND', schedule: '0 12 * * 1' },
]

const KEPT_ROUTES = [
  'app/api/cron/send-video-rescue/route.ts',
  'app/api/admin/send-hotlead-blast/route.ts',
  'app/api/admin/send-black-friday-2026/route.ts',
]

function assertVercelCrons(config) {
  assert.ok(config && Array.isArray(config.crons), 'vercel.json deve conter array crons')
  const paths = config.crons.map((c) => c.path)
  for (const banned of REMOVED_6) {
    assert.ok(
      !paths.some((p) => p === banned.path || p.startsWith(banned.path.split('?')[0])),
      `cron desligado reapareceu em vercel.json: ${banned.path}`,
    )
  }
  assert.equal(config.crons.length, EXPECTED_REMAINING_57.length, `esperado ${EXPECTED_REMAINING_57.length} crons, achei ${config.crons.length}`)
  assert.deepEqual(config.crons, EXPECTED_REMAINING_57, 'demais crons divergem da lista exata esperada')
}

const raw = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')
const parsed = JSON.parse(raw)
assertVercelCrons(parsed)

for (const rel of KEPT_ROUTES) {
  assert.ok(fs.existsSync(path.join(ROOT, rel)), `rota deve permanecer intacta no disco: ${rel}`)
}
console.log(`PASS base: 6 crons desligados ausentes · ${EXPECTED_REMAINING_57.length}/${EXPECTED_REMAINING_57.length} crons restantes idênticos · 3/3 rotas preservadas`)

// Mutantes reais: recolocar qualquer um dos 6 crons, remover um vivo ou alterar schedule
const mutants = [
  ...REMOVED_6.map((entry, idx) => [
    `M${idx + 1}: recolocar ${entry.path}`,
    () => ({ ...parsed, crons: [entry, ...parsed.crons] }),
  ]),
  [
    'M7: remover cron vivo trial-lifecycle-emails',
    () => ({ ...parsed, crons: parsed.crons.filter((c) => c.path !== '/api/cron/trial-lifecycle-emails') }),
  ],
  [
    'M8: alterar schedule de send-recovery',
    () => ({
      ...parsed,
      crons: parsed.crons.map((c) => (c.path === '/api/cron/send-recovery' ? { ...c, schedule: '0 * * * *' } : c)),
    }),
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    assertVercelCrons(build())
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
