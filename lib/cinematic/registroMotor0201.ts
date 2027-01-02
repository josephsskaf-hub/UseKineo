import { idDaVez } from '../cronLease'
import { seloDoFilmeGratis2511 } from '../kling4TrialBudget'
import type { CinematicClaim } from './claim'
import type { Envio0201 } from './filaMotor0201'
import type { Args } from './rascunho0101'
import { custoComReserva0201, custo0201, direto0201, type Motor0201 } from './motorPadrao0201'
import { recusaDeConteudo } from './recusaDoMotor2812'

type Conta = Pick<Args, 'db' | 'userId' | 'generationId'>
type Motivo = 'recusa_conteudo' | 'falha' | 'prazo'
export type Origem0201 = { motor: Motor0201; envio: string; motivo: Motivo; custo_usd?: number }

export function motivo0201(erro: unknown): Motivo {
  if (erro === 'prazo') return 'prazo'
  return erro === 'conteudo' || recusaDeConteudo(typeof erro === 'string' ? { message: erro } : erro)
    ? 'recusa_conteudo' : 'falha'
}

// Uma ocorrência por motor que caiu e uma entrega por filme. Nenhum texto da fila.
async function registrar(a: Conta, chave: string, path: string, dados: Record<string, unknown>) {
  try {
    await a.db.from('events').insert({
      id: idDaVez(['motor_filme_0201', a.userId, a.generationId, chave].join(':')),
      name: 'motor_filme_0201', user_id: a.userId, session_id: a.generationId, path,
      metadata: { generation_id: a.generationId, ...dados },
    })
  } catch { /* A medição não interfere no filme. */ }
}

export function semMuse0201(a: Conta, motivo: import('./museEntra0201').MotivoSemMuse0201, leitores?: string[]) {
  return registrar(a, 'escolha', '/api/generate-video-cinematic', { etapa: 'escolha', motivo, ...(leitores && { leitores }) })
}

export function falha0201(a: Conta, motor: Motor0201, motivo: Motivo, etapa: 'envio' | 'fila',
  reserva: string | null, semCusto = false) {
  return registrar(a, motor, etapa === 'envio' ? '/api/generate-video-cinematic' : '/api/cinematic-clip-status',
    { motor, etapa, motivo, resultado: motivo, reserva, custo_usd: semCusto ? 0 : direto0201(motor) ? custo0201(motor) : null })
}

export async function aoEnviar0201(a: Conta, envio: Envio0201, modelo: string | undefined,
  recusas: { model: string; message: string }[]) {
  const reserva = !modelo ? null : modelo.includes('gemini-omni') ? 'gemini' : modelo.includes('vidu') ? 'vidu_q4' : modelo.includes('kling') ? 'kling4' : null
  if (envio.origem) await falha0201(a, envio.origem.motor, envio.origem.motivo, 'envio', reserva, envio.recusado)
  if (envio.falhaGemini) {
    const erro = recusas.find(r => r.model.includes('gemini-omni'))
    await falha0201(a, 'gemini', motivo0201(erro?.message), 'envio', reserva, !!erro)
  }
}

export async function entrega0201(db: Conta['db'], c: CinematicClaim, entregue: string | null, agora = Date.now()) {
  const m = c.response?.kling4_trial as Record<string, unknown> | undefined
  if (!m || !entregue || (!m.motor_0201 && !m.origem_0201 && !m.gemini_versao && !m.gemini_queda && !m.vidu_3112)) return
  const origem = m.origem_0201 as Pick<Origem0201, 'motor' | 'envio'> | undefined
  const inicio = Date.parse(String(origem?.envio ?? m.primeiro_envio_3112 ?? m.submitted_at))
  if (!Number.isFinite(inicio)) return
  const motor = entregue === 'omni' ? 'gemini' : entregue
  const inicial = origem?.motor ?? (direto0201(motor) || (!m.gemini_queda && !m.gemini_versao) ? motor : 'gemini')
  const gemini = motor === 'gemini' && !m.vidu_3112 && !m.gemini_queda
  const estimativa = m.gemini_est_usd ?? (gemini && m.reserva_0201 && !m.tentativa_0101
    ? Math.round(15 * (await import('./geminiNaEsteira2511')).GEMINI_OMNI_REF_USD_PER_S_720P * 10000) / 10000 : null)
  const selo = gemini && typeof estimativa === 'number' ? custoComReserva0201(m, { cost_usd: estimativa, cost_basis: 'estimated' }) : seloDoFilmeGratis2511(m, {})
  await registrar({ db, generationId: c.generationId, userId: c.userId }, 'entrega', '/api/compose/status', {
    etapa: 'entrega', resultado: 'entregue', motor, motor_inicial: inicial,
    reserva: inicial === motor ? null : motor, envio_entrega_ms: Math.max(0, agora - inicio),
    custo_usd: selo?.cost_usd ?? m.cost_usd ?? null,
    base_custo: selo?.cost_basis ?? 'reserved_upper_bound',
  })
}
