// KINEO-LINGUA-DA-IDEIA-2612 — quem decide a língua do roteiro quando a pessoa não escolheu.
// Nove em cada dez ideias se resolvem pelas palavras (lib/linguaDoTexto2612). Sobra a frase muito curta ("El misterio de las catacumbas") e a parenta que não se separa
// ("Tre morsomme fakta…", norueguês ou dinamarquês): só aí o escritor pergunta a um modelo pequeno, antes de escrever. Sem resposta a tempo = a regra de sempre.
import { linguaDoRoteiro, motorFalaALingua } from '@/lib/linguaDoRoteiro'
import { LINGUA_DA_IDEIA_2612, lerLingua2612, saoParentes2612, type ModoLinguaDaIdeia2612 } from '@/lib/linguaDoTexto2612'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { dominantScript } from '@/lib/scenePreviewLanguage'

export const LINGUA_NA_DUVIDA_2612_PRAZO_MS = 2_500
const PERGUNTA = 'You say which language a short-video idea is WRITTEN in. Names of people, places, brands and songs, titles and quoted lines do not count: "A chef named José visits España" is English. Hindi written in Latin letters is hi. Norwegian is no, Danish is da, Swedish is sv. Reply ONLY with JSON: {"language":"<ISO 639-1 code>"}'

type Pedir = (corpo: { model: string; temperature: number; max_tokens: number; response_format: { type: 'json_object' }; messages: Array<{ role: 'system' | 'user'; content: string }> }, opcoes: { timeout: number; maxRetries: number }) => Promise<unknown>
/** A resposta do modelo, só se for uma língua que o catálogo tem. */
export async function linguaPeloModelo2612(texto: string, pedir: Pedir): Promise<NarrationLanguage | null> {
  try {
    const r = await pedir({ model: 'gpt-4o-mini', temperature: 0, max_tokens: 20, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: PERGUNTA }, { role: 'user', content: texto.slice(0, 600) }] }, { timeout: LINGUA_NA_DUVIDA_2612_PRAZO_MS, maxRetries: 0 }) as { choices?: Array<{ message?: { content?: string | null } }> } | null
    return narrationLanguage((JSON.parse(r?.choices?.[0]?.message?.content ?? '{}') as { language?: unknown }).language)
  } catch { return null }
}

/** A língua em que o roteiro nasce: a que o pedido nomeia, a do texto e, na dúvida, a do modelo. 'en' quando nada mostra outra. */
export async function linguaDoEscritor2612(a: { texto: string; motor?: unknown; pedir: Pedir }, modo: ModoLinguaDaIdeia2612 = LINGUA_DA_IDEIA_2612): Promise<NarrationLanguage> {
  const r = linguaDoRoteiro({ hint: 'en', texto: a.texto, motor: a.motor })
  if (modo !== 'public' || r.origem === 'nomeada_no_pedido' || r.origem === 'motor_segurou') return r.language // desligada = nenhuma pergunta ao modelo
  const lida = lerLingua2612(a.texto)
  if (lida.ingles || (lida.lingua && lida.firme) || (r.language !== 'en' && !lida.lingua) || dominantScript(a.texto) || a.texto.trim().split(/\s+/u).length < 3) return r.language
  const dita = await linguaPeloModelo2612(a.texto, a.pedir)
  if (!dita || (lida.lingua && !saoParentes2612(dita, lida.lingua))) return r.language // sem resposta, ou resposta fora da família que as palavras já mostraram
  return motorFalaALingua(a.motor, dita) ? dita : 'en'
}
