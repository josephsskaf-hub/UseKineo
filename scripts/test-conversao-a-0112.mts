// KINEO-CONVERSAO-A-0112 [dono 01/12 ~19:28 "A: conversão primeiro"] — guardião dos dois consertos sem gasto:
//   A. a pergunta "What was missing?" chega a quem volta do checkout sem pagar:
//      A1. a rota de retomada, chamada como a pergunta (surface=exit_question), não se cala pelo "x" do banner nem pelo filme
//          grátis pendente — e o banner (sem surface) continua calado pelos dois, como antes;
//      A2. o clique de compra grava a marca local (plano + ciclo) antes de ir à Stripe; o link de compra é lido certo;
//   B. o lembrete D+1 (app/api/cron/send-reminders) diz "haven't made your first film yet": quem já tem vídeo não falho não
//      recebe, e sem a leitura de `videos` nenhuma carta sai (falha fechada). A rota é EXECUTADA com banco e Resend falsos.
// Sem rede, sem banco, sem e-mail. Mutantes no fim: cada regra tem um que a quebra.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import * as S from '../lib/checkoutResumeSurface.ts'
import * as L from '../lib/growth/checkoutSaida3011.ts'

const requireCjs = createRequire(import.meta.url)
const { loader } = requireCjs('../docs/recreate-0911/test-recreate.cjs')
const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
const ROTA = 'app/api/cron/send-reminders/route.ts'
const RESUME = 'app/api/stripe/checkout/resume/route.ts'
const LAUNCH = 'lib/checkoutTelemetry.ts'
const SURF = 'lib/checkoutResumeSurface.ts'

let verdes = 0
let erros: string[] = []
const ok = (c: unknown, m: string) => { if (c) verdes++; else erros.push(m) }

type Linha = Record<string, unknown>
function bancoFalso(tabelas: Record<string, Linha[]>, falhaEm: string | null) {
  const atualizados: string[] = []
  const consultas: string[] = []
  const from = (tabela: string) => {
    const filtros: ((r: Linha) => boolean)[] = []
    let atualizacao: Linha | null = null
    const b: Record<string, unknown> = {}
    const enc = (f: (r: Linha) => boolean) => { filtros.push(f); return b }
    Object.assign(b, {
      select: () => b,
      gte: (c: string, v: string) => enc((r) => String(r[c]) >= v),
      lte: (c: string, v: string) => enc((r) => String(r[c]) <= v),
      is: (c: string, v: unknown) => enc((r) => (r[c] ?? null) === v),
      in: (c: string, vs: unknown[]) => enc((r) => vs.includes(r[c] ?? null)),
      eq: (c: string, v: unknown) => { if (atualizacao) { const id = v as string; atualizados.push(id); return Promise.resolve({ error: null }) } return enc((r) => r[c] === v) },
      neq: (c: string, v: unknown) => enc((r) => r[c] !== v),
      order: () => b,
      range: () => b,
      update: (u: Linha) => { atualizacao = u; return b },
      then: (res: (x: unknown) => unknown, rej: (e: unknown) => unknown) => {
        consultas.push(tabela)
        if (falhaEm === tabela) return Promise.resolve({ data: null, error: { message: 'falha de teste' } }).then(res, rej)
        return Promise.resolve({ data: (tabelas[tabela] ?? []).filter((r) => filtros.every((f) => f(r))), error: null }).then(res, rej)
      },
    })
    return b
  }
  return { cliente: { from }, atualizados, consultas }
}

async function rodaLembrete(fontes: Record<string, string>, opc: { falhaEm?: string | null } = {}) {
  const agora = Date.now()
  const h = (n: number) => new Date(agora - n * 3600_000).toISOString()
  const perfis: Linha[] = [
    { id: 'u-sem-filme', email: 'a@exemplo.test', name: 'Ana', plan: 'free', reminder_sent_at: null, created_at: h(24), email_opted_out: false },
    { id: 'u-filme-pronto', email: 'b@exemplo.test', name: 'Bia', plan: 'free', reminder_sent_at: null, created_at: h(24), email_opted_out: false },
    { id: 'u-filme-rodando', email: 'c@exemplo.test', name: 'Caio', plan: 'free', reminder_sent_at: null, created_at: h(24), email_opted_out: false },
    { id: 'u-so-falhou', email: 'd@exemplo.test', name: 'Duda', plan: 'free', reminder_sent_at: null, created_at: h(24), email_opted_out: false },
  ]
  const videos: Linha[] = [
    { id: 'v1', user_id: 'u-filme-pronto', status: 'completed' },
    { id: 'v2', user_id: 'u-filme-rodando', status: 'processing' },
    { id: 'v3', user_id: 'u-so-falhou', status: 'failed' },
  ]
  const banco = bancoFalso({ profiles: perfis, videos }, opc.falhaEm ?? null)
  const enviados: string[] = []
  const g = globalThis as Record<string, unknown>
  const fetchReal = g.fetch
  g.fetch = async (url: string, init?: { body?: string }) => {
    if (String(url).includes('api.resend.com')) { const corpo = JSON.parse(String(init?.body ?? '{}')); enviados.push(corpo.to?.[0]); return { ok: true, text: async () => '' } }
    return { ok: true, status: 200, json: async () => ({}) } // os dois saltos internos (abandon-recovery, free-upsell)
  }
  Object.assign(process.env, { CRON_SECRET: 'segredo-de-teste', KINEO_LIFECYCLE_EMAILS_ENABLED: 'true', RESEND_API_KEY: 're_teste', NEXT_PUBLIC_SUPABASE_URL: 'https://falso.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'chave-falsa' })
  const logErro = console.error; const logInfo = console.log
  console.error = () => {}; console.log = () => {}
  try {
    const stubs = {
      'next/server': { NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ body, status: init?.status ?? 200 }) } },
      '@supabase/supabase-js': { createClient: () => banco.cliente },
      '@/lib/lifecycle/freshFetch': { freshFetch: () => {} },
      '@/lib/emailSuppression': { emailFooterHtml: () => '', emailFooterText: () => '', unsubscribeHeaders: () => ({}) },
      '@/lib/lifecycle/suppression': { loadLifecycleSuppression: async () => ({ isSuppressed: () => false, suppressedCount: 0 }) },
      '@/lib/supabase/readAll': { readAll: async (build: () => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>) => { const r = await build(); if (r.error || !Array.isArray(r.data)) throw new Error('readAll: ' + (r.error?.message ?? 'sem dados')); return { data: r.data, error: null } } },
    }
    const mod = loader(stubs, fontes)('app/api/cron/send-reminders/route')
    const req = { headers: { get: (k: string) => (k === 'authorization' ? 'Bearer segredo-de-teste' : null) } }
    const res = await mod.GET(req)
    return { res, enviados, atualizados: banco.atualizados, consultas: banco.consultas }
  } finally {
    console.error = logErro; console.log = logInfo
    g.fetch = fetchReal
  }
}

async function regras(fontes: Record<string, string> = {}): Promise<string[]> {
  const antes = erros.length
  const fonte = (f: string) => fontes[f] ?? ler(f)
  const Surf = fontes[SURF] ? loader({}, fontes)('lib/checkoutResumeSurface') as typeof S : S
  const Lib = fontes['lib/growth/checkoutSaida3011.ts'] ? loader({}, fontes)('lib/growth/checkoutSaida3011') as typeof L : L

  // A1 — política da rota de retomada
  ok(Surf.parseCheckoutResumeSurface('exit_question') === 'exit_question' && Surf.parseCheckoutResumeSurface('pricing') === 'pricing' && Surf.parseCheckoutResumeSurface('x') === null && Surf.parseCheckoutResumeSurface(null) === null, 'A1: a rota reconhece surface=exit_question (e só os valores conhecidos)')
  ok(Surf.shouldBlockDismissedCheckoutResume({ go: false, dismissed: true, surface: 'exit_question' }) === false, 'A1: o "x" do banner NÃO cala a pergunta')
  ok(Surf.shouldBlockDismissedCheckoutResume({ go: false, dismissed: true, surface: null }) === true, 'A1: o "x" do banner continua calando o banner')
  ok(Surf.shouldBlockDismissedCheckoutResume({ go: false, dismissed: true, surface: 'pricing' }) === false, 'A1: o /pricing segue como antes')
  ok(Surf.shouldDeferPassiveCheckoutResumeForTrial({ go: false, firstDeliveryEligible: true, surface: 'exit_question' }) === false, 'A1: o filme grátis pendente NÃO cala a pergunta')
  ok(Surf.shouldDeferPassiveCheckoutResumeForTrial({ go: false, firstDeliveryEligible: true }) === true && Surf.shouldDeferPassiveCheckoutResumeForTrial({ go: false, firstDeliveryEligible: true, surface: null }) === true, 'A1: o filme grátis pendente continua adiando o banner')
  ok(Surf.shouldResolveDismissalAgainstDelivery({ go: false, surface: null, dismissalMode: 'until_delivery' }) === true && Surf.shouldResolveDismissalAgainstDelivery({ go: false, surface: 'exit_question', dismissalMode: 'until_delivery' }) === false, 'A1: só o banner consulta a entrega para soltar a dispensa (a pergunta não precisa)')
  ok(/firstDeliveryEligible: firstDelivery\.eligible,\n\s*surface,/.test(fonte(RESUME)), 'A1: a rota passa a superfície ao adiamento do filme grátis')
  ok(Lib.SUPERFICIE_DA_PERGUNTA === 'exit_question', 'A1: a pergunta usa o mesmo nome de superfície que a rota aceita')

  // A2 — marca local do clique de compra
  ok(JSON.stringify(Lib.planoDoLinkDeCheckout('/api/stripe/checkout?tier=starter&billing=monthly&intro=1')) === '{"tier":"starter","billing":"monthly"}', 'A2: lê plano e ciclo do link de compra')
  ok(JSON.stringify(Lib.planoDoLinkDeCheckout('https://www.usekineo.com/api/stripe/checkout?tier=basic&billing=annual&kc=1')) === '{"tier":"basic","billing":"annual"}', 'A2: lê o link absoluto com a marca de clique')
  ok(Lib.planoDoLinkDeCheckout('/pricing?tier=starter') === null && Lib.planoDoLinkDeCheckout('/api/stripe/checkout?pack=starter') === null && Lib.planoDoLinkDeCheckout('/api/stripe/checkout/resume?go=1') === null, 'A2: link que não é compra de plano não marca')
  const agora = Date.now()
  const lida = Lib.leCheckoutAberto(Lib.valorDoCheckoutAberto({ tier: 'pro', billing: 'monthly' }, agora - 3600_000), agora)
  ok(lida?.tier === 'pro' && lida?.billing === 'monthly' && lida?.at === agora - 3600_000, 'A2: marca de 1 h vale (com a hora do clique)')
  ok(Lib.leCheckoutAberto(Lib.valorDoCheckoutAberto({ tier: 'pro', billing: 'monthly' }, agora - 25 * 3600_000), agora) === null && Lib.leCheckoutAberto('{"tier":"x","at":1}', agora) === null && Lib.leCheckoutAberto('lixo', agora) === null, 'A2: marca velha, de plano estranho ou quebrada não vale')
  const lancador = fonte(LAUNCH)
  const iMarca = lancador.indexOf('marcaCheckoutAberto(url)'); const iVai = lancador.indexOf('window.location.href = url')
  const post = lancador.indexOf('if (submitCheckout1012(url))')
  ok(iMarca > 0 && iMarca < post && post < iVai && lancador.slice(iMarca, post).split('\n').length <= 3, 'A2: marca antes do POST e da navegação alternativa')
  ok(Lib.telaDeRetorno('/') && !Lib.telaDeRetorno('/film-complete') && Lib.telaDeRetorno('/free-ai-shorts/cartoon') && !Lib.telaDeRetorno('/checkout/success') && !Lib.telaDeRetorno('/login') && !Lib.telaDeRetorno('/admin/people') && !Lib.telaDeRetorno(''), 'A: home e páginas de nicho perguntam; filme, checkout, login e admin não')

  // B — lembrete D+1 executado
  const r = await rodaLembrete(fontes)
  ok(r.enviados.includes('a@exemplo.test'), 'B: quem nunca fez vídeo recebe o lembrete')
  ok(r.enviados.includes('d@exemplo.test'), 'B: quem só teve vídeo falho recebe (não fez filme)')
  ok(!r.enviados.includes('b@exemplo.test'), 'B: quem já tem filme pronto NÃO recebe "haven\'t made your first film yet"')
  ok(!r.enviados.includes('c@exemplo.test'), 'B: quem tem filme em produção NÃO recebe')
  ok(r.consultas.includes('videos'), 'B: a rota lê `videos` antes de enviar')
  const f = await rodaLembrete(fontes, { falhaEm: 'videos' })
  ok(f.enviados.length === 0 && (f.res as { status?: number }).status === 500, 'B: leitura de `videos` falhou = nenhuma carta sai (falha fechada)')
  return erros.slice(antes)
}

const base = await regras()
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
const verdesNaBase = verdes
const muda = (f: string, de: string, para: string) => { const s = ler(f); if (!s.includes(de)) throw new Error(`âncora sumiu em ${f}: ${de.slice(0, 60)}`); return { [f]: s.replace(de, para) } }
const mutantes: [string, Record<string, string>][] = [
  ['"x" do banner cala a pergunta', muda(SURF, "return input.surface !== 'pricing' && input.surface !== 'exit_question'", "return input.surface !== 'pricing'")],
  ['filme grátis pendente cala a pergunta', muda(SURF, " && input.surface !== 'exit_question'\n}", '\n}')],
  ['rota não reconhece a superfície da pergunta', muda(SURF, ": value === 'exit_question' ? 'exit_question' : null", ': null')],
  ['rota não repassa a superfície', muda(RESUME, '    surface, // KINEO-CONVERSAO-A-0112', '    // KINEO-CONVERSAO-A-0112')],
  ['lançador não marca o clique', muda(LAUNCH, '        marcaCheckoutAberto(url) // KINEO-CONVERSAO-A-0112', '        // KINEO-CONVERSAO-A-0112')],
  ['lembrete não confere vídeos', muda(ROTA, 'const targets = naoSuprimidos.filter((u) => !jaFez.has(u.id as string))', 'const targets = naoSuprimidos')],
  ['lembrete conta vídeo falho como filme', muda(ROTA, ".neq('status', 'failed'), { route: '/api/cron/send-reminders', table: 'videos' })", ", { route: '/api/cron/send-reminders', table: 'videos' })")],
  ['lembrete envia sem a leitura de vídeos', muda(ROTA, "      return NextResponse.json({ error: 'videos lookup failed; no email sent' }, { status: 500 })\n", '')],
]
let vivos = 0
for (const [nome, fontes] of mutantes) {
  erros = []
  let e: string[]
  try { e = await regras(fontes) } catch (x) { e = ['quebrou: ' + (x instanceof Error ? x.message : String(x))] }
  if (!e.length) { vivos++; console.error('mutante VIVO: ' + nome) }
}
if (vivos) process.exit(1)
console.log(`ok · ${verdesNaBase} verificações verdes na base · ${mutantes.length}/${mutantes.length} mutantes mortos`)
