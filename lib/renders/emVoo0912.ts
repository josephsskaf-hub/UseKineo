// KINEO-FILME-PRONTO-0912 — o que conta como "filme da pessoa ainda renderizando" (puro; a rota /api/renders/in-flight
// só lê o banco e entrega as linhas aqui). Mesmas regras da sonda /api/compose/active, mas para a LISTA, não só o último:
//   · claim de montagem (compose_submission_claim) cujo render_id ainda não virou linha em `videos`;
//   · claim do filme de cenas (cinematic_submission_claim) com status 'settled' (fornecedor aceitou e o crédito saiu)
//     que ainda não chegou à montagem (nenhuma claim de montagem com o mesmo generation id);
//   · PAREDE-NASCENDO-2512: a mesma claim ainda 'pending'/'done', nos primeiros 3 minutos: o pedido entrou e o servidor prepara o filme;
//   · fora: claim com rejeição de qualidade ou refação de cena pendente (não é render andando), claim cinematográfica
//     'released' ou parada sem confirmar além desse prazo, e qualquer geração com generation_stage_error DEPOIS do nascimento da claim
//     (casada pelo generation_id que o evento de estágio carrega).
// Janela de 15 min, a mesma da sonda: o p80 da espera é 6,3 min e a cauda do Kling 4 passa de 10.

export const JANELA_EM_VOO_MS = 15 * 60 * 1000
export const MAX_EM_VOO = 5
/** PAREDE-NASCENDO-2512 — entre o pedido e o aceite do fornecedor (roteiro, imagens, conferência): 46 s na mediana, até 148 s em 14 dias. Passou disto sem confirmar, não é mais um filme começando. */
export const JANELA_NASCENDO_MS = 3 * 60 * 1000

export interface ClaimLida {
  metadata?: unknown
  session_id?: unknown
  created_at?: unknown
}

export interface FilmeEmVooLido {
  /** generation id (session_id da claim) */
  id: string
  started_at: string
  /** 'scenes' = filmando as cenas; 'final_cut' = montagem (voz, legenda, música) */
  stage: 'scenes' | 'final_cut'
}

const ID = /^[A-Za-z0-9_-]{8,100}$/

function meta(row: ClaimLida): Record<string, unknown> {
  return row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata) ? row.metadata as Record<string, unknown> : {}
}
function idDa(row: ClaimLida): string {
  return typeof row.session_id === 'string' && ID.test(row.session_id) ? row.session_id : ''
}
function quando(row: ClaimLida): number {
  return typeof row.created_at === 'string' ? Date.parse(row.created_at) : NaN
}

/** O pedido do filme já entrou e o servidor ainda o prepara. */
export function estaNascendo(row: ClaimLida, agoraMs: number): boolean {
  const status = meta(row).status, idade = agoraMs - quando(row)
  return (status === 'pending' || status === 'done') && Number.isFinite(idade) && idade < JANELA_NASCENDO_MS
}

/** A falha mais nova de cada geração. Falha que não diz de qual filme é (quase todas vêm da tela, antes de haver filme) não derruba nenhum. */
function falhasPorGeracao(falhas: readonly ClaimLida[]): Map<string, number> {
  const falhaDe = new Map<string, number>()
  for (const f of falhas) {
    const g = meta(f).generation_id
    const t = quando(f)
    if (typeof g === 'string' && g && Number.isFinite(t)) falhaDe.set(g, Math.max(t, falhaDe.get(g) ?? -Infinity))
  }
  return falhaDe
}

/** PAREDE-NASCENDO-2512 — ESTE filme falhou depois de nascer? A falha de outro filme da mesma conta não conta. */
export function geracaoMorreu(row: ClaimLida, falhas: readonly ClaimLida[]): boolean {
  return (falhasPorGeracao(falhas).get(idDa(row)) ?? -Infinity) > quando(row)
}

export function filmesEmVooDasClaims(input: {
  compose: readonly ClaimLida[]
  cinematic: readonly ClaimLida[]
  falhas: readonly ClaimLida[]
  renderIdsProntos: readonly string[]
  agoraMs?: number
}): FilmeEmVooLido[] {
  const agoraMs = input.agoraMs ?? Date.now()
  const prontos = new Set(input.renderIdsProntos)
  const falhaDe = falhasPorGeracao(input.falhas)
  const morreu = (id: string, nasceu: number) => (falhaDe.get(id) ?? -Infinity) > nasceu

  // o filme nasce na claim das cenas; a montagem vem depois. "Started N min ago" conta do nascimento.
  const nasceuEm = new Map<string, number>()
  for (const row of input.cinematic) {
    const id = idDa(row)
    const t = quando(row)
    if (id && Number.isFinite(t)) nasceuEm.set(id, Math.min(t, nasceuEm.get(id) ?? Infinity))
  }

  const saida = new Map<string, FilmeEmVooLido>()
  const comMontagem = new Set<string>()
  const composeDaMaisNova = [...input.compose].sort((a, b) => (quando(b) || 0) - (quando(a) || 0))
  for (const row of composeDaMaisNova) {
    const id = idDa(row)
    // só a claim de montagem mais nova de cada geração decide (ordenadas da mais nova para a mais velha)
    if (!id || comMontagem.has(id)) continue
    comMontagem.add(id)
    const m = meta(row)
    const t = quando(row)
    if (!Number.isFinite(t)) continue
    const renderId = typeof m.render_id === 'string' ? m.render_id.trim() : ''
    if (renderId && prontos.has(renderId)) continue
    if (m.quality_rejection || m.scene_retry) continue
    if (m.scene_failure_finalizer) continue // KINEO-DIALOGO-VIRA-FALA-2412 — a trava do estorno não é montagem: o filme já terminou sem entrega
    if (morreu(id, t)) continue
    if (!saida.has(id)) saida.set(id, { id, started_at: new Date(Math.min(t, nasceuEm.get(id) ?? t)).toISOString(), stage: 'final_cut' })
  }
  for (const row of input.cinematic) {
    const id = idDa(row)
    if (!id || comMontagem.has(id) || saida.has(id)) continue
    const m = meta(row)
    const t = quando(row)
    if ((m.status !== 'settled' && !estaNascendo(row, agoraMs)) || !Number.isFinite(t)) continue
    if (morreu(id, t)) continue
    saida.set(id, { id, started_at: new Date(t).toISOString(), stage: 'scenes' })
  }
  return [...saida.values()]
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
    .slice(0, MAX_EM_VOO)
}
