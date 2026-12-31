// LIMITE-DA-CAMPANHA-3012: recibo exato do que lib/kling4Trial.ts ganhou (a confirmação do grupo depois da reserva). Edição a mais continua reprovando.
const TROCAS = [
  ["  // Concorrência entre a consulta do grupo e a reserva global. Só o grátis por país usa esta confirmação.\n  grupoExcedido?: () => Promise<boolean | null>\n", ''],
  [`  const devolver = async () => {
    try { await reservation.release?.() } catch { /* devolução é melhor esforço: falhar só deixa a reserva presa */ }
  }
  if (deps.grupoExcedido && await deps.grupoExcedido()) {
    await devolver()
    return { engineUsed: 'seedance15_cap', costUsd: 0, reason: 'group_cap' }
  }
`, ''],
  ['      await devolver()\n', '      try { await reservation.release?.() } catch { /* devolução é melhor esforço: falhar só deixa a reserva presa, como antes */ }\n'],
]
/** Tira o trecho desta entrega. Sem ele, ou com um pedaço faltando, devolve o texto como veio. */
export function semLimiteCampanha3012(texto) {
  let t = texto.replace(/\r\n/g, '\n')
  if (TROCAS.some(([novo]) => t.split(novo).length !== 2)) return t
  for (const [novo, antigo] of TROCAS) t = t.replace(novo, () => antigo)
  return t
}
