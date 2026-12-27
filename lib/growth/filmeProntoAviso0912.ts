// KINEO-FILME-PRONTO-0912 — "a pessoa ir vendo os vídeos dela que estão renderizando" (dono 09/12 ~04h).
//
// POR QUÊ (auditoria 09/12, item 2; banco de 14 dias, humano de país comprador):
//   · a espera vai de 4,3 min (mediana) a 6,3 min (p80);
//   · 27 de 47 levaram a aba para o fundo durante a espera (render_wait_backgrounded);
//   · 18 de 47 nunca viram o filme pronto: 17 receberam o e-mail de filme pronto, 0 têm push e só 3 baixaram depois.
// O filme fica pronto e ninguém avisa a tempo; quando o e-mail chega, o link abria a Library solta, sem a oferta.
//
// O QUE ESTE MÓDULO DECIDE (puro, sem rede, sem DOM; o guardião executa cada função):
//   1. o título da aba com o progresso enquanto o filme renderiza;
//   2. se a página pode tocar o som de pronto (regra do navegador: só depois de a pessoa interagir com a página);
//   3. o convite "Notify me when it's ready" (pode ser recusado; recusado, não volta);
//   4. quais renders em voo são OUTROS filmes da pessoa (o dela já tem o palco próprio);
//   5. os três eventos novos, cada um com o rótulo do que mede.

export const FILME_PRONTO_0912_VERSION = 'filme_pronto_0912_v1'

/** Os eventos desta entrega. O rótulo vai no metadata (`label`) e diz exatamente o que o evento mede. */
export const FILM_READY_EVENTS = {
  tabReturned: {
    name: 'film_ready_tab_returned',
    label: 'voltou à aba do Kineo depois que o filme ficou pronto com a aba no fundo (todas as telas de geração; surface diz qual)',
  },
  notificationClicked: {
    name: 'film_ready_notification_clicked',
    label: 'clicou na notificação do navegador "Your film is ready" (só sai com permissão dada no convite; todas as telas de geração)',
  },
  emailOpenedReveal: {
    name: 'film_ready_email_opened_reveal',
    label: 'abriu a revelação do próprio filme pelo link do e-mail de filme pronto (entrega imediata ou lembrete; from diz qual)',
  },
} as const

export type FilmReadyEventKey = keyof typeof FILM_READY_EVENTS

/** Metadata comum: o rótulo e a versão viajam com o evento, para a tabela do /admin não depender de memória. */
export function filmReadyEventMeta(key: FilmReadyEventKey, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...extra, label: FILM_READY_EVENTS[key].label, version: FILME_PRONTO_0912_VERSION }
}

// ── 1. Título da aba com o progresso ────────────────────────────────────────────────────────────────────────────

/** O mesmo número da barra do palco: com cenas, prontas/total; sem cenas, o progresso exibido. null = sem número. */
export function progressoDaEspera(input: { prontas: number; total: number; exibido: number | null | undefined }): number | null {
  const { prontas, total } = input
  if (Number.isFinite(total) && total > 0 && Number.isFinite(prontas)) {
    return Math.round((Math.max(0, Math.min(prontas, total)) / total) * 100)
  }
  const e = input.exibido
  return typeof e === 'number' && Number.isFinite(e) ? Math.round(e) : null
}

/**
 * "⏳ 42% · Making your film — Kineo". O número fica entre 1 e 99 enquanto renderiza: 0% parece parado e 100% parece
 * pronto (o pronto tem título próprio, que pisca). Sem número, o título da espera de sempre.
 */
export function tituloDaEspera(pct: number | null | undefined): string {
  if (typeof pct !== 'number' || !Number.isFinite(pct)) return '⏳ Making your film… — Kineo'
  const n = Math.max(1, Math.min(99, Math.round(pct)))
  return `⏳ ${n}% · Making your film — Kineo`
}

// ── 2. Som de pronto ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A página pode tocar som? Só se a pessoa já interagiu com ela (clique, tecla, toque). É a regra de autoplay do
 * navegador (Chrome/Safari bloqueiam áudio sem ativação) e é o pedido do dono: o som não pode assustar quem nem tocou
 * na página. `navigator.userActivation.hasBeenActive` quando existe; senão, a marca que o próprio hook grava no 1º
 * clique ou tecla (Firefox antigo). Sem nenhum dos dois: não toca (falha fechada).
 */
export function podeTocarSom(input: { hasBeenActive?: boolean | null; marcouInteracao?: boolean | null }): boolean {
  if (input.hasBeenActive === true) return true
  if (input.hasBeenActive === false) return input.marcouInteracao === true
  return input.marcouInteracao === true
}

/** O som: duas notas curtas e baixas (~0,5 s no total). Frequência em Hz, início e duração em segundos. */
export const SOM_DE_PRONTO = {
  volume: 0.08,
  notas: [
    { hz: 880, inicio: 0, duracao: 0.18 },
    { hz: 1318.5, inicio: 0.2, duracao: 0.28 },
  ],
} as const

// ── 3. Convite "Notify me when it's ready" ─────────────────────────────────────────────────────────────────────

export const CONVITE_AVISO_TEXTO = "Notify me when it's ready"
export const CONVITE_AVISO_RECUSA = 'No thanks'
/** localStorage: a pessoa recusou o convite. Recusado, ele não volta nesta conta/navegador. */
export const CONVITE_AVISO_RECUSADO_KEY = 'kineo_notify_invite_declined_0912'

export type PermissaoAviso = 'unsupported' | 'default' | 'granted' | 'denied'

/** O que o convite mostra: o botão (só com permissão ainda não pedida e sem recusa), a confirmação, ou nada.
 *  semInscricao: a permissão existe, mas o servidor não tem para onde avisar. Aí vale só o que a aba faz sozinha. */
export function estadoDoConvite(perm: PermissaoAviso, recusou: boolean, semInscricao = false): 'convite' | 'ligado' | 'aba' | 'nada' {
  if (perm === 'granted') return semInscricao ? 'aba' : 'ligado'
  if (perm === 'unsupported' || perm === 'denied') return 'aba'
  return recusou ? 'nada' : 'convite'
}

// ── 4. Outros filmes da pessoa em voo ──────────────────────────────────────────────────────────────────────────

export interface FilmeEmVoo {
  /** generation id (session_id da claim). */
  id: string
  started_at: string
  quality: string | null
}

/** Os renders em voo que NÃO são o filme do palco. Sem id do filme do palco: todos (o palco ainda não tem claim). */
export function outrosFilmesEmVoo(lista: readonly FilmeEmVoo[] | null | undefined, meuId: string | null | undefined): FilmeEmVoo[] {
  if (!Array.isArray(lista)) return []
  const meu = typeof meuId === 'string' ? meuId.trim() : ''
  return lista.filter((f) => f && typeof f.id === 'string' && f.id && f.id !== meu)
}

/** "Started 3 min ago" — minutos inteiros, nunca negativo. */
export function minutosDesde(startedAt: string, agora: number): number {
  const t = Date.parse(startedAt)
  if (!Number.isFinite(t)) return 0
  return Math.max(0, Math.floor((agora - t) / 60000))
}

// ── 5. Para onde a notificação e o e-mail levam ────────────────────────────────────────────────────────────────

export const REVELACAO_PATH = '/studio/film-ready'
