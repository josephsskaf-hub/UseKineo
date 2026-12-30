// EPISODIO-NA-CAIXA-2612 — quem já tem um filme e abre Film sem ideia encontra a caixa com o próximo episódio da história dela, que já estava escrito.
// Só preenche a caixa vazia: o que a pessoa digitou, o rascunho dela e a ideia do endereço sempre ganham. Nada é gerado nem cobrado aqui.
// VOLTA: PROXIMO_NA_CAIXA_2612 = 'off' devolve a caixa vazia.
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import type { Oferta } from '@/lib/temporada2612/portas'

export const PROXIMO_NA_CAIXA_2612 = 'public' as 'off' | 'public'

/** Veio preenchida · a pessoa tirou o nosso texto (botão, apagou ou trocou) · criou (com o nosso, com o nosso mudado ou com o dela). */
export const PROXIMO_EVENTOS = { preencheu: 'next_episode_box_filled', limpou: 'next_episode_box_cleared', criou: 'next_episode_box_created' } as const

export type ProximoNaCaixa = {
  filme: { id: string; titulo: string; video: string; poster: string | null }
  /** O nome da história, curto. Vazio = a etiqueta diz só "Next episode". */
  serie: string
  /** null = o filme já era continuação de outro e não sabemos qual número é este. */
  numero: number | null
  texto: string
  ajustes: { voiceMode?: 'characters' | 'narrator'; vozDoLink?: 'characters' | 'narrator'; engine?: string; seconds?: number; language?: string; aspect?: string; look?: FilmLook }
  /** "Make it a season", embaixo da etiqueta. Só vem com a porta da caixa aberta (lib/temporada2612/portas). */
  temporada?: Oferta
}

const texto = (v: unknown): v is string => typeof v === 'string' && Boolean(v.trim())
export function conferirProximo(v: unknown): ProximoNaCaixa | null {
  const p = v as ProximoNaCaixa | null
  if (!p || typeof p !== 'object' || !p.filme || !texto(p.filme.id) || !texto(p.filme.titulo) || !texto(p.filme.video) || !texto(p.texto)) return null
  if (typeof p.serie !== 'string' || !(p.numero === null || (Number.isInteger(p.numero) && p.numero >= 2)) || !p.ajustes || typeof p.ajustes !== 'object') return null
  return p
}

/** Sem resposta, a caixa segue vazia. */
export async function lerProximo(dono: string): Promise<ProximoNaCaixa | null> {
  try {
    const r = await fetch('/api/create/next-episode', { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(5000) })
    const d = r.ok ? await r.json() : null
    return d?.dono === dono ? conferirProximo(d.proximo) : null
  } catch { return null }
}

function pares(v: string): string[] {
  const t = v.toLowerCase().normalize('NFC'), palavras: string[] = t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  // Língua sem espaço entre as palavras: conta por letra.
  const p = palavras.length >= 8 ? palavras : [...t.replace(/\s+/g, '')]
  return p.slice(1).map((x, i) => p[i] + ' ' + x)
}
/** O texto da caixa ainda é o nosso, mesmo com mudanças? Metade ou mais da nossa sequência de palavras continua lá. */
export function aindaEhOProximo(naCaixa: string, nosso: string): boolean {
  if (!naCaixa.trim()) return false
  if (naCaixa.trim() === nosso.trim()) return true
  const nossos = pares(nosso), resta = new Map<string, number>()
  for (const x of pares(naCaixa)) resta.set(x, (resta.get(x) ?? 0) + 1)
  let ficou = 0
  for (const x of nossos) { const n = resta.get(x) ?? 0; if (n) { resta.set(x, n - 1); ficou++ } }
  return nossos.length > 0 && ficou / nossos.length >= 0.5
}

// O que esta aba já mostrou: recarregar não desfaz o "limpar", e o episódio que já foi pedido não volta para ser pedido de novo.
// `naCaixa` = o texto que está ligado a ele agora. O vínculo só volta para esse texto exato, passe ele por Cartoons, pelos planos ou pela Library.
// Uma gaveta por conta: a sugestão de quem entrou não apaga o vínculo de quem saiu.
const gaveta = (dono: string) => 'kineo:proximo-na-caixa:' + dono, PRAZO = 24 * 3600_000
type DaAba = { proximo: ProximoNaCaixa; encerrado: boolean; naCaixa: string; hd1080: boolean }
export function proximoDaAba(dono: string | null | undefined): DaAba | null {
  if (!dono) return null
  try {
    const v = JSON.parse(sessionStorage.getItem(gaveta(dono)) ?? 'null'), proximo = conferirProximo(v?.proximo)
    return v?.dono === dono && proximo && Number.isFinite(v.em) && v.em <= Date.now() && Date.now() - v.em <= PRAZO ? { proximo, hd1080: v.hd1080 === true, encerrado: v.encerrado === true, naCaixa: typeof v.naCaixa === 'string' ? v.naCaixa : '' } : null
  } catch { return null }
}
export function guardarProximoDaAba(dono: string, proximo: ProximoNaCaixa, naCaixa: string, encerrado = false, hd1080 = false): void {
  try { sessionStorage.setItem(gaveta(dono), JSON.stringify({ dono, em: Date.now(), proximo, encerrado, naCaixa, hd1080 })) } catch { /* sem armazenamento, só esta tela sabe */ }
}

// O episódio pedido agora há pouco não é oferecido em outra aba enquanto o filme é feito. Depois da entrega, o último filme já é outro.
const pedidoDe = (dono: string) => 'kineo:proximo-pedido:' + dono, FAZENDO_MS = 30 * 60_000
export function marcarProximoPedido(dono: string, id: string): void {
  try { localStorage.setItem(pedidoDe(dono), JSON.stringify({ dono, id, em: Date.now() })) } catch { /* sem armazenamento, só esta aba sabe */ }
}
export function proximoPedidoHaPouco(dono: string, id: string): boolean {
  try { const v = JSON.parse(localStorage.getItem(pedidoDe(dono)) ?? 'null'); return v?.dono === dono && v.id === id && Number.isFinite(v.em) && Date.now() - v.em >= 0 && Date.now() - v.em <= FAZENDO_MS } catch { return false }
}
