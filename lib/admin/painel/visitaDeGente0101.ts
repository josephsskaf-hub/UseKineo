type Evento = {
  name: string; session_id: string | null; created_at: string; path?: string | null
  is_bot?: string | boolean | null; ip?: string | null; ip_hash?: string | null; metadata?: Record<string, unknown> | null
  seconds?: unknown; clicked?: unknown; scrolled?: unknown
}
export const ENTRADAS = ['auth_callback_completed', 'email_signup_completed']
const sim = (valor: unknown) => valor === true || valor === 'true'
export function rede(p: Evento) {
  const ip = p.ip ?? p.ip_hash ?? p.metadata?.ip_hash
  return typeof ip === 'string' && ip.trim() ? 'ip:' + ip.trim() : 's:' + p.session_id
}

// A prova pertence à sessão. Só depois de verificar cada sessão agrupamos por endereço.
export function visitasDeGente<T extends Evento>(linhas: readonly T[], fim: number, eventos: readonly Evento[] = linhas, fora: ReadonlySet<string> = new Set()) {
  const inicio = new Map<string, T>()
  for (const p of linhas) {
    const id = p.session_id, bot = p.is_bot ?? p.metadata?.is_bot
    if (!id?.trim() || fora.has(id) || p.name !== 'landing_session_started' || (bot !== false && bot !== 'false') ||
        /^\/(?:admin|api)(?:\/|$)/.test(p.path ?? '')) continue
    const em = Date.parse(p.created_at), antes = inicio.get(id)
    if (em <= fim && (!antes || em < Date.parse(antes.created_at))) inicio.set(id, p)
  }
  const sessoes = new Map<string, T>()
  for (const e of eventos) {
    const id = e.session_id, p = id && inicio.get(id)
    if (!id || !p || sessoes.has(id)) continue
    const em = Date.parse(e.created_at), desde = em - Date.parse(p.created_at)
    if (!(em <= fim && desde >= 0)) continue
    const ficou = e.name === 'visit_stay' && (Number(e.seconds ?? e.metadata?.seconds) >= 10 ||
      sim(e.clicked ?? e.metadata?.clicked) || sim(e.scrolled ?? e.metadata?.scrolled))
    if (desde >= 10_000 || ficou || ENTRADAS.includes(e.name)) sessoes.set(id, p)
  }
  const pessoas = new Map<string, T>(), aberturas = new Set<string>()
  for (const [id, p] of inicio) {
    const chave = rede(p)
    aberturas.add(chave)
    if (!sessoes.has(id)) continue
    const anterior = pessoas.get(chave)
    if (!anterior || Date.parse(p.created_at) < Date.parse(anterior.created_at)) pessoas.set(chave, p)
  }
  return { sessoes, pessoas, semToque: aberturas.size - pessoas.size }
}
