// KINEO-SOM-NA-CENA-2612 — no filme narrado, voz de gente e fala não entram na descrição da cena.
//
// O defeito: a descrição escrita para o motor saía "close-up of two metal tape reels turning slowly, with her voice audible in the background", "as the radio broadcasts her name" ou "exclaiming,
// 'Master!'" ao lado de "Mouth closed, no speaking". O motor desenha e também fala: gera voz por cima da narração, que entra depois.
//
// O alcance é só o que existe: em 426 filmes reais de 30 dias, 61 frases falavam de som e 4 pediam corte, todas de voz ou de fala entre aspas. Música, passos, sirene, gravação e alto-falante ficam:
// não atrapalham o narrador, e tirá-los levava junto coisa que se vê. São três formas; se depois do trecho vier outra coisa que não o fim da frase, uma vírgula, "as", "while" ou "when", nada
// casa e a frase fica inteira. "and" nunca é atravessado. Módulo puro.
export type ModoSomNaCena2612 = 'off' | 'public'
/** 'off' = a descrição de antes, byte a byte. */
export const SOM_NA_CENA_2612: ModoSomNaCena2612 = 'public'

/** De quem é a voz: artigo, possessivo ou nome com 's, e até dois jeitos dela. Lista fechada: palavra livre aqui aceitaria um verbo, e o gesto se vê. */
const DONO = "(?:the|an?|his|her|their|its|my|[\\p{L}-]+['’]s)\\s+(?:(?:soft|faint|distant|haunting|eerie|ghostly|gentle|quiet|low|deep|loud|muffled|hushed|calm|warm|robotic|metallic|male|female|familiar|strange|unseen|unknown)\\s+){0,2}"
const OUVE = '(?:audible|heard|echoing|whispering|speaking|calling|fading)'
const DIZ = '(?:says?|whispers?|calls?|announces?|warns?|murmurs?)'
const FALANDO = '(?:saying|exclaiming|whispering|shouting|yelling|asking|announcing|declaring|muttering|murmuring|calling out|crying out|screaming|replying|warning)'
const FIM = '(?=\\s*(?:[,.;!?]|$)|\\s+(?:as|while|when)\\s+(?!its?\\s))'
/** O resto do que a voz ou o rádio diz, sem passar para a oração seguinte: em "whispers her name just before the lights go out" as luzes se veem, e a frase fica inteira. */
const ATE = '(?:(?!\\s(?:and|or|but|as|while|when|whenever|before|after|until|till|once|then|where|so|because|since|if|making|causing|which|who)\\s)[^,.;!?])*'
/** Depois de "echoing": um advérbio, um lugar curto e o que a voz conta. Um verbo ali ("echoing off the tiles startles a cat") não casa. */
const CAUDA = '(?:\\s+(?:softly|faintly|loudly|quietly|nearby|outside|overhead|above|below))?(?:\\s+(?:in|from|on|through|across|behind|off|over|inside)\\s+(?:(?:the|a|an|her|his|their)\\s+)?[\\p{L}-]+)?(?:\\s+(?:warning|telling|saying|about)(?![\\p{L}])' + ATE + ')?'
const CORTES: ReadonlyArray<RegExp> = [
  // ", its voice echoing softly" · ", with her voice audible in the background warning about the lights"
  new RegExp(`(?:,\\s+(?:(?:with|as|while)\\s+)?|\\s+(?:with|as|while)\\s+)${DONO}(?:voices?|whispers?)\\s+(?:(?:is\\s+|are\\s+)?${OUVE}(?![\\p{L}])${CAUDA}|${DIZ}(?![\\p{L}])${ATE})${FIM}`, 'giu'),
  // ", as the radio broadcasts her name": o rádio que aparece fica, o que ele diz sai
  new RegExp(`,?\\s+(?:as|while)\\s+(?:the|an?|his|her|their)\\s+(?:(?:old|small|little|wooden|vintage|car|kitchen)\\s+){0,2}radio\\s+(?:broadcasts?|announces?|says?)(?![\\p{L}])${ATE}${FIM}`, 'giu'),
  // ", exclaiming, 'Master!'" · " and shouting 'Hello!'": só o gerúndio pendurado na ação; "he says '…' and closes the book" e "a sign that says 'Open'" perderiam o sentido e ficam
  new RegExp(`(?:,\\s*(?:and\\s+|while\\s+)?|\\s+(?:and|while)\\s+)${FALANDO}\\s*[,:]?\\s*(?:"[^"]{1,200}"|“[^”]{1,200}”|(?<![\\p{L}])['‘](?:[^'’]|['’](?=\\p{L})){1,200}['’](?!\\p{L}))`, 'giu'),
]
const palavras = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length
/** A descrição sem a voz e sem a fala. */
export function semSomNaCena2612(descricao: string, modo: ModoSomNaCena2612 = SOM_NA_CENA_2612): string {
  if (modo !== 'public' || typeof descricao !== 'string' || !descricao) return descricao
  let t = descricao
  for (const re of CORTES) t = t.replace(re, '')
  if (t === descricao) return descricao
  t = t.replace(/\s+([,.;!?])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  if (/[.!?]["'”’]?$/.test(descricao.trim()) && !/[.!?]$/.test(t)) t += '.' // o ponto estava dentro das aspas que saíram
  return palavras(t) >= 4 ? t : descricao
}
/** O pedido em que os personagens falam: ali a fala na cena é o que a pessoa quer. A rota marca a política visual do pedido. */
export const COM_VOZ_NA_CENA_2612 = new WeakSet<object>()
