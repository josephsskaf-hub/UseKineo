// sprint-assinaturas #10 — verificacoes do e-mail para assinante dormindo.
// Le os arquivos reais e prova os guard rails (nao mexe em credito/plano,
// dry-run por padrao, 1x por 30d, URL de 1 clique com os params que o
// /studio realmente le).
import { semMotoresSaem0511 } from './test-support/desfaz-motores-saem-0511.mjs' // KINEO-MOTORES-SAEM-0511 [fundador 05/11 "3 sim"] — guardião histórico: lê a fonte sem a saída dos motores da oferta
import { readFileSync } from 'node:fs'
const lib = semMotoresSaem0511(readFileSync(new URL('../lib/lifecycle/subscriberIdle.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), 'lib/lifecycle/subscriberIdle.ts')
const route = readFileSync(new URL('../app/api/admin/send-subscriber-idle/route.ts', import.meta.url), 'utf8')
const tela = readFileSync(new URL('../lib/create/publicEditor.ts', import.meta.url), 'utf8') // ASSINANTE-VOLTA-3012 — o link abre /create/film: quem lê os parâmetros é o filmEntry
let n = 0, bad = 0
const ok = (cond, msg) => { n++; if (!cond) { bad++; console.log('  FAIL', msg) } else console.log('  ok  ', msg) }

console.log('route: guard rails')
ok(route.includes("searchParams.get('confirm') === 'SEND'"), 'dry-run por padrao; so ?confirm=SEND envia')
ok(!/\.update\(\s*\{\s*video_credits/.test(route), 'NUNCA escreve video_credits')
ok(!/\.update\(\s*\{\s*plan/.test(route) && !route.includes('stripe.subscriptions'), 'NUNCA mexe em plano/assinatura')
ok(route.includes("ADMIN_EMAILS.has(adminEmail)"), 'so admin logado')
ok(route.includes(".eq('has_paid', true)"), 'coorte parte de has_paid')
ok(route.includes('PAID_PLANS.has(plan)') && route.includes('hasSub'), 'exige plano pago E id de assinatura')
ok(route.includes('isInternalEmail(email)') && route.includes('p.email_opted_out'), 'exclui internos e opt-out')
ok(route.includes(".eq('name', STAMP)") && route.includes('RESEND_DAYS'), 'stamp lido com janela de re-envio')
ok(route.includes('HOT_HOURS') && route.includes('quente.has'), 'pula quem esteve ativo nas ultimas horas')
ok(route.includes('t.daysIdle == null || t.daysIdle >= IDLE_DAYS'), 'so quem esta ha >= IDLE_DAYS sem video (ou nunca fez)')
ok(route.includes("import { readAll } from '@/lib/supabase/readAll'") && route.split('readAll(').length - 1 >= 2, 'paginacao anti-1000 (readAll compartilhado; KINEO-ASSINANTE-DIA3-2026-10-13 reancorado)')
ok(route.includes("name: STAMP") && route.includes('days_idle: a.daysIdle'), 'evento subscriber_idle_sent com days_idle/credits/plan')
ok(route.indexOf('if (!res.ok)') < route.indexOf('name: STAMP') && /if \(!res\.ok\) \{.*continue \}/.test(route), 'stamp so depois do Resend aceitar')
ok(route.includes('Math.min(limitParam, MAX_BATCH)'), 'teto de lote')
const exportsRoute = [...route.matchAll(/^export (?:const|async function|function) (\w+)/gm)].map((m) => m[1])
ok(exportsRoute.every((e) => ['GET', 'maxDuration', 'dynamic', 'fetchCache'].includes(e)), `route.ts so exporta handler/config (${exportsRoute.join(',')})`)

// KINEO-ASSINANTE-DIA3-2026-10-13 — o envio passa a rodar sozinho 1x/dia pelo cron, com a porta FECHADA sem a env
ok(route.includes('if (!cronSecret) return false') && route.includes('`Bearer ${cronSecret}`'), 'cron: CRON_SECRET obrigatório (sem env = porta fechada)')
ok(route.includes('(!user || !ADMIN_EMAILS.has(adminEmail)) && !porCron'), 'admin logado OU cron — ninguém mais')
{ const vj = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')); const c = (vj.crons || []).find((x) => String(x.path).startsWith('/api/admin/send-subscriber-idle')); ok(Boolean(c) && /confirm=SEND/.test(c.path) && /limit=20/.test(c.path) && String(c.schedule).trim().split(/ +/).length === 5 && String(c.schedule).endsWith("* * *"), 'vercel.json: send-subscriber-idle 1x/dia, lote 20') }
console.log('lib: constantes e copy')
ok(/export const IDLE_DAYS = 3\b/.test(lib), 'IDLE_DAYS = 3 (KINEO-ASSINANTE-DIA3-2026-10-13: era 10)')
ok(/export const RESEND_DAYS = 30/.test(lib), 'RESEND_DAYS = 30')
ok(/export const MAX_BATCH = 20/.test(lib), 'MAX_BATCH = 20')
ok(lib.includes("basic: 'Creator'") && lib.includes("pro: 'Studio'"), 'nomes de plano como o site mostra (basic=Creator, pro=Studio)')
ok(lib.includes("creditCostFor('cinematic_ai', true)") && lib.includes("creditCostFor('fast', true)"), 'filmes calculados pela tabela real de custo, nunca numero chumbado')
const libCopy = lib.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n').replace(/\$31,500/g, '')
ok(!/\$\d+(\.\d+)?\b/.test(libCopy), 'copy sem preco (preco publico e pista do Codex)')
ok(!/discount|coupon|% off/i.test(lib), 'sem desconto/cupom')
ok(!/priority queue|1080p|premium voice|12 characters|forever storage/i.test(lib), 'sem promessa da lista de copy-que-mente')
ok(!/What changed|Lyria|MiniMax|Kling|Omni|Nano Banana|\bminutes?\b/i.test(libCopy), 'sem lista de novidades e sem promessa de minutos (ASSINANTE-VOLTA-3012: motor, voz e prazo mudam, e a carta ficava velha)')
ok(lib.includes('hit reply'), 'convite a responder (SLA: responder em <=48h)')
ok(lib.includes('emailFooterHtml(t.id)') && lib.includes('emailFooterText(t.id)'), 'rodape com unsubscribe')
ok(lib.includes("you haven't made a video yet"), 'variante para quem nunca fez video (Emilio)')
ok(lib.includes('Part 2 of "'), '1a ideia = continuacao do proprio ultimo video')
ok(lib.includes('.slice(0, 3)'), 'sempre 3 ideias')

console.log('URL de 1 clique bate com o que a tela de filme le')
ok(lib.includes('/create/film?') && !libCopy.includes('/studio'), 'o link abre a tela de filme de hoje, nao o Studio antigo')
for (const p of ['engine', 'prompt', 'script_mode', 'duration']) {
  ok(tela.includes(`query.${p}`) && (lib.includes(`${p}:`) || (p === 'prompt' && lib.includes('prompt,'))), `/create/film le ?${p}=`)
}
ok(lib.includes('duration: String(duration)') && lib.includes('duracaoQueCabe(t.credits, t.regra)'), 'duration = a maior que o saldo paga (executado em test-assinante-volta-3012.mjs)')
ok(/query\.script_mode === 'verbatim'/.test(tela) && lib.includes("script_mode: 'ai'"), "script_mode=ai e aceito (ideia de 1 linha = 'Let AI structure')")
ok(readFileSync(new URL('../lib/create/duracoesDaCaixa.ts', import.meta.url), 'utf8').includes("MOTOR_PADRAO = 'seedance'") && lib.includes("engine: 'seedance'"), 'engine=seedance e o motor padrao da tela')
ok(lib.includes('utm_campaign: \'subscriber_idle\''), 'utm_campaign=subscriber_idle para medir cliques')

console.log(`\n${n - bad}/${n} verificacoes${bad ? ' — FALHOU' : ''}`)
process.exit(bad ? 1 : 0)
