// TELA-ANTIGA-SAI-2412 [dono 24/12: "essa tela não tem nada a ver com o site, é uma tela antiga"]
// O próximo episódio (Library e fim do filme), a continuação de uma série e o texto trazido do ChatGPT abriam o Studio antigo, porque
// a tela nova não conhecia os dados que esses links trazem. Aqui eles são lidos uma vez, com as mesmas travas de cada link, e viram
// `origem`. /studio e /create/film usam a MESMA leitura: o que uma manda a outra aceita, então não há laço.
// O que só o Studio antigo faz (?avancado=1, retomada, revisão do episódio, versão de 60 s) não é tocado: segue lá.
// VOLTA: CHEGADA_NA_TELA_NOVA_2412 = 'off' devolve todos esses links ao Studio antigo.
import type { InternalRelease } from '@/lib/recreate/release'
import { NEXT_EPISODE_SOURCE, SERIES_PARENT_PARAM, filmeDeOrigemDoLink } from '@/lib/proximoEpisodioLink'
import { isStudioSeriesReview } from '@/lib/navigation/studioSeriesReview'
import { isChatGptQuickstartChoice, type ChatGptQuickstartChoice } from '@/lib/growth/chatgptQuickstart'
import { isOnboardingGoalId } from '@/lib/growth/onboardingGoals'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { isStandaloneHttpUrl } from '@/lib/scriptInput'
import { REMIX_CAMPAIGN, remixSourceFromDestination } from '@/lib/remixPaginas3110'

export const CHEGADA_NA_TELA_NOVA_2412 = 'public' as InternalRelease

type Query = Record<string, string | string[] | undefined>
export type OrigemDoFilme = {
  /** O filme de onde o episódio continua (só uuid, só pelo botão Next episode). */
  episodioDe?: string
  /** A série que continua por assunto, sem filme de origem: a fonte do link. */
  serieDe?: string
  /** O texto veio do ChatGPT: roteiro pronto ou ideia. */
  chatgpt?: ChatGptQuickstartChoice
  /** A pessoa saiu de um filme pronto pelo botão Next film. */
  proximoFilme?: true
  /** VERSAO-DO-FILME-2512 — a pessoa viu um filme público e quer a versão dela: o filme de onde veio. */
  versaoDe?: string
  /** O objetivo escolhido na chegada; só atravessa. */
  objetivo?: string
}

const SERIE = ['series', 'continuation_source', SERIES_PARENT_PARAM, 'studio_continuation'] as const

export function chegadaNaTelaNova(params: Query, release: InternalRelease = CHEGADA_NA_TELA_NOVA_2412): { limpos: Query; origem: OrigemDoFilme | null } {
  const intacta = { limpos: params, origem: null }
  if (release !== 'public') return intacta
  const um = (k: string) => typeof params[k] === 'string' ? params[k] as string : null
  const leitor = { get: um }
  const origem: OrigemDoFilme = {}
  const limpos: Query = { ...params }

  const pai = filmeDeOrigemDoLink(leitor)
  if (pai) origem.episodioDe = pai
  else if (isStudioSeriesReview(leitor)) origem.serieDe = um('continuation_source')!
  if (origem.episodioDe || origem.serieDe) for (const k of SERIE) delete limpos[k]

  const escolha = um('chatgpt_quickstart')
  if (escolha && isChatGptQuickstartChoice(escolha)) {
    origem.chatgpt = escolha
    delete limpos.chatgpt_quickstart
  }
  const objetivo = um('onboarding_goal')
  if (objetivo && isOnboardingGoalId(objetivo)) { origem.objetivo = objetivo; delete limpos.onboarding_goal }
  if (um('focus') === 'idea') { origem.proximoFilme = true; delete limpos.focus }
  const versao = remixSourceFromDestination(leitor)
  if (versao && !origem.episodioDe && !origem.serieDe) origem.versaoDe = versao
  if (!Object.keys(origem).length) return intacta

  // Texto que não cabe na caixa nova fica no Studio antigo, que sabe aparar. Nada é cortado em silêncio.
  const texto = um('prompt') ?? um('ideia') ?? ''
  if (texto.length > analyzePromptMaxChars(um('script_mode') === 'verbatim' ? 'verbatim' : 'ai')) return intacta
  // Um link colado não é roteiro: a tela nova já o recusa com a explicação certa.
  if (origem.chatgpt && isStandaloneHttpUrl(texto)) delete origem.chatgpt

  if (um('look_source') === 'create_film') delete limpos.look_source
  // Motor que saiu da oferta e duração fora da tabela: filmEntry e motorDaCaixa já escolhem o mais próximo.
  if (um('engine')) delete limpos.engine
  if (/^\d{1,3}$/.test(um('duration') ?? '') && Number(um('duration')) > 0) delete limpos.duration
  return { limpos, origem }
}

/** A duração do link do ChatGPT, do Next film e da versão de um filme público é sugestão, não escolha: o filme grátis e o saldo decidem. O episódio mantém a do filme anterior. */
export const duracaoSugeridaPeloLink = (origem: OrigemDoFilme | undefined, duracao: number | undefined): number | null =>
  duracao && (origem?.chatgpt || origem?.proximoFilme || origem?.versaoDe) && !origem.episodioDe ? duracao : null

/** A origem guardada no rascunho do cadastro só volta se ainda passa pelas mesmas travas do link. */
export function origemDoRascunho(o: unknown): OrigemDoFilme | undefined {
  if (!o || typeof o !== 'object') return undefined
  const v = o as Record<string, unknown>
  const texto = (k: string) => typeof v[k] === 'string' ? v[k] as string : ''
  const { origem } = chegadaNaTelaNova({
    ...(texto('episodioDe') ? { series: '1', continuation_source: NEXT_EPISODE_SOURCE, [SERIES_PARENT_PARAM]: texto('episodioDe') } : {}),
    ...(texto('serieDe') ? { series: '1', continuation_source: texto('serieDe'), studio_continuation: 'topic-v1', prompt: 'x' } : {}),
    ...(texto('chatgpt') ? { chatgpt_quickstart: texto('chatgpt') } : {}),
    ...(texto('objetivo') ? { onboarding_goal: texto('objetivo') } : {}),
    ...(v.proximoFilme === true ? { focus: 'idea' } : {}),
    ...(texto('versaoDe') ? { intent_campaign: REMIX_CAMPAIGN, utm_content: texto('versaoDe') } : {}),
  }, 'public')
  return origem ?? undefined
}

/** O que segue para o /studio/create junto do pedido: a série e o filme de origem, como o Studio antigo mandava. */
export function pedidoComOrigem(href: string, origem?: OrigemDoFilme | null): string {
  if (!origem) return href
  const [caminho, busca = ''] = href.split('?')
  const q = new URLSearchParams(busca)
  if (origem.episodioDe || origem.serieDe) q.set('series', '1')
  if (origem.episodioDe) { q.set('continuation_source', NEXT_EPISODE_SOURCE); q.set(SERIES_PARENT_PARAM, origem.episodioDe) }
  else if (origem.serieDe) q.set('continuation_source', origem.serieDe)
  if (origem.objetivo) q.set('onboarding_goal', origem.objetivo)
  return caminho + '?' + q
}
