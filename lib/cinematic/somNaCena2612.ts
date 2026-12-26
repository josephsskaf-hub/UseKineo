// KINEO-SOM-NA-CENA-2612 — no filme narrado, voz e som não entram na descrição da cena.
//
// O defeito (ensaios de 26/12/2026): a descrição escrita para o motor saía "close-up of two metal tape reels turning slowly, with her voice audible in the background" e "as the radio broadcasts
// her name", e outra dizia "exclaiming, 'Master!'" ao lado de "Mouth closed, no speaking". O motor desenha e também fala: gera voz por cima da narração, que entra depois.
//
// Formas fechadas, só o pedaço que se ouve: o rádio que aparece fica, o que ele diz sai, e a oração seguinte, que se vê, fica. O que não casa com nenhuma forma, ou deixaria a cena vazia, fica como estava. Módulo puro.
export type ModoSomNaCena2612 = 'off' | 'public'
/** 'off' = a descrição de antes, byte a byte. */
export const SOM_NA_CENA_2612: ModoSomNaCena2612 = 'public'

/** "speaker" no singular é também quem discursa. Só o que não tem tela: "the TV plays a soccer match" e "her phone plays a video" se veem. */
const APARELHO = '(?:radio|speakers|loudspeakers?|intercom|tape(?: recorder)?|recorder|recording|answering machine|voicemail|megaphone)'
const OUVE = '(?:audible|heard|playing|echoing|ringing out|whispering|speaking|singing|calling|crackling|booming|fading)'
const SOM = "(?:voices?|music|songs?|melody|whispers?|laughter|sounds?|footsteps|sirens?|applause|chanting|narration|announcement|static|humming)"
const DIZ = '(?:says?|whispers?|shouts?|yells?|asks?|announces?|declares?|mutters?|murmurs?|calls?(?: out)?|cries out|screams?|replies|warns?|saying|whispering|shouting|yelling|asking|announcing|calling(?: out)?|crying out|screaming|replying|warning)'
const FALANDO = '(?:saying|exclaiming|whispering|shouting|yelling|asking|announcing|declaring|muttering|murmuring|calling out|crying out|screaming|replying|warning)'
/** Onde o pedaço que se ouve acaba: na pontuação, no fim, ou antes de outra oração ("as she sketches her dog"), que fica. Depois de "and" só vale sujeito novo ("and her dog
 *  sleeps"): em "the radio plays and hands…" o verbo é de quem saiu. Se depois dele vem outra coisa ("footsteps echoing behind her make her
 *  spin around"), a forma não casa e a descrição fica inteira. */
const PONTO = '(?=\\s*(?:[,.;!?]|$))', FIM = '(?=\\s*(?:[,.;!?]|$)|\\s+(?:as|while|when)\\s+(?!its?\\s)|\\s+and\\s+(?:the|an?|some|his|her|their|two|three|he|she|they)\\s+[\\p{L}])'
/** O que o aparelho ou a voz diz, sem passar para a oração seguinte. */
const ATE = '(?:(?!\\s(?:and|as|while|when)\\s)[^,.;!?])*'
/** O que pode vir depois do som sem deixar de ser som: um advérbio, um lugar curto, e o que a voz conta. */
const CAUDA = '(?:\\s+(?:softly|faintly|loudly|quietly|nearby|outside|overhead|somewhere|above|below|far away))?(?:\\s+(?:in|from|on|through|across|behind|off|over|inside|down|above)\\s+(?:(?:the|a|an|her|his|their|another)\\s+)?[\\p{L}-]+)?(?:\\s+(?:warning|telling|saying|asking|calling|about)(?![\\p{L}])' + ATE + ')?'
const VOLUME = '(?:softly\\s+|faintly\\s+|loudly\\s+|quietly\\s+)?', LETRA = '(?![\\p{L}])'
/** O que pode vir colado antes do som ou do aparelho: artigo, possessivo e o jeito dele. Lista fechada: em "dances to the music playing softly" há um verbo no meio, e a dança se vê. */
const DELE = "(?:the|an?|some|his|her|their|its|my|our|[\\p{L}-]+['’]s)"
const JEITO = '(?:soft|softer|faint|distant|far-off|haunting|eerie|ghostly|gentle|quiet|low|deep|loud|muffled|hushed|calm|warm|cold|sad|slow|upbeat|cheerful|festive|romantic|dramatic|mysterious|solemn|melancholic|classical|orchestral|ambient|background|jazz|piano|guitar|violin|organ|folk|choir|robotic|metallic|mechanical|male|female|familiar|strange|unseen|unknown|single|police|ambulance|church)'
const QUE_APARELHO = '(?:old|small|little|tiny|wooden|vintage|antique|portable|battered|dusty|broken|crackling|glowing|car|kitchen|bedside|desk)'
const ANTES = `(?:${DELE}\\s+)?(?:${JEITO}\\s+){0,2}`
const somQueToca = `${ANTES}${SOM}\\s+(?:is\\s+|are\\s+|can be\\s+)?${VOLUME}${OUVE}${LETRA}${CAUDA}`
const CORTES: ReadonlyArray<RegExp> = [
  // ", with her voice audible in the background warning about the lights". Depois de "with", "and" soma coisas que se veem ("with music playing and candles lit"): aí fica
  new RegExp(`,?\\s+with\\s+${somQueToca}(?:${PONTO}|(?=\\s+(?:as|while|when)\\s))`, 'giu'),
  new RegExp(`(?:,\\s+(?:(?:and|while|as)\\s+)?|\\s+(?:while|as)\\s+)${somQueToca}${FIM}`, 'giu'),
  // "with candles burning and music playing softly.": o som é o último da lista, e só ele sai
  new RegExp(`\\s+and\\s+${somQueToca}${PONTO}`, 'giu'),
  // "as the radio broadcasts her missing status"
  new RegExp(`,?\\s+(?:as|while)\\s+${DELE}\\s+(?:${QUE_APARELHO}\\s+){0,2}${APARELHO}\\s+${VOLUME}(?:broadcasts?|announces?|says?|reports?|plays?|repeats?|whispers?|reads out|warns?)${LETRA}${ATE}${FIM}`, 'giu'),
  // ", while a soft voice whispers his name": só pendurada na ação, ou uma frase inteira só dela
  new RegExp(`(?:,\\s+(?:(?:as|while|and)\\s+)?|\\s+(?:as|while)\\s+)${DELE}\\s+(?:${JEITO}\\s+){0,2}voice\\s+${DIZ}${LETRA}${ATE}${FIM}`, 'giu'),
  new RegExp(`(?<=[.!?])\\s+${DELE}\\s+(?:${JEITO}\\s+){0,2}voice\\s+${DIZ}${LETRA}${ATE}[.!?]`, 'giu'),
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
  t = t.replace(/\s+([,.;!?])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  if (/[.!?]["'”’]?$/.test(descricao.trim()) && !/[.!?]$/.test(t)) t += '.' // o ponto estava dentro das aspas que saíram
  return palavras(t) >= 4 ? t : descricao
}
/** O pedido em que os personagens falam: ali a fala na cena é o que a pessoa quer. A rota marca a política visual do pedido. */
export const COM_VOZ_NA_CENA_2612 = new WeakSet<object>()
