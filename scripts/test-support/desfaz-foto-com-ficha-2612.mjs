// KINEO-FOTO-COM-FICHA-2612 — recibo exato desta entrega em lib/cinematic/criticoStill.ts: os hashes de antes e de depois e os trechos trocados. Só para guardiões históricos, que tiram esta camada antes de conferir a deles.
// Edição desconhecida, parcial ou a mais fica como está e continua reprovando lá. Nunca usar em lib/app.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
export const FOTO_COM_FICHA_2612 = JSON.parse(readFileSync(new URL('./desfaz-foto-com-ficha-2612-fontes.json', import.meta.url), 'utf8'))
const lf = (t) => String(t).replace(/\r\n/g, '\n'), sha = (t) => createHash('sha256').update(t).digest('hex')
/** O texto sem esta entrega, ou o mesmo texto se ele não é exatamente o "depois" dela. */
export function semFotoComFicha2612(source, file) {
  if (typeof source !== 'string' || String(file ?? '').replace(/\\/g, '/') !== FOTO_COM_FICHA_2612.file) return source
  let r = lf(source)
  if (sha(r) === '45d12543cbfb29a037f69793422d1214ce2307b48b7d56feb671f47e99fcca17') {
    // FICHA-RÁPIDA-3112. O resultado ainda precisa coincidir com o recibo de 2612.
    r = r.replace("  base3112?: { pergunta: string; ler(url: string, raw: string): void }\n", '')
      .replace("  const elenco = elencoNoPrompt(e.prompt), original = e.quem ? sistemaComQuem2612(e.quem) : STILL_CRITIC_SISTEMA_OBSERVA\n  const sistema = e.base3112 ? original.replace('\"subject_kind_ok\":', () => e.base3112!.pergunta + '\"subject_kind_ok\":') : original", "  const elenco = elencoNoPrompt(e.prompt), sistema = e.quem ? sistemaComQuem2612(e.quem) : STILL_CRITIC_SISTEMA_OBSERVA")
      .replace(" + (observa && e.base3112 && !e.quem ? 140 : 0)", '')
      .replace("    if (observa) e.base3112?.ler(url, data.choices?.[0]?.message?.content ?? '')\n", '')
  }
  if (sha(r) !== FOTO_COM_FICHA_2612.afterSha256) return source
  for (const h of FOTO_COM_FICHA_2612.hunks) r = r.replace(h.after, () => h.before)
  if (sha(r) !== FOTO_COM_FICHA_2612.beforeSha256) throw Error('desfaz-foto-com-ficha-2612: resultado divergente')
  return source.includes('\r\n') ? r.replace(/\n/g, '\r\n') : r
}
