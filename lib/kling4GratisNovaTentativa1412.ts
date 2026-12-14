// KINEO-NOVA-TENTATIVA-GRATIS-1412 [dono 14/12 17:47: "Sim, opção A"] — a conta grátis que o teto de 24 h barra DEPOIS de falha nossa segue no
// mesmo filme grátis (Gemini Omni Flash → Kling 4.0), em vez de receber a recusa 422.
//
// O CASO (14/12): o 1º filme grátis de 15 s reserva no razão do grátis (kling4_trial_films), o envio falha do nosso lado (502, nenhuma cena
// aceita) e o crédito volta. A pessoa aperta de novo. A regra (c) do teto (lib/kling4GratisTeto.ts) conta QUALQUER envio que reservou, então a
// 2ª tentativa era desviada ao motor barato. Desde 14/12 00:45 não há motor barato (sem H3): a 2ª tentativa virou 422 com um texto que manda
// a pessoa fazer o que ela já fez. Quem pagou a conta da nossa falha foi o cliente.
//
// A REGRA NOVA (só decide a NOVA TENTATIVA; o teto, a trava antifraude e o razão do dia não mudam):
//   a conta passa de novo quando TODAS valem:
//     1. passou na trava antifraude e NÃO é retomada do robô (a rota garante; o robô tem a esteira própria, KINEO-RETOMADA-SEM-H3-1012);
//     2. a conta tem de 1 a NOVA_TENTATIVA_GRATIS_TETO_1412 reservas próprias na janela de 24 h (ou seja: foi o teto DA CONTA que barrou);
//     3. TODA reserva da janela tem o débito correspondente ESTORNADO (prova positiva de que a tentativa falhou e o crédito voltou);
//     4. nenhuma OUTRA conta do mesmo aparelho reservou na janela (a regra do aparelho continua inteira).
//   Leitura que falhou = não passa (nunca autoriza envio pago sem prova).
//   A nova tentativa reserva NO RAZÃO do grátis (teto de US$ 60 por dia UTC intacto), pulando só a regra das 24 h da função do banco
//   (p_cap_24h=false, o mesmo parâmetro da conta da casa). Depois da própria reserva, DUAS provas: (i) as reservas da conta na janela não
//   passam de 1 + teto; (ii) a conta não tem NENHUM outro débito de filme sem estorno (outro pedido em voo ou entregue). Falhou uma =
//   devolve a reserva e desiste. Assim 2 cliques simultâneos depois de uma falha nunca rendem 2 filmes grátis: o pedido que debitou por
//   último sempre vê o débito do outro [revisão independente 14/12, achado 1].
//   Pior caso por conta: 3 reservas de US$ 2,355 em 24 h (em 08/11 foram 20 reservas de 2 contas).
//
// MÓDULO PURO (sem import): o servidor (lib/kling4GratisNovaTentativa1412Server.ts) e o guardião (scripts/test-nova-tentativa-gratis-1412.mjs)
// leem as MESMAS regras.

/** Interruptor. 'on' = a regra vale para todas as contas · 'off' = nenhuma leitura a mais, o 422 de antes. */
export const NOVA_TENTATIVA_GRATIS_1412: 'on' | 'off' = 'on'
export const NOVA_TENTATIVA_GRATIS_1412_VERSAO = 'nova_tentativa_gratis_1412_v1' as const
/** Evento de SERVIDOR (está em SERVER_ONLY_EVENTS de app/api/events/route.ts): um por avaliação, com o veredito e o motivo. */
export const NOVA_TENTATIVA_GRATIS_EVENTO_1412 = 'free_film_retry_1412' as const
export const NOVA_TENTATIVA_GRATIS_JANELA_HORAS_1412 = 24
/** Novas tentativas por conta dentro da janela (além do 1º envio). 2 = no máximo 3 reservas em 24 h. */
export const NOVA_TENTATIVA_GRATIS_TETO_1412 = 2
/** O motor que a nova tentativa tenta primeiro (o mesmo do filme grátis). Só rótulo do evento. */
export const NOVA_TENTATIVA_GRATIS_DESTINO_1412 = 'gemini_omni_flash' as const

/** Lista FECHADA de motivos de recusa (null = admitida). 'corrida_no_teto' e 'outro_pedido_em_voo' só nascem na prova depois da reserva. */
export type NovaTentativaMotivo1412 =
  | 'desligada'
  | 'robo'
  | 'fora_do_teto'
  | 'sem_leitura'
  | 'sem_tentativa_anterior'
  | 'teto_novas_tentativas'
  | 'tentativa_sem_estorno'
  | 'outra_conta_no_aparelho'
  | 'corrida_no_teto'
  | 'outro_pedido_em_voo'

export const NOVA_TENTATIVA_MOTIVOS_1412: readonly NovaTentativaMotivo1412[] = [
  'desligada', 'robo', 'fora_do_teto', 'sem_leitura', 'sem_tentativa_anterior', 'teto_novas_tentativas', 'tentativa_sem_estorno',
  'outra_conta_no_aparelho', 'corrida_no_teto', 'outro_pedido_em_voo',
]

export interface NovaTentativaProva1412 {
  /** a chamada veio do robô da fila (modo serviço) ou o pedido é uma retomada 'parked-…' */
  robo: boolean
  /** conta da casa (lista exata) */
  casa: boolean
  /** conta paga */
  pago: boolean
  /** reservas (> 0) DESTA conta no razão do grátis dentro da janela; null = leitura falhou */
  reservasConta: number | null
  /** quantas dessas reservas têm o débito correspondente estornado; null = leitura falhou */
  estornadas: number | null
  /** reservas (> 0) de OUTRAS contas do mesmo aparelho na janela; null = leitura falhou */
  reservasAparelho: number | null
}

const inteiro = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0

/** null = a conta ganha a nova tentativa · motivo = fica como estava (o 422 antes do débito). A ordem importa. */
export function novaTentativaDoGratisMotivo1412(p: NovaTentativaProva1412, modo: 'on' | 'off' = NOVA_TENTATIVA_GRATIS_1412): NovaTentativaMotivo1412 | null {
  if (modo !== 'on') return 'desligada'
  if (p.robo === true) return 'robo'
  if (p.casa === true || p.pago === true) return 'fora_do_teto'
  if (!inteiro(p.reservasConta)) return 'sem_leitura'
  if (p.reservasConta === 0) return 'sem_tentativa_anterior'
  if (p.reservasConta > NOVA_TENTATIVA_GRATIS_TETO_1412) return 'teto_novas_tentativas'
  if (!inteiro(p.estornadas)) return 'sem_leitura'
  if (p.estornadas !== p.reservasConta) return 'tentativa_sem_estorno'
  if (!inteiro(p.reservasAparelho)) return 'sem_leitura'
  if (p.reservasAparelho > 0) return 'outra_conta_no_aparelho'
  return null
}

/**
 * A prova DEPOIS da própria reserva (null = provou). `reservasNaJanela` já inclui a linha desta tentativa; `outrosEmVoo` são os débitos de filme
 * da conta SEM estorno, fora o deste pedido. Passa só com as duas leituras boas, a própria linha contada (>= 1), no máximo 1 + teto linhas e
 * nenhum outro débito em voo. Qualquer outra coisa = desiste (a reserva é devolvida ao dia).
 */
export function novaTentativaMotivoDepoisDaReserva1412(reservasNaJanela: number | null, outrosEmVoo: number | null, teto: number = NOVA_TENTATIVA_GRATIS_TETO_1412): NovaTentativaMotivo1412 | null {
  if (!inteiro(reservasNaJanela) || !inteiro(outrosEmVoo) || reservasNaJanela < 1) return 'sem_leitura'
  if (reservasNaJanela > 1 + teto) return 'corrida_no_teto'
  if (outrosEmVoo > 0) return 'outro_pedido_em_voo'
  return null
}

/** Início da janela (ISO), a partir de agora. */
export function novaTentativaDesde1412(nowMs: number): string {
  return new Date(Math.max(nowMs - NOVA_TENTATIVA_GRATIS_JANELA_HORAS_1412 * 3_600_000, 0)).toISOString()
}

/** O que vai ao evento: só números, booleano e rótulo de lista fechada. Nunca e-mail, texto do cliente ou digital de aparelho. */
export function novaTentativaParaEvento1412(i: {
  motivo: NovaTentativaMotivo1412 | null; fase: 'admissao' | 'reserva'; generationId: unknown
  reservasConta: number | null; estornadas: number | null; reservasAparelho: number | null
}): Record<string, unknown> {
  const motivo = i.motivo === null ? null : NOVA_TENTATIVA_MOTIVOS_1412.includes(i.motivo) ? i.motivo : 'sem_leitura'
  return {
    admitida: motivo === null,
    motivo,
    fase: i.fase === 'reserva' ? 'reserva' : 'admissao',
    generation_id: typeof i.generationId === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(i.generationId) ? i.generationId : null,
    reservas_conta: inteiro(i.reservasConta) ? i.reservasConta : null,
    estornadas: inteiro(i.estornadas) ? i.estornadas : null,
    reservas_aparelho: inteiro(i.reservasAparelho) ? i.reservasAparelho : null,
    teto_novas: NOVA_TENTATIVA_GRATIS_TETO_1412,
    janela_horas: NOVA_TENTATIVA_GRATIS_JANELA_HORAS_1412,
    destino: motivo === null ? NOVA_TENTATIVA_GRATIS_DESTINO_1412 : null,
    versao: NOVA_TENTATIVA_GRATIS_1412_VERSAO,
  }
}
