// KINEO-FICHA-INTEIRA-2912 — a ficha de uma pessoa sai inteira do plano, ou não sai.
//
// O defeito: o casting escreve a pessoa em duas ou três frases ("…, wearing a grey t-shirt. A distinctive detail is a silver necklace; origin: …"), e quem procurava a ficha no plano parava no primeiro
// ponto final. Tirada a ficha de quem não estava na cena, a outra metade ficava, colada na ficha de quem vinha antes: o homem ganhava o colar e a origem da mulher.
// A regra é de estrutura. Depois do primeiro ponto, a frase seguinte ainda é da ficha em dois casos, e em nenhum outro:
//   1 · ela é a frase seguinte de uma ficha que o elenco conhece (inteira, cortada pelo teto do texto, ou sem uma das peças que um texto curto dispensa);
//   2 · o rótulo é dos que nunca têm a ação depois, a ficha ainda não trouxe nenhuma das peças que a casa põe no fim de toda ficha ("; origin: …", "; period look: …"), e uma das frases seguintes traz.
// Nunca passa do próximo rótulo, da época nem da proteção do fim. Ficha de uma frase só, ou frase que não se prova que é dela: o fim de antes, letra por letra. Módulo puro, sem import.

/** As peças que a casa põe depois da descrição, sempre no fim: um rótulo com dois-pontos ("; origin:", "; appearance anchors:") ou a linha de estilo da ficha. */
const PECA_DA_CASA = /;\s*(?:[a-z][a-z' -]{2,28}:|an? (?:real|living) |drawn in the film's own look|the same character design)/iu
/** O pedaço entre "; " é uma peça da casa: pertence à pessoa que abriu antes dele. */
export const ehPecaDaCasa2912 = (pedaco: string): boolean => PECA_DA_CASA.test(`; ${pedaco.trimStart()}`)
/** Onde começa a ficha de outra pessoa, ou onde o plano volta às frases da casa: dali a ficha não passa. */
const NAO_PASSA_DE = /The same main character appears in this scene|The only person in this shot is the same main character|Recurring characters, identical|(?:Named )?[Cc]haracters? in this shot:|Character in this scene:|(?<![\p{L}])(?:Identity|Visible(?:, seen from behind)?):|Period setting:|period piece set|People in the shot|Everyone shown|No people,|\d+:\d+ (?:vertical|horizontal|square)|,?\s*(?:no readable text|no legible words|Mouth closed, no speaking)|\n/u
const ROTULO = /^\s*(?:The same main character appears in this scene, consistent design:|Recurring characters, identical face, hair and costume in every scene where they appear:|(?:Identity|Visible(?:, seen from behind)?):|(?:Named )?[Cc]haracters? in this shot:)\s*/u
/** Depois destes dois a ação nunca vem: a casa os põe atrás dela. Depois de "Identity:" e "Visible:" ela pode vir. */
const SEM_ACAO_DEPOIS = /^\s*(?:The same main character appears in this scene|Recurring characters, identical)/u
/** Na lista de pessoas, a próxima começa em "; the <nome> is ". A que o ponto de uma abreviação partiu no nome ("; the j.") também já começou. */
const OUTRO_DA_LISTA = /;\s*the (?!same )[^;,]{1,60}?(?: is |[.!?]*\s*$)/giu
/** O ponto de "Dr. Rose" e o de "J. R. Stone" não fecham frase. */
const FIM_DE_FRASE = /(?<!(?<![\p{L}])(?:Dr|Mr|Mrs|Ms|Mx|St|Jr|Sr|Prof|Mt|Sgt|Capt|Gen|Lt|Col|Rev|Fr|Sra|Dra|vs|\p{Lu}))[.!?]+(?=\s|$)/gu
/** Uma ficha tem três ou quatro frases. Mais que isto não é ela. */
const FRASES_MAX = 6

const semPonto = (s: string): string => s.replace(/\s+/gu, ' ').trim().replace(/[\s.!?,;]+$/u, '')
const frasesDe = (s: string): string[] => { const fins = [...s.matchAll(FIM_DE_FRASE)].map((m) => (m.index ?? 0) + m[0].length); return [...fins, s.length].map((f, i) => semPonto(s.slice(i ? fins[i - 1] : 0, f))).filter(Boolean) }
const pecasDe = (s: string): string[] => s.split(/\s*[;,]\s*/u).filter(Boolean)

/** As frases que ainda faltam da ficha conhecida que `dito` termina de abrir. [] = nenhuma. */
function faltam(dito: string, fichas: readonly string[]): string[] {
  let ate = 0, resto: string[] = []
  if (dito) for (const f of fichas) for (const forma of [f, f.replace(/^\s*[^,;]{1,60},\s+/u, '')]) { // com o nome na frente, ou depois de "the <nome> is"
    const [abre, ...outras] = frasesDe(forma)
    if (!abre) continue
    if (abre.startsWith(`${dito}. `)) return [abre.slice(dito.length + 2), ...outras] // o trecho parou na inicial do nome: ainda falta o resto da primeira frase
    // numa lista vale a última pessoa que o trecho abre: a ficha que chega mais perto do fim dele. Duas pessoas que abrem igual: as frases das duas
    const onde = dito === abre ? 0 : dito.endsWith(` ${abre}`) ? dito.length - abre.length : abre.length < 16 ? -1 : dito.lastIndexOf(abre.slice(0, 16))
    let n = 0
    while (onde >= 0 && onde + n < dito.length && dito[onde + n] === abre[n]) n++
    if (onde < 0 || onde + n < ate) continue
    resto = onde + n > ate ? outras : [...resto, ...outras]; ate = onde + n
  }
  return resto
}
/** A frase do plano é esta frase da ficha? Igual, cortada pelo teto, seguida de outra pessoa da lista, ou sem uma das peças: cada pedaço dela está na ficha, na mesma ordem. */
function eAMesma(noPlano: string, naFicha: string): boolean {
  if (noPlano === naFicha || noPlano.startsWith(`${naFicha};`)) return true
  if (naFicha.startsWith(noPlano)) return noPlano.split(' ').length > 2
  const la = pecasDe(noPlano), ca = pecasDe(naFicha)
  if (la[0] !== ca[0] || la[0].split(' ').length < 3) return false
  let k = 0
  return la.every((p, i) => {
    if (/^the (?!same )\S.* is /u.test(p)) return true // outra pessoa da lista: quem confere é a ficha dela
    const n = ca.findIndex((c, j) => j >= k && (c === p || (i === la.length - 1 && c.startsWith(p))))
    if (n < 0) return i > 0 && la.slice(1, i).some((x) => /^the (?!same )\S.* is /u.test(x))
    k = n + 1
    return true
  })
}

/**
 * Onde a ficha que começa em `de` acaba. `ate` = o fim de antes, no primeiro ponto final. `fichas` = as do elenco, quando quem chama as tem. `volta` desfaz a máscara do texto, se houver.
 */
export function fimDaFicha2912(texto: string, de: number, ate: number, o: { fichas?: readonly string[]; volta?: (s: string) => string } = {}): number {
  const volta = o.volta ?? ((s: string) => s), trecho = texto.slice(de, ate)
  if (!/[.!?]\s*$/u.test(trecho)) return ate
  const proximo = NAO_PASSA_DE.exec(texto.slice(ate)), limite = proximo ? ate + proximo.index : texto.length
  const fins = [...texto.slice(ate, limite).matchAll(FIM_DE_FRASE)].map((m) => ate + (m.index ?? 0) + m[0].length).slice(0, FRASES_MAX)
  if (fins.length < FRASES_MAX && texto.slice(fins[fins.length - 1] ?? ate, limite).trim()) fins.push(limite)
  // 1 · a frase seguinte é a frase seguinte de uma ficha conhecida
  let fim = ate, resto = o.fichas?.length ? faltam(semPonto(volta(trecho).replace(ROTULO, '')), o.fichas) : []
  for (const f of fins) {
    const frase = semPonto(volta(texto.slice(fim, f))), k = frase ? resto.findIndex((x) => eAMesma(frase, x)) : -1
    if (k < 0) break
    const outra = faltam(frase, o.fichas!) // a frase fechou esta ficha e abriu a de outra pessoa da lista
    resto = outra.length ? outra : resto.slice(k + 1); fim = f
  }
  if (fim > ate) return fim
  // 2 · sem a ficha à mão: até a frase que traz a peça da casa
  if (!SEM_ACAO_DEPOIS.test(trecho)) return ate
  const fechada = (f: number): boolean => { const t = texto.slice(de, f), outros = [...t.matchAll(OUTRO_DA_LISTA)]; return PECA_DA_CASA.test(t.slice(outros[outros.length - 1]?.index ?? 0).replace(/^;/u, '')) }
  if (fechada(ate)) return ate
  return fins.find(fechada) ?? ate
}
