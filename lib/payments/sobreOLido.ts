// KINEO-CREDITO-POR-SEGUNDO-2612 — a gravação que soma crédito só vale sobre a linha que foi lida. Se um débito, um estorno ou outro aviso de pagamento gravou no
// meio, nenhuma linha casa e quem chamou lê de novo: ninguém apaga o que o outro fez. As colunas dadas aqui têm de existir no banco (profiles não tem updated_at).
/* eslint-disable @typescript-eslint/no-explicit-any */
export function sobreOLido(gravacao: any, lido: Record<string, unknown>): any {
  return Object.entries(lido).reduce((q, [coluna, valor]) => (valor == null ? q.is(coluna, null) : q.eq(coluna, valor)), gravacao)
}
