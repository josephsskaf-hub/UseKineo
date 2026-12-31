// RESERVA-FECHA-NA-HORA-3112: recibo exato do que lib/kling4Trial.ts e lib/cinematic/motoresGuias0812.ts ganharam. Edição a mais continua reprovando.
import { readFileSync } from 'node:fs'
const TROCAS = JSON.parse(readFileSync(new URL('./desfaz-reserva-fecha-3112.json', import.meta.url), 'utf8'))
/** Tira os trechos desta entrega. Sem eles, ou com um pedaço faltando, devolve o texto como veio. */
export function semReservaFecha3112(texto, arquivo) {
  let t = texto.replace(/\r\n/g, '\n')
  const trocas = TROCAS[arquivo] ?? []
  if (trocas.some(([novo]) => t.split(novo).length !== 2)) return t
  for (const [novo, antigo] of trocas) t = t.replace(novo, () => antigo)
  return t
}
