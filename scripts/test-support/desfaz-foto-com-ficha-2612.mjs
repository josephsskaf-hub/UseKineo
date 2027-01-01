// KINEO-FOTO-COM-FICHA-2612 — recibo exato desta entrega em lib/cinematic/criticoStill.ts: os hashes de antes e de depois e os trechos trocados. Só para guardiões históricos, que tiram esta camada antes de conferir a deles.
// Edição desconhecida, parcial ou a mais fica como está e continua reprovando lá. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
export const FOTO_COM_FICHA_2612 = JSON.parse(readFileSync(new URL('./desfaz-foto-com-ficha-2612-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n'), sha = (t) => createHash('sha256').update(t).digest('hex')
// EM-PE-0101. Conferir o arquivo inteiro, tirar só as quatro linhas revistas e conferir a impressão anterior.
function semEmPe0101(texto) {
  if (sha(texto) !== 'ec62e8f2fa928910d790dd77f1721b8625b7ed08d7fb6348e600efa3982ad43e') return texto
  for (const [de, para] of [
    ["export const PLANO_ABERTO_0101 = ' This full-body wide shot is intentional. A smaller subject or face is fine. Size alone is never a defect. Still check for missing or incorrect subjects.'\n",""],
    ["  planoAberto0101?: boolean\n",""],
    ["  const sistema = (e.referencia ? STILL_CRITIC_SISTEMA + STILL_CRITIC_IDENTIDADE : STILL_CRITIC_SISTEMA) + (e.planoAberto0101 ? PLANO_ABERTO_0101 : '') // KINEO-META95-PERSONAGEM-2010 — sem folha, o sistema de sempre\n","  const sistema = e.referencia ? STILL_CRITIC_SISTEMA + STILL_CRITIC_IDENTIDADE : STILL_CRITIC_SISTEMA // KINEO-META95-PERSONAGEM-2010 — sem folha, o sistema de sempre\n"],
    ["  const elenco = elencoNoPrompt(e.prompt), sistema = (e.quem ? sistemaComQuem2612(e.quem) : STILL_CRITIC_SISTEMA_OBSERVA) + (e.planoAberto0101 ? PLANO_ABERTO_0101 : '')\n","  const elenco = elencoNoPrompt(e.prompt), sistema = e.quem ? sistemaComQuem2612(e.quem) : STILL_CRITIC_SISTEMA_OBSERVA\n"],
  ]) {
    if (texto.split(de).length !== 2) throw Error('EM-PE-0101: trecho ausente ou repetido')
    texto = texto.replace(de, () => para)
  }
  if (sha(texto) !== FOTO_COM_FICHA_2612.afterSha256) throw Error('EM-PE-0101: crítico divergente')
  return texto
}
/** O texto sem esta entrega, ou o mesmo texto se ele não é exatamente o "depois" dela. */
export function semFotoComFicha2612(source, file) {
  if (typeof source !== 'string' || String(file ?? '').replace(/\\/g, '/') !== FOTO_COM_FICHA_2612.file) return source
  let r = semEmPe0101(lf(source))
  if (sha(r) !== FOTO_COM_FICHA_2612.afterSha256) return source
  for (const h of FOTO_COM_FICHA_2612.hunks) r = r.replace(h.after, () => h.before)
  if (sha(r) !== FOTO_COM_FICHA_2612.beforeSha256) throw Error('desfaz-foto-com-ficha-2612: resultado divergente')
  return source.includes('\r\n') ? r.replace(/\n/g, '\r\n') : r
}
