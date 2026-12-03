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
//   · País desconhecido (sem cabeçalho, 'XX', 'T1', lixo) = os dois campos AUSENTES. Nada de gravar lixo.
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
  const pais = paisDoRequest(headers)
  if (pais === null) return
  metadata.country = pais
  metadata.country_free_film = paisDaListaConfirmado(pais) !== null
}
