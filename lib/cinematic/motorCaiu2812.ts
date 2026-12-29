// MOTOR-CAIU-2812 — o trabalho terminou na fila e o resultado volta 5xx com o erro do próprio motor no corpo: ele não vai mais sair. Não é soluço da rede.
//
// O caso (28/12, 21:29 a 21:50): o motor ficou fora do ar no fornecedor. Os pedidos morriam em 28 a 51 segundos ("downstream_service_unavailable", 504), e cada pessoa esperou 6 minutos pela
// troca de motor, porque todo 5xx do resultado era lido como rede. No filme em blocos a espera ia até o relógio da cena presa (12 a 20 minutos).
//
// O que separa os dois é o corpo. O erro do trabalho é a lista que o fornecedor documenta (https://fal.ai/docs/model-apis/errors): { detail: [{ loc, type, msg }] }. A porta de rede que cai
// responde HTML, vazio ou outro JSON, e aí a espera de sempre continua. Quem chama só pergunta depois do COMPLETED com o id conferido. Módulo puro: não lê rede nem banco.

/** O tipo do erro com que o motor encerrou o trabalho. null = não dá para afirmar: segue esperando. */
export function motorCaiu2812(http: unknown, corpo: unknown): string | null {
  if (typeof http !== 'number' || http < 500 || http > 599) return null
  const detalhe = corpo && typeof corpo === 'object' ? (corpo as { detail?: unknown }).detail : null
  const primeiro: unknown = Array.isArray(detalhe) ? detalhe[0] : null
  const tipo = primeiro && typeof primeiro === 'object' ? (primeiro as { type?: unknown }).type : null
  return typeof tipo === 'string' && /^[a-z][a-z_]{2,79}$/.test(tipo) ? tipo : null
}
