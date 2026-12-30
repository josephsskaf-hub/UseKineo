import { createHash } from 'node:crypto' // KINEO-PRICING-CONFIANCA-3011
// Recortes intencionais da varredura de 19/11, gerados do diff sobre a main.
// Cada troca precisa encontrar exatamente um alvo na referência histórica.
export function comVarreduraHome1911(fonte) {
  return aplicar(fonte, [
    [
      "import { TIER_CREDITS, TIER_PRICES } from '@/lib/checkoutPricing' // KINEO-AEO-PRICE-TRUTH-2026-08-19",
      "import { formatCheckoutMoney, TIER_CREDITS, TIER_PRICES } from '@/lib/checkoutPricing' // KINEO-AEO-PRICE-TRUTH-2026-08-19"
    ],
    [
      "              <tr><td><UiLabel>Starting price</UiLabel></td><td className=\"us\" data-label=\"Kineo\">{usdPrice(TIER_PRICES.starter.usd)}<UiLabel>/mo</UiLabel></td><td data-label=\"OpusClip\">$15/mo</td><td data-label=\"HeyGen\">$29/mo</td><td data-label=\"Submagic\">$19/mo</td></tr>",
      "              <tr><td><UiLabel>Starting price</UiLabel></td><td className=\"us\" data-label=\"Kineo\">{formatCheckoutMoney('usd', TIER_PRICES.starter.usd)}<UiLabel>/mo</UiLabel></td><td data-label=\"OpusClip\">$15/mo</td><td data-label=\"HeyGen\">$29/mo</td><td data-label=\"Submagic\">$19/mo</td></tr>"
    ]
  ])
}

export function comVarreduraRecreate1911(fonte) {
  return aplicar(fonte, [
    [
      "import SiteSettingsMenu from '@/components/SiteSettingsMenu'",
      "import PublicSiteHeader from '@/components/PublicSiteHeader'\nimport SiteSettingsMenu from '@/components/SiteSettingsMenu'"
    ],
    [
      "import { RECREATE_FORMATS, recreateFormat, type RecreateFormat } from '@/lib/recreate/formats'",
      "import { RECREATE_FORMATS, recreateAutumnTemplatesLast, recreateFormat, type RecreateFormat } from '@/lib/recreate/formats'"
    ],
    [
      "        <div className=\"rc-grid\">{gradeSemParecidosJuntos(catalog).map((f, index) => <article key={f.id} className={`rc-card ${index % 4 === 1 ? 'rc-card-short' : ''} ${selected?.id === f.id ? 'rc-card-selected' : ''}`}>",
      "        <div className=\"rc-grid\">{recreateAutumnTemplatesLast(gradeSemParecidosJuntos(catalog)).map((f, index) => <article key={f.id} className={`rc-card ${index % 4 === 1 ? 'rc-card-short' : ''} ${selected?.id === f.id ? 'rc-card-selected' : ''}`}>"
    ],
    [
      "    <header className={createTabs ? 'rc-nav ct-nav' : 'rc-nav'}><Link href=\"/\" className=\"rc-brand\" onClick={currentFlow ? leaveFlow : undefined}><KineoBrandIcon size={28} /><span>Kineo</span></Link>{createTabs ? <CreateTabs active=\"recreate\" {...(currentFlow ? { recreateHref: flowBasePath } : {})} /> : <Link href={currentFlow ? flowBasePath : '/recreate'} onClick={e => { if (editingDisabled) e.preventDefault(); else if (currentFlow) leaveFlow(e) }}>Recreate</Link>}{createTabs ? <CreateNavConta /> : <SiteSettingsMenu signedIn={signedIn} />}</header>",
      "    {currentFlow && flowBasePath === '/recreate' && !selected && !createTabs\n      ? <PublicSiteHeader signedIn={signedIn} currentPath=\"/recreate\" signupHref=\"/signup?redirect=%2Frecreate\" />\n      : <header className={createTabs ? 'rc-nav ct-nav' : 'rc-nav'}><Link href=\"/\" className=\"rc-brand\" onClick={currentFlow ? leaveFlow : undefined}><KineoBrandIcon size={28} /><span>Kineo</span></Link>{createTabs ? <CreateTabs active=\"recreate\" {...(currentFlow ? { recreateHref: flowBasePath } : {})} /> : <Link href={currentFlow ? flowBasePath : '/recreate'} onClick={e => { if (editingDisabled) e.preventDefault(); else if (currentFlow) leaveFlow(e) }}>Recreate</Link>}{createTabs ? <CreateNavConta /> : <SiteSettingsMenu signedIn={signedIn} />}</header>}"
    ]
  ])
}

const IMPORT_MENU_ANTIGO = "import SiteSettingsMenu from '@/components/SiteSettingsMenu'"
const IMPORT_CABECALHO = "import PublicSiteHeader from '@/components/PublicSiteHeader'"
const PRICING_NAV_ANTIGA = `      {/* ───────── Top Nav (simple) ───────── */}
      <nav className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--card)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <KineoBrandIcon size={32} />
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-extrabold tracking-tight text-[var(--text)]">
                Kineo
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <SiteSettingsMenu />
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card2)] transition"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </nav>`

// KINEO-PRICING-CONFIANCA-3011 [dono 30/11 "aumentar fluxo, cadastros e compras"; revisor independente da CEO: PODE IR com 3 consertos,
// aplicados] — a /pricing de confiança mexe em muitas linhas de texto e montagem (faixa do filme grátis, moeda por país, acordeão por motor,
// provas, tempo medido), nenhuma de preço, checkout ou ordem dos planos; foi revisada inteira. Exceção por CONTEÚDO EXATO, como a rota de
// prévia acima: só ESTA main revisada (c751df1ad) → só ESTA versão revisada. Qualquer outra base ou qualquer byte a mais volta à regra.
const PRICING_CONFIANCA_3011 = {
  base: '2eeb175e48c6f8bfe75cdc359281b7a4ffed31a08dea334632332362254d8b06',
  revisada: '45ae33aa3139403a5ea372205651d1f81a5afc9bc8eba6493fe6c15461576dca',
}
// PRECOS-LIMPO-2312 [dono 23/12: limpar o fim da /pricing] — os detalhes entram numa gaveta só, sem mudar preço, checkout nem ordem dos planos.
// Mesma exceção por conteúdo exato: só esta main, só esta versão revisada.
const PRICING_LIMPO_2312 = {
  base: '0cb9cd7c27356d38db5c2bedea8d76666ed763f6fc042be204d86bbfa4146868',
  revisada: 'f3a47486d70130f8d609d2466bbba124323ae3c6f6cbde28a439430249f5e072',
}
// NATAL-2312 [dono 23/12: "A, 30% no mês"] — só o nome da oferta na linha do prazo.
const PRICING_NATAL_2312 = {
  base: PRICING_LIMPO_2312.revisada,
  revisada: 'c60264485d0ad82105747416a608d8708eca6423e82ca54690ccdcf448371005',
}
const sha256 = (s) => createHash('sha256').update(s).digest('hex')

// JANEIRO-50-3012 [dono 30/12: metade do 1º mês em janeiro] — o percentual, a conta do 1º mês e o nome da oferta passam a vir da resposta do servidor. Preço de lista, checkout e
// ordem dos planos não mudam (scripts/test-janeiro-50-3012.mjs compara a tela inteira com a de antes). Mesma exceção por conteúdo exato: só esta main, só esta versão.
const PRICING_JANEIRO_3012 = { base: '4ed6403008f7ad2dfab631165ed382e0d844b29327b376e181b64aa3e0484b19', revisada: 'f4ba4ce797130aef87ecc727224d06cc8267a5e002c04109b44e1408fe2d9705' }
const PRICING_TEMPORADA_2612 = { base: '1faaede94c34b8ecd70c8176e02ac5861e53cad1de011403efd043267a93de8d', revisada: '8e67f0fb8be3c3918db749161b9f4c02af427564a84684188907ab16045b686d' }
export function pricingPreservado1911(base, atual) {
  if (base === null) return false
  if (sha256(base) === PRICING_JANEIRO_3012.base && sha256(atual) === PRICING_JANEIRO_3012.revisada) return true
  if (sha256(base) === PRICING_TEMPORADA_2612.base && sha256(atual) === PRICING_TEMPORADA_2612.revisada) return true // a porta da temporada: um import, uma prop e uma linha abaixo dos cartões
  if (sha256(base) === PRICING_NATAL_2312.base && sha256(atual) === PRICING_NATAL_2312.revisada) return true
  if (sha256(base) === PRICING_LIMPO_2312.base && sha256(atual) === PRICING_LIMPO_2312.revisada) return true
  if (sha256(base) === PRICING_CONFIANCA_3011.base && sha256(atual) === PRICING_CONFIANCA_3011.revisada) return true // KINEO-PRICING-CONFIANCA-3011
  // KINEO-ATAQUE-CHECKOUT-3011 [dono 30/11: "Sim pode ser tudo junto"] — o convite "Faça seu filme grátis antes de decidir" pode entrar
  // só com ESTE import e ESTA linha montada (uma vez cada); preço, checkout e ordem dos planos seguem conferidos byte a byte abaixo.
  const importConvite = "import ConviteFilmeGratisAntes from '@/components/checkout/ConviteFilmeGratisAntes' // KINEO-ATAQUE-CHECKOUT-3011\n"
  const linhaConvite = '        <ConviteFilmeGratisAntes superficie="pricing" />{/* KINEO-ATAQUE-CHECKOUT-3011 — quem ainda tem o filme grátis e nenhum filme pronto: faça antes de decidir; os planos seguem logo abaixo, clicáveis */}\n'
  if (!base.includes(importConvite) && atual.split(importConvite).length === 2 && atual.split(linhaConvite).length === 2) atual = atual.replace(importConvite, '').replace(linhaConvite, '')
  // The Studio text may change only at these copy and display points.
  // Every checkout, price calculation and ordering line remains protected.
  const semTextoStudio = base.includes("import { studioIncludedPerks }") ? atual : atual
    .replace("import { studioIncludedPerks } from '@/lib/pricingStudioBenefits'\n", '')
    .replace("import { PLAN_VALUE_STAGE_CSS, PlanValueCard, StudioFilmCounts, isPlanValuePalette, type PlanValuePalette, type PlanValueTier }", "import { PLAN_VALUE_STAGE_CSS, PlanValueCard, isPlanValuePalette, type PlanValuePalette, type PlanValueTier }")
    .replace("function PricingClient({ initialBilling = 'annual', watchPreview = false, characterLimits }: {", "function PricingClient({ initialBilling = 'annual', watchPreview = false }: {")
    .replace("  const watchPricing = WATCH_PRICING_PUBLIC || watchPreview\n  const studioPerks = studioIncludedPerks(characterLimits?.pro)", "  const watchPricing = WATCH_PRICING_PUBLIC || watchPreview")
    .replace("      videosPerMonth: filmsAndScenes('pro'),", "      outcome: `Every available engine — Kling 3, MiniMax H3, MiniMax H3 Turbo${AVATAR_PUBLIC ? ', Avatar' : ''} — plus 2 free HD enhances a month.`, // KINEO-CONSENTIMENTO-1610: saiu a promessa de armazenamento eterno (sem garantia) · KINEO-MOTOR-EM-MANUTENCAO-2026-09-15 · KINEO-FILME-GRATIS-15S-2026-09-29 (motor de stock fora do catálogo): Omni pausado não se vende · KINEO-H3-DE-VOLTA-2026-09-22\n      videosPerMonth: filmsAndScenes('pro'),\n      storageLine: 'Unlimited projects · files stay while your account is active', // KINEO-CONSENTIMENTO-1610")
    .replace("                          ...(p.tier === 'pro' ? studioPerks : []),", "                          ...(p.tier === 'pro' ? ['2 free HD enhances a month'] : []),")
    .replace("                {p.tier === 'pro' ? (\n                  <div className=\"mt-3 text-[13px] text-[var(--muted)]\">\n                    <p>{studioPerks.join(' · ')}</p>\n                    <StudioFilmCounts />\n                  </div>\n                ) : 'outcome' in p && p.outcome ? (", "                {'outcome' in p && p.outcome ? (")
  // The plan entry may add just this import and this complete, mounted block.
  const importEntrada = "import PricingPlanEntry from '@/components/pricing/PricingPlanEntry'\n"
  const blocoEntrada = "        {!planSwitch.subscribed && (watchPricing || audience === 'individual') && (\n          <PricingPlanEntry billing={billing} currency={displayCurrency} region={resolvedRegion}\n            settlement={settlementCurrency} creatorFirst={watchPricing}\n            onChoose={tier => {\n              setSelectedTier(tier)\n              void trackEvent('pricing_plan_selected', { tier, billing, placement: 'plan_entry' })\n            }} />\n        )}\n"
  const entradaCompleta = !base.includes(importEntrada) && semTextoStudio.split(importEntrada).length === 2 &&
    semTextoStudio.split(blocoEntrada).length === 2
  const semEntrada = entradaCompleta ? semTextoStudio.replace(importEntrada, '').replace(blocoEntrada, '') : semTextoStudio
  const cabecalho = base.includes(IMPORT_CABECALHO) ? base : aplicar(base, [
    [IMPORT_MENU_ANTIGO, IMPORT_CABECALHO],
    ["import KineoBolt, { KineoBoltText, KineoBrandIcon } from '@/components/KineoBolt'", "import KineoBolt, { KineoBoltText } from '@/components/KineoBolt'"],
    [PRICING_NAV_ANTIGA, '      <PublicSiteHeader signedIn={signedIn ?? undefined} currentPath="/pricing" />'],
  ])
  if (semEntrada === cabecalho) return true
  // A montagem da recarga do assinante fica logo após a tabela de comparação.
  // Só estas linhas são permitidas. O restante ainda tem de bater byte a byte.
  const recarga = aplicar(cabecalho, [
    ["import TwoProductsPricing from '@/components/pricing/TwoProductsPricing' // KINEO-PRECOS-DOIS-PRODUTOS-2026-10-05", "import PricingAccountCredits from '@/components/pricing/PricingAccountCredits'\nimport { ACCOUNT_MENU_MAY_RENDER } from '@/lib/ui/unifiedAccountMenu'\nimport TwoProductsPricing from '@/components/pricing/TwoProductsPricing' // KINEO-PRECOS-DOIS-PRODUTOS-2026-10-05"],
    ["        {PRECOS_DOIS_PRODUTOS_PUBLIC ? <details className=\"pricing-compare mx-auto mt-10 max-w-4xl\"><summary className=\"cursor-pointer text-center text-[14px] font-semibold text-[var(--muted)]\">Compare what each engine costs</summary><TwoProductsPricing /></details> : null}{/* KINEO-PRICING-LIMPO-0411 — 1.400 px de tabela a um clique */}", "        {PRECOS_DOIS_PRODUTOS_PUBLIC ? <details className=\"pricing-compare mx-auto mt-10 max-w-4xl\"><summary className=\"cursor-pointer text-center text-[14px] font-semibold text-[var(--muted)]\">Compare what each engine costs</summary><TwoProductsPricing /></details> : null}{/* KINEO-PRICING-LIMPO-0411 — 1.400 px de tabela a um clique */}\n        {ACCOUNT_MENU_MAY_RENDER && <PricingAccountCredits signedIn={signedIn} />}"],
  ])
  return semEntrada === recarga
}

function aplicar(fonte, trocas) {
  return trocas.reduce((texto, [antes, depois]) => {
    if (texto.split(antes).length !== 2) throw new Error('VARREDURA-1911 sem alvo único: ' + antes.slice(0, 90))
    return texto.replace(antes, () => depois)
  }, fonte)
}
