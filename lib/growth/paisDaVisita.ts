// KINEO-PAIS-NA-VISITA-0312 — o país da VISITA no pouso (`landing_session_started`).
//
// POR QUE (dono, 03/12 ~13:25: "meu maior medo é o fluxo... resolver o problema de fluxo de países compradores"): as
// visitas estão estáveis (~2.000 por semana), mas o evento de pouso não gravava país. O país só existia depois do
// cadastro (profiles.signup_country), então não dava para contar quantas visitas de país comprador chegam por dia nem a
// conversão delas.
//
// REGRAS:
//   · O país vem SÓ do servidor (cabeçalho da Vercel `x-vercel-ip-country`, lido por `paisDoRequest`, a mesma régua do
//     /api/geo e do cadastro). Qualquer `country` / `country_free_film` mandado pelo navegador é apagado antes.
//   · País desconhecido (sem cabeçalho, 'XX', 'T1', lixo, 'ß') = os dois campos AUSENTES. Nada de gravar lixo.
//   · `country_free_film` usa `paisDaListaConfirmado` (a lista PAISES_FILME_GRATIS), para o painel não repetir a lista.
//   · Só etiqueta: nunca barra, nunca lança (o sink de eventos é analytics e não pode perder a gravação).
import { paisDaListaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'

export const EVENTO_POUSO = 'landing_session_started'

export function carimbarPaisDaVisita(
  metadata: Record<string, unknown>,
  headers: { get(name: string): string | null } | null | undefined,
): void {
  delete metadata.country
  delete metadata.country_free_film
  // Revisão 03/12: o valor CRU tem de ser 2 letras A–Z antes de normalizar. A régua comum faz toUpperCase() antes de
  // validar, e 'ß' (Latin-1, cabe num cabeçalho HTTP) vira 'SS' e passava como país. A régua comum fica como está (o
  // cadastro e a cota semanal dependem dela); este filtro vale só aqui.
  let bruto: unknown = null
  try {
    bruto = headers?.get('x-vercel-ip-country') ?? null
  } catch {
    return
  }
  if (typeof bruto !== 'string' || !/^[A-Za-z]{2}$/.test(bruto.trim())) return
  const pais = paisDoRequest(headers)
  if (pais === null) return
  metadata.country = pais
  metadata.country_free_film = paisDaListaConfirmado(pais) !== null
}
