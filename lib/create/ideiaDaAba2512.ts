// IDEIA-DA-ABA-2512 — o que a pessoa escreveu fica nesta aba até virar filme ou ela apagar: recarregar, abrir os planos ou trocar de tela não some com a ideia.
import { GUEST_FILM_DRAFT_KEY_PREFIX } from './homeFilmSignupReceipt'

// Só nesta aba, só para quem escreveu (a mesma conta, ou visitante) e por um dia. O texto nunca vai ao endereço nem ao servidor.
const CHAVE = 'kineo:ideia-da-aba', PRAZO = 24 * 3600_000

export type IdeiaDaAba = {
  tela: 'home' | 'film' | 'cartoon' | 'publica'
  texto: string
  campo?: string
  /** A ideia que veio no link, quando houve. A mesma chegada devolve o que a pessoa editou; outra chegada traz a ideia nova. */
  base?: string
  /** Só esta volta do login pode retomar as edições da conta. */
  retomada?: string
  /** O que a própria tela sabe ler de volta. */
  ajustes?: unknown
}

// Form fields have independent scopes, even on a page with several entry points.
// Only the active idea is shared with the editor. Empty strings suppress samples.
const campos = CHAVE + ':campo:'
const chaveCampo = (nome: string) => campos + window.location.pathname + ':' + nome

function expirou(v: { em: number }) {
  return !Number.isFinite(v.em) || v.em > Date.now() || Date.now() - v.em > PRAZO
}

function formato(valor: unknown, modelo: unknown): boolean {
  if (modelo === null || typeof modelo !== 'object') return typeof valor === typeof modelo
  return !!valor && typeof valor === 'object' && !Array.isArray(valor) &&
    Object.entries(modelo).every(([k, v]) => formato((valor as Record<string, unknown>)[k], v))
}

// Separate incoming links and history entries without storing the prompt in history.
function entryId() {
  const id = history.state?.kineoTextEntry
  if (typeof id === 'string') return id
  const fresh = crypto.randomUUID()
  history.replaceState({ ...history.state, kineoTextEntry: fresh }, '')
  return fresh
}

export function campoDaAba<T>(dono: string | null, nome: string, modelo: T, entryTTL?: number): T | undefined {
  try {
    const v = JSON.parse(sessionStorage.getItem(chaveCampo(nome)) ?? 'null')
    if (v?.dono !== dono || expirou(v)) return
    if (!entryTTL && v.entry) return
    if (entryTTL && (v.entry !== entryId() || Date.now() - v.em >= entryTTL)) return
    if (formato(v.valor, modelo)) return v.valor
  } catch { /* storage can be blocked */ }
}

// Remember which of several inputs on the page the person used last. No text
// goes in the pointer. Returning to this page also restores its Create target.
const ativo = () => CHAVE + ':ativo:' + window.location.pathname
export function reativarCampoDaAba(dono: string | null, nome: string, texto: string) {
  try {
    // The five answer forms restore their local field, but only change()
    // may make it the shared idea again after Back from Film.
    if (/^(rpm|payout|reels|roundup|engines)-start-a-short$/.test(nome)) return
    const campo = chaveCampo(nome)
    if (!texto.trim() || sessionStorage.getItem(ativo()) !== campo) return
    const atual = ideiaDaAba(dono)
    if (atual?.campo !== campo || atual.texto !== texto) guardarIdeiaDaAba(dono, { tela: 'publica', texto, campo })
  } catch { /* armazenamento bloqueado */ }
}

export function guardarCampoDaAba(dono: string | null, nome: string, valor: unknown, texto?: string, entryTTL?: number) {
  try {
    const campo = chaveCampo(nome)
    const record = { dono, em: Date.now(), valor, entry: entryTTL ? entryId() : undefined }
    sessionStorage.setItem(campo, JSON.stringify(record))
    if (texto !== undefined) {
      if (texto.trim()) sessionStorage.setItem(ativo(), campo)
      else if (sessionStorage.getItem(ativo()) === campo) sessionStorage.removeItem(ativo())
      if (texto.trim() || ideiaDaAba(dono)?.campo === campo) guardarIdeiaDaAba(dono, { tela: 'publica', texto, campo })
    }
  } catch { /* aguarda uma edição com armazenamento disponível */ }
}

/** Caixa vazia só apaga o que é da própria conta: quem entrou depois na mesma aba não leva embora o rascunho de quem saiu. */
function minha(dono: string | null): boolean {
  try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')?.dono === dono } catch { return true }
}

export function guardarIdeiaDaAba(dono: string | null, ideia: IdeiaDaAba): void {
  try {
    const antes = ideiaDaAba(dono)
    if (antes && (!ideia.texto.trim() || (ideia.campo && ideia.campo === antes.campo && ideia.texto !== antes.texto))) {
      // Unlink only tab-local landing drafts, never a login or payment receipt.
      for (const key of Object.keys(sessionStorage)) {
        if (!key.startsWith(GUEST_FILM_DRAFT_KEY_PREFIX)) continue
        try {
          const r = JSON.parse(sessionStorage.getItem(key) ?? 'null')
          if (r?.tabOwner === dono && r?.draft?.text === antes.texto) sessionStorage.removeItem(key)
        } catch { /* ignore malformed drafts */ }
      }
    }
    // A generated variation selected on this page belongs to the input too.
    const mesmaOrigem = ideia.tela === 'publica' && antes?.campo?.startsWith(campos + window.location.pathname + ':')
    const campo = ideia.campo ?? (mesmaOrigem || antes?.texto === ideia.texto ? antes?.campo : undefined)
    if (!ideia.texto.trim() && !ideia.campo && antes?.campo?.startsWith(campos)) sessionStorage.removeItem(antes.campo)
    if (!ideia.texto.trim() && antes) sessionStorage.removeItem(campos + '/:home-scene')
    if (!ideia.texto.trim()) { if (minha(dono)) sessionStorage.removeItem(CHAVE); return }
    sessionStorage.removeItem(campos + '/create/cartoon:cartoon-choice')
    sessionStorage.setItem(CHAVE, JSON.stringify({ ...ideia, campo, dono, em: Date.now() }))
    // A cópia do visitante só sai depois de a aba guardar o texto para o dono.
    if (dono && ideia.retomada) sessionStorage.removeItem(GUEST_FILM_DRAFT_KEY_PREFIX + ideia.retomada)
  } catch { /* sem armazenamento, a caixa segue como antes */ }
}

export function ideiaDaAba(dono: string | null, base = '', retomada?: string): IdeiaDaAba | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (!v || v.dono !== dono || typeof v.texto !== 'string' || !v.texto.trim() || !['home', 'film', 'cartoon', 'publica'].includes(v.tela)) return null
    if (expirou(v)) return null
    if (retomada && (!dono || v.retomada !== retomada)) return null
    if (base.trim() && (v.base ?? '').trim() !== base.trim()) return null
    return { tela: v.tela, texto: v.texto, campo: typeof v.campo === 'string' ? v.campo : undefined, base: v.base, retomada: v.retomada, ajustes: v.ajustes }
  } catch { return null }
}

// Vincula a caixa ao pedido sem renovar o prazo. A próxima edição grava uma ideia
// sem esse vínculo, mesmo que a pessoa digite de novo o mesmo texto.
export function vincularPedidoDaAba(dono: string, texto: string, pedido: string) {
  try {
    const v = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (v?.dono !== dono || v.tela !== 'film' || expirou(v) || v.texto !== texto || v.ajustes?.text !== texto) return
    sessionStorage.setItem(CHAVE, JSON.stringify({ ...v, pedido }))
  } catch { /* O pedido continua disponível na revisão. */ }
}

export function narradorNaAba(dono: string, pedido: string) {
  try {
    const v = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (v?.dono !== dono || v.pedido !== pedido || expirou(v) || !v.ajustes?.dialogue) return
    v.ajustes.dialogue = null
    sessionStorage.setItem(CHAVE, JSON.stringify(v))
  } catch { /* A escolha fica também no pedido. */ }
}

/** A pessoa escreveu outra coisa nesta aba depois daquele instante? A ideia mais nova vence o rascunho guardado antes de pagar. */
export function ideiaMaisNova2912(dono: string | null, textos: string[], desde: unknown): boolean {
  const v = ideiaDaAba(dono)
  if (!v || typeof desde !== 'number' || textos.some(t => t.trim() === v.texto.trim())) return false
  try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')?.em > desde } catch { return false }
}

/** O filme foi aceito: a próxima caixa abre limpa. */
export function esquecerIdeiaDaAba(): void {
  try {
    const current = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    sessionStorage.removeItem(CHAVE)
    if (typeof current?.campo === 'string' && current.campo.startsWith(campos)) sessionStorage.removeItem(current.campo)
    sessionStorage.removeItem(campos + '/create/cartoon:cartoon-choice')
    sessionStorage.removeItem(campos + '/create/cartoon:cartoon-voice')
    sessionStorage.removeItem(campos + '/:home-scene')
  } catch { /* sem armazenamento, nada foi guardado */ }
}
