// KINEO-VELOCIDADE-3011 [dono 30/11: "videos estao demorando muito tambem, o que podemos fazer pra serem mais rapidos?"; missão da CEO]
// Dois consertos de TEMPO, sem mudar motor, qualidade, preço ou pedido ao fornecedor. Diagnóstico em docs/semana-3/VELOCIDADE-3011.md.
//
// (1) CUTUCADA DUPLA no cron finish-stranded-renders. 41 de 57 filmes (7 dias) são montados pelo cron (a aba não está viva) e saem
//     120,0 s depois do compose (p90 121 s), contra 65 s quando a aba monta. O Creatomate entrega o filme de 15 s em 25-30 s. A espera
//     é nossa: lib/free15GateServer devolve "pending" de propósito na consulta em que o juiz roda ("read the stored terminal verdict
//     on the NEXT poll"). A aba consulta de novo em 2,5 s; o cron só no minuto seguinte (N+2). Agora, quando a 1ª cutucada volta
//     "em revisão" (quality_review / safety_review), o cron cutuca a 2ª vez NA HORA: ela lê o veredito guardado e entrega.
//     Mesma rota, mesmo modo serviço, idempotente (o portão é compare-and-set; a linha em `videos` tem a checagem de sempre).
//     Custo: 1 GET a mais no Creatomate por filme (teto deles: 30 a cada 10 s por conta).
//
// (2) FOLHA ADIANTADA no generate-video-cinematic. A folha de personagem (FLUX dev) só era pedida DEPOIS do pool de fotos-base
//     (≈ 20 s). Agora o MESMO pedido (mesmo prompt, mesma semente, mesmo quadro) sai no começo do pool e o bloco da folha usa a promessa
//     já em voo. Se a chave do pedido de hoje não bater byte a byte com a adiantada, o bloco gera como sempre.
//
// Interruptor único por conserto: 'off' = byte a byte o de antes · 'internal' = só a lista exata da casa · 'all' = todo mundo.
import { contaDaCasaExata } from '@/lib/internalAccounts'

export type ModoVelocidade3011 = 'off' | 'internal' | 'all'
export const CUTUCADA_DUPLA_3011: ModoVelocidade3011 = 'internal'
export const FOLHA_ADIANTADA_3011: ModoVelocidade3011 = 'internal'
export const VELOCIDADE_3011_VERSAO = 'velocidade_3011_v1'

export function velocidadeLigada(modo: ModoVelocidade3011, email: string | null | undefined): boolean {
  return modo === 'all' || (modo === 'internal' && contaDaCasaExata(email))
}

/** A resposta da 1ª cutucada pede a 2ª? Só "processando EM REVISÃO" (o juiz do grátis rodou agora, ou o filtro de nudez
 *  estourou o corte de 20 s). Acerto de crédito (reconcile), erro, pronto ou render ainda em curso: não. */
export function pedeSegundaCutucada(corpo: unknown): boolean {
  if (!corpo || typeof corpo !== 'object') return false
  const c = corpo as Record<string, unknown>
  if (c.phase !== 'processing' || c.reconcile === true) return false
  return c.quality_review === true || c.safety_review === true
}

/** Cutuca; se a resposta pede, cutuca uma 2ª vez na hora (nunca uma 3ª). A 1ª lança como sempre lançou (o chamador
 *  segue com o catch de antes); a 2ª nunca lança: falhou = vale a resposta da 1ª, e o minuto seguinte cutuca como hoje. */
export async function cutucarComSegunda(
  cutucar: () => Promise<unknown>,
  ligada: () => boolean | Promise<boolean>,
): Promise<{ cutucadas: 1 | 2; corpo: unknown }> {
  const primeira = await cutucar()
  if (!pedeSegundaCutucada(primeira)) return { cutucadas: 1, corpo: primeira }
  let pode = false
  try { pode = (await ligada()) === true } catch { pode = false }
  if (!pode) return { cutucadas: 1, corpo: primeira }
  try { return { cutucadas: 2, corpo: await cutucar() } } catch { return { cutucadas: 2, corpo: primeira } }
}

/** Lê o corpo JSON de uma resposta da rota de status sem consumir duas vezes e sem lançar. */
export async function corpoDaCutucada(res: unknown): Promise<unknown> {
  try {
    const r = res as { clone?: () => { json: () => Promise<unknown> }; json?: () => Promise<unknown> } | null
    if (!r) return null
    if (typeof r.clone === 'function') return await r.clone().json()
    return typeof r.json === 'function' ? await r.json() : null
  } catch { return null }
}

/** A chave do pedido da folha: o objeto INTEIRO que vai ao gerador (prompt, sufixo, semente, janela, quadro). Só reaproveita a
 *  promessa adiantada se esta chave bater byte a byte com a do pedido de hoje. */
export function chaveDaFolha(pedido: unknown): string {
  return JSON.stringify([VELOCIDADE_3011_VERSAO, pedido ?? null])
}

/** O caderno das folhas adiantadas: guarda a promessa por chave; `tomar` devolve (e remove) só quando a chave bate. */
export function novoCadernoDeFolhas<T>(): { guardar: (chave: string, p: Promise<T>) => void; tomar: (chave: string) => Promise<T> | null; tamanho: () => number } {
  const m = new Map<string, Promise<T>>()
  return {
    guardar: (chave, p) => { p.catch(() => undefined) /* sem rejeição solta: quem tomar recebe a mesma falha de sempre */; m.set(chave, p) },
    tomar: (chave) => { const p = m.get(chave) ?? null; if (p) m.delete(chave); return p },
    tamanho: () => m.size,
  }
}
