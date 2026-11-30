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

export function cabecalhoDaEtapa(s: {
  pronto: boolean; falhou: boolean; ideia: boolean; revisao: boolean; cenas: boolean; detalhes: boolean; escrevendo?: boolean
}): CabecalhoDaEtapa {
  if (s.pronto) return { id: 'pronto', rotulo: 'Film · Ready', titulo: 'Your film is ready', sub: 'Watch it, download the MP4 or make the next one.', passo: 3, semCobranca: null }
  if (s.falhou) return { id: 'nao_terminou', rotulo: 'Film · Not finished', titulo: "Your film didn't finish", sub: 'If a render fails, the credits for it come back to your account.', passo: 2, semCobranca: null }
  if (s.escrevendo) return { id: 'escrevendo', rotulo: 'Film · Writing', titulo: 'Writing your script', sub: 'Planning every scene of your film. You review the script before anything is made.', passo: 1, semCobranca: SEM_COBRANCA_NA_REVISAO }
  if (s.ideia) return { id: 'ideia', rotulo: 'Film · Your idea', titulo: 'Create your film', sub: 'One idea in. A finished film out.', passo: 0, semCobranca: null }
  if (s.revisao) return { id: 'revisao', rotulo: 'Film · Script review', titulo: 'Review your script', sub: 'Check every scene before anything is made. Edit what you want, then create your film.', passo: 1, semCobranca: SEM_COBRANCA_NA_REVISAO }
  if (s.cenas) return { id: 'cenas', rotulo: 'Film · Scenes', titulo: 'Direct your scenes', sub: 'Review every scene before your film is made.', passo: 1, semCobranca: null }
  if (s.detalhes) return { id: 'detalhes', rotulo: 'Film · Details', titulo: 'Pick length and quality', sub: 'Then create your film.', passo: 1, semCobranca: null }
  return { id: 'gerando', rotulo: 'Film · Making', titulo: 'Making your film', sub: 'Your film is being made scene by scene. If a render fails, the credits for it come back to your account.', passo: 2, semCobranca: null }
}

/** KINEO-STUDIO-NOVO-3011 — a entrada antiga /studio vai ao /create/film com a MESMA query, parâmetro por parâmetro (ideia/prompt,
 *  duração, estilo, voz, motor, intent_campaign, gclid, utm…). Nada é reescrito aqui: quem decide o que aceita é o próprio /create/film. */
export function rotaDoFilmeNovo(searchParams: Record<string, string | string[] | undefined>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(searchParams ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (typeof x === 'string') q.append(k, x)
  const s = q.toString()
  return s ? `/create/film?${s}` : '/create/film'
}
