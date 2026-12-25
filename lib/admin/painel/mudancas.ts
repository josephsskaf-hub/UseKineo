// KINEO-ADMIN-NOVO-2312 — "O que mudou no site". Uma linha por mudança que o cliente vê, a mais nova em cima.
// `olhar` é o número que a mudança quer mexer: a tela compara os dias depois dela com o mesmo tempo antes.
export type Olhar = 'nota' | 'pagamento' | 'venda'
export type Mudanca = { em: string; titulo: string; olhar: Olhar; ate?: string }

export const MUDANCAS: readonly Mudanca[] = [
  { em: '2026-12-25T00:59:00-03:00', titulo: 'Studio novo, tudo em uma tela', olhar: 'pagamento' },
  { em: '2026-12-24T18:27:00-03:00', titulo: 'Oferta que continua a história do filme', olhar: 'venda' },
  { em: '2026-12-24T00:50:00-03:00', titulo: 'Botão de comprar créditos mais fácil', olhar: 'pagamento' },
  { em: '2026-12-23T22:44:00-03:00', titulo: 'Planos mais fáceis no celular', olhar: 'pagamento' },
  { em: '2026-12-23T21:42:00-03:00', titulo: 'Compra em um toque', olhar: 'pagamento' },
  { em: '2026-12-23T20:21:00-03:00', titulo: '30% no primeiro mês', olhar: 'venda', ate: '2026-12-31' },
  { em: '2026-12-23T18:09:00-03:00', titulo: 'Conserto da nota dos filmes', olhar: 'nota' },
]
