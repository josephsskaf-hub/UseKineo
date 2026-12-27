// KINEO-LEMBRETE-CHECKOUT-2611 — desfaz, em memória, as travas do lembrete único de checkout nas seis rotas antigas
// (imports, chave OFF, leitura do marco e o freshFetch do cliente admin), para os guardiões ANTIGOS que leem essas rotas
// byte a byte ou as executam com uma lista fechada de dublês. Eles continuam provando a carta da época; as travas novas
// são provadas por scripts/test-checkout-reminder-24h-2611.mjs (grupos "ON: as 5 rotas legadas pausam sempre…" e
// "se a chave voltar a OFF, o marco mantém os legados em pausa…"), que executam o trecho real de cada rota.
// Gerado do diff b3be388f7..codex/lembrete-checkout-3011 (contexto de 2 linhas); não editar à mão sem regerar.
// Cada bloco tem de aparecer exatamente uma vez; o resultado é conferido contra o sha256 da base.
import { createHash } from 'node:crypto'
import { semCreditoVitrine2612 } from './desfaz-credito-vitrine-2612.mjs' // KINEO-CREDITO-VITRINE-2612 — a camada mais nova sai primeiro

export const MARCA_LEMBRETE_CHECKOUT_2611 = 'checkoutReminderAuthority'
/** sha256 (LF) de cada rota antes das travas. */
export const BASE_SHA256_LEMBRETE_CHECKOUT_2611 = {
  "app/api/cron/send-recovery/route.ts": "8b2080b172f44baea19909264df5576abe0d30ac410725e4988ee8f848d85572",
  "app/api/admin/send-abandon-recovery/route.ts": "b290839c4d5f54358a628c57de5267eabfc3aee003bf0403bf2b34073f30a0d5",
  "app/api/admin/send-card-declined/route.ts": "f5a7d810f1927124175a24f9e8c2012ff0a34d62f245fbcb3d5f8e63f9fc7aa7",
  "app/api/admin/send-checkout-hot-nudge/route.ts": "cb8a0ac50fb687804ab8b233ace8b6df23d6c03e7f8becfc1916d0277994e12c",
  "app/api/admin/send-checkout-recovery/route.ts": "24bba13c1d342ee85ce67127d59447d5c7db5050f0d57a20a40bce14cba5d43d",
  "app/api/admin/send-checkout-rescue/route.ts": "61cc867e851a44d2bf1f71922bc7f5c932b0c325f4b6676b2ecd713062f34476"
}

// [como estava na base, como ficou], por arquivo
const BLOCOS = {
  "app/api/cron/send-recovery/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\nimport { NextRequest, NextResponse } from 'next/server'\n",
      "import { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\nimport { NextRequest, NextResponse } from 'next/server'\n"
    ],
    [
      "  })\n\n  // Sessions expired in the last RECOVERY_WINDOW_HOURS, never recovered.\n  const since = new Date(Date.now() - RECOVERY_WINDOW_HOURS * 60 * 60 * 1000).toISOString()\n",
      "  })\n\n  if (CHECKOUT_REMINDER_24H_ENABLED) {\n    const { runCheckoutReminderBatch } = await import('@/lib/lifecycle/checkoutReminder2611Server')\n    return NextResponse.json(await runCheckoutReminderBatch(admin, RESEND_API_KEY))\n  }\n\n  if (await checkoutReminderAuthority(admin) !== 'legacy') {\n    return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n  }\n\n  // Sessions expired in the last RECOVERY_WINDOW_HOURS, never recovered.\n  const since = new Date(Date.now() - RECOVERY_WINDOW_HOURS * 60 * 60 * 1000).toISOString()\n"
    ],
    [
      "\n    try {\n      const res = await fetch('https://api.resend.com/emails', {\n        method: 'POST',\n",
      "\n    try {\n      if (await checkoutReminderAuthority(admin) !== 'legacy') {\n        return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n      }\n      const res = await fetch('https://api.resend.com/emails', {\n        method: 'POST',\n"
    ]
  ],
  "app/api/admin/send-abandon-recovery/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\n// Cart-abandonment recovery blast (admin-only) — idempotent + batched.\n",
      "import { freshFetch } from '@/lib/lifecycle/freshFetch'\nimport { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\n// Cart-abandonment recovery blast (admin-only) — idempotent + batched.\n"
    ],
    [
      "    process.env.NEXT_PUBLIC_SUPABASE_URL as string,\n    process.env.SUPABASE_SERVICE_ROLE_KEY as string,\n    { auth: { persistSession: false, autoRefreshToken: false } },\n  )\n}\n",
      "    process.env.NEXT_PUBLIC_SUPABASE_URL as string,\n    process.env.SUPABASE_SERVICE_ROLE_KEY as string,\n    { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } },\n  )\n}\n"
    ],
    [
      "      }\n    }\n    if (!process.env.RESEND_API_KEY) {\n      return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 })\n",
      "      }\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n    if (!process.env.RESEND_API_KEY) {\n      return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 })\n"
    ],
    [
      "\n    const admin = adminClient()\n\n    // 1) user_ids that fired a checkout-click event (the universe of abandoners).\n",
      "\n    const admin = adminClient()\n\n    if (await checkoutReminderAuthority(admin) !== 'legacy') {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n    }\n\n    // 1) user_ids that fired a checkout-click event (the universe of abandoners).\n"
    ],
    [
      "    for (const r of batch) {\n      try {\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n",
      "    for (const r of batch) {\n      try {\n        if (await checkoutReminderAuthority(admin) !== 'legacy') {\n          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n        }\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n"
    ]
  ],
  "app/api/admin/send-card-declined/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\nimport { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411\n",
      "import { freshFetch } from '@/lib/lifecycle/freshFetch'\nimport { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\nimport { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411\n"
    ],
    [
      "      }\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    const url = process.env.NEXT_PUBLIC_SUPABASE_URL\n    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })\n\n    // ── 1. a recusa MAIS RECENTE de cada pessoa, 14 dias ────────────────────\n",
      "      }\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    const url = process.env.NEXT_PUBLIC_SUPABASE_URL\n    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } })\n\n    if (await checkoutReminderAuthority(admin) !== 'legacy') {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n    }\n\n    // ── 1. a recusa MAIS RECENTE de cada pessoa, 14 dias ────────────────────\n"
    ],
    [
      "    for (const c of doLote) {\n      try {\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n",
      "    for (const c of doLote) {\n      try {\n        if (await checkoutReminderAuthority(admin) !== 'legacy') {\n          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n        }\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n"
    ]
  ],
  "app/api/admin/send-checkout-hot-nudge/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\n// ═══ KINEO-SILENCIO-QUENTE-2026-09-07 — rotina FECHAR A VENDA, rotação #4 ═══\n",
      "import { freshFetch } from '@/lib/lifecycle/freshFetch'\nimport { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\n// ═══ KINEO-SILENCIO-QUENTE-2026-09-07 — rotina FECHAR A VENDA, rotação #4 ═══\n"
    ],
    [
      "      }\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: 'STRIPE_SECRET_KEY missing' }, { status: 503 })\n",
      "      }\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: 'STRIPE_SECRET_KEY missing' }, { status: 503 })\n"
    ],
    [
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })\n\n    const agora = Date.now()\n",
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } })\n\n    if (await checkoutReminderAuthority(admin) !== 'legacy') {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n    }\n\n    const agora = Date.now()\n"
    ],
    [
      "      }\n      try {\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n",
      "      }\n      try {\n        if (await checkoutReminderAuthority(admin) !== 'legacy') {\n          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n        }\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n"
    ]
  ],
  "app/api/admin/send-checkout-recovery/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\n// ═══ KINEO-PORTA-DE-VOLTA-2026-09-06 — sprint-assinaturas #13 ══════════════\n",
      "import { freshFetch } from '@/lib/lifecycle/freshFetch'\nimport { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\n// ═══ KINEO-PORTA-DE-VOLTA-2026-09-06 — sprint-assinaturas #13 ══════════════\n"
    ],
    [
      "      }\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: 'STRIPE_SECRET_KEY missing' }, { status: 503 })\n",
      "      }\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: 'STRIPE_SECRET_KEY missing' }, { status: 503 })\n"
    ],
    [
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })\n\n    // ── 1. a sessão expirada MAIS RECENTE de cada pessoa, 14 dias ───────────\n",
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } })\n\n    if (await checkoutReminderAuthority(admin) !== 'legacy') {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n    }\n\n    // ── 1. a sessão expirada MAIS RECENTE de cada pessoa, 14 dias ───────────\n"
    ],
    [
      "      try {\n        const carta = cartaComOferta(c) // KINEO-RESGATE-CUPOM-RICO-0111 — texto, html e a oferta que REALMENTE entrou\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n",
      "      try {\n        const carta = cartaComOferta(c) // KINEO-RESGATE-CUPOM-RICO-0111 — texto, html e a oferta que REALMENTE entrou\n        if (await checkoutReminderAuthority(admin) !== 'legacy') {\n          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n        }\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n"
    ]
  ],
  "app/api/admin/send-checkout-rescue/route.ts": [
    [
      "import { readAll } from '@/lib/supabase/readAll'\n// KINEO-CHECKOUT-RESCUE-2026-08-19 — a lista mais quente que a empresa tem.\n",
      "import { freshFetch } from '@/lib/lifecycle/freshFetch'\nimport { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'\nimport { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'\nimport { readAll } from '@/lib/supabase/readAll'\n// KINEO-CHECKOUT-RESCUE-2026-08-19 — a lista mais quente que a empresa tem.\n"
    ],
    [
      "      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n\n",
      "      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })\n    }\n    if (CHECKOUT_REMINDER_24H_ENABLED) {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_24h_owns_checkout' })\n    }\n    if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })\n\n"
    ],
    [
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })\n\n    // ── Coorte: quem TENTOU o checkout 2+ vezes nos últimos 7 dias ───────────\n",
      "    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY\n    if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })\n    const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: freshFetch } })\n\n    if (await checkoutReminderAuthority(admin) !== 'legacy') {\n      return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n    }\n\n    // ── Coorte: quem TENTOU o checkout 2+ vezes nos últimos 7 dias ───────────\n"
    ],
    [
      "    for (const r of batch) {\n      try {\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n",
      "    for (const r of batch) {\n      try {\n        if (await checkoutReminderAuthority(admin) !== 'legacy') {\n          return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })\n        }\n        const res = await fetch('https://api.resend.com/emails', {\n          method: 'POST',\n"
    ]
  ]
}

/** Desfaz as travas do lembrete. Arquivo sem a marca volta igual (a trava ainda não está nesta árvore). */
export function desfazLembreteCheckout2611(rel, src) {
  src = semCreditoVitrine2612(src, rel)
  const blocos = BLOCOS[rel]
  if (!blocos || typeof src !== 'string' || !src.includes(MARCA_LEMBRETE_CHECKOUT_2611)) return src
  let s = src.split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))
  for (const [antes, depois] of blocos) {
    const n = s.split(depois).length - 1
    if (n !== 1) throw new Error(`desfaz lembrete 2611: bloco achado ${n}× em ${rel} — ${depois.slice(0, 60)}`)
    s = s.split(depois).join(antes)
  }
  if (createHash('sha256').update(s).digest('hex') !== BASE_SHA256_LEMBRETE_CHECKOUT_2611[rel]) {
    throw new Error('desfaz lembrete 2611: ' + rel + ' não voltou à base')
  }
  return s
}
