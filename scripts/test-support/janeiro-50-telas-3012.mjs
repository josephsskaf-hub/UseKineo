// JANEIRO-50-3012 — as telas que a revisão de 30/12 pediu: as que abrem o plano direto, ou levam aos planos, e em janeiro diziam só o preço cheio.
// Mesmas regras das outras (janeiro-50-3012.mjs, TELAS): componente de verdade, efeitos vivos, rotas da oferta de verdade. `todo` = o texto inteiro da peça, para procurar preço cheio solto.
// Fora de janeiro elas dizem a mensalidade, como sempre (`soJaneiro`).
import fs from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')

export const PEDIDO = '99999999-2222-4333-8444-555555555555', RASCUNHO = 'aaaaaaaa-2222-4333-8444-555555555555'

export function maisTelas({ aba, h, limpo, valores, dentro, filme, PLANOS }) {
  const nada = () => null, inteira = (a) => limpo(a.texto(a.achar((p) => p['data-raiz'] === 1)[0]))
  const video = (agora) => ({ id: filme, title: 'Boat', topic: 'A boat', prompt: 'A boat', script: '', status: 'completed', video_url: 'https://x.test/a.mp4', thumbnail_url: null, created_at: new Date(agora - 86_400_000).toISOString(), duration: 15, quality_mode: 'fast', credits_used: 0, quality_score: null })
  /** O gancho que a tela usa; o código de antes não tinha. */
  const metadeDe = (a) => a.m('components/pricing/usePrimeiroMes').useMetadeDeJaneiro ?? (() => 0)
  /** O 1º valor de um trecho é o que a compra cobra hoje. */
  const um = (t, todo = t) => (valores(t).length ? { starter: { hoje: valores(t)[0], fala: null, texto: t, todo } } : null)
  const linhas = (a, pred) => { const r = {}; a.achar(pred).forEach((l, i) => { const t = limpo(a.texto(l)); r[PLANOS[i]] = { hoje: valores(t.replace(/^.*?(?=\$)/, ''))[0], fala: null, texto: t, todo: t } }); return Object.keys(r).length ? r : null }

  return {
    'biblioteca: depois do 1º filme': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/history', prepara: (tab) => { tab.m('lib/proximoEpisodioCliente').useProximoEpisodioEmVoo = nada } })
      await a.monta(h(a.m('app/(dashboard)/history/HistoryClient').default, { videos: [video(Date.now())], snapshotTime: Date.now(), actor: srv.user.id }))
      const b = a.achar((p, t) => t === 'button' && /^(See|Continue with) Starter · /.test(limpo(a.texto(p.children))))[0]
      const r = b ? um(limpo(a.texto(b)), limpo(a.texto(a.achar((p, t) => t === 'section' && p['aria-label'] === 'Create your second Short')[0] ?? b))) : null
      return a.fecha().then(() => r)
    } },
    'biblioteca: filme aberto': { so: 'conta', soJaneiro: true, async le(srv, o) {
      // a caixa do filme abre com um toque: o botão do Starter fica dentro dela
      const a = await aba(srv, { ...o, caminho: '/history', prepara: (tab) => { tab.m('lib/proximoEpisodioCliente').useProximoEpisodioEmVoo = nada; tab.m('components/FilmPreviewDialog').default = ({ children }) => h('div', { 'data-caixa': 1 }, children) } })
      await a.monta(h(a.m('app/(dashboard)/history/HistoryClient').default, { videos: [video(Date.now())], snapshotTime: Date.now(), actor: srv.user.id }))
      a.achar((p) => p.id === 'v-' + filme && typeof p.onClick === 'function')[0].props.onClick({}); await a.assenta()
      const b = a.achar((p, t) => t === 'button' && /Start Starter for/.test(limpo(a.texto(p.children))))[0], t = b && limpo(a.texto(b))
      return a.fecha().then(() => (b ? um(t) : null))
    } },
    'meus vídeos': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/my-videos' }); await a.monta(h(a.m('app/(dashboard)/my-videos/MyVideosClient').default, { videos: [video(Date.now())] }))
      const b = a.achar((p, t) => t === 'button' && /^Unlock clean exports/.test(limpo(a.texto(p.children))))[0], t = b && limpo(a.texto(b))
      return a.fecha().then(() => (b ? um(t, t + ' | ' + b.props.title) : null))
    } },
    'anúncio: planos depois da amostra': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const antes = srv.rede, responde = (status, corpo) => ({ ok: status < 400, status, json: async () => corpo })
      srv.rede = async (url, init) => (String(url).startsWith('/api/ads/v2/status') ? responde(200, { order_id: PEDIDO, status: 'delivered', stage: 'chosen', sample: true, video: { video_url: 'https://x.test/a.mp4' } })
        : url === '/api/ads/v2/cena' ? responde(402, { error: 'insufficient_credits', balance: 0 }) : antes(url, init))
      const a = await aba(srv, { ...o, caminho: '/ads/v2', busca: '?order=' + PEDIDO + '&upgrade=1', prepara: (tab) => { tab.m('components/billing/BuyCreditsEntry').default = ({ fallback }) => fallback; tab.m('components/Kling4PaidNotice').useKling4PaidAvailability = nada } })
      await a.monta(h(a.m('app/(dashboard)/ads/v2/AdsV2Escolha').default, { lang: 'en', entry: 'product', ownerKey: srv.user.id, resume: true, sampleAvailable: true, initialSample: true, balance: 0 })); await a.assenta()
      await o.relogio?.toca(30_000, a.assenta); await a.assenta(); await a.assenta() // a tela confere o pedido, e a compra pedida no link abre os planos
      const r = {}
      for (const c of a.achar((p, t) => t === 'article' && p.className === 'ace-plan')) {
        const t = limpo(a.texto(c)), href = dentro(c, (_p, x) => x === 'a')[0].props.href, plano = new URL(href, 'https://x.test').searchParams.get('tier')
        r[plano] = { hoje: valores(t)[0], fala: null, texto: t, todo: t, href }
      }
      srv.rede = antes
      return a.fecha().then(() => (r.starter ? r : null))
    } },
    'versão completa, em reais': { so: 'conta', soJaneiro: true, soMoeda: 'brl', async le(srv, o) {
      const a = await versao(srv, o, {}), t = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'film15-full-version-first-month')[0] ?? '')), linha = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'film15-full-version-billing')[0] ?? ''))
      return a.fecha().then(() => { const r = um(t); if (r) r.starter.linha = linha; return r }) // `linha` = a mensalidade embaixo do botão, que tem de estar na mesma moeda
    } },
    'versão completa, em turco': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await versao(srv, o, { lingua: 'tr' }), t = limpo(a.texto(a.achar((p) => p['data-kineo'] === 'film15-full-version-billing')[0] ?? '')), todo = inteira(a)
      return a.fecha().then(() => um(t, todo))
    } },
    'pedido do filme guardado': { so: 'conta', soJaneiro: true, async le(srv, o) {
      // a página do pedido sem o filme de origem: só a linha do plano e o botão de pagar
      const antes = srv.rede; srv.rede = async (url, init) => (String(url).startsWith('/api/film-complete/status') ? { ok: true, status: 200, json: async () => ({ intentId: PEDIDO, state: 'awaiting_payment' }) } : antes(url, init))
      const a = await aba(srv, { ...o, caminho: '/film-complete', busca: '?intent=' + PEDIDO + '&cancelled=1' }); await a.monta(h(a.m('app/film-complete/page').default)); await a.assenta()
      const t = limpo(a.texto(a.achar((p, x) => x === 'p' && /Starter/.test(limpo(a.texto(p.children))) && valores(limpo(a.texto(p.children))).length > 0)[0] ?? '')); srv.rede = antes
      return a.fecha().then(() => um(t))
    } },
    'sem crédito nas imagens': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/images' }); await a.monta(h(a.m('components/OutOfCreditsPlansModal').default, { product: 'images', unitCost: 2, credits: 0, plan: 'free', madeThisSession: 1, onClose() {} }))
      const r = linhas(a, (p) => 'data-plan-row' in p); return a.fecha().then(() => r)
    } },
    'sem crédito na foto animada': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/animate', prepara: (tab) => { tab.m('components/billing/BuyCreditsEntry').default = ({ fallback }) => fallback } })
      await a.monta(h(a.m('app/(dashboard)/animate/AnimateClient').default, { isLoggedIn: true, userId: srv.user.id })); await a.assenta()
      const parede = a.achar((p) => 'data-animate-paywall' in p)[0], r = parede && linhas(a, (p, x) => x === 'div' && p.style?.justifyContent === 'space-between' && /^(Starter|Creator|Studio) /.test(limpo(a.texto(p.children))) && dentro(parede, (q) => q === p).length > 0)
      return a.fecha().then(() => r ?? null)
    } },
    'estúdio de avatar sem crédito': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/avatar' }); await a.monta(h(a.m('app/(dashboard)/avatar/AvatarStudioClient').default, { isLoggedIn: true })); await a.assenta()
      const t = limpo(a.texto(a.achar((p, x) => x === 'a' && p.href === '/pricing' && /get credits from/.test(limpo(a.texto(p.children))))[0] ?? '')); return a.fecha().then(() => um(t))
    } },
    'cartão depois da entrega': { so: 'conta', soJaneiro: true, async le(srv, o) { return simples(srv, o, '/studio/create', 'components/premiere/FilmDeliveryPlanOffer', { currency: 'usd', region: 'standard', canContinue: true }) } },
    'cartão na espera do 1º filme': { so: 'conta', soJaneiro: true, async le(srv, o) { return simples(srv, o, '/studio/create', 'components/premiere/FirstFilmWaitOffer', { currency: 'usd', region: 'standard' }) } },
    'página da foto que vira vídeo': { soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/ai-photo-to-video' }); await a.monta(h(a.m('app/ai-photo-to-video/PhotoToVideoHeroCta').default, { summary: a.m('lib/seo/photoToVideo1012').photoToVideoPlanSummary() }))
      const t = limpo(a.texto(a.achar((p, x) => x === 'a' && String(p.href).startsWith('/pricing'))[0] ?? '')), todo = inteira(a); return a.fecha().then(() => um(t, todo))
    } },
    'qual plano me serve': { soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/pricing' }), toca = (r) => a.tab.clicar((p, x) => x === 'button' && r.test(limpo(a.texto(p.children))), String(r)); await a.monta(h(a.m('components/checkout/ValorNoCheckout').PlanFinder))
      await toca(/^Which plan fits me/)
      a.achar((p, x) => x === 'button' && p.className === 'vnc-opt')[0].props.onClick(); await a.assenta(); await toca(/^15 seconds$/); await toca(/best value$/); await a.assenta()
      const c = a.achar((p) => p.className === 'vnc-out')[0], t = limpo(a.texto(a.achar((p) => p.className === 'vnc-plan')[0] ?? '')), plano = c?.props['data-tier']; return a.fecha().then(() => (plano ? { [plano]: { hoje: valores(t)[0], fala: null, texto: t, todo: t } } : null))
    } },
    'plano sob medida': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/studio/create' }), Cartao = a.m('components/growth/PlanFitCard').default, usa = metadeDe(a)
      await a.monta(h(() => h(Cartao, { quality: 'cinematic_ai', seconds: 60, accountCohort: 'free', currency: 'usd', januaryPercent: usa(), exposureKey: 'k', checkoutPending: null, checkoutError: null, verifyEligibility: async () => true, onCheckout: () => true })))
      const b = a.achar((p, x) => x === 'button' && /^Start (Starter|Creator|Studio) — /.test(limpo(a.texto(p.children))))[0], t = limpo(a.texto(b ?? '')), plano = { Starter: 'starter', Creator: 'basic', Studio: 'pro' }[t.split(' ')[1]], todo = inteira(a)
      return a.fecha().then(() => (plano ? { [plano]: { hoje: valores(t)[0], fala: null, texto: t, todo } } : null))
    } },
    'quanto o plano rende no próximo episódio': { so: 'conta', soJaneiro: true, async le(srv, o) {
      const a = await aba(srv, { ...o, caminho: '/studio/create' }), Valor = a.m('components/growth/MrrEpisodeValue').default, usa = metadeDe(a); await a.monta(h(() => h(Valor, { eligible: true, quality: 'cinematic_ai', seconds: 15, januaryPercent: usa() }, h('i', null, 'x'))))
      const t = limpo(a.texto(a.achar((p) => 'data-mrr-episode-value' in p)[0] ?? '')); return a.fecha().then(() => um(t))
    } },
    'filme pronto: botões do Starter': { so: 'conta', soJaneiro: true, async le(srv, o) {
      // As contas e as frases de GenerateClient, tiradas do arquivo dele: a tela inteira não cabe aqui.
      const f = 'app/(dashboard)/generate/GenerateClient.tsx', fonte = (o.fontes?.[f] ?? fs.readFileSync(f, 'utf8')).replace(/\r\n/g, '\n')
      const pega = (de, ate) => { const i = fonte.indexOf(de), j = fonte.indexOf(ate, i); if (i < 0 || j < 0) throw new Error('âncora: ' + de); return fonte.slice(i, j) }
      const conta = pega('  const postVideoHasIntro = postVideoCurrency\n', '\n  // ═══'), gemeo = pega('  const cleanDownloadTwinCopy = ', '\n'), depois = pega('  const downloadUpsellCopyNow = downloadUpsellCopy({', '\n  })\n') + '\n  })\n'
      const botao = pega('`Start Starter${postVideoIntroPrice', '`}\n') + '`', de = pega('`This exact video, clean — from ${postVideoIntroPrice', '\n'), modal = pega('`Start Starter${postVideoIntroPrice ? ` — ${postVideoIntroPrice}` : \'\'} · ', '}\n')
      const planos = [...fonte.matchAll(/(?:Plans start at|plans start at)\{?'? ?'?\}?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\/month for/g)].map((m) => m[1])
      const js = ts.transpileModule(`${conta}\n${gemeo}\n${depois}\nreturn { nota: postVideoPriceNote, botao: ${botao}, desde: ${de}, modal: ${modal}, gemeo: cleanDownloadTwinCopy.title, baixou: downloadUpsellCopyNow.button, planos: [${planos.map((p) => '`Plans start at ${' + p + '}/month`').join(', ')}] }`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText
      const a = await aba(srv, { ...o, caminho: '/studio/create' }), P = a.m('lib/checkoutPricing'), usa = metadeDe(a), mods = [P, a.m('lib/growth/cleanDownloadTwin'), a.m('lib/growth/downloadUpsell'), a.m('lib/billing/monthlyFirstMonthOffer')]
      try { mods.push(a.m('lib/billing/precoDoMes3012')) } catch { /* o código de antes não tem */ }
      const nomes = { postVideoCurrency: 'usd', postVideoRegion: 'standard', cleanExportRebuildReady: true, lastFastRenderRef: { current: {} }, TIER_CREDITS: P.TIER_CREDITS, STARTER_PLAN_FACTS: { priceLabel: P.formatCheckoutMoney('usd', P.TIER_PRICES.starter.usd) } }
      await a.monta(h(() => { const amb = { ...Object.assign({}, ...mods), ...nomes, metadeDeJaneiro: usa() }, chaves = Object.keys(amb).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default'); return h('p', { 'data-x': 1 }, JSON.stringify(new Function(...chaves, js)(...chaves.map((k) => amb[k])))) }))
      const r = JSON.parse(a.texto(a.achar((p) => p['data-x'] === 1)[0])), frases = [r.nota, r.botao, r.desde, r.modal, r.gemeo, r.baixou, ...r.planos], hoje = [...new Set(frases.map((t) => valores(t)[0]))]
      return a.fecha().then(() => ({ starter: { hoje: hoje.length === 1 ? hoje[0] : NaN, fala: null, texto: frases.join(' | '), todo: frases.join(' | '), frases: frases.length } }))
    } },
  }

  async function versao(srv, o, { lingua }) {
    const a = await aba(srv, { ...o, caminho: '/studio/create', prepara: (tab) => { tab.m('components/growth/ContinuacaoDoFilme').useContinuacao = () => ({ state: 'none', scenes: [], porta: false }); if (lingua) tab.m('components/InterfaceLanguage').useInterfaceLanguage = () => lingua } })
    await a.monta(h(a.m('components/FilmReadyFullVersionUpsell').default, { videoId: filme, actor: srv.user.id, umaOferta: true, freeFilmSeconds: 15 }))
    return a
  }
  async function simples(srv, o, caminho, peca, props) { const a = await aba(srv, { ...o, caminho }); await a.monta(h(a.m(peca).default, props)); const t = inteira(a); return a.fecha().then(() => um(t)) }
}
