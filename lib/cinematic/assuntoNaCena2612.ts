// KINEO-ASSUNTO-NA-CENA-2612 — "5 strange animals": a cena do segundo bicho perdia a ficha do primeiro (o juiz viu que não era dela) e ganhava no lugar o assunto do pedido, que era o primeiro bicho:
// "Main subject clearly visible in frame: a hoatzin bird standing in a swamp. A pangolin rolls into a ball." A conferência do fim (elencoDaIdeia2612) não pegava, porque procurava "standing" nas cenas.
// A regra: se outra cena já mostra o assunto e esta já mostra outra coisa concreta, a frase não entra aqui. Se nenhuma cena mostra o assunto, ela entra como sempre: é o que garante o assunto no filme.
export type ModoAssuntoNaCena2612 = 'off' | 'public'
export const ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'public'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
const tem = (texto: string, w: string) => new RegExp('(?<![\\p{L}])' + escapa(w) + '(?:s|es)?(?![\\p{L}])', 'iu').test(texto)

// ── o núcleo do assunto ──
const GENERO = /^(?:bird|fish|animal|creature|insect|reptile|mammal|amphibian|beast|shark|whale|monkey|frog|snake|spider|lizard|tree|flower|plant|dinosaur)s?$/iu
const QUALIDADE = /^(?:strange|weird|rare|wild|deadly|dangerous|giant|huge|tiny|small|little|big|large|old|young|baby|cute|beautiful|amazing|bizarre|unusual|exotic|deep|sea|water|land|night|white|black|red|blue|green|yellow|orange|purple|pink|brown|grey|gray|golden|silver|dark|bright|tall|long|short|fast|slow|real|talking|flying|swimming|unknown|mysterious|extinct|living|dead|single|lone|first|last|main|\p{L}+(?:ous|ful|less|ish|ing|ed))$/iu
/** "a hoatzin bird standing in a swamp" → "hoatzin": a espécie quando o nome é genérico; senão o nome ("a giant dragon" → "dragon"). */
export function nucleoDoAssunto2612(frase: string): string {
  const np = limpa(frase).split(/\s(?:with|in|on|at|of|that|who|from|over|under|near|through|inside)\s|[,(]|(?<=(?<![\p{L}])(?!(?:the|two|one)\s)\p{L}{3,})\s\p{L}+ing(?![\p{L}])/iu)[0].split(' '), nome = np[np.length - 1] ?? '', antes = np[np.length - 2] ?? ''
  const n = GENERO.test(nome) && /^\p{L}{4,}$/u.test(antes) && !QUALIDADE.test(antes) ? antes : nome
  return n.toLowerCase().replace(/(?<=(?:x|ch|sh|ss))es$/u, '').replace(/(?<=\p{L}{2}[^s])s$/u, '')
}
/** Os nomes que provam o assunto na cena: a espécie e o próprio nome ("hoatzin", "bird"). */
export const nomesDoAssunto2612 = (frase: string): string[] => { const nome = limpa(frase).split(/\s(?:with|in|on|at|of|that|who|from|over|under|near|through|inside)\s|[,(]/u)[0].toLowerCase().split(' '), n = nucleoDoAssunto2612(frase); return [n, ...nome.filter((w) => GENERO.test(w))].filter((w, i, l) => w.length >= 3 && l.indexOf(w) === i) }

// ── a cena já mostra outra coisa? ──
const NAO_E_COISA = /^(?:camera|shot|frame|scene|view|angle|lens|background|foreground|light|lighting|sunlight|moonlight|shadows?|air|moment|end|start|story|detail|details|action|movement|motion|silence|sound|morning|evening|night|day|dawn|dusk|distance|center|middle|side|top|bottom|edge|way|time|look|style|film|animation|subject|viewer|wings?|head|eyes?|face|body|tail|legs?|feet|foot|beak|mouth|teeth|claws?|skin|fur|feathers|hands?|arms?)$/iu
/** O que a cena mostra, sem a frase do assunto, as fichas, o meio e o enquadramento. */
const soAAcao = (plano: string): string => limpa(plano).replace(/Main subject clearly visible in frame:\s*[^.\n]+\./gu, ' ').replace(/^Film visual medium:[^.]*\.\s*/u, '').replace(/(?:Identity|Visible|consistent design|Named character in this shot):[^\n]*?\.(?=\s|$)/gu, ' ').split(/\b9:16\b/u)[0]
/** Outra cena já mostra o assunto, e esta já mostra outra coisa concreta: a frase do assunto não cabe aqui. */
export const temCenaPropria2612 = (planos: readonly string[], i: number, frase: string, modo: ModoAssuntoNaCena2612 = ASSUNTO_NA_CENA_2612): boolean => { const nomes = nomesDoAssunto2612(frase), cita = (p: string) => nomes.some((n) => tem(soAAcao(p), n)); return modo === 'public' && nomes.length > 0 && !cita(planos[i] ?? '') && planos.some((p, j) => j !== i && cita(p)) && mostraOutraCoisa2612(planos[i] ?? '', frase) }

/** Um nome com artigo que não é o assunto, nem câmera, nem luz, nem parte do corpo: "an axolotl rests on the lake bed". "It spreads its wings" não mostra outra coisa. */
export function mostraOutraCoisa2612(plano: string, frase: string): boolean {
  const acao = soAAcao(plano), doAssunto = new Set((frase.toLowerCase().match(/[\p{L}-]{3,}/gu) ?? []))
  return [...acao.matchAll(/(?<![\p{L}])(?:an?|the|two|three|several|some)\s+(?=((?:[\p{L}-]+(?:\s+|(?=[.,;:!?]|$))){1,4}))/giu)].some((m) => {
    const ws = m[1].trim().toLowerCase().split(/\s+/), corte = ws.findIndex((w, i) => i > 0 && /^(?:in|on|at|of|with|and|over|under|near|from|to|into|by|as|is|are|its|his|her|the|an?|\p{L}{3,}s|\p{L}+ing)$/iu.test(w)), np = corte > 0 ? ws.slice(0, corte) : ws, n = np[np.length - 1]
    return n.length >= 3 && !np.some((w) => NAO_E_COISA.test(w)) && !QUALIDADE.test(n) && !doAssunto.has(n)
  })
}
