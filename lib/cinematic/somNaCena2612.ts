// KINEO-SOM-NA-CENA-2612 — no filme narrado, voz e som não entram na descrição da cena.
//
// O defeito (ensaios de 26/12/2026): a descrição escrita para o motor saía "close-up of two metal tape reels turning slowly, with her voice audible in the background" e "as the radio broadcasts
// her name", e outra dizia "exclaiming, 'Master!'" ao lado de "Mouth closed, no speaking". O motor desenha e também fala: gera voz por cima da narração, que entra depois.
//
// Formas fechadas, só o pedaço que se ouve: o rádio que aparece fica, o que ele diz sai. O que não casa com nenhuma forma, ou deixaria a cena vazia, fica como estava. Módulo puro.
export type ModoSomNaCena2612 = 'off' | 'public'
/** 'off' = a descrição de antes, byte a byte. */
export const SOM_NA_CENA_2612: ModoSomNaCena2612 = 'public'

const APARELHO = "(?:radio|television|tv|phone|smartphone|speakers?|loudspeaker|intercom|tape(?: recorder)?|recorder|recording|answering machine|voicemail|megaphone)"
const OUVE = '(?:audible|heard|playing|echoing|ringing out|whispering|speaking|singing|calling|crackling|booming|fading)'
const SOM = "(?:voices?|music|songs?|melody|whispers?|laughter|sounds?|footsteps|sirens?|applause|chanting|narration|announcement|static|humming)"
const DIZ = '(?:says?|saying|said|exclaims?|exclaiming|whispers?|whispering|shouts?|shouting|yells?|yelling|asks?|asking|announces?|announcing|declares?|declaring|mutters?|muttering|murmurs?|murmuring|calls? out|calling out|cries out|crying out|screams?|screaming|replies|replying|warns?|warning)'
const FALANDO = '(?:saying|exclaiming|whispering|shouting|yelling|asking|announcing|declaring|muttering|murmuring|calling out|crying out|screaming|replying|warning)'
const FIM = '(?=[,.;!?]|$)'
const CORTES: ReadonlyArray<RegExp> = [
  // ", with June's voice audible in the background warning about the lights"
  new RegExp(`(?:,\\s+(?:(?:with|and|while|as)\\s+)?|\\s+(?:with|and|while|as)\\s+)(?:[\\p{L}'’-]+\\s+){0,5}?${SOM}\\s+(?:is\\s+|are\\s+|can be\\s+)?(?:softly\\s+|faintly\\s+|loudly\\s+)?${OUVE}(?![\\p{L}])[^,.;!?]*${FIM}`, 'giu'),
  // "as the radio broadcasts her missing status", "while the phone plays a message"
  new RegExp(`,?\\s+(?:as|while|and)\\s+(?:the|a|an|her|his|their|an? old|the old)\\s+(?:[\\p{L}-]+\\s+){0,2}?${APARELHO}\\s+(?:softly\\s+|quietly\\s+)?(?:broadcasts?|announces?|says?|reports?|plays?|repeats?|whispers?|reads out|warns?)(?![\\p{L}])[^,.;!?]*${FIM}`, 'giu'),
  // ", a voice whispers behind her"
  new RegExp(`,?\\s+(?:as|while|and)?\\s*(?:a|an|the|her|his)\\s+(?:[\\p{L}-]+\\s+){0,2}?voice\\s+${DIZ}(?![\\p{L}])[^,.;!?]*${FIM}`, 'giu'),
  // ", exclaiming, 'Master!'": só o gerúndio pendurado na ação; "he says '…' and closes the book" e "a sign that says 'Open'" perderiam o sentido e ficam
  new RegExp(`(?:,\\s*(?:and\\s+|while\\s+)?|\\s+(?:and|while)\\s+)${FALANDO}\\s*[,:]?\\s*(?:"[^"]{1,200}"|“[^”]{1,200}”|(?<![\\p{L}])['‘](?:[^'’]|['’](?=\\p{L})){1,200}['’](?!\\p{L}))`, 'giu'),
]
const palavras = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length
/** A descrição sem o que só se ouve. */
export function semSomNaCena2612(descricao: string, modo: ModoSomNaCena2612 = SOM_NA_CENA_2612): string {
  if (modo !== 'public' || typeof descricao !== 'string' || !descricao) return descricao
  let t = descricao
  for (const re of CORTES) t = t.replace(re, '')
  if (t === descricao) return descricao
  t = t.replace(/\s+([,.;!?])/g, '$1').replace(/([.!?])[.,;]+/g, '$1').replace(/\s{2,}/g, ' ').trim()
  return palavras(t) >= 4 ? t : descricao
}
/** O pedido em que os personagens falam: ali a fala na cena é o que a pessoa quer. A rota marca a política visual do pedido. */
export const COM_VOZ_NA_CENA_2612 = new WeakSet<object>()
