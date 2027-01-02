// KINEO-ATAQUE-CHECKOUT-3011 — guardião (dono 30/11: "Sim pode ser tudo junto").
// O QUE ELE PROVA (executando os componentes reais com um motor de hooks mínimo, fetch e localStorage simulados):
//   P. a pergunta "O que faltou?": 4 motivos em inglês e português; grava checkout_exit_reason { reason, tier, billing, surface, origin }
//      uma vez por sessão de checkout; "Outro motivo" abre a caixa e a frase sai limpa (sem e-mail, link nem telefone; ≤ 140);
//      fecha com um clique (×) e grava o fechamento; nunca é modal (sem fundo escuro, sem foco preso).
//   R. na volta ao site: só com cookie de sessão, numa tela de retorno, e quando /api/stripe/checkout/resume diz "aberto e não pago".
//   C. o convite do filme grátis: só com a prova do servidor (filme grátis disponível e nenhum filme entregue); leva ao editor do Film
//      com a última ideia e a campanha; eventos de visto (1 vez) e de clique.
//   T. as telas: /pricing mostra o convite sem esconder nada; /checkout/cancelled tem a pergunta nos dois modos e não tem mais os
//      chips antigos; o layout monta a pergunta de retorno; nenhum preço escrito à mão nos componentes novos.
//   M. mutantes: cada regra acima fica vermelha quando a quebramos de propósito.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'


const requireCjs = createRequire(import.meta.url)
const realReact = requireCjs('react')
const { renderToStaticMarkup } = requireCjs('react-dom/server')
const { loader } = requireCjs('../docs/recreate-0911/test-recreate.cjs')
const L: typeof import('../lib/growth/checkoutSaida3011') = loader()('lib/growth/checkoutSaida3011')
const { filmeGratisNaCaixa } = loader()('lib/growth/filmeGratisNaCaixa')
const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
const PERGUNTA = 'components/checkout/PerguntaSaidaCheckout.tsx'
const CONVITE = 'components/checkout/ConviteFilmeGratisAntes.tsx'

let verdes = 0
const erros: string[] = []
const ok = (c: unknown, m: string) => { if (c) verdes++; else erros.push(m) }

// ── motor de hooks mínimo: estado por índice, efeitos com dependências, re-render depois das promessas ──
function motor() {
  let estados: unknown[] = []; let deps: (unknown[] | undefined)[] = []; let refs: { current: unknown }[] = []
  let i = 0, e = 0, r = 0; let sujo = false; const pendentes: (() => void | (() => void))[] = []
  const React = {
    ...realReact,
    useState(inicial: unknown) {
      const k = i++
      if (!(k in estados)) estados[k] = typeof inicial === 'function' ? (inicial as () => unknown)() : inicial
      return [estados[k], (v: unknown) => { const novo = typeof v === 'function' ? (v as (x: unknown) => unknown)(estados[k]) : v; if (novo !== estados[k]) { estados[k] = novo; sujo = true } }]
    },
    useRef(inicial: unknown) { const k = r++; if (!(k in refs)) refs[k] = { current: inicial }; return refs[k] },
    useEffect(fn: () => void | (() => void), d?: unknown[]) {
      const k = e++
      const mudou = !d || !deps[k] || d.some((x, j) => !Object.is(x, (deps[k] as unknown[])[j]))
      if (mudou) { deps[k] = d; pendentes.push(fn) }
    },
  }
  return {
    React,
    async render(fn: () => unknown, vezes = 6) {
      let arvore: unknown = null
      for (let n = 0; n < vezes; n++) {
        i = 0; e = 0; r = 0; sujo = false
        arvore = fn()
        while (pendentes.length) pendentes.shift()!()
        for (let t = 0; t < 5; t++) await new Promise((ok) => setTimeout(ok, 0))
        if (!sujo) break
      }
      return arvore
    },
  }
}
type No = { type?: unknown; props?: Record<string, unknown> & { children?: unknown } }
const nos = (x: unknown): No[] => Array.isArray(x) ? x.flatMap(nos) : x && typeof x === 'object' && 'props' in (x as No) ? [x as No, ...nos((x as No).props?.children)] : []
const html = (x: unknown) => (x ? renderToStaticMarkup(x) : '')

type Cenario = { registrar?: (nome:string, meta:Record<string,unknown>)=>Promise<boolean>; lingua?: string; pathname?: string; cookie?: string; respostas?: Record<string, unknown>; armazenado?: Record<string, string>; fontes?: Record<string, string>; conviteOk?: boolean; busca?: string; sessao?: Record<string, string>; janela?: boolean }
function montaGlobais(c: Cenario) {
  const eventos: { nome: string; meta: Record<string, unknown> }[] = []
  const pedidos: string[] = []
  const armazenamento = new Map(Object.entries(c.armazenado ?? {}))
  const g = globalThis as Record<string, unknown>
  g.document = { cookie: c.cookie ?? '' }
  // KINEO-CONVERSAO-A-0112: a busca da URL; com `janela`, também os ouvintes (pageshow e clique) para o guardião acioná-los.
  const ouvintes: Record<string, (e: unknown) => void> = {}
  const ouvir = (t: string, f: (e: unknown) => void) => { ouvintes[t] = f }
  g.window = c.janela ? { location: { search: c.busca ?? '', origin: 'https://www.usekineo.com' }, addEventListener: ouvir, removeEventListener: () => {}, localStorage: undefined as unknown } : c.busca ? { location: { search: c.busca } } : undefined
  if (c.janela) (g.document as Record<string, unknown>).addEventListener = ouvir, (g.document as Record<string, unknown>).removeEventListener = () => {}
  const sessaoAba = new Map(Object.entries(c.sessao ?? {}))
  g.sessionStorage = { getItem: (k: string) => sessaoAba.get(k) ?? null, setItem: (k: string, v: string) => { sessaoAba.set(k, String(v)) }, removeItem: (k: string) => { sessaoAba.delete(k) } }
  g.localStorage = { getItem: (k: string) => armazenamento.get(k) ?? null, setItem: (k: string, v: string) => { armazenamento.set(k, String(v)) }, removeItem: (k: string) => { armazenamento.delete(k) } }
  g.fetch = async (url: string) => {
    pedidos.push(url)
    const chave = Object.keys(c.respostas ?? {}).find((k) => url.startsWith(k))
    if (!chave) return { ok: false, json: async () => null }
    return { ok: true, json: async () => (c.respostas as Record<string, unknown>)[chave] }
  }
  if (c.janela) (g.window as Record<string, unknown>).localStorage = g.localStorage
  return { eventos, pedidos, armazenamento, ouvintes, sessaoAba }
}
function carrega(arquivo: string, m: ReturnType<typeof motor>, c: Cenario, eventos: { nome: string; meta: Record<string, unknown> }[]) {
  const Convite = (p: { superficie: string; aoDecidir?: (ok: boolean) => void }) => { p.aoDecidir?.(c.conviteOk !== false); return realReact.createElement('aside', { 'data-convite-stub': p.superficie }) }
  const stubs = {
    react: m.React,
    '@/components/Maestro2912': { useMensagem: (_type: string, active: boolean) => active, useTelaCoordenada: () => false },
    '@/lib/supabase/client': { createClient: () => ({ auth: { getSession: async () => ({
      data: { session: c.cookie ? { user: { id: 'conta-ficticia' } } : null }, error: null,
    }) } }) },
    'next/navigation': { usePathname: () => c.pathname ?? '/pricing' },
    'next/link': { __esModule: true, default: (p: Record<string, unknown>) => realReact.createElement('a', p, p.children as never) },
    '@/lib/analytics': { trackEvent: async (nome: string, meta: Record<string, unknown>) => { eventos.push({ nome, meta }); return c.registrar ? c.registrar(nome,meta) : true } },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => c.lingua ?? 'en' },
    '@/components/checkout/ConviteFilmeGratisAntes': { __esModule: true, default: Convite },
  }
  return loader(stubs, c.fontes ?? {})(arquivo.replace(/\.tsx$/, '')).default
}

const ELEGIVEL = { entitlementsResolved: true, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, credits: 40, filmsDelivered: 0,
  trial: { phase: 'active', creditsGranted: 40, msLeft: 3_600_000, creditsUsedForDisplay: 0 } }
const COOKIE = 'sb-abc-auth-token=x'
// O formato REAL da rota (app/api/stripe/checkout/resume): resumeUrl é sempre o mesmo; a sessão se distingue por plano e ciclo.
const RESUME = { available: true, resumeUrl: '/api/stripe/checkout/resume?go=1', directUrl: null, tier: 'basic', billing: 'monthly' }

async function regras(fontes: Record<string, string> = {}): Promise<string[]> {
  const antes = erros.length
  const lib = fontes['lib/growth/checkoutSaida3011.ts'] ? null : L
  // P/R — a pergunta
  {
    const m = motor(); const c: Cenario = { lingua: 'pt-BR', fontes }
    const { eventos } = montaGlobais(c)
    let chamado: string | null = null
    const P = carrega(PERGUNTA, m, c, eventos)
    let arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly', onMotivo: (x: string) => { chamado = x } }))
    const h = html(arvore)
    ok(/O que faltou\?/.test(h) && ['Preço', 'Quero testar antes', 'Só estava olhando', 'Outro motivo'].every((t) => h.includes(t)), 'P: pergunta e 4 motivos em português na tela de volta')
    ok(!/position:fixed|inset:0|aria-modal/.test(h.replace(/\s/g, '')), 'P: na tela de volta é um bloco da página, nunca modal')
    ok(eventos.filter((x) => x.nome === 'checkout_exit_question_shown').length === 1, 'P: evento de pergunta vista uma vez')
    const preco = nos(arvore).find((n) => n.props?.['data-checkout-exit-reason'] === 'preco')
    ;(preco?.props?.onClick as () => void)?.()
    arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly', onMotivo: (x: string) => { chamado = x } }))
    const motivo = eventos.find((x) => x.nome === 'checkout_exit_reason')
    ok(motivo?.meta.reason === 'preco' && motivo?.meta.tier === 'basic' && motivo?.meta.billing === 'monthly' && motivo?.meta.origin === 'volta' && motivo?.meta.surface === 'checkout_cancelled', 'P: checkout_exit_reason com motivo, plano, ciclo, tela e origem')
    ok(chamado === 'preco', 'P: a tela de volta recebe o motivo (abre a resposta de preço de antes)')
    ok(/Obrigado/.test(html(arvore)), 'P: depois do clique, agradece (um clique só)')
    // uma vez por sessão de checkout: montar de novo com o mesmo armazenamento não pergunta
    const m2 = motor()
    const P2 = carrega(PERGUNTA, m2, c, eventos)
    ok(!html(await m2.render(() => P2({ origem: 'volta', tier: 'basic', billing: 'monthly' }))), 'P: uma vez por sessão de checkout')
  }
  {
    const m = motor(); const c: Cenario = { lingua: 'en', fontes }
    const { eventos } = montaGlobais(c)
    const P = carrega(PERGUNTA, m, c, eventos)
    let arvore = await m.render(() => P({ origem: 'volta', tier: 'starter', billing: 'annual' }))
    ok(/What was missing\?/.test(html(arvore)) && html(arvore).includes('I want to try it first'), 'P: inglês fora do português')
    ;(nos(arvore).find((n) => n.props?.['data-checkout-exit-reason'] === 'outro')?.props?.onClick as () => void)?.()
    arvore = await m.render(() => P({ origem: 'volta', tier: 'starter', billing: 'annual' }))
    const input = nos(arvore).find((n) => n.props?.['data-checkout-exit-text'] !== undefined)
    ok(Boolean(input) && input?.props?.maxLength === 140, 'P: "Outro motivo" abre a caixa curta (≤ 140)')
    ;(input?.props?.onChange as (e: unknown) => void)?.({ target: { value: 'too pricey, mail me at joe@example.com or +1 415 555 0100 http://x.y' } })
    arvore = await m.render(() => P({ origem: 'volta', tier: 'starter', billing: 'annual' }))
    const form = nos(arvore).find((n) => n.type === 'form')
    ;(form?.props?.onSubmit as (e: unknown) => void)?.({ preventDefault() {} })
    await m.render(() => P({ origem: 'volta', tier: 'starter', billing: 'annual' }))
    const ev = eventos.find((x) => x.nome === 'checkout_exit_reason')
    const texto = String(ev?.meta.text ?? '')
    ok(ev?.meta.reason === 'outro' && texto.includes('too pricey') && !/@|555|http/.test(texto), `P: a frase sai limpa (${texto})`)
  }
  {
    const m = motor(); const c: Cenario = { fontes }
    const { eventos } = montaGlobais(c)
    const P = carrega(PERGUNTA, m, c, eventos)
    const arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ;(nos(arvore).find((n) => n.props?.['data-checkout-exit-close'] !== undefined)?.props?.onClick as () => void)?.()
    ok(!html(await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))) && eventos.some((x) => x.nome === 'checkout_exit_question_closed' && x.meta.answered === false), 'P: fecha com um clique e grava o fechamento')
  }
  {
    const m = motor(); const c: Cenario = { fontes }
    const { eventos } = montaGlobais(c)
    const P = carrega(PERGUNTA, m, c, eventos)
    let arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ;(nos(arvore).find((n) => n.props?.['data-checkout-exit-reason'] === 'testar_antes')?.props?.onClick as () => void)?.()
    arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ok(html(arvore).includes('data-convite-stub'), 'P: "Quero testar antes" mostra o convite do filme grátis')
  }
  for (const [nome, c, deve] of [
    ['R: volta ao /pricing com checkout aberto e não pago', { pathname: '/pricing', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, true],
    ['R: volta ao Studio (/studio/create) com checkout aberto', { pathname: '/studio/create', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, true],
    ['R: sem checkout aberto, nada', { pathname: '/pricing', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': { available: false } } }, false],
    ['R: na tela de sucesso, nada', { pathname: '/checkout/success', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    // KINEO-CONVERSAO-A-0112 [dono 01/12 ~19:28 "A: conversão primeiro"]: a home ERA "fora das telas de retorno" — e é para onde
    // mais gente volta com checkout aberto (9 pessoas em 30 dias). Agora pergunta; login e telas de leitura continuam fora.
    ['R: volta à home com checkout aberto', { pathname: '/', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, true],
    ['R: no próprio filme, sem pergunta', { pathname: '/film-complete', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: na comparação do filme, sem pergunta', { pathname: '/pricing', busca: '?film_complete=order', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: pedido do filme, sem pergunta em outra tela', { pathname: '/library', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': { ...RESUME, filmComplete: { id: 'order' } } } }, false],
    ['R: no login, nada', { pathname: '/login', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: no filme público (/v), nada', { pathname: '/v/abc', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: visitante sem cookie e sem marca de compra, nada', { pathname: '/pricing', cookie: '', respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: visitante sem conta com marca de compra de 1 h, pergunta', { pathname: '/', cookie: '', respostas: { '/api/stripe/checkout/resume': RESUME }, armazenado: { [L.CHAVE_CHECKOUT_ABERTO]: L.valorDoCheckoutAberto({ tier: 'starter', billing: 'monthly' }, Date.now() - 3600_000) } }, true],
    ['R: checkout nem abriu (?checkout_error=), nada', { pathname: '/pricing', cookie: COOKIE, busca: '?checkout_error=Payment%20service&tier=basic', respostas: { '/api/stripe/checkout/resume': RESUME } }, false],
    ['R: visitante sem conta com marca de compra de 25 h, nada', { pathname: '/', cookie: '', respostas: { '/api/stripe/checkout/resume': RESUME }, armazenado: { [L.CHAVE_CHECKOUT_ABERTO]: L.valorDoCheckoutAberto({ tier: 'starter', billing: 'monthly' }, Date.now() - 25 * 3600_000) } }, false],
  ] as const) {
    const m = motor(); const cc: Cenario = { ...c, fontes }
    const { eventos, pedidos } = montaGlobais(cc)
    const P = carrega(PERGUNTA, m, cc, eventos)
    const h = html(await m.render(() => P({ origem: 'retorno' })))
    const s = h.replace(/\s/g, '')
    ok(Boolean(h) === deve && (deve ? /position:relative/.test(s) && /max-width:720px/.test(s) && !/position:fixed|inset:0|aria-modal/.test(s) : true), nome + (deve ? ' (faixa no fluxo da página: nunca cobre a compra, nunca modal)' : ''))
    if (!cc.cookie) ok(pedidos.length === 0, 'R: visitante nem pergunta à API (sem 401)')
    if (cc.cookie && deve) ok(pedidos.some((u) => u === `/api/stripe/checkout/resume?surface=${L.SUPERFICIE_DA_PERGUNTA}`), nome + ': consulta a rota como a pergunta (surface=exit_question), não como o banner')
    if (deve && !cc.cookie) {
      const vista = eventos.find((x) => x.nome === 'checkout_exit_question_shown')
      ok(vista?.meta.tier === 'starter' && vista?.meta.billing === 'monthly', nome + ': o plano e o ciclo vêm da marca do clique')
    }
  }
  // V — KINEO-CONVERSAO-A-0112, achados do revisor independente (01/12): pago não é perguntado, cadastro antes da Stripe apaga a
  //     marca, o plano descansa 7 dias, "sem checkout" não reconsulta a cada clique, e o pageshow / clique de compra funcionam.
  {
    const marca = (tier: string, billing: string, h: number) => L.valorDoCheckoutAberto({ tier, billing }, Date.now() - h * 3600_000)
    for (const tela of ['/checkout/guest', '/checkout/success', '/signup', '/login']) {
      const c: Cenario = { pathname: tela, cookie: '', armazenado: { [L.CHAVE_CHECKOUT_ABERTO]: marca('starter', 'monthly', 1) }, fontes }
      const g = montaGlobais(c); const m = motor()
      const h = html(await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' })))
      ok(!h && !g.armazenamento.has(L.CHAVE_CHECKOUT_ABERTO), `V: em ${tela} a marca do clique some (pagou ou nem chegou à Stripe) e nada é perguntado`)
      const c2: Cenario = { pathname: '/', cookie: '', armazenado: Object.fromEntries(g.armazenamento), fontes }
      const g2 = montaGlobais(c2); const m2 = motor()
      ok(!html(await m2.render(() => carrega(PERGUNTA, m2, c2, g2.eventos)({ origem: 'retorno' }))), `V: depois de ${tela}, voltar à home não pergunta`)
    }
    for (const [dias, deve] of [[1, false], [8, true]] as const) {
      const c: Cenario = { pathname: '/', cookie: '', armazenado: { [L.CHAVE_CHECKOUT_ABERTO]: marca('starter', 'monthly', 1), [L.chaveDoPlanoPerguntado('starter', 'monthly')]: String(Date.now() - dias * 86_400_000) }, fontes }
      const g = montaGlobais(c); const m = motor()
      ok(Boolean(html(await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' })))) === deve, `V: o mesmo plano perguntado há ${dias} dia(s) ${deve ? 'volta a ser perguntado' : 'descansa'}`)
      const cv: Cenario = { armazenado: { [L.chaveDoPlanoPerguntado('basic', 'monthly')]: String(Date.now() - dias * 86_400_000) }, fontes }
      const gv = montaGlobais(cv); const mv = motor()
      ok(Boolean(html(await mv.render(() => carrega(PERGUNTA, mv, cv, gv.eventos)({ origem: 'volta', tier: 'basic', billing: 'monthly' })))), `V: na tela de volta (porta da resposta de preço) o plano perguntado há ${dias} dia(s) pergunta de novo: só vale a chave do dia`)
    }
    {
      const c: Cenario = { pathname: '/', cookie: '', armazenado: { [L.CHAVE_CHECKOUT_ABERTO]: marca('pro', 'annual', 1) }, fontes }
      const g = montaGlobais(c); const m = motor()
      await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' }))
      const v = g.armazenamento.get(L.chaveDoPlanoPerguntado('pro', 'annual'))
      ok(v !== undefined && L.planoEmDescanso(v), 'V: perguntar grava o descanso do plano + ciclo')
    }
    // cache de "sem checkout" + pageshow + clique de compra, com os ouvintes reais
    {
      const c: Cenario = { pathname: '/', cookie: COOKIE, janela: true, sessao: { [L.CHAVE_SEM_CHECKOUT]: String(Date.now() - 60_000) }, respostas: { '/api/stripe/checkout/resume': RESUME }, fontes }
      const g = montaGlobais(c); const m = motor()
      const P = carrega(PERGUNTA, m, c, g.eventos)
      ok(!html(await m.render(() => P({ origem: 'retorno' }))) && g.pedidos.length === 0, 'V: "sem checkout" há 1 min nesta aba: não consulta a rota de novo')
      ;(g.ouvintes.click as (e: unknown) => void)?.({ target: { closest: () => ({ getAttribute: () => '/api/stripe/checkout?tier=pro&billing=annual&kc=1' }) } })
      const nova = L.leCheckoutAberto(g.armazenamento.get(L.CHAVE_CHECKOUT_ABERTO))
      ok(nova?.tier === 'pro' && nova?.billing === 'annual', 'V: o clique num link de compra grava a marca (plano e ciclo do link)')
      ;(g.ouvintes.pageshow as (e: unknown) => void)?.({ persisted: true })
      const h = html(await m.render(() => P({ origem: 'retorno' })))
      ok(Boolean(h) && g.pedidos.length === 1, 'V: o "voltar" do navegador (pageshow persistido) depois do clique consulta de novo e pergunta')
    }
    {
      const c: Cenario = { pathname: '/', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': { available: false, reason: 'none' } }, fontes }
      const g = montaGlobais(c); const m = motor()
      await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' }))
      ok(L.podePularAConsulta(g.sessaoAba.get(L.CHAVE_SEM_CHECKOUT) ?? null, null), 'V: a resposta "sem checkout" fica guardada na aba')
    }
    {
      const c: Cenario = { pathname: '/', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': { available: false, reason: 'profile_unavailable' } }, fontes }
      const g = montaGlobais(c); const m = motor()
      await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' }))
      ok(!g.sessaoAba.has(L.CHAVE_SEM_CHECKOUT), 'V: falha passageira da rota não vira atalho de 10 min')
    }
    {
      // corrida: o clique de compra acontece DURANTE a consulta; a resposta "sem checkout" chega depois do clique
      const c: Cenario = { pathname: '/pricing', cookie: COOKIE, fontes }
      const g = montaGlobais(c); const m = motor()
      ;(globalThis as Record<string, unknown>).fetch = async () => {
        await new Promise((ok) => setTimeout(ok, 3))
        g.armazenamento.set(L.CHAVE_CHECKOUT_ABERTO, L.valorDoCheckoutAberto({ tier: 'starter', billing: 'monthly' }))
        await new Promise((ok) => setTimeout(ok, 3))
        return { ok: true, json: async () => ({ available: false, reason: 'none' }) }
      }
      await m.render(() => carrega(PERGUNTA, m, c, g.eventos)({ origem: 'retorno' }))
      await new Promise((ok) => setTimeout(ok, 30))
      const marcaEm = L.leCheckoutAberto(g.armazenamento.get(L.CHAVE_CHECKOUT_ABERTO))?.at ?? null
      ok(marcaEm !== null && g.sessaoAba.has(L.CHAVE_SEM_CHECKOUT) && !L.podePularAConsulta(g.sessaoAba.get(L.CHAVE_SEM_CHECKOUT) ?? null, marcaEm), 'V: clique de compra durante a consulta anula o atalho (a hora do atalho é a da saída da consulta)')
    }
  }
  // U — uma vez por sessão de checkout, nas DUAS origens, e "vista sem resposta" também conta
  {
    const c1: Cenario = { fontes }
    const g1 = montaGlobais(c1)
    const m1 = motor()
    const P1 = carrega(PERGUNTA, m1, c1, g1.eventos)
    const a1 = await m1.render(() => P1({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ;(nos(a1).find((n) => n.props?.['data-checkout-exit-reason'] === 'so_olhando')?.props?.onClick as () => void)?.()
    await m1.render(() => P1({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    const guardado = Object.fromEntries(g1.armazenamento)
    const c2: Cenario = { pathname: '/pricing', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME }, armazenado: guardado, fontes }
    const g2 = montaGlobais(c2)
    const m2 = motor()
    const P2 = carrega(PERGUNTA, m2, c2, g2.eventos)
    ok(!html(await m2.render(() => P2({ origem: 'retorno' }))) && !g2.pedidos.some((u) => u.includes('/resume')), 'U: respondida na tela de volta, não pergunta de novo ao voltar ao /pricing (nem consulta a retomada)')
    const c2b: Cenario = { pathname: '/pricing', cookie: COOKIE, respostas: { '/api/stripe/checkout/resume': RESUME }, armazenado: { [Object.keys(guardado).find((k) => k !== 'kineo:checkout-saida:hoje') as string]: 'so_olhando' }, fontes }
    const g2b = montaGlobais(c2b)
    const m2b = motor()
    ok(!html(await m2b.render(() => carrega(PERGUNTA, m2b, c2b, g2b.eventos)({ origem: 'retorno' }))), 'U: a mesma sessão (plano, ciclo, dia) tem a mesma chave nas duas origens')
    const c3: Cenario = { fontes }
    const g3 = montaGlobais(c3)
    const m3 = motor()
    await m3.render(() => carrega(PERGUNTA, m3, c3, g3.eventos)({ origem: 'volta', tier: 'pro', billing: 'annual' }))
    const m4 = motor()
    ok(!html(await m4.render(() => carrega(PERGUNTA, m4, c3, g3.eventos)({ origem: 'volta', tier: 'pro', billing: 'annual' }))), 'U: vista sem resposta já conta como perguntada')
    const g5 = montaGlobais({ armazenado: guardado, fontes })
    const m5 = motor()
    ok(Boolean(html(await m5.render(() => carrega(PERGUNTA, m5, { fontes }, g5.eventos)({ origem: 'volta', tier: 'starter', billing: 'monthly' })))), 'U: outro plano é outra sessão de checkout')
  }
  // V — "Quero testar antes" sem direito ao convite: o cartão não fica preso
  {
    const c: Cenario = { fontes, conviteOk: false }
    const { eventos } = montaGlobais(c)
    const m = motor()
    const P = carrega(PERGUNTA, m, c, eventos)
    let arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ;(nos(arvore).find((n) => n.props?.['data-checkout-exit-reason'] === 'testar_antes')?.props?.onClick as () => void)?.()
    arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    html(arvore)
    arvore = await m.render(() => P({ origem: 'volta', tier: 'basic', billing: 'monthly' }))
    ok(!html(arvore).includes('data-convite-stub'), 'V: sem direito ao convite, o cartão volta a fechar sozinho (não fica preso em "Obrigado")')
  }
  // C — o convite
  {
    const casos: [string, Cenario, boolean, string | null][] = [
      ['C: conta com o grátis e um vídeo com ideia → convite com a ideia', { cookie: COOKIE, respostas: { '/api/credits': ELEGIVEL, '/api/videos': { videos: [{ title: 'The lighthouse keeper' }] } } }, true, 'The lighthouse keeper'],
      ['C: conta com o grátis sem vídeo → convite sem ideia', { cookie: COOKIE, respostas: { '/api/credits': ELEGIVEL, '/api/videos': { videos: [] } } }, true, null],
      ['C: já tem filme entregue → nada', { cookie: COOKIE, respostas: { '/api/credits': { ...ELEGIVEL, filmsDelivered: 1 } } }, false, null],
      ['C: já pagou → nada', { cookie: COOKIE, respostas: { '/api/credits': { ...ELEGIVEL, hasPaid: true } } }, false, null],
      ['C: visitante → nada', { cookie: '', respostas: { '/api/credits': ELEGIVEL } }, false, null],
    ]
    for (const [nome, c, deve, ideia] of casos) {
      const m = motor(); const cc = { ...c, lingua: 'pt', fontes }
      const { eventos } = montaGlobais(cc)
      const C = carrega(CONVITE, m, cc, eventos)
      const arvore = await m.render(() => C({ superficie: 'pricing' }))
      const link = nos(arvore).find((n) => n.props?.['data-checkout-free-film-invite-cta'] === 'pricing')
      const href = String(link?.props?.href ?? '')
      ok(Boolean(link) === deve, nome)
      if (deve) {
        const u = new URL(href, 'https://kineo.test')
        ok(u.pathname === '/create/film' && u.searchParams.get('intent_campaign') === 'checkout_gratis_antes' && u.searchParams.get('ideia') === ideia, `${nome}: destino ${href}`)
        ok(html(arvore).includes('Faça seu filme grátis antes de decidir'), `${nome}: título em português`)
        ok(eventos.filter((x) => x.nome === 'checkout_free_film_invite_shown').length === 1, `${nome}: visto uma vez`)
        ;(link?.props?.onClick as () => void)?.()
        ok(eventos.some((x) => x.nome === 'checkout_free_film_invite_clicked' && x.meta.surface === 'pricing'), `${nome}: clique gravado`)
      }
    }
  }
  // T — as telas
  const fonte = (f: string) => fontes[f] ?? ler(f)
  const pricing = fonte('app/pricing/PricingClient.tsx'), cancel = fonte('app/checkout/cancelled/page.tsx'), layout = fonte('app/layout.tsx')
  // KINEO-PRICING-CONFIANCA-3011 — na /pricing o convite virou a faixa do topo (PricingFilmeGratisTopo): a mesma prova do servidor e os
  // mesmos eventos do convite, num cartão só (o ConviteFilmeGratisAntes segue nas outras telas).
  const faixaTopo = fonte('components/pricing/PricingFilmeGratisTopo.tsx')
  // 23/12: a página pública ficou uma só (planos em cartas). O convite é um só, em uma linha, sempre montado, logo depois da garantia e antes das gavetas.
  const convitePosto = (s: string): boolean => s.split('<PricingFilmeGratisTopo').length === 2 && /\n +<PricingFilmeGratisTopo signedIn=\{signedIn\} paisComGratis=\{paisComGratis\} semFilmes \/>\n/.test(s)
    && s.indexOf('<PricingFilmeGratisTopo') > s.indexOf('data-pricing-after-plans className="pc-garantia"') && s.indexOf('data-pricing-after-plans className="pc-garantia"') > 0 && !/<ConviteFilmeGratisAntes/.test(s)
  const linhaConvite = '<PricingFilmeGratisTopo signedIn={signedIn} paisComGratis={paisComGratis} semFilmes />'
  ok(!convitePosto(pricing.replace(linhaConvite, '')) && !convitePosto(pricing.replace(linhaConvite, '{false && ' + linhaConvite + '}')) && !convitePosto(pricing.replace(linhaConvite, linhaConvite + '\n' + linhaConvite)), 'T: contraprova do lugar do convite')
  ok(convitePosto(pricing)
    && /deveConvidarAoFilmeGratis\(await r\.json\(\), filmeGratisNaCaixa\)/.test(faixaTopo) && /hrefDoConvite\(ultimaIdeia\)/.test(faixaTopo)
    && /EVENTOS_SAIDA\.conviteVisto, \{ surface: 'pricing'/.test(faixaTopo) && /EVENTOS_SAIDA\.conviteClicado, \{ surface: 'pricing'/.test(faixaTopo), 'T: /pricing mostra o convite uma vez, logo depois dos planos e da garantia, com a prova do servidor e os eventos do convite')
  ok(!/PricingFilmeGratisTopo[^\n]*(hidden|display: 'none')/.test(pricing), 'T: o convite não esconde os planos')
  ok(/<PerguntaSaidaCheckout origem="volta" tier=\{tier\} billing=\{billing\} onMotivo=/.test(cancel) && /cancelledPrimary === 'first_delivery' && <PerguntaSaidaCheckout origem="volta"/.test(cancel), 'T: tela de volta com a pergunta nos dois modos (compra e filme incluído)')
  ok(!/data-checkout-cancel-reason=/.test(cancel), 'T: os chips antigos (0 respostas) saíram')
  ok(cancel.includes("cancelledPrimary === 'checkout' ? <PerguntaSaidaCheckout origem=\"volta\""), 'T: a pergunta do modo compra só monta depois de a tela decidir (nada de "viu" escondido em checking)')
  ok(layout.includes('<SiteClient ') && /<CheckoutResumeBanner \/>\s*<AutopilotPilotResumeBanner \/>\s*<CheckoutStalledCta \/>\s*<PerguntaSaidaCheckout origem="retorno" \/>/.test(fonte('components/SiteClient.tsx')), 'T: o layout monta a pergunta de retorno depois dos avisos')
  // o cartão de retorno some sozinho depois da resposta e não repete o convite que a página já mostra (defeito visto na foto de 390 px)
  const pergunta = fonte(PERGUNTA)
  ok(pergunta.includes('const t = setTimeout(() => setFechado(true), FECHA_SOZINHO_MS)') && /if \(!enviado \|\| conviteNoCartao\) return/.test(pergunta), 'T: depois da resposta o cartão some sozinho')
  ok(pergunta.includes("enviado && motivo === 'testar_antes' && conviteNoCartao && <ConviteFilmeGratisAntes"), 'T: o convite não se repete quando a página já tem um')
  for (const f of [PERGUNTA, CONVITE, 'lib/growth/checkoutSaida3011.ts']) ok(!/\$\s?\d|R\$|US\$|\/mo\b|per month/.test(fonte(f).replace(/^\s*\/\/.*$/gm, '')), `T: nenhum preço escrito em ${f}`)
  // puros
  if (lib) {
    ok(lib.limpaTextoLivre('a\u0000b  c'.repeat(80)).length <= 140, 'puro: texto ≤ 140')
    ok(lib.chaveDaSessaoDeCheckout({ tier: 'basic', billing: 'monthly', dia: '2026-11-30' }) !== lib.chaveDaSessaoDeCheckout({ tier: 'starter', billing: 'monthly', dia: '2026-11-30' })
      && lib.chaveDaSessaoDeCheckout({ tier: 'basic', billing: 'monthly', dia: '2026-11-30' }) !== lib.chaveDaSessaoDeCheckout({ tier: 'basic', billing: 'monthly', dia: '2026-12-01' }), 'puro: uma chave por plano, ciclo e dia')
    ok(!lib.limpaTextoLivre('me chama no @joaosilva').includes('joaosilva'), 'puro: @usuário sai do texto livre')
    ok(lib.hrefDoConvite('Untitled Short') === '/create/film?intent_campaign=checkout_gratis_antes', 'puro: "Untitled Short" não vira ideia')
    ok(lib.deveConvidarAoFilmeGratis(ELEGIVEL, filmeGratisNaCaixa) && !lib.deveConvidarAoFilmeGratis({ ...ELEGIVEL, filmsDelivered: 2 }, filmeGratisNaCaixa), 'puro: régua do convite')
    ok(lib.linguaDaSaida('pt-BR') === 'pt' && lib.linguaDaSaida('es') === 'en', 'puro: língua')
  }
  return erros.slice(antes)
}

async function recibos(fontes: Record<string,string> = {}) {
  const {default: assert} = await import('node:assert/strict')
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://fixture.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture'
  delete process.env.VERCEL_ENV
  const rows = new Map<string, Record<string, any>>()
  let falhar = true, chamadas = 0, chamadasEscolha = 0, perdeu = true, gravacoes = 0
  const db = { from: (table: string) => {
    assert.equal(table, 'events')
    return { upsert: (row: Record<string, any>, options: {onConflict:string,ignoreDuplicates?:boolean}) => {
      assert.equal(options.onConflict, 'id')
      if (row.name === L.EVENTOS_SAIDA.motivo && falhar) return {error:{message:'offline'}}
      if (!rows.has(row.id) || !options.ignoreDuplicates) {
        rows.set(row.id,row)
        gravacoes++
      }
      return {error:null}
    }}
  }}
  const post = loader({
    'next/server':{NextResponse:{json:(body:unknown)=>body}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:null}})}})},
    '@supabase/supabase-js':{createClient:()=>db},
  },fontes)('app/api/events/route').POST
  const track = async (name:string, meta:Record<string,unknown>)=>{
    if (name!==L.EVENTOS_SAIDA.motivo && name!==L.EVENTOS_SAIDA.escolha) return true
    if (name===L.EVENTOS_SAIDA.motivo) chamadas++
    else chamadasEscolha++
    const result = await post({nextUrl:new URL('https://fixture.invalid/pricing'),headers:new Headers(),json:async()=>({event_name:name,metadata:meta})})
    if(name===L.EVENTOS_SAIDA.motivo && result.stored && perdeu){perdeu=false;throw Error('resposta perdida após commit')}
    return result.stored===true
  }
  const c:Cenario={fontes,registrar:track}
  const g=montaGlobais(c), m=motor(), P=carrega(PERGUNTA,m,c,g.eventos)
  const ctx={origem:'volta',tier:'starter',billing:'monthly'}
  const render=()=>m.render(()=>P(ctx))
  const clique=(tree:unknown, key:string, value?:string) => {
    const no=nos(tree).find(n=>value===undefined?n.props?.[key]!==undefined:n.props?.[key]===value)
    assert(no?.props); (no.props.onClick as ()=>void)()
  }
  let tree=await render()
  clique(tree,'data-checkout-exit-reason','preco');clique(tree,'data-checkout-exit-reason','preco')
  tree=await render()
  assert.equal(chamadas,1,'duplo clique');assert.equal(chamadasEscolha,1,'uma escolha')
  assert.equal(rows.size,1);assert.doesNotMatch(html(tree),/Thanks, that helps/);assert.match(html(tree),/Try again/)
  falhar=false
  clique(tree,'data-checkout-exit-retry');tree=await render()
  assert.equal(rows.size,2);assert.doesNotMatch(html(tree),/Thanks, that helps/);assert.match(html(tree),/Try again/)
  clique(tree,'data-checkout-exit-retry');tree=await render()
  assert.match(html(tree),/Thanks, that helps/); assert.equal(chamadasEscolha,1); assert.equal(chamadas,3)
  assert.equal(rows.size,2,'reenvio após commit não duplica');assert.deepEqual([...rows.values()].map(r=>[r.name,r.metadata.reason]),[[L.EVENTOS_SAIDA.escolha,'preco'],[L.EVENTOS_SAIDA.motivo,'preco']])
  assert.equal(gravacoes,2,'recibo confirmado não pode ser regravado no retry')
}
await recibos()
{
  const {default: assert} = await import('node:assert/strict')
  const rota = 'app/api/events/route.ts'
  const original = ler(rota)
  const alvo = /row\.id = receipt\.id\s+const saved = await admin\.from\('events'\)\.upsert\(row, \{ onConflict: 'id', ignoreDuplicates: true \}\)/g
  const trechos = original.match(alvo) ?? []
  assert.equal(trechos.length,1,'uma gravação identificada pelo recibo')
  const mutante = original.replace(trechos[0],trechos[0].replace(', ignoreDuplicates: true',''))
  await assert.rejects(() => recibos({[rota]:mutante}), {
    code:'ERR_ASSERTION', actual:3, expected:2, message:/recibo confirmado não pode ser regravado no retry/,
  })
  console.log('checkout_exit_reason: o mutante regravou o recibo após perder a confirmação (3 gravações em vez de 2).')
}
for(const [old,changed] of [
  ["if (!salvo) { setGravacao('falhou'); return }","if (false) return"],
  ['if (!sessao || emVoo.current || terminou.current) return','if (!sessao || terminou.current) return'],
  ['if (!tentativa.current || tentativa.current.motivo !== m)', 'if (true)'],
]){
  const original=ler(PERGUNTA)
  if (!original.includes(old)) throw Error('Mutante sem alvo: '+old)
  const {default: assert}=await import('node:assert/strict')
  await assert.rejects(()=>recibos({[PERGUNTA]:original.replace(old,changed)}),{name:'AssertionError'})
}
console.log('Recibo de gravação: escolha, falha do banco, resposta perdida após commit, retry idempotente, duplo clique e quatro mutantes.')
if (process.argv.includes('--so-recibo')) process.exit(0)

const base = await regras()
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
const muda = (f: string, de: string, para: string) => { const s = ler(f); if (!s.includes(de)) throw new Error(`âncora sumiu em ${f}: ${de.slice(0, 60)}`); return { [f]: s.replace(de, para) } }
const mutantes: [string, Record<string, string>][] = [
  ['vista sem resposta não conta', muda(PERGUNTA, "    marcar(sessao.chave, 'vista') // uma vez por sessão de checkout: vista conta, mesmo sem resposta\n", '')],
  ['as duas origens com chaves diferentes', muda(PERGUNTA, 'const chave = chaveDaSessaoDeCheckout({ tier: o.tier ?? null, billing: o.billing ?? null, dia })', "const chave = chaveDaSessaoDeCheckout({ tier: 'retorno', billing: o.billing ?? null, dia })")],
  ['pergunta do modo compra monta escondida', muda('app/checkout/cancelled/page.tsx', "cancelledPrimary === 'checkout' ? <PerguntaSaidaCheckout", 'true ? <PerguntaSaidaCheckout')],
  ['cartão preso sem direito ao convite', muda(PERGUNTA, 'aoDecidir={(ok) => { if (!ok) setConviteNoCartao(false) }}', 'aoDecidir={() => {}}')],
  ['pergunta repete na mesma sessão', muda(PERGUNTA, '  if (jaPerguntado(chave)) return false\n', '')], // KINEO-CONVERSAO-A-0112: a chave da sessão vive em podePerguntar
  ['frase sai sem limpeza', muda(PERGUNTA, 'grava(\'outro\', limpaTextoLivre(texto) || undefined)', 'grava(\'outro\', texto || undefined)')],
  ['retorno sem checar checkout aberto', muda(PERGUNTA, 'if (!o || o.available !== true) {', 'if (!o) {')],
  ['retorno volta a flutuar por cima da página', muda(PERGUNTA, "? { position: 'relative', margin: '8px auto',", "? { position: 'fixed', bottom: 84, margin: '8px auto',")],
  ['convite ignora o filme já entregue', muda(CONVITE, 'if (!deveConvidarAoFilmeGratis(await r.json(), filmeGratisNaCaixa)) { aoDecidir?.(false); return }', 'await r.json()')],
  ['convite perde a ideia', muda(CONVITE, 'setConvite({ href: hrefDoConvite(ultimaIdeia), comIdeia: Boolean(ultimaIdeia) })', 'setConvite({ href: hrefDoConvite(null), comIdeia: Boolean(ultimaIdeia) })')],
  ['convite some do /pricing', muda('app/pricing/PricingClient.tsx', '<PricingFilmeGratisTopo signedIn={signedIn} paisComGratis={paisComGratis} semFilmes />', '')],
  ['faixa do /pricing convida sem a prova do servidor', muda('components/pricing/PricingFilmeGratisTopo.tsx', 'deveConvidarAoFilmeGratis(await r.json(), filmeGratisNaCaixa)', 'true')],
  ['tela de volta perde a pergunta no modo filme incluído', muda('app/checkout/cancelled/page.tsx', "{cancelledPrimary === 'first_delivery' && <PerguntaSaidaCheckout", "{false && <PerguntaSaidaCheckout")],
  // KINEO-CONVERSAO-A-0112
  ['home volta a ficar sem pergunta', muda('lib/growth/checkoutSaida3011.ts', 'const TELAS_SEM_PERGUNTA = [\n', "const TELAS_SEM_PERGUNTA = ['/', '/film-complete',\n")],
  ['pergunta acima da comparação', muda(PERGUNTA, ".has('film_complete')", ".has('missing_order')")],
  ['pergunta sobre o filme em outra tela', muda(PERGUNTA, ' || o?.filmComplete', '')],
  ['pergunta consulta a rota como o banner (cala com o x e com o filme grátis)', muda(PERGUNTA, 'fetch(`/api/stripe/checkout/resume?surface=${SUPERFICIE_DA_PERGUNTA}`', "fetch('/api/stripe/checkout/resume'")],
  ['visitante sem conta ignora a marca do clique de compra', muda(PERGUNTA, '      if (!aberto) return\n', '      return\n')],
  ['pergunta "o que faltou?" quando o checkout nem abriu', muda(PERGUNTA, "new URLSearchParams(window.location.search).has('checkout_error')", "new URLSearchParams(window.location.search).has('nunca_existe')")],
  ['tela de sucesso do visitante não apaga a marca', muda('lib/growth/checkoutSaida3011.ts', "return ['/checkout', '/login', '/signup', '/auth']", "return ['/checkout/success']")],
  ['plano não descansa depois de perguntado', muda(PERGUNTA, "  try { return !planoEmDescanso(localStorage.getItem(chaveDoPlanoPerguntado(tier, billing))) } catch { return false }", '  return true')],
  ['"sem checkout" consulta a cada navegação', muda(PERGUNTA, "    if (podePularAConsulta(lerSessao(CHAVE_SEM_CHECKOUT), aberto?.at ?? null)) return\n", '')],
  ['clique de compra não anula o atalho', muda('lib/growth/checkoutSaida3011.ts', "return !(typeof marcaEm === 'number' && marcaEm >= at)", 'return true')],
  ['atalho com a hora da resposta', muda(PERGUNTA, 'gravarSessao(CHAVE_SEM_CHECKOUT, String(inicio))', 'gravarSessao(CHAVE_SEM_CHECKOUT, String(Date.now() + 1))')],
  ['falha passageira vira atalho', muda(PERGUNTA, "if (o && (o.reason === 'none' || o.reason === 'stale' || o.reason === 'already_subscribed'))", 'if (o)')],
  ['tela de volta descansa 7 dias', muda(PERGUNTA, "      if (!jaPerguntado(chave)) setSessao({ chave, tier, billing })\n", "      if (podePerguntar(chave, tier, billing)) setSessao({ chave, tier, billing })\n")],
  ['pageshow não reconsulta', muda(PERGUNTA, 'if (e.persisted) setVoltaDoHistorico((n) => n + 1)', 'void e')],
  ['marca de compra não expira', muda('lib/growth/checkoutSaida3011.ts', ' || agora - o.at > VALIDADE_DO_CHECKOUT_ABERTO_MS', '')],
]
let vivos = 0
for (const [nome, fontes] of mutantes) {
  const e = await regras(fontes)
  if (!e.length) { vivos++; console.error('mutante VIVO: ' + nome) }
}
if (vivos) process.exit(1)
console.log(`ok · ${verdes} verificações verdes na base · ${mutantes.length}/${mutantes.length} mutantes mortos`)
