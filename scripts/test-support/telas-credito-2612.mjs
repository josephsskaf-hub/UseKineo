// KINEO-CREDITO-POR-SEGUNDO-2612 — as telas de verdade (planos, home, Studio, desenho e conta) desenhadas no servidor, com a regra do crédito que a página
// entregaria. Rede, navegador e enfeites são dublês; os números e os textos em volta deles são os do site.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { loader } = require('../../docs/recreate-0911/test-recreate.cjs')

/** Módulo de enfeite: qualquer componente só mostra o que recebe para mostrar, qualquer gancho devolve nada. */
const passa = ({ children, ...resto } = {}) => React.createElement(React.Fragment, null, children, ...Object.values(resto).filter(React.isValidElement))
const enfeite = (proprios = {}) => new Proxy({ __esModule: true, default: passa, ...proprios }, { get: (o, k) => (k in o ? o[k] : /^use[A-Z]/.test(String(k)) ? () => undefined : passa), has: () => true })
const DE_VERDADE = new Set(['pricing/TabelasDosPlanos', 'pricing/rotulosDoCartao', 'pricing/estilosDaPrevia', 'pricing/PlanoEmCartas', 'pricing/CreditosPorMotor', 'pricing/PlanValueStage', 'pricing/TwoProductsPricing', 'pricing/PlanFilmExample', 'homeZero/TamanhoDoFilme', 'homeZero/Planos', 'studio/StudioSimples', 'create/StudioNaMoldura', 'kidsCartoon/KidsCartoonTemplate'].map((c) => '@/components/' + c))
const semOferta = { monthly: { deadlineMs: null }, annual: { deadlineMs: null } }

export function telasDoCredito(trocas = {}, busca = '', proprios = {}) {
  const feitos = {
    react: { ...React, Suspense: passa },
    'next/navigation': { __esModule: true, useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push() {}, replace() {}, refresh() {} }), usePathname: () => '/' },
    'next/link': { __esModule: true, default: ({ prefetch, scroll, ...p }) => React.createElement('a', p) },
    '@/components/InterfaceLanguage': { __esModule: true, UiLabel: passa, useUiCopy: () => (en) => en, useInterfaceLanguage: () => 'en', InterfaceLanguageProvider: passa },
    '@/components/NaLingua': { __esModule: true, default: passa, useNaLingua: () => (x) => x },
    '@/lib/analytics': { __esModule: true, trackEvent: async () => true, trackClosedEvent: async () => true },
    '@/lib/supabase/client': { __esModule: true, createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } }) },
    '@/components/pricing/AnnualOfferCountdown': enfeite({ useWelcomeOffers: () => semOferta }),
    '@/components/pricing/usePrimeiroMes': enfeite({ usePrimeiroMes: () => 0, useMetadeDeJaneiro: () => 0, usePlanPercent: regular => () => regular }),
    // a casca do Studio só mostra o número que ela receberia para o botão
    '@/components/create/CaixaNovaDoFilme': enfeite({ default: ({ preco, c }) => React.createElement('p', null, `Generate ${preco} for ${c.duracao} s`) }),
    '@/components/conta/useContaCopy': enfeite({ useContaCopy: () => (en, v = {}) => en.replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m)) }),
    // a oferta grátis de verdade, com a mesma troca de número que o provedor do site faz
    get '@/components/FreeTierOfferProvider'() { const o = carrega('lib/freeTierOffer'), r = carrega('lib/credits/regraNaTela2701'); return enfeite({ useFreeTierOffer: () => o.ofertaNaRegra(o.getFreeTierOffer(), r.useRegraDaCompra()) }) },
    ...proprios,
  }
  const nome = (k) => (typeof k === 'string' && k.startsWith('components/') ? '@/' + k : k) // import por caminho relativo chega sem o '@/'
  const dubles = new Proxy({}, {
    getOwnPropertyDescriptor: (_o, k) => { const n = nome(k); return typeof n === 'string' && (n in feitos || (n.startsWith('@/components/') && !DE_VERDADE.has(n))) ? { configurable: true, enumerable: true, value: 1 } : undefined },
    get: (_o, k) => feitos[nome(k)] ?? enfeite(),
  })
  const carrega = loader(dubles, trocas)
  const texto = (html) => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim()
  /** `valor` = as regras que a página entrega; null = tela sem provedor em volta. */
  const tela = (arquivo, props, valor) => {
    const { RegrasDoCredito } = carrega('lib/credits/regraNaTela2701')
    const tela = React.createElement(carrega(arquivo).default, props)
    const corpo = arquivo === 'app/pricing/PricingClient'
      ? React.createElement(carrega('app/pricing/ConteudoDosPlanos').default, { regra: valor?.compra ?? carrega('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE }, tela)
      : tela
    return texto(renderToStaticMarkup(valor ? React.createElement(RegrasDoCredito, { valor }, corpo) : corpo))
  }
  const link = { mensal: '/a', anual: '/b' }
  return {
    carrega, tela,
    planos: (valor) => tela('app/pricing/PricingClient', { initialBilling: 'monthly' }, valor),
    /** A home inteira é do servidor: ela recebe a regra por propriedade, e os planos dela, pelo provedor. */
    textosDaHome: (regra) => tela('app/KineoLanding', { siteNovoActive: true, showFilmCartoonShowcase: true, ...(regra ? { regra } : {}) }, null),
    home: (valor) => tela('components/homeZero/Planos', { signedIn: false, links: { starter: link, basic: link, pro: link }, incluido: {} }, valor),
    studio: (valor, texto = '') => tela('components/create/StudioNaMoldura', { caixaNova: true, showRecreate: true, motor: 'seedance', campanha: 'x', entry: { visitor: false, confirmedCountry: false, text: texto, duration: 60 } }, valor),
    desenho: (valor) => tela('components/kidsCartoon/KidsCartoonTemplate', { accountId: null, moldura: (k) => React.createElement('p', null, `Make ${k.cost} for ${k.duration} s`) }, valor),
    conta: (valor, planTier = 'starter') => tela('app/(dashboard)/account/AccountClient', { email: 'a@exemplo.test', isPro: true, hasPaid: true, generationsUsed: 1, hasStripeCustomer: true, createdAt: null, planTier }, valor),
  }
}
