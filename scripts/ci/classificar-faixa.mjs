#!/usr/bin/env node
// KINEO-CI-ENTREGA-0612 [MAIS-RAPIDO-0612 item 2 + TRES-FAIXAS-0612]
// Classificador único de faixa (1, 2 ou 3) a partir dos arquivos tocados (`git diff --name-status`).
// Usado por scripts/ci/entrega.sh (autor) e scripts/ci/conferir-entrega.sh (CEO) — uma régua só.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const FAIXA_3_RULES = [
  { reason: 'dinheiro/stripe/checkout/preco', re: /(?:stripe|checkout|billing|pricing|checkoutPricing|credit|credits|payment|paypal|dodo|refund|avulso|filmPass|regionPass|offer)/i },
  { reason: 'banco/migration', re: /(?:^supabase\/migrations\/|migration)/i },
  { reason: 'login/auth', re: /(?:^app\/\(auth\)\/|\/auth\/|^lib\/auth\/|middleware\.ts$)/i },
  { reason: 'gratis/trial', re: /(?:freeFilm|freeTier|freeRedo|trialPolicy|trialOmni|kling4Trial)/i },
  { reason: 'caminho-do-filme', re: /(?:generate-video|\/cinematic\/|\/hollywood\/|\/meta95\/|kling4|pastedScript|scriptParser|acaoAteOFim|compose\.ts$)/i },
  { reason: 'email-cliente', re: /(?:^app\/api\/(?:cron|admin)\/send-|\/lifecycle\/|emailSuppression|resend)/i },
  { reason: 'app-chatgpt/mcp', re: /(?:^app\/api\/(?:mcp|gpt)\/|^app\/go\/)/i },
]

export const FAIXA_2_RULES = [
  { reason: 'tela-cliente', re: /^(?:app\/(?!admin\/|api\/admin\/|api\/events\/)|components\/(?!admin\/)|lib\/ads\/)/i },
]

export const FAIXA_1_ONLY_RE = /^(?:docs\/|scripts\/|app\/admin\/|components\/admin\/|app\/api\/admin\/|lib\/admin\/|app\/api\/events\/|lib\/requestIdentity\.ts$)/i

/**
 * Classifica uma lista de entradas `{ status: 'A'|'M'|'D'|'R...', path: string }`.
 * Regra TRES-FAIXAS-0612: na dúvida entre duas faixas, vale a de número maior.
 */
export function classificarArquivos(entries) {
  let faixa = 1
  const motivos = []
  for (const entry of entries) {
    const status = String(entry.status || 'M').trim().toUpperCase()
    const file = String(entry.path || '').replace(/\\/g, '/').trim()
    if (!file) continue

    // Página pública nova (A + app/**/page.tsx fora de /admin) = Faixa 3 (foto do dono)
    if (status.startsWith('A') && /^app\/(?!admin\/).*\/page\.tsx$/i.test(file)) {
      faixa = Math.max(faixa, 3)
      motivos.push(`faixa 3 (pagina-nova): ${file}`)
      continue
    }

    // Scripts de teste e docs nunca elevam a faixa sozinhos
    if (/^(?:docs\/|scripts\/)/i.test(file)) continue

    // Leitores/telas somente do /admin (nunca app/api/admin/send-*, que enviam e-mail a cliente) = Faixa 1
    if (/^(?:lib\/admin\/|components\/admin\/|app\/(?:\(dashboard\)\/)?admin\/)/i.test(file)) continue

    const hit3 = FAIXA_3_RULES.find((r) => r.re.test(file))
    if (hit3) {
      faixa = Math.max(faixa, 3)
      motivos.push(`faixa 3 (${hit3.reason}): ${file}`)
      continue
    }

    if (FAIXA_1_ONLY_RE.test(file)) continue

    const hit2 = FAIXA_2_RULES.find((r) => r.re.test(file))
    if (hit2) {
      faixa = Math.max(faixa, 2)
      motivos.push(`faixa 2 (${hit2.reason}): ${file}`)
      continue
    }

    // Qualquer código desconhecido fora de docs/scripts/admin sobe no mínimo para Faixa 2 (conservador)
    faixa = Math.max(faixa, 2)
    motivos.push(`faixa 2 (conservador): ${file}`)
  }
  return { faixa, motivos }
}

export function parseNameStatus(output) {
  return String(output || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/\t+/)
      const status = parts[0] || 'M'
      const path = parts[parts.length - 1] || ''
      return { status, path }
    })
    .filter((e) => e.path)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(`file:///${process.argv[1].replace(/\\/g, '/').replace(/^\//, '')}`)) {
  const base = process.argv[2] || 'origin/main'
  const target = process.argv[3] || 'HEAD'
  const raw = execFileSync('git', ['diff', '--name-status', `${base}...${target}`], { encoding: 'utf8' })
  const entries = parseNameStatus(raw)
  const result = classificarArquivos(entries)
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ base, target, count: entries.length, ...result }))
  } else {
    console.log(`FAIXA=${result.faixa}`)
    for (const m of result.motivos) console.log(`MOTIVO=${m}`)
  }
}
