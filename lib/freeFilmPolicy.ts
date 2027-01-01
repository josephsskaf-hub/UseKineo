import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-LLMS-K4-2910
// KINEO-FILME-GRATIS-POR-PAIS-2026-09-29 — o interruptor da "saída B" do fundador (29/09: "vou sair na saída B").
//
// A decisão: o filme grátis (o trial de 10 créditos) passa a ser SÓ para país rico. O dado que sustenta: em 30 dias,
// 0 pagantes vieram de BR e MX, e os cadastros de países de renda baixa consomem fal sem nunca virar assinatura.
// Quem fica fora nasce com trial_status='region_paid_only' e 0 crédito (lib/reverseTrial.ts): a tela e a rota já
// recusam render de IA sem saldo, e a varredura de trial órfão (que só lê trial_status NULL) não o recredita.
//
// ⛔ POR QUE NASCEU EM 'todos': uma conta 'region_paid_only' continuava sendo plano grátis — passava pela cota
// semanal de Kineo 1 (compose isFreePlanFast) e pelo "1º filme" com clipes de IA da generate-video-fast. Ordem
// cumprida: E1 → E2a (15 s) → E2b (entrada no Seedance) → E3 (textos) → E4 (KINEO-E4-SAIDA-B-2026-09-29).
// ✅ E4 LIGA A B: a cota de Kineo 1 morreu (lib/freeTierOffer ON_OFFER.limit=0), o Kineo 1 grátis é recusado no
// servidor ANTES de qualquer fornecedor (lib/kineo1Gate.ts, na generate-video-fast e no compose free-plan-fast), e a
// cota semanal nova (1 Seedance 15 s, lib/freeWeeklyFilm.ts) só vale para país desta lista e nunca para
// 'region_paid_only'. scripts/test-e4-saida-b-cota-seedance-2026-09-29.mjs prova as três coisas executando o código.
// Contas que já existem não perdem nada: a régua só age na CONCESSÃO do trial (lib/reverseTrial.ts).
//
// Módulo PURO (sem env, sem banco, sem import) — o servidor e os guardiões leem a mesma régua.
export type FreeFilmPolicy = 'todos' | 'pais_rico'

export const FREE_FILM_POLICY: FreeFilmPolicy = 'pais_rico'

/**
 * ISO-3166 alfa-2 dos países que recebem o filme grátis sob 'pais_rico'. Alta renda: América do Norte anglófona,
 * Reino Unido/Irlanda, Oceania, União Europeia + EEE + Suíça, Ásia rica e Golfo + Israel.
 * MX ficou fora de 29/09 a 04/11/2026 (0 pagantes em 30 dias); voltou no teste KINEO-PAISES-5-0411. BR voltou em 03/10 por decisão do fundador (KINEO-BRASIL-VOLTA-2026-10-03).
 * Mudar a lista é decisão do fundador.
 */
export const PAISES_FILME_GRATIS: readonly string[] = [
  // América do Norte, Reino Unido e Irlanda, Oceania
  'US', 'CA', 'GB', 'IE', 'AU', 'NZ',
  // União Europeia
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  // EEE e Suíça
  'NO', 'IS', 'LI', 'CH',
  // Ásia rica
  'JP', 'KR', 'SG', 'HK', 'TW',
  // Golfo e Israel
  'AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IL',
  'BR', // KINEO-BRASIL-VOLTA-2026-10-03 — fundador (03/10): o Brasil vende (checkout em reais, Kineo Empresas). Reverter = apagar esta linha.
  'AR', // KINEO-ARGENTINA-0411 — fundador (04/11): "libera pra argentina o trial". Reverter = apagar esta linha.
  // KINEO-PAISES-5-0411 — fundador (04/11): "libera os 5 países". Teste até 03/01/2027: mantém com 1 pagante ou 3 idas ao pagamento; reverter = apagar a linha do país.
  'ZA', // KINEO-PAISES-5-0411 — África do Sul
  'TR', // KINEO-PAISES-5-0411 — Turquia
  'MX', // KINEO-PAISES-5-0411 — México (estava fora desde 29/09; o fundador trouxe de volta para o teste)
  'MY', // KINEO-PAISES-5-0411 — Malásia
  'PR', // KINEO-PAISES-5-0411 — Porto Rico
]

/**
 * KINEO-PAISES-FECHO-0101 — fundador (01/01/2027): conta NOVA destes países não recebe mais o filme grátis.
 * Eles continuam em PAISES_FILME_GRATIS: quem já tem conta mantém o conserto de cena, a cota da semana e as ofertas.
 */
export const SEM_FILME_PARA_CONTA_NOVA_0101: readonly string[] = ['AR', 'TR', 'MX', 'MY']
/** Os países em que uma conta nova recebe o filme grátis. Use em toda promessa a visitante. */
export const PAISES_FILME_GRATIS_CONTA_NOVA: readonly string[] = PAISES_FILME_GRATIS.filter((c) => !SEM_FILME_PARA_CONTA_NOVA_0101.includes(c))

/** Status gravado em profiles.trial_status para quem ficou fora do filme grátis (texto livre, sem CHECK no banco). */
export const REGION_PAID_ONLY_TRIAL_STATUS = 'region_paid_only'
/** Evento de servidor da recusa (metadata: { country }). */
export const TRIAL_REGION_EXCLUDED_EVENT = 'trial_region_excluded'

function normalizarPais(country: string | null | undefined): string | null {
  if (typeof country !== 'string') return null
  const c = country.trim().toUpperCase()
  // 'XX'/'T1' e vazio = a Vercel não soube (Tor, rede privada): sem sinal.
  if (!/^[A-Z]{2}$/.test(c) || c === 'XX' || c === 'T1') return null
  return c
}

/**
 * Esta conta pode receber o filme grátis? Política 'todos' → sempre. País ausente/desconhecido → concede (mesma
 * filosofia fail-open da digital do aparelho: sem sinal não se pune ninguém). Senão, só os da lista.
 */
export function filmeGratisPermitido(country: string | null | undefined, policy: FreeFilmPolicy = FREE_FILM_POLICY): boolean {
  if (policy === 'todos') return true
  const c = normalizarPais(country)
  if (c === null) return true
  return PAISES_FILME_GRATIS.includes(c)
}

/** Uma conta criada AGORA neste país recebe o filme grátis? Só a concessão e as promessas a visitante usam esta. */
export function filmeGratisParaContaNova(country: string | null | undefined, policy: FreeFilmPolicy = FREE_FILM_POLICY): boolean {
  const c = normalizarPais(country)
  return filmeGratisPermitido(country, policy) && (policy === 'todos' || c === null || !SEM_FILME_PARA_CONTA_NOVA_0101.includes(c))
}

/** País conhecido em que um visitante pode ler "o primeiro filme é grátis". */
export function paisDeContaNovaConfirmado(country: string | null | undefined): string | null {
  const c = paisDaListaConfirmado(country)
  return c !== null && filmeGratisParaContaNova(c) ? c : null
}

/**
 * KINEO-E4-CONSERTO-2026-09-29 (revisão de dinheiro, achado 4) — a régua ESTRITA da cota semanal: país CONHECIDO e na
 * lista. Diferente de filmeGratisPermitido (fail-open do cadastro, decisão da E1), aqui país desconhecido ('XX', 'T1'
 * do Tor, cabeçalho ausente) NÃO passa: é crédito recorrente, e o fail-open abria a cota a conta antiga de fora da lista
 * pelo Tor. Devolve o código normalizado (para fixar o país da 1ª vez) ou null.
 */
export function paisDaListaConfirmado(country: string | null | undefined): string | null {
  const c = normalizarPais(country)
  if (c === null) return null
  return PAISES_FILME_GRATIS.includes(c) ? c : null
}

// ═══ KINEO-E4-SAIDA-B-2026-09-29 — a verdade pública e a tela de quem ficou fora ═══════════════════════════════════
// Texto público (llms.txt, /facts, /api/facts, páginas que citam o filme grátis): com 'pais_rico' o filme grátis é
// "in supported countries". A cláusula DERIVA da política — nenhuma lista de país é digitada em texto público, e virar
// a política para 'todos' apaga a cláusula sozinha. Lida por lib/freeTierOffer.ts (FREE_FILM_LABEL).
export const FREE_FILM_COUNTRY_CLAUSE: string = FREE_FILM_POLICY === 'pais_rico' ? ' in supported countries' : ''

/** A conta nasceu fora do filme grátis (e segue sem pagar)? Só ela vê o aviso; pagou → some. */
export function regionPaidOnlyNoticeVisible(row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null | undefined): boolean {
  if (!row || row.trial_status !== REGION_PAID_ONLY_TRIAL_STATUS) return false
  if (row.has_paid === true) return false
  const plan = typeof row.plan === 'string' ? row.plan.trim().toLowerCase() : 'free'
  return plan === 'free' || plan === ''
}

/** Aviso honesto (nunca um erro seco) — pt/en/es; outras línguas da interface caem no inglês. Botão leva aos planos. */
export interface RegionPaidOnlyNoticeCopy { title: string; body: string; cta: string }
export const REGION_PAID_ONLY_NOTICE: { en: RegionPaidOnlyNoticeCopy; pt: RegionPaidOnlyNoticeCopy; es: RegionPaidOnlyNoticeCopy } = {
  en: {
    title: 'The free film is not available in your country yet',
    body: 'Plans work normally here: pick one and every engine is yours, with clean downloads.',
    cta: 'See plans',
  },
  pt: {
    title: 'O filme grátis ainda não está disponível no seu país',
    body: 'Os planos funcionam normalmente: escolha um e todos os motores ficam liberados, com download sem marca d’água.',
    cta: 'Ver planos',
  },
  es: {
    title: 'La película gratis todavía no está disponible en tu país',
    body: 'Los planes funcionan con normalidad: elige uno y todos los motores quedan disponibles, con descargas sin marca de agua.',
    cta: 'Ver planes',
  },
}
export const REGION_PAID_ONLY_PLANS_HREF = '/pricing'
/** Recusa de servidor para a conta 'region_paid_only' (inglês: a rota não sabe a língua da interface). */
export const REGION_PAID_ONLY_REFUSAL = `${REGION_PAID_ONLY_NOTICE.en.title}. ${REGION_PAID_ONLY_NOTICE.en.body} Nothing was charged.`

// KINEO-CLIPE-GRATIS-REGIAO-2026-10-05 — decisão do fundador (05/10, noite, item 1A): "por 0,27 eu topo liberar para esses
// países que não têm tanto poder aquisitivo, pelo menos um clipe grátis de 5 segundos". Quem nasce 'region_paid_only' ganha,
// no cadastro, os créditos de 1 clipe de 5 s (lib/reverseTrial.ts: compare-and-set em trial_status='region_paid_only' e
// video_credits=0 — nunca dá duas vezes, nunca sobrescreve saldo). 5 cr = 1 clipe de 5 s no Seedance 1.5 (US$ 0,13 na fal)
// ou no Kling 2.5 (US$ 0,35, o teto). O filme narrado continua recusado para essas contas (REGION_PAID_ONLY_REFUSAL,
// intacto). O guardião scripts/test-clipe-gratis-regiao-2026-10-05.mjs confere que o número bate com
// clipCreditCost('seedance', 5) de lib/clips/clipPricing.ts (espelho, sem import: este módulo também roda no navegador).
// KINEO-REGIAO-SEM-GRATIS-2810 — fundador 28/10 ("sim, tirar"): país fora da lista não ganha crédito grátis no cadastro (0 pagantes PK na história, 0 IN em 60 dias; ~40% dos cadastros, ~US$ 13/dia). Quem já ganhou fica com o saldo.
export const REGION_FREE_CLIP_PUBLIC = false
export const REGION_FREE_CLIP_CREDITS = 5
export const REGION_FREE_CLIP_GRANTED_EVENT = 'region_free_clip_granted'
export const REGION_FREE_CLIP_HREF = '/clips'
/** A faixa do topo enquanto o clipe grátis está disponível (pt/en/es; as outras línguas da interface caem no inglês). */
export const REGION_FREE_CLIP_NOTICE: { en: RegionPaidOnlyNoticeCopy; pt: RegionPaidOnlyNoticeCopy; es: RegionPaidOnlyNoticeCopy } = {
  en: {
    title: 'Your first clip is free',
    body: 'The free film is not available in your country yet, but your first 5-second clip is on us. Plans unlock every engine, with clean downloads.',
    cta: 'Make my free clip',
  },
  pt: {
    title: 'Seu primeiro clipe é grátis',
    body: 'O filme grátis ainda não está disponível no seu país, mas o seu primeiro clipe de 5 segundos é por nossa conta. Os planos liberam todos os motores, com download sem marca d’água.',
    cta: 'Fazer meu clipe grátis',
  },
  es: {
    title: 'Tu primer clip es gratis',
    body: 'La película gratis todavía no está disponible en tu país, pero tu primer clip de 5 segundos va por nuestra cuenta. Los planes desbloquean todos los motores, con descargas sin marca de agua.',
    cta: 'Hacer mi clip gratis',
  },
}
/** A faixa oferece o clipe grátis enquanto o saldo cobre 1 clipe: some quando a pessoa usa e volta se o clipe falhar e for estornado. */
export function regionFreeClipAvailable(row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null | undefined): boolean {
  if (!REGION_FREE_CLIP_PUBLIC || !regionPaidOnlyNoticeVisible(row)) return false
  return typeof row?.video_credits === 'number' && row.video_credits >= REGION_FREE_CLIP_CREDITS
}

/** País do request pela Vercel (x-vercel-ip-country); null sem cabeçalho. */
export function paisDoRequest(h: { get(name: string): string | null } | null | undefined): string | null {
  try {
    return normalizarPais(h?.get('x-vercel-ip-country') ?? null)
  } catch {
    return null
  }
}

// ═══ KINEO-SAIDA-REGIAO-2026-10-07 — A SAÍDA DE QUEM NASCE 'region_paid_only' (fundador 07/10: "vai pra tudo") ══════════
// O DADO (Supabase, 28/09 → 07/10, só SELECT): 78 de 194 cadastros (40%) nasceram 'region_paid_only' (IN 16 · EG 9 · JO 6 ·
// PK 6 · NG 4 …); 0 fizeram filme e 0 compraram. O clipe grátis de 5 s chegou a 75 e 4 usaram; 11 abriram o checkout de
// um PLANO e nenhum pagou. A decisão são DUAS coisas, cada uma com o seu interruptor — os dois moram AQUI e só aqui:
//   (a) REGION_FREE_FILM_LIVE — UM filme Seedance 1.5 de 15 s por conta, do jeito que o resto do mundo tem o teste. Os
//       créditos do filme entram NO CADASTRO (lib/reverseTrial.ts, a mesma transição que marca a região, DEPOIS da digital
//       do aparelho: a régua do teste, 2 ativações por digital em 30 dias, quem passa vira 'blocked'); o cinematic admite só
//       Seedance 1.5 a 15 s, só conta 'region_paid_only' sem pagar, só se ela NUNCA teve filme (sem janela: não é cota
//       semanal) e reconfere depois de gravar o próprio claim. O débito é o de sempre; render que falha estorna.
//       O clipe grátis de 5 s CONTINUA (decisão no docs/DECISAO-SAIDA-REGIAO-2026-10-07.md): a faixa anuncia o filme
//       primeiro e o clipe depois; o crédito do clipe não é tocado.
//   (b) REGION_PASS_OFFER_LIVE — o passe avulso (?pack=starter) na moeda local, na parede e logo depois do filme grátis
//       (lib/regionPass.ts, app/api/region-pass, components/RegionPassOffer.tsx).
// false = o comportamento de hoje, byte a byte (scripts/test-saida-regiao-2026-10-07.mjs prova executando).
// KINEO-REGIAO-SEM-GRATIS-2810 — fundador 28/10: sem filme grátis para país fora da lista; segue o passe pago (REGION_PASS_OFFER_LIVE) e os planos.
export const REGION_FREE_FILM_LIVE = false
// KINEO-PRECO-MERCADO-0411 — o passe regional é o mesmo ?pack=starter, que saiu da loja (fundador 04/11: "tira o avulso").
export const REGION_PASS_OFFER_LIVE = false

/** O filme grátis de região é o MESMO filme da cota semanal (lib/freeWeeklyFilm.ts FREE_WEEKLY_FILM_QUALITY/SECONDS). */
export const REGION_FREE_FILM_QUALITY = 'cinematic_ai' as const
export const REGION_FREE_FILM_SECONDS = 15
/**
 * Créditos do filme = creditCostForDuration('cinematic_ai', true, 15) — a função que o cinematic COBRA (hoje 10; era 9 até 02/12). Espelho
 * sem import (este módulo roda no navegador e não importa nada); o guardião confere contra a função e contra
 * FREE_WEEKLY_FILM_CREDITS. Não é crédito novo: é video_credits, o saldo de sempre, debitado e estornado como sempre.
 */
export const REGION_FREE_FILM_CREDITS = 10 // KINEO-GEMINI-15S-PUBLICO-0212 — era 9: o filme padrão de 15 s passou a 10 (lib/credits/engineCost FILME_PADRAO_15S_CREDITOS_0212)
export const REGION_FREE_FILM_GRANTED_EVENT = 'region_free_film_granted'
export const REGION_FREE_FILM_USED_EVENT = 'region_free_film_used'
/** A trava de pedidos simultâneos recusou (nada cobrado). metadata.reason diz qual leitura. */
export const REGION_FREE_FILM_REFUSED_EVENT = 'region_free_film_refused'
/** Onde a faixa leva: o Studio já abre o Seedance na maior duração que o saldo paga (lib/growth/entradaSeedance15.ts). */
export const REGION_FREE_FILM_HREF = '/studio?engine=seedance&duration=15'

export type RegionFreeFilmReason = 'eligible' | 'disabled' | 'not_region' | 'paid'

/** A conta pode usar o filme grátis de região? A MESMA régua da faixa (regionPaidOnlyNoticeVisible) + o interruptor. */
export function regionFreeFilmEligibility(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null | undefined,
  live: boolean = REGION_FREE_FILM_LIVE,
): RegionFreeFilmReason {
  if (!live) return 'disabled'
  if (!row || row.trial_status !== REGION_PAID_ONLY_TRIAL_STATUS) return 'not_region'
  if (!regionPaidOnlyNoticeVisible(row)) return 'paid'
  return 'eligible'
}

/** Quanto o cadastro soma pelo filme: o custo de 1 filme com o interruptor ligado; 0 desligado. */
export function regionFreeFilmGrantCredits(live: boolean = REGION_FREE_FILM_LIVE): number {
  return live ? REGION_FREE_FILM_CREDITS : 0
}

/**
 * A admissão no cinematic: Seedance 1.5, 15 s, conta elegível e NENHUM filme dela (não falho) — na vida da conta, não "na
 * semana". `priorFilms` null = não consegui contar → não admite (falha fechada: é dinheiro).
 */
export function regionFreeFilmAdmissible(input: {
  quality: string
  durationSeconds: number
  eligibility: RegionFreeFilmReason
  priorFilms: number | null
}): boolean {
  return (
    input.quality === REGION_FREE_FILM_QUALITY &&
    input.durationSeconds === REGION_FREE_FILM_SECONDS &&
    input.eligibility === 'eligible' &&
    input.priorFilms === 0
  )
}

/**
 * A trava de pedidos simultâneos, DEPOIS de gravar o próprio claim (o "inserir e depois auditar" dos holds): nenhum outro
 * crédito reservado e nenhum débito `cinematic-*` não estornado NA VIDA da conta. `lifetimeCinematicDebits` null = a
 * leitura falhou → recusa. Render que falha é estornado (refunded_at) e o filme volta.
 */
export function regionFreeFilmExclusive(input: { otherActiveHold: boolean; lifetimeCinematicDebits: number | null }): boolean {
  return input.otherActiveHold === false && input.lifetimeCinematicDebits === 0
}

/** A faixa anuncia o filme grátis enquanto ele existe: elegível, saldo ≥ 1 filme e nenhum vídeo feito ainda. */
export function regionFreeFilmAvailable(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null | undefined,
  videosCount: number | null | undefined,
  live: boolean = REGION_FREE_FILM_LIVE,
): boolean {
  if (regionFreeFilmEligibility(row, live) !== 'eligible') return false
  if (videosCount !== 0) return false
  return typeof row?.video_credits === 'number' && row.video_credits >= REGION_FREE_FILM_CREDITS
}

// ═══ KINEO-DECISOES-PRECO-3110 — QUEM JÁ GANHOU O FILME DE REGIÃO PODE USÁ-LO (fundador 31/10: "1 sim, 2 não") ═══════════
// O DADO (Supabase, só SELECT, 31/10): 350 contas receberam o filme grátis de região (evento region_free_film_granted,
// granted:true, de 08/10 03:03 a 28/10 21:25 UTC); 151 seguem na região, sem pagar, sem vídeo e com saldo ≥ 1 filme — e hoje
// ouviam "not available in your country" porque REGION_FREE_FILM_LIVE=false recusava o filme que elas já têm no saldo.
// A DECISÃO: (1) sim — quem JÁ ganhou usa (a regra de 28/10 "quem já ganhou fica com o saldo"); (2) não — conta NOVA da região
// segue só paga. Por isso REGION_FREE_FILM_LIVE continua false (o cadastro não concede nada, lib/reverseTrial.ts intocado) e a
// admissão passa a aceitar SÓ a conta com o evento de concessão gravado ATÉ o corte. O evento é de servidor (app/api/events
// recusa o nome vindo do navegador), então ninguém se auto-concede. Leitura que falha = não admite (é dinheiro).
// false = o comportamento de antes, byte a byte.
export const REGION_FREE_FILM_GRANTEES_LIVE = true
/** Depois do último region_free_film_granted (28/10 21:25 UTC) e antes de qualquer concessão futura: nada depois disto conta. */
export const REGION_FREE_FILM_GRANT_CUTOFF_ISO = '2026-10-29T00:00:00.000Z'
/** A faixa "Seu primeiro filme é grátis" pode existir (o servidor ainda decide conta a conta, com a régua abaixo). */
export const REGION_FREE_FILM_STRIP_LIVE: boolean = REGION_FREE_FILM_LIVE || REGION_FREE_FILM_GRANTEES_LIVE

/** O evento de concessão (já lido pelo servidor) prova o filme? Concedeu de verdade e ATÉ o corte. */
export function regionFreeFilmGrantOnRecord(
  grant: { created_at?: string | null; granted?: unknown } | null | undefined,
  cutoffIso: string = REGION_FREE_FILM_GRANT_CUTOFF_ISO,
): boolean {
  if (!grant || (grant.granted !== true && grant.granted !== 'true')) return false
  const at = typeof grant.created_at === 'string' ? Date.parse(grant.created_at) : NaN
  const cutoff = Date.parse(cutoffIso)
  return Number.isFinite(at) && Number.isFinite(cutoff) && at <= cutoff
}

/**
 * A elegibilidade que a rota e a faixa usam. Com REGION_FREE_FILM_LIVE ligado é a de sempre. Desligado, só a conta de região
 * (sem pagar, plano grátis) cuja concessão está registrada ATÉ o corte: `grantOnRecord` null = não consegui ler → 'disabled'.
 */
export function regionFreeFilmEligibilityFor(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null | undefined,
  grantOnRecord: boolean | null,
  opts: { live?: boolean; granteesLive?: boolean } = {},
): RegionFreeFilmReason {
  const live = opts.live ?? REGION_FREE_FILM_LIVE
  if (live) return regionFreeFilmEligibility(row, true)
  if (!(opts.granteesLive ?? REGION_FREE_FILM_GRANTEES_LIVE)) return 'disabled'
  const base = regionFreeFilmEligibility(row, true)
  if (base !== 'eligible') return base
  return grantOnRecord === true ? 'eligible' : 'disabled'
}

/** A faixa com a régua acima: elegível, nenhum vídeo e saldo ≥ 1 filme. */
export function regionFreeFilmAvailableFor(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null | undefined,
  videosCount: number | null | undefined,
  grantOnRecord: boolean | null,
  opts: { live?: boolean; granteesLive?: boolean } = {},
): boolean {
  if (regionFreeFilmEligibilityFor(row, grantOnRecord, opts) !== 'eligible') return false
  if (videosCount !== 0) return false
  return typeof row?.video_credits === 'number' && row.video_credits >= REGION_FREE_FILM_CREDITS
}

/** Vale a pena ler o evento de concessão? Só com o filme desligado, a régua dos já-premiados ligada e conta de região sem pagar. */
export function regionFreeFilmNeedsGrantRead(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null | undefined,
  opts: { live?: boolean; granteesLive?: boolean } = {},
): boolean {
  if (opts.live ?? REGION_FREE_FILM_LIVE) return false
  if (!(opts.granteesLive ?? REGION_FREE_FILM_GRANTEES_LIVE)) return false
  return regionFreeFilmEligibility(row, true) === 'eligible'
}

/** Recusa de servidor com o filme ligado: o filme de região EXISTE, esta conta só não pode usá-lo neste pedido. */
export const REGION_FREE_FILM_REFUSAL = // KINEO-LLMS-K4-2910
  `Your free film is one 15-second ${FREE_FILM_ENGINE_NAME} film per account. Plans work normally here: pick one and every engine is yours, with clean downloads. Nothing was charged.`
/** Recusa da trava de simultâneos (só chega a quem a admissão deixou passar). Sem prometer data. */
export const REGION_FREE_FILM_IN_USE_MESSAGE =
  'Your free film is already in progress or done. Nothing was charged — see the plans to keep creating.'

/** As faixas com o filme ligado — nenhuma diz "não disponível no seu país" (com o filme no ar, seria mentira). */
export const REGION_FREE_FILM_NOTICE: { en: RegionPaidOnlyNoticeCopy; pt: RegionPaidOnlyNoticeCopy; es: RegionPaidOnlyNoticeCopy } = {
  en: {
    title: 'Your first film is free',
    body: `A 15-second ${FREE_FILM_ENGINE_NAME} film from your own idea, on us (with a small Kineo watermark). Plans unlock every engine, with clean downloads.`, // KINEO-LLMS-K4-2910
    cta: 'Make my free film',
  },
  pt: {
    title: 'Seu primeiro filme é grátis',
    body: `Um filme de 15 segundos no ${FREE_FILM_ENGINE_NAME}, a partir da sua ideia, por nossa conta (com uma pequena marca d’água da Kineo). Os planos liberam todos os motores, com download sem marca d’água.`, // KINEO-LLMS-K4-2910
    cta: 'Fazer meu filme grátis',
  },
  es: {
    title: 'Tu primera película es gratis',
    body: `Una película de 15 segundos en ${FREE_FILM_ENGINE_NAME}, a partir de tu idea, por nuestra cuenta (con una pequeña marca de agua de Kineo). Los planes desbloquean todos los motores, con descargas sin marca de agua.`, // KINEO-LLMS-K4-2910
    cta: 'Hacer mi película gratis',
  },
}
export const REGION_FREE_CLIP_NOTICE_FILM_LIVE: { en: RegionPaidOnlyNoticeCopy; pt: RegionPaidOnlyNoticeCopy; es: RegionPaidOnlyNoticeCopy } = {
  en: {
    title: 'Your first clip is free',
    body: 'Your first 5-second clip is on us. Plans unlock every engine, with clean downloads.',
    cta: 'Make my free clip',
  },
  pt: {
    title: 'Seu primeiro clipe é grátis',
    body: 'O seu primeiro clipe de 5 segundos é por nossa conta. Os planos liberam todos os motores, com download sem marca d’água.',
    cta: 'Fazer meu clipe grátis',
  },
  es: {
    title: 'Tu primer clip es gratis',
    body: 'Tu primer clip de 5 segundos va por nuestra cuenta. Los planes desbloquean todos los motores, con descargas sin marca de agua.',
    cta: 'Hacer mi clip gratis',
  },
}
export const REGION_PLANS_NOTICE_FILM_LIVE: { en: RegionPaidOnlyNoticeCopy; pt: RegionPaidOnlyNoticeCopy; es: RegionPaidOnlyNoticeCopy } = {
  en: {
    title: 'Keep creating',
    body: 'Plans work normally here: pick one and every engine is yours, with clean downloads.',
    cta: 'See plans',
  },
  pt: {
    title: 'Continue criando',
    body: 'Os planos funcionam normalmente: escolha um e todos os motores ficam liberados, com download sem marca d’água.',
    cta: 'Ver planos',
  },
  es: {
    title: 'Sigue creando',
    body: 'Los planes funcionan con normalidad: elige uno y todos los motores quedan disponibles, con descargas sin marca de agua.',
    cta: 'Ver planes',
  },
}

// ═══ KINEO-PAIS-SEM-GRATIS-2026-10-13 — OFERTA CLARA NA HORA (fundador 13/10, ação D: "tudo sim") ════════════════════════
// O DADO (Supabase, só SELECT, 30 dias até 13/10): 108 contas 'region_paid_only' nunca fizeram filme. 80 nasceram ANTES do
// filme grátis de região (08/10 03:03 UTC) — 71 com o clipe de 5 cr parado, ninguém lhes disse o preço do passe; a faixa
// do topo dizia "Keep creating / See plans" e levava ao /pricing (assinaturas de US$ 9,90/mês para cima). 30 bateram na
// parede de saldo; 12 abriram checkout de PLANO; 0 pagaram. O passe de US$ 4,99 só aparecia na parede (5 pessoas) e no
// /pricing (12).
// A ENTREGA: com o filme grátis FORA de alcance (conta antiga, filme já usado, saldo abaixo de 1 filme), a faixa do topo
// (o /studio incluído) passa a ser o PASSE com o preço na moeda da cobrança e o botão direto ao checkout
// (components/RegionPassOffer.tsx · RegionFirstFilmStrip; app/api/region-pass surface=first_film; campanha
// region_paid_first_film). Quem TEM o filme grátis continua vendo "Seu primeiro filme é grátis" — intocado.
// 'blocked' (anti-abuso: digital do aparelho estourada ou e-mail descartável, lib/reverseTrial.ts) NÃO recebe oferta de
// compra: só um aviso neutro, sem acusação e sem botão (decisão do pedido de 13/10).
// false = hoje, byte a byte (scripts/test-pais-sem-gratis-1310.mjs).
// KINEO-PRECO-MERCADO-0411 — a faixa vendia o passe avulso, que saiu; fica a faixa de sempre.
export const REGION_FIRST_FILM_OFFER_LIVE = false
export const BLOCKED_NEUTRAL_NOTICE_LIVE = true

/** O carimbo anti-abuso (lib/reverseTrial.ts grava 'blocked' com a guarda .is('trial_status', null)). */
export const BLOCKED_TRIAL_STATUS = 'blocked'

/** A conta 'blocked' que comprovadamente não pagou e está no plano grátis vê o aviso neutro (pagou → some). */
export function blockedNeutralNoticeVisible(
  row: { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null | undefined,
  live: boolean = BLOCKED_NEUTRAL_NOTICE_LIVE,
): boolean {
  if (!live || !row || row.trial_status !== BLOCKED_TRIAL_STATUS) return false
  if (row.has_paid !== false) return false
  const plan = typeof row.plan === 'string' ? row.plan.trim().toLowerCase() : 'free'
  return plan === 'free' || plan === ''
}

/** Aviso neutro (sem botão de compra, sem acusação, sem citar o motivo do bloqueio). pt/en/es; o resto cai no inglês. */
export interface BlockedNeutralNoticeCopy { title: string; body: string }
export const BLOCKED_NEUTRAL_NOTICE: { en: BlockedNeutralNoticeCopy; pt: BlockedNeutralNoticeCopy; es: BlockedNeutralNoticeCopy } = {
  en: {
    title: 'This account doesn’t include a free film',
    body: 'Free films are limited, and this account isn’t eligible for one. You can still browse the examples and every engine.',
  },
  pt: {
    title: 'Esta conta não inclui um filme grátis',
    body: 'Os filmes grátis são limitados, e esta conta não está entre as elegíveis. Você ainda pode ver os exemplos e todos os motores.',
  },
  es: {
    title: 'Esta cuenta no incluye una película gratis',
    body: 'Las películas gratis son limitadas, y esta cuenta no es elegible. Aún puedes ver los ejemplos y todos los motores.',
  },
}
