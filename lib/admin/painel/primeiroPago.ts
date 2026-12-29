// PRIMEIRO-PAGO-2612 — pedido do Joseph em 26/12/2026: "gostaria de saber como foi o 1 vídeo pago, isso é importante também, desse nosso cliente novo".
// E, às 22:11: "a gente tem que ficar extremamente atento com o vídeo que a pessoa faz antes de assinar e o vídeo depois".
// Para cada cliente novo: o último filme de antes de pagar, o primeiro que saiu depois do pagamento, quanto a pessoa esperou, a nota e o que ela fez com ele.
// Módulo puro: quem lê o banco é leitura.ts.
import { nomeDoPais, type Filme } from './contas'
import { paisQueCompra } from './paisQueCompra'
import type { UltimoFilme } from './ultimas'

const VIU = new Set(['video_ready_viewed', 'premiere_ready_seen', 'film_reveal_played_5s', 'film15_free_film_watched'])
const PEDIU = new Set(['studio_simple_generate_clicked', 'analyze_idea_clicked', 'kids_cartoon_generate_clicked', 'generate_started'])
const FALHOU = new Set(['generate_failed', 'video_generation_failed', 'generation_failed_screen_shown'])
const BAIXOU = 'video_downloaded', FALTOU = 'wall_before_script'
export const SINAIS_DO_PRIMEIRO: readonly string[] = [...VIU, ...PEDIU, ...FALHOU, BAIXOU, FALTOU]
/** Quem pediu há mais tempo que isto estava em outro pedido. */
const ESPERA_MAXIMA_MS = 90 * 60_000
/** O aviso de que a pessoa viu pode chegar um instante antes de o filme ser gravado na lista. */
const FOLGA_MS = 60_000

export type ClienteNovo = { id: string; email: string; nome?: string | null; valor?: string | null; pais: string | null; plano: string | null; pagou: number }
export type SinalDoCliente = { user_id: string | null; name: string; created_at: string; video_id?: string | null }
export type PrimeiroPago = {
  id: string; email: string; nome: string | null; valor: string | null; pais: string; compra: boolean; plano: string | null; pagou: number
  /** O último filme que a pessoa viu pronto antes de pagar. null = pagou sem ter feito filme. */
  antes: UltimoFilme | null
  filme: UltimoFilme | null
  /** Minutos entre o primeiro toque para gerar e o filme pronto. Sem o toque gravado, não se inventa. */
  esperou: number | null
  viu: boolean; baixou: boolean; falhou: boolean
  depois: 'fez outro' | 'faltou crédito' | 'pediu outro' | null
}

export function montarPrimeiros(agora: number, dados: { clientes: ClienteNovo[]; filmes: Filme[]; primeiro: Map<string, UltimoFilme>; anterior?: Map<string, UltimoFilme>; sinais: SinalDoCliente[] }): PrimeiroPago[] {
  return [...dados.clientes].sort((a, b) => b.pagou - a.pagou).map((c): PrimeiroPago => {
    const seus = dados.sinais.flatMap(s => { const em = Date.parse(s.created_at); return s.user_id === c.id && em >= c.pagou && em <= agora ? [{ nome: s.name, em, videoId: s.video_id }] : [] }).sort((a, b) => a.em - b.em)
    const [primeiro, segundo] = dados.filmes.flatMap(f => { const em = Date.parse(f.created_at); return f.user_id === c.id && em >= c.pagou && em <= agora ? [{ id: f.id, em }] : [] }).sort((a, b) => a.em - b.em)
    const pronto = primeiro?.em ?? null, antes = seus.filter(s => pronto === null || s.em < pronto)
    // Com ID a pessoa pode rever o primeiro mesmo depois do segundo. Sem ID vale a janela de sempre.
    const com = pronto === null ? [] : seus.filter(s => s.em >= pronto - FOLGA_MS &&
      (s.videoId == null ? s.em < (segundo?.em ?? Infinity) : s.videoId === primeiro.id))
    const depois = pronto === null ? [] : seus.filter(s => s.em > pronto)
    const pedido = pronto === null ? undefined : antes.find(s => PEDIU.has(s.nome) && s.em >= pronto - ESPERA_MAXIMA_MS)
    return {
      id: c.id, email: c.email, nome: c.nome ?? null, valor: c.valor ?? null, pais: nomeDoPais(c.pais), compra: paisQueCompra(c.pais), plano: c.plano, pagou: c.pagou, antes: dados.anterior?.get(c.id) ?? null,
      filme: pronto === null ? null : dados.primeiro.get(c.id) ?? { titulo: 'Sem título', em: pronto, segundos: null, nota: null, capa: null },
      esperou: pedido && pronto !== null ? Math.max(1, Math.round((pronto - pedido.em) / 60_000)) : null,
      viu: com.some(s => VIU.has(s.nome)), baixou: com.some(s => s.nome === BAIXOU), falhou: antes.some(s => FALHOU.has(s.nome)),
      depois: segundo !== undefined ? 'fez outro' : depois.some(s => s.nome === FALTOU) ? 'faltou crédito' : depois.some(s => PEDIU.has(s.nome)) ? 'pediu outro' : null,
    }
  })
}
