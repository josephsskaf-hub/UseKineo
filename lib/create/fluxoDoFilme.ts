// KINEO-STUDIO-NOVO-3011 [dono 30/11: "eles não estão seguindo as cores e o desenho da primeira tela... teria que ser uma sequência da
// primeira tela"] — o que o cabeçalho diz em cada etapa do filme depois do Generate do /create/film. Antes era "Studio — rendering your
// film" já na revisão do roteiro: a pessoa achava que já tinha gastado. Agora cada etapa diz o que é, e a revisão diz que nada foi cobrado
// (o débito só acontece quando o filme começa a ser feito — KINEO-PLANO-ANTES-DE-GASTAR-3010). MÓDULO PURO: sem React, sem rede, sem preço.

export type EtapaDoFilme = 'ideia' | 'escrevendo' | 'revisao' | 'cenas' | 'detalhes' | 'gerando' | 'nao_terminou' | 'pronto'

export interface CabecalhoDaEtapa {
  id: EtapaDoFilme
  rotulo: string
  titulo: string
  sub: string
  /** 0 ideia · 1 roteiro · 2 fazendo · 3 pronto (os 4 tracinhos do cabeçalho) */
  passo: 0 | 1 | 2 | 3
  /** linha de garantia: só onde é verdade que nada foi cobrado */
  semCobranca: string | null
}

export const SEM_COBRANCA_NA_REVISAO = 'Nothing is charged yet'

/** KINEO-UM-QUADRO-3011 [dono 30/11 16:53: "tem que ser tudo uma coisa só, um quadro só"] — a régua do topo do cartão único, do roteiro
 *  ao download: 1 Idea · 2 Script · 3 Filming · 4 Ready. O passo atual em destaque, os anteriores com ✓ (no celular: pontos + o nome do atual). */
export const PASSOS_DO_FILME = ['Idea', 'Script', 'Filming', 'Ready'] as const

/** O estado de cada passo da régua para o passo atual (0 ideia · 1 roteiro · 2 filmando · 3 pronto). */
export function reguaDoFilme(passo: 0 | 1 | 2 | 3): { nome: string; estado: 'feito' | 'agora' | 'depois' }[] {
  return PASSOS_DO_FILME.map((nome, i) => ({ nome, estado: i < passo ? 'feito' : i === passo ? 'agora' : 'depois' }))
}

/** KINEO-UM-QUADRO-3011 [Gemini 30/11, aceito pela CEO] — a linha ao lado dos botões da revisão: o filme grátis só quando a tela sabe que é
 *  ele (a regra fica com quem chama, lida do código); fora disso, o custo em créditos do próprio botão. Sem preço em dinheiro. */
export function linhaDaCobranca(s: { gratis: boolean; creditos: number; paga?: boolean; saldo?: number | null; copy: { gratis: string; custo: string; usa?: string; usaSemSaldo?: string; nadaFeito?: string } }): string {
  if (s.gratis) return s.copy.gratis
  const n = Number.isFinite(s.creditos) && s.creditos > 0 ? Math.round(s.creditos) : null
  // [CEO 30/11, depois do Gemini] quem não paga não lê "charged": "Uses N of your M credits" (N do botão, M do saldo); o "nothing is charged
  // until you confirm" fica só para quem paga
  // quem não paga e o custo é 0 ou desconhecido: nada de "charged"
  if (s.paga === false && n === null && s.copy.nadaFeito) return s.copy.nadaFeito
  if (s.paga === false && n !== null && s.copy.usa && s.copy.usaSemSaldo) {
    const lido = typeof s.saldo === 'number' && Number.isFinite(s.saldo) && s.saldo >= 0 ? Math.floor(s.saldo) : null
    // saldo menor que o custo não vira "9 of your 3": aí só o custo (a compra aparece no clique, como hoje)
    const m = lido !== null && lido >= n ? lido : null
    return (m === null ? s.copy.usaSemSaldo : s.copy.usa.replace('{m}', String(m)).replace('{ms}', m === 1 ? '' : 's')).replace('{n}', String(n)).replace('{s}', n === 1 ? '' : 's')
  }
  if (n === null) { const t = s.copy.custo.replace(/^[^·]*·\s*/, ''); return t.charAt(0).toUpperCase() + t.slice(1) }
  return s.copy.custo.replace('{n}', String(n)).replace('{s}', n === 1 ? '' : 's')
}

/** KINEO-UM-QUADRO-3011 — UMA frase de estado no lugar da lista de 5 linhas (Creating visuals / Generating voiceover / Adding captions /
 *  Rendering final video / Preparing download). Só com os dados que a tela já tem: se as cenas já foram filmadas e a fase do polling.
 *  Reconexão é estado normal, dito em tom neutro (era a faixa vermelha "Your AI scenes are safe. Reconnecting…"). */
export function fraseDoEstado(s: { fase: string; prontas: number; total: number; reconectando?: boolean }): string {
  if (s.reconectando) return 'Reconnecting to your film — nothing is lost'
  if (s.fase === 'composing') return 'Putting your final film together'
  if (s.fase === 'clips_ready' || (s.total > 0 && s.prontas >= s.total)) return 'All scenes filmed · recording the voice and captions'
  // KINEO-SEM-CONTAR-CLIPES-2412 — `total` são os clipes que o motor recebe, não as cenas do roteiro: um filme de quatro planos sai de um
  // clipe só e a tela dizia "Filming scene 1 of 1". O número fica na barra; a frase não conta.
  if (s.total > 0) return 'Filming your scenes'
  return 'Getting your scenes ready to film'
}

export function cabecalhoDaEtapa(s: {
  pronto: boolean; falhou: boolean; ideia: boolean; revisao: boolean; cenas: boolean; detalhes: boolean; escrevendo?: boolean
  /** KINEO-UM-QUADRO-3011 — filmando e pronto: o cabeçalho do cartão é o título do filme (o que a pessoa pediu), não um rótulo. */
  tituloDoFilme?: string | null
  /** COMECA-SOZINHO-2512 — o filme pode começar sem o clique: o aviso da tela explica, e o alto não promete o contrário. */
  podeComecarSozinho?: boolean
}): CabecalhoDaEtapa {
  const filme = (s.tituloDoFilme ?? '').trim().slice(0, 120)
  if (s.pronto) return { id: 'pronto', rotulo: 'Film · Ready', titulo: filme || 'Your film is ready', sub: 'Watch it, download the MP4 or make the next one.', passo: 3, semCobranca: null }
  if (s.falhou) return { id: 'nao_terminou', rotulo: 'Film · Not finished', titulo: "Your film didn't finish", sub: 'If a render fails, the credits for it come back to your account.', passo: 2, semCobranca: null }
  if (s.escrevendo) return { id: 'escrevendo', rotulo: 'Film · Writing', titulo: 'Writing your script', sub: s.podeComecarSozinho ? '' : 'Planning every scene of your film. You review the script before anything is made.', passo: 1, semCobranca: SEM_COBRANCA_NA_REVISAO }
  if (s.ideia) return { id: 'ideia', rotulo: 'Film · Your idea', titulo: 'Create your film', sub: 'One idea in. A finished film out.', passo: 0, semCobranca: null }
  // a garantia da revisão mora ao lado dos dois botões ("Nothing is charged until you confirm", planoCopy().semCobranca), não no cabeçalho
  if (s.revisao) return { id: 'revisao', rotulo: 'Film · Script review', titulo: 'Review your script', sub: s.podeComecarSozinho ? '' : 'Tap a scene to change it. Nothing is made until you confirm.', passo: 1, semCobranca: null }
  if (s.cenas) return { id: 'cenas', rotulo: 'Film · Scenes', titulo: 'Direct your scenes', sub: 'Review every scene before your film is made.', passo: 1, semCobranca: null }
  if (s.detalhes) return { id: 'detalhes', rotulo: 'Film · Details', titulo: 'Pick length and quality', sub: 'Then create your film.', passo: 1, semCobranca: null }
  return { id: 'gerando', rotulo: 'Film · Filming', titulo: filme || 'Making your film', sub: 'If a render fails, the credits for it come back to your account.', passo: 2, semCobranca: null }
}

/** KINEO-UM-QUADRO-3011 [revisor] — "Change my idea" com a cortina do studio=1 travava a tela: volta à caixa do /create/film com a ideia
 *  da pessoa e só os parâmetros que a caixa aceita. Sem armazenamento, a ideia e os ajustes viajam no link. */
export function rotaDeMudarIdeia(searchParams: { get(k: string): string | null; forEach?: (cb: (v: string, k: string) => void) => void } | null | undefined, ideia: string): string {
  const q = new URLSearchParams()
  const t = (ideia ?? '').trim()
  if (t) {
    // O servidor recusa endereço acima de uns 14 mil letras: texto maior que isso vai cortado, em vez de abrir uma página de erro.
    let cabe = t
    while (new URLSearchParams({ prompt: cabe }).toString().length > 11_000) cabe = cabe.slice(0, Math.floor(cabe.length * 0.9))
    q.set('prompt', cabe)
    for (const k of ['look', 'aspect', 'language', 'script_mode']) { const v = searchParams?.get(k); if (v) q.set(k, v) }
    if (searchParams?.get('engine') === 'hollywood') q.set('engine', 'hollywood')
    if (searchParams?.get('continuation_source') === 'next_episode_button' && searchParams.get('series_parent')) {
      q.set('series', '1')
      q.set('continuation_source', 'next_episode_button')
      q.set('series_parent', searchParams.get('series_parent')!)
    }
  }
  for (const k of ['duration', 'voice_mode', 'intent_campaign', 'gclid']) { const v = searchParams?.get(k); if (v) q.set(k, v) }
  searchParams?.forEach?.((v, k) => { if (/^utm_[a-z_]+$/.test(k) && v) q.set(k, v) })
  const s = q.toString()
  return s ? `/create/film?${s}` : '/create/film'
}

/** KINEO-CAPA-DA-CENA-0112 [CEO 01/12, conferido no ar: H3/Seedance image-to-video "3 of 3 ready" e tudo desfocado] — a capa de cada cena
 *  para a prévia. A família hollywood manda `scene_anchor_urls`; o caminho clássico (Seedance, H3, Kling 2.5) não manda, mas a imagem que foi
 *  à fal em cada cena está em `scene_fal_inputs[i].image_url` (a mesma resposta assinada). Sem nenhuma das duas, null (fica desfocado). */
export function capasDasCenas(resposta: unknown): (string | null)[] {
  const r = (resposta ?? {}) as { scene_anchor_urls?: unknown; scene_fal_inputs?: unknown }
  const comoUrl = (x: unknown) => (typeof x === 'string' && x.length > 0 ? x : null)
  const ancoras = Array.isArray(r.scene_anchor_urls) ? r.scene_anchor_urls.map(comoUrl) : []
  if (ancoras.some((x) => x !== null)) return ancoras
  const entradas = Array.isArray(r.scene_fal_inputs) ? r.scene_fal_inputs : []
  const dasEntradas = entradas.map((e) => (e && typeof e === 'object' ? comoUrl((e as { image_url?: unknown }).image_url) : null))
  return dasEntradas.some((x) => x !== null) ? dasEntradas : ancoras
}

/** KINEO-PRONTO-NO-AR-0112 [CEO 01/12, conferido no ar no filme de um assinante: sob o "Download MP4" do topo voltavam o cartão
 *  "Your Short is ready" (2º download, Next episode e "clean export from $4.99") e a barra fixa "3 next episodes are already written"].
 *  O cartão só montava quando o servidor marca o filme com marca d'água (showPostVideoExportChoice) — estado que a simulação das fotos
 *  não tinha. No quadro único o pronto tem UM download (o do topo), UMA ação secundária e, para quem não paga, UMA oferta. */
export type EstadoDoPronto = {
  umQuadro: boolean
  /** showPostVideoExportChoice: o filme veio com marca e nenhuma oferta unificada tomou o lugar. */
  caixaExportacao: boolean
  pagante: boolean
  temEpisodio2: boolean
  /** cleanDownloadTwinButton montável (já exige !hasPaid e marca). */
  gemeoLimpo: boolean
  cartaoPrimeiroFilme: boolean
}
export function pecasDoPronto(s: EstadoDoPronto) {
  return {
    cartaoVelho: s.caixaExportacao && !s.umQuadro,
    barraFixaDeEpisodios: !s.umQuadro,
    gemeoLimpo: s.gemeoLimpo && (s.umQuadro ? !s.cartaoPrimeiroFilme : !s.caixaExportacao),
    proximoEpisodio: s.temEpisodio2 && (s.umQuadro || !s.caixaExportacao) && (s.pagante || !s.umQuadro),
  }
}

/** ASSUNTO-VIRA-IDEIA-2512 — links antigos trazem o assunto em `topic`; a tela nova lê a ideia em `prompt`. Quem já traz ideia não muda. */
export function assuntoComoIdeia(params: Record<string, string | string[] | undefined>): Record<string, string | string[] | undefined> {
  const { topic, ...resto } = params
  return typeof topic === 'string' && topic.trim() && resto.prompt === undefined && resto.ideia === undefined ? { ...resto, prompt: topic } : params
}

/** KINEO-STUDIO-NOVO-3011 — a entrada antiga /studio vai ao /create/film com a MESMA query, parâmetro por parâmetro (ideia/prompt,
 *  duração, estilo, voz, motor, intent_campaign, gclid, utm…). Nada é reescrito aqui: quem decide o que aceita é o próprio /create/film. */
export function rotaDoFilmeNovo(searchParams: Record<string, string | string[] | undefined>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(searchParams ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (typeof x === 'string') q.append(k, x)
  // a atribuição de sempre: a entrada antiga sem campanha conta como studio_simple (como createEntryForLegacyHref em lib/create/entry.ts)
  if (!q.has('intent_campaign')) q.set('intent_campaign', 'studio_simple')
  return `/create/film?${q.toString()}`
}
