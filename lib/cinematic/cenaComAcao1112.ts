// KINEO-CENA-COM-ACAO-1112 [CEO 11/12 19:40 — opção A do 5,0 do filme 34d687f4, com os 3 ajustes dela]
// O filme do Leo (Kids Cartoon, 35 s) foi ao motor com o bloco 1 SEM a ação do roteiro: a ficha do personagem na frente de toda
// cena (371 caracteres) mais o vínculo da referência no fim enchiam o teto de 512 do plano, e o corte pelo fim levava a ação.
// O último plano levou a CABEÇA da última frase (um poema sem ponto) e perdeu o fim do roteiro. O juiz aprovou: não olhava isso.
//   (i)   plano que não cabe: 1º a ficha longa do personagem na frente vira nome + 1 traço visual; 2º o vínculo da referência encurta;
//         nunca o lugar nem a ação. Vale para qualquer ficha na frente (rótulo "Main character…:", "Identity:", "Hero…:" ou
//         "Nome, a/an …" com traços físicos), não só a do Kids Cartoon.
//   (ii)  a última frase que não cabe no plano final vai pela CAUDA: termina na última palavra do roteiro.
//   (iii) o juiz confere 'cena_sem_acao' (plano cujo corpo, fora ficha, vínculo, proteções, câmera e estilo, tem menos de 3
//         palavras de cena) e conserta pela (i): o trecho da fala do bloco que cobre aquele plano entra como a ação.
// Puro, sem rede, sem gasto. Chave 'off' = o caminho de antes, byte a byte.

export type ModoCenaComAcao1112 = 'off' | 'public'
export const CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'public' // AUTORIZADO-PUBLIC [CEO 11/12 19:40, opção A] — reverter = 'off'
export const CENA_COM_ACAO_1112_VERSAO = 'cena_com_acao_1112_v1'
export const MIN_PALAVRAS_DE_CENA_1112 = 3

export function cenaComAcaoLigada1112(modo: ModoCenaComAcao1112 = CENA_COM_ACAO_1112): boolean {
  return modo === 'public'
}

const limpa = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim()
const cps = (s: string): number => Array.from(s).length

/** O mesmo corte do montador (cortaNoTeto de omniMultiBloco0612): pelo fim, no fim de frase ou de palavra. */
export function cortaNoTeto1112(texto: string, teto: number): string {
  const limpo = limpa(texto)
  const arr = Array.from(limpo)
  if (arr.length <= teto) return limpo
  const corte = arr.slice(0, teto).join('')
  const fimFrase = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
  if (fimFrase >= Math.floor(teto * 0.55)) return corte.slice(0, fimFrase + 1).trim()
  const fimEspaco = corte.lastIndexOf(' ')
  return (fimEspaco >= Math.floor(teto * 0.6) ? corte.slice(0, fimEspaco) : corte).replace(/[,;:\s]+$/, '').trim()
}

/** Frases do plano (fim em . ! ? seguido de espaço). "5-year-old" e "<IMAGE_REF_0>" não quebram. */
export function frasesDoPlano1112(texto: string): string[] {
  return limpa(texto).split(/(?<=[.!?])\s+(?=\S)/).map((f) => f.trim()).filter(Boolean)
}

// ── (i) a ficha do personagem ──

const ROUPA = 'raincoat|coat|jacket|dress|shirt|t-shirt|sweater|jumper|hoodie|cape|cloak|hat|cap|beanie|boots|shoes|sneakers|scarf|uniform|suit|robe|overalls|dungarees|skirt|trousers|pants|jeans|vest|gloves|mittens|helmet|armor|armour|apron|glasses|tie|bow tie|bandana|kimono|gown|tunic|blazer|cardigan|pajamas|pyjamas|ribbons?'
const COR = 'red|blue|green|yellow|purple|violet|pink|orange|brown|black|white|grey|gray|golden|gold|silver|navy|teal|crimson|maroon|beige|tan|striped|spotted|plaid|checked|polka-dot|auburn|blonde|blond'
const ROUPA_RE = new RegExp(String.raw`\b(?:${ROUPA})\b`, 'i')
const COR_RE = new RegExp(String.raw`\b(?:${COR})\b`, 'i')
// Traço físico: a ficha descreve um corpo (não uma ação).
const TRACO_FISICO_RE = new RegExp(String.raw`\b(?:hair|eyes|cheeks|skin|beard|freckles|stubble|smile|belly|tail|fur|scales|wings|ears|years? old|\d+-year-old|${ROUPA})\b`, 'i')
// Rótulo de ficha antes dos dois-pontos: "Main character in the foreground…:", "Identity:", "Hero of the film…:", "…consistent design:".
const FICHA_ROTULADA_RE = /^([^:.]{0,60}?\b(main character|protagonist|hero|heroine|lead character|identity|consistent design|character sheet)\b[^:.]{0,90}?):\s*(.+?)\.?$/i
// Ficha aposta: "Leo, a cheerful 5-year-old boy … boots."
const FICHA_APOSTA_RE = /^(\p{Lu}[\p{L}'’-]+(?:\s\p{Lu}[\p{L}'’-]+){0,3}),\s+(?:a|an)\s+.+$/u
// KINEO-APOSTO-COM-ACAO-1112 [VOLTA da CEO 22:47] — "Leo, a boy with …, a yellow raincoat …, jumps over the broken bridge …" é ficha E ação.
// Só é ficha se terminar nos traços; com predicado depois do último traço, encurta só o aposto e guarda nome + 1 traço + predicado.
const NAO_E_VERBO_1112_RE = new RegExp(String.raw`^(?:${ROUPA}|${COR}|has|was|wears|sports|bears|always|wearing|dressed|clad|covered|wrapped|bundled|draped|socks|tights|leggings|shorts|sandals|slippers|trainers|goggles|earrings|buttons|patches|sleeves|pigtails|braids|curls|dimples|whiskers|paws|horns|antlers|spots|stripes|freckles|eyes|ears|cheeks|wings|scales|tails|years|lots|pairs|bits|pieces|layers|rows|strands|streaks)$`, 'i')
const VERBO_NO_INICIO_1112_RE = /^(\p{Ll}{2,}(?:s|ed|ing))\s+(?:the|a|an|his|her|their|its|my|our|your|him|them|it|himself|herself|themselves|over|down|up|into|onto|across|through|toward|towards|to|at|on|in|out|off|away|back|from|with|around|along|past|forward|inside|outside|after|behind|under|beneath|between|this|that|both|each|every|one|two|open|shut|closer|home|upstairs|downstairs|slowly|quickly|carefully|gently|suddenly|softly|quietly|firmly|together)\b/u

const verboDeAcao1112 = (trecho: string): boolean => {
  const m = VERBO_NO_INICIO_1112_RE.exec(trecho)
  return !!m && !/ss$/.test(m[1]) && !NAO_E_VERBO_1112_RE.test(m[1])
}
// KINEO-APOSTO-V2-1112 [sonda da CEO 23:25] — (g) o contínuo: "…, is running across the wet field …"
const CONTINUO_1112_RE = /^(?:is|are|was|were)\s+(?:still\s+|now\s+|already\s+|slowly\s+|quietly\s+)?(?=\p{Ll}{2,}ing\s)/u
// (f) a roupa antes da ação: "…, wears a blue mask and checks the heart monitor …" — o que vem depois do "and" decide
const VESTE_E_1112_RE = /^(?:has|wears|sports|bears)\s.+?\s(?:and|then|and then)\s+(.+)$/i
/** O trecho abre o predicado (verbo de ação, contínuo, ou roupa seguida de "and" + ação)? */
function ehPredicado1112(trecho: string): boolean {
  if (verboDeAcao1112(trecho)) return true
  const c = CONTINUO_1112_RE.exec(trecho)
  if (c && verboDeAcao1112(trecho.slice(c[0].length))) return true
  const v = VESTE_E_1112_RE.exec(trecho)
  return !!v && verboDeAcao1112(v[1])
}

/** O aposto e o predicado de uma ficha que também é ação; null quando a frase termina nos traços (é só ficha). */
export function apostoEPredicado1112(ficha: string): { aposto: string; predicado: string } | null {
  const partes = limpa(ficha).replace(/[.!]+$/, '').split(/,\s+/)
  const comNome = !/^(?:a|an)\s/i.test(partes[0] ?? '')
  for (let k = comNome ? 2 : 1; k < partes.length; k++) {
    if (!ehPredicado1112(partes[k])) continue
    return { aposto: partes.slice(0, k).join(', '), predicado: partes.slice(k).join(', ') }
  }
  return null
}
// A 2ª frase do prefixo do Kids Cartoon (e afins): "Any animal or other character in this scene is secondary, … never replacing Leo."
const SECUNDARIO_RE = /^Any (?:animal|other)\b[^.]*\bsecondary\b[^.]*?\bnever replacing ([^.]+?)\.?$/i
// A ficha já encurtada por esta regra (não encurta de novo).
const FICHA_CURTA_RE = /^(?:Main character in the foreground|Identity|Main character): [^.()]{1,60}(?: \([^)]{1,60}\))?\.$/

/** O nome que abre a ficha ("Leo, a …" → Leo; "Captain Mara Ellison, a …" → Captain Mara Ellison). */
function nomeDaFicha(ficha: string): string | null {
  const m = /^(\p{Lu}[\p{L}'’-]+(?:\s\p{Lu}[\p{L}'’-]+){0,3}),\s/u.exec(ficha)
  return m ? m[1] : null
}

/** Um traço visual da ficha: a 1ª peça de roupa com cor; senão a 1ª roupa; senão a 1ª coisa com cor. No máximo 6 palavras. */
export function tracoVisual1112(ficha: string): string | null {
  const pedacos = limpa(ficha).split(/,\s*|;\s*|\s+(?:and|with|over|wearing|plus)\s+/i).map((p) => p.trim().replace(/^(?:a|an|the|his|her|their|its)\s+/i, '')).filter(Boolean)
  const escolha = pedacos.find((p) => ROUPA_RE.test(p) && COR_RE.test(p)) ?? pedacos.find((p) => ROUPA_RE.test(p)) ?? pedacos.slice(1).find((p) => COR_RE.test(p)) ?? null
  if (!escolha) return null
  return escolha.split(/\s+/).slice(0, 6).join(' ').replace(/[,;:]+$/, '')
}

/** Quem é, quando a ficha não abre com nome ("a woman in her early thirties with …" → "a woman in her early thirties"). */
function quemDaFicha(ficha: string): string {
  const primeiro = limpa(ficha).split(/,\s*|\s+(?:with|wearing)\s+/i)[0] ?? ''
  return primeiro.split(/\s+/).slice(0, 6).join(' ')
}

export type FichaNoPlano1112 = { tipo: 'rotulada' | 'aposta' | 'secundario' | 'curta' | 'com_acao'; nome: string | null }

/** A frase é ficha de personagem (identidade, não ação)? */
export function fichaDaFrase1112(frase: string): FichaNoPlano1112 | null {
  const f = limpa(frase)
  if (FICHA_CURTA_RE.test(f)) return { tipo: 'curta', nome: null }
  const sec = SECUNDARIO_RE.exec(f)
  if (sec) return { tipo: 'secundario', nome: limpa(sec[1]) }
  const rot = FICHA_ROTULADA_RE.exec(f)
  if (rot && cps(rot[3]) >= 40 && TRACO_FISICO_RE.test(rot[3])) return { tipo: apostoEPredicado1112(rot[3]) ? 'com_acao' : 'rotulada', nome: nomeDaFicha(rot[3]) }
  if (FICHA_APOSTA_RE.test(f) && cps(f) >= 100 && (f.match(/,/g) ?? []).length >= 3 && TRACO_FISICO_RE.test(f)) return { tipo: apostoEPredicado1112(f) ? 'com_acao' : 'aposta', nome: nomeDaFicha(f) }
  return null
}

/** A versão curta de uma frase de ficha: nome + 1 traço ("Main character in the foreground: Leo (bright yellow raincoat).") */
export function fichaCurta1112(frase: string): string {
  const f = limpa(frase)
  const sec = SECUNDARIO_RE.exec(f)
  if (sec) return `Others stay secondary to ${limpa(sec[1])}.`
  const rot = FICHA_ROTULADA_RE.exec(f)
  const ficha = rot ? rot[3] : f
  const ap = apostoEPredicado1112(ficha)
  if (ap) { // ficha E ação: sai o rótulo e o aposto longo; ficam quem é, 1 traço e o predicado inteiro
    const quem = (nomeDaFicha(`${ap.aposto}, `) ?? quemDaFicha(ap.aposto)).replace(/^\p{Ll}/u, (c) => c.toUpperCase())
    const tracoAp = tracoVisual1112(ap.aposto)
    return `${quem}${tracoAp ? ` (${tracoAp})` : ''} ${ap.predicado}.`
  }
  const rotulo = rot
    ? (/main character|protagonist|hero|heroine|lead character/i.test(rot[2]) ? (/foreground/i.test(rot[1]) ? 'Main character in the foreground' : 'Main character') : /identity/i.test(rot[2]) ? 'Identity' : 'Main character')
    : 'Main character'
  const nome = nomeDaFicha(ficha) ?? quemDaFicha(ficha)
  const traco = tracoVisual1112(ficha)
  return `${rotulo}: ${nome}${traco ? ` (${traco})` : ''}.`
}

/** Encurta as fichas do texto, a maior primeiro, até caber no espaço (ou acabarem as fichas). O resto do texto fica intacto. */
export function encurtaFichasAteCaber1112(texto: string, espaco: number): { texto: string; encurtadas: number } {
  const limpo = limpa(texto)
  if (cps(limpo) <= espaco) return { texto: limpo, encurtadas: 0 }
  const frases = frasesDoPlano1112(limpo)
  const candidatas = frases
    .map((f, i) => ({ i, ficha: fichaDaFrase1112(f) }))
    .filter((c) => c.ficha && c.ficha.tipo !== 'curta')
    .sort((a, b) => cps(frases[b.i]) - cps(frases[a.i]))
  let encurtadas = 0
  for (const c of candidatas) {
    if (cps(frases.join(' ')) <= espaco) break
    const curta = fichaCurta1112(frases[c.i])
    if (cps(curta) < cps(frases[c.i])) { frases[c.i] = curta; encurtadas++ }
  }
  return { texto: encurtadas ? frases.join(' ') : limpo, encurtadas }
}

/** O vínculo da referência mais curto, com a mesma amarração (o nome, a imagem e "clearly visible … in the foreground"). */
export function vinculoCurto1112(vinculo: string): string {
  return limpa(vinculo)
    .replace(/\(the (?:person|animal|character|creature) in the (first|second|third|#\d+) reference image\)/gi, '($1 reference image)')
    .replace(/\s+performing the action\./i, '.')
}

/**
 * O corpo do plano mais o vínculo e "Mouth closed" no teto, na ordem do CEO: 1º a ficha encurta, 2º o vínculo encurta, e só
 * então o corte pelo fim. Quando tudo já cabe, sai exatamente o que o montador fazia antes (`${corpo}. ${vinculo}${boca}`).
 */
export function encaixaComVinculo1112(
  corpo: string,
  vinculo: string,
  boca: string,
  teto: number,
  corta: (t: string, n: number) => string = cortaNoTeto1112,
): { texto: string; fichasEncurtadas: number; vinculoEncurtado: boolean } {
  const espaco = (v: string) => Math.max(80, teto - cps(v) - cps(boca) - 2)
  let c = limpa(corpo)
  let v = vinculo
  let fichasEncurtadas = 0
  let vinculoEncurtado = false
  if (cps(c) > espaco(v)) {
    const e = encurtaFichasAteCaber1112(c, espaco(v))
    c = e.texto
    fichasEncurtadas = e.encurtadas
  }
  if (v && cps(c) > espaco(v)) {
    const curto = vinculoCurto1112(v)
    if (curto !== v) { v = curto; vinculoEncurtado = true }
  }
  const cortado = corta(c, espaco(v)).replace(/[.]+$/, '')
  return { texto: v ? `${cortado}. ${v}${boca}` : `${cortado}.${boca}`, fichasEncurtadas, vinculoEncurtado }
}

/** Plano sem vínculo (sem referência): a ficha encurta antes do corte pelo fim. */
export function cabeNoPlano1112(texto: string, teto: number, corta: (t: string, n: number) => string = cortaNoTeto1112): string {
  const limpo = limpa(texto)
  if (cps(limpo) <= teto) return corta(limpo, teto)
  return corta(encurtaFichasAteCaber1112(limpo, teto).texto, teto)
}

// ── (ii) o plano final: a última frase FILMÁVEL, pela cauda [CEO 11/12 19:44 — entrega própria, chave própria] ──
// Fecho abstrato não vira plano: se a última frase é pergunta, imperativo ao espectador, sujeito abstrato ou opinião, o plano final
// mostra a última ação filmável da narração (andando para trás); a voz continua dizendo tudo. Mecânico, sem modelo, US$ 0.

export type ModoFimFilmavel1112 = 'off' | 'public'
export const FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'public' // AUTORIZADO-PUBLIC [CEO 11/12 19:44] — reverter = 'off'
export const FIM_FILMAVEL_1112_VERSAO = 'fim_filmavel_1112_v1'
export function fimFilmavelLigado1112(modo: ModoFimFilmavel1112 = FIM_FILMAVEL_1112): boolean {
  return modo === 'public'
}

const IMPERATIVO_RE = /^(?:(?:so|and|now|but|just)\s*,?\s+)?(?:remember|think about|consider|don['’]t|do not|never forget|ask yourself|let['’]s|let us|stay|keep in mind|make sure|try|follow|subscribe|share|comment|like and|join|check out|tell me|learn|find out|distinguish|be sure|note that)\b/i
const ABSTRATO_SUJEITO_RE = /^(?:(?:but|and|so|yet)\s+)?(?:the|this|that|our|its|his|her|their)\s+(?:(?:real|bigger|big|true|whole|final|next)\s+)?(?:story|future|truth|question|answer|lesson|message|point|mystery|debate|saga|journey|legacy|outcome|chapter|rest|meaning|moral)\b[^.!?]*?\b(?:is|are|remains?|was|will|isn['’]t|lies)\b/i
const ABSTRATO_ESTADO_RE = /\b(?:far from over|remains? (?:crucial|unclear|uncertain|unknown|to be seen|a mystery|open)|only time will tell|time will tell|who knows|what happens next|the rest is history|is yet to come|has only just begun)\b/i
// "Courage is a quiet thing.", "Hope is stubborn." [sonda da CEO 22:47]: sentimento como sujeito de frase curta não se filma
const VIRTUDE_RE = /^(?:(?:but|and|so|yet)\s+)?(?:courage|hope|love|fear|faith|grief|kindness|freedom|happiness|patience|friendship|loneliness|regret|life|home|family)\s+(?:is|was|remains|stays)\b/i
const OPINIAO_RE = /^(?:(?:but|and|so)\s+)?(?:i think|i believe|in my opinion|honestly|obviously|undoubtedly|ultimately|at the end of the day|the truth is)\b|\b(?:we (?:must|should|need to)|you (?:should|must|need to)|it(?:['’]s| is) (?:clear|obvious|important|crucial|essential|worth)|one thing is (?:clear|certain)|there(?:['’]s| is| are) no (?:\w+\s+)?(?:evidence|proof|reason))\b/i

/** Por que a frase não se filma ('pergunta' | 'imperativo' | 'abstrato' | 'opiniao'), ou null se ela se filma. */
export function naoFilmavel1112(frase: string): 'pergunta' | 'imperativo' | 'abstrato' | 'opiniao' | null {
  const f = limpa(frase).replace(ROTULO_DE_CENA_RE, '')
  if (/\?/.test(f)) return 'pergunta'
  if (IMPERATIVO_RE.test(f)) return 'imperativo'
  if (ABSTRATO_SUJEITO_RE.test(f) || ABSTRATO_ESTADO_RE.test(f) || (VIRTUDE_RE.test(f) && nPalavras(f) <= 7)) return 'abstrato'
  if (OPINIAO_RE.test(f)) return 'opiniao'
  return null
}

const ABREV_NO_FIM_RE = /(?:\b\p{Lu}\.){1,3}$|\b(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|etc|Capt|Lt|Sgt|Gen|Col)\.$/u
function subFrases1112(texto: string): string[] {
  const out: string[] = []
  for (const p of limpa(texto).split(/(?<=[.!?…])\s+/)) {
    if (out.length && ABREV_NO_FIM_RE.test(out[out.length - 1])) out[out.length - 1] = `${out[out.length - 1]} ${p}`
    else if (p) out.push(p)
  }
  return out
}
const nPalavras = (s: string) => limpa(s).split(' ').filter(Boolean).length

/**
 * A última frase filmável da narração, andando para trás. A frase inteira (como o planejador a cortou) vale se for filmável — o
 * caso comum fica igual a antes; senão olha as frases de dentro dela, da última para a primeira, e então as frases anteriores.
 */
export function ultimaFraseFilmavel1112(frases: readonly string[], ehFecho: (f: string) => boolean): string | null {
  const serve = (s: string) => nPalavras(s) >= 4 && !ehFecho(s) && !naoFilmavel1112(s)
  for (let i = frases.length - 1; i >= 0; i--) {
    const inteira = limpa(frases[i])
    if (serve(inteira)) return inteira
    const subs = subFrases1112(inteira)
    for (let j = subs.length - 1; j >= 0; j--) {
      if (!serve(subs[j])) continue
      // "The U.S." que o planejador deixou no fim da frase anterior volta para a frente ('The U.S. government has…')
      const anterior = j === 0 && i > 0 ? subFrases1112(frases[i - 1]) : []
      const sobra = anterior.length ? anterior[anterior.length - 1] : ''
      const abrev = /^\p{Ll}/u.test(subs[j]) && ABREV_NO_FIM_RE.test(sobra) && nPalavras(sobra) <= 3 ? `${sobra} ` : ''
      return `${abrev}${subs[j]}`.replace(/^\p{Ll}/u, (c) => c.toUpperCase())
    }
  }
  return null
}


/** Teto da cauda quando a última frase não cabe inteira: sobra espaço para a ação da última cena. */
export const TETO_DA_CAUDA_1112 = 180

/** O texto do planejador com a ação na frente e a ficha curta atrás ("Any … secondary" sai): no plano final só cabe um pedaço. */
export function acaoAntesDaFicha1112(texto: string): string {
  const acao: string[] = []
  const fichas: string[] = []
  for (const f of frasesDoPlano1112(texto)) {
    const fi = fichaDaFrase1112(f)
    if (!fi && naoFilmavel1112(f)) continue // o texto abstrato do planejador também não fica no plano final
    if (!fi) acao.push(f)
    else if (fi.tipo === 'com_acao') acao.push(fichaCurta1112(f)) // ficha E ação: vai na frente, com o aposto curto
    else if (fi.tipo !== 'secundario') fichas.push(fi.tipo === 'curta' ? f : fichaCurta1112(f))
  }
  return [...acao, ...fichas].join(' ')
}

/** As últimas palavras que cabem, terminando na última palavra do roteiro; começa no início natural (maiúscula ou depois de pontuação)
 * MAIS PERTO do fim que ainda guarde 40% da janela (no poema: "When supplies are unloaded…"); sem início natural, a janela toda. */
export function caudaDaFrase1112(frase: string, teto: number): string {
  const limpo = limpa(frase)
  const comPonto = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`)
  if (cps(comPonto(limpo)) <= teto) return comPonto(limpo)
  if (teto < 20) return ''
  const ws = limpo.split(' ')
  const pegou: string[] = []
  let tam = 0
  for (let i = ws.length - 1; i >= 0; i--) {
    const soma = cps(ws[i]) + (pegou.length ? 1 : 0)
    if (tam + soma > teto - 1) break
    pegou.unshift(ws[i])
    tam += soma
  }
  if (!pegou.length) return ''
  let k = 0
  for (let j = pegou.length - 1; j >= 1; j--) {
    const comecoNatural = /^\p{Lu}/u.test(pegou[j]) || /[,;:.!?]$/.test(pegou[j - 1])
    if (comecoNatural && cps(pegou.slice(j).join(' ')) >= Math.floor(tam * 0.4)) { k = j; break }
  }
  const t = pegou.slice(k).join(' ').replace(/^[,;:\s]+/, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase())
  return comPonto(t)
}

// ── (iii) o juiz: plano sem cena ──

const NAO_E_CENA_RE = [
  /^(?:Photoreal|3D animated|2D animated|Live-action|Anime|Claymation|Stop-motion)\b[^.]{0,40}\bfilm\.?$/i,
  /^Film visual medium:/i,
  /^Period setting:/i,
  /^Place:/i,
  /^STYLE:/i,
  /^(?:WARDROBE|STORY|SHOT TIMING|REFERENCES|MAIN CHARACTER)\b/i,
  /^Story continuity in every scene:/i,
  /^Mouth closed, no speaking\.?$/i,
  /\bclearly visible\b/i,
  /\bno readable text\b|\bunbranded\b|\bnever legible\b|\bout of focus and unreadable\b|^Every page shows only\b|^No (?:dialogue|people|on-screen)\b/i,
  /^Everyone shown has\b/i,
  /^(?:same|one consistent)\b[^.]*\b(?:look|grade|lighting|lens)\b/i,
  // direção de câmera sozinha ("Extreme close-up on a telling detail of the subject.", "Low-angle shot looking up at the subject, slow upward tilt.")
  /^(?:(?:extreme\s+)?close-up|medium(?:-wide)? shot|wide shot|high-angle shot|low-angle shot|over-the-shoulder shot|tracking shot|aerial shot|establishing shot)\b[^.]{0,80}\b(?:the subject|the scene|subject centered|clearly readable|tilt|detail)\b[^.]*\.?$/i,
]
const ROTULO_DE_CENA_RE = /^(?:Depict this exact action and setting|Final shot, medium-wide framing so the whole action and its object are visible|Continuation of the same moment, same place and same people, (?:the action keeps going|a moment later from a closer angle, the gesture already done, any steady motion going on))\s*:\s*/i // a segunda continuação: CORTE-NA-FALA-LONGO-2612
const ESTILO_SOLTO_RE = /\b(?:photorealistic|ultra-detailed|dramatic cinematic lighting|smooth camera motion|cinematic|4k|8k|high detail|hyper-realistic)\b/gi
const VAZIAS = new Set('the a an and or but of to in on at by for with from into onto over under as is are was were be been being this that these those it its his her their them they he she we you i my our your there here then than so very just only also still now while when where who whom which what not no nor yet all any each every some such same other another both either neither one two three shot scene frame subject film visible foreground background action setting moment detail camera shows show showing'.split(' '))

/** As palavras de cena de um plano (fora ficha, vínculo, proteção, câmera, estilo e rótulos). */
export function palavrasDeCena1112(corpoDoPlano: string): string[] {
  const out: string[] = []
  for (const f0 of frasesDoPlano1112(corpoDoPlano)) {
    const f = f0.replace(ROTULO_DE_CENA_RE, '')
    if (!f.trim()) continue
    const fi = fichaDaFrase1112(f) ?? fichaDaFrase1112(f0)
    if (fi?.tipo !== 'com_acao' && NAO_E_CENA_RE.some((re) => re.test(f))) continue // 'Main character: Leo, a …, jumps …' é cena
    if (fi && fi.tipo !== 'com_acao') continue
    const deCena = fi ? (apostoEPredicado1112(FICHA_ROTULADA_RE.exec(f)?.[3] ?? f)?.predicado ?? f) : f // ficha E ação: contam as palavras do predicado
    const semEstilo = deCena.replace(ESTILO_SOLTO_RE, ' ').replace(/<IMAGE_REF_\d+>/g, ' ')
    for (const w of semEstilo.toLowerCase().match(/[\p{L}][\p{L}'’-]*/gu) ?? []) {
      const p = w.replace(/['’]s$/, '')
      if (p.length >= 3 && !VAZIAS.has(p)) out.push(p)
    }
  }
  return out
}

/** Palavras da fala do bloco no trecho de tempo do plano (proporcional): a ação que o plano deveria mostrar. */
export function trechoDaFalaDoPlano1112(narracao: string, inicio: number, fim: number, duracao: number, maxCps = 220): string {
  const ws = limpa(narracao).split(' ').filter(Boolean)
  if (!ws.length || !(duracao > 0)) return ''
  let de = Math.floor((Math.max(0, inicio) / duracao) * ws.length)
  let ate = Math.ceil((Math.min(duracao, fim) / duracao) * ws.length)
  while (ate - de < 6 && (de > 0 || ate < ws.length)) { if (de > 0) de--; if (ate - de < 6 && ate < ws.length) ate++ }
  const t = ws.slice(de, ate).join(' ')
  return cortaNoTeto1112(t, maxCps).replace(/[,;:\s]+$/, '')
}

const LINHA_DO_PLANO_RE = /^(\s*(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\s*s\s*\([^)]*\):\s*)([\s\S]*)$/
const BOCA_RE = /\s*Mouth closed, no speaking\.\s*$/i
const VINCULO_RE = /(?:^|(?<=[.!?]\s))((?:Both\s)?[^.!?]*\bclearly visible\b[^.!?]*\.)\s*$/

export type CenaSemAcao1112 = { bloco: number; plano: number; palavras: number; palavrasDaFala: number; consertou: boolean }

/**
 * Confere os planos de um bloco; o plano com menos de 3 palavras de cena ganha o trecho da fala que ele cobre como ação,
 * logo depois do estilo e da câmera, e cabe no teto pela (i). Sem fala no bloco, só registra.
 */
export function conferirCenaComAcao1112(planos: readonly string[], narracaoDoBloco: string, bloco: number, teto = 512, falasPorPlano?: readonly string[]): { planos: string[]; achados: CenaSemAcao1112[] } {
  const achados: CenaSemAcao1112[] = []
  const tempos = planos.map((p) => LINHA_DO_PLANO_RE.exec(p))
  const duracao = Math.max(0, ...tempos.map((m) => (m ? Number(m[3]) : 0)))
  const falaDoBloco = new Set(palavrasDeCena1112(`Depict this exact action and setting: ${limpa(narracaoDoBloco)}`))
  const saida = planos.map((linha, idx) => {
    const m = tempos[idx]
    if (!m) return linha
    const corpo = m[4]
    const palavras = palavrasDeCena1112(corpo)
    if (palavras.length >= MIN_PALAVRAS_DE_CENA_1112) return linha
    const palavrasDaFala = palavras.filter((w) => falaDoBloco.has(w)).length
    const trecho = falasPorPlano
      ? cortaNoTeto1112(falasPorPlano.length === planos.length ? falasPorPlano[idx] ?? '' : '', 220).replace(/[,;:\s]+$/, '')
      : trechoDaFalaDoPlano1112(narracaoDoBloco, Number(m[2]), Number(m[3]), duracao)
    if (palavrasDeCena1112(`Depict this exact action and setting: ${trecho}`).length < MIN_PALAVRAS_DE_CENA_1112) {
      achados.push({ bloco, plano: idx, palavras: palavras.length, palavrasDaFala, consertou: false })
      return linha
    }
    const tinhaBoca = BOCA_RE.test(corpo)
    let frente = limpa(corpo.replace(BOCA_RE, ''))
    const vinculo = VINCULO_RE.exec(frente)?.[1] ?? ''
    if (vinculo) frente = limpa(frente.slice(0, frente.length - vinculo.length))
    const frases = frasesDoPlano1112(frente)
    // a ação entra depois do estilo, da época e da câmera que abrem o plano, e antes da ficha
    let k = 0
    const cabeca = [0, 1, 2, 3, 4, 10, 12].map((i) => NAO_E_CENA_RE[i])
    while (k < frases.length && cabeca.some((re) => re.test(frases[k]))) k++
    const acao = `Depict this exact action and setting: ${trecho.replace(/[.!?]+$/, '')}.`
    const novaFrente = [...frases.slice(0, k), acao, ...frases.slice(k)].join(' ')
    const e = encaixaComVinculo1112(novaFrente, vinculo, tinhaBoca ? ' Mouth closed, no speaking.' : '', teto)
    const ok = palavrasDeCena1112(e.texto).length >= MIN_PALAVRAS_DE_CENA_1112
    achados.push({ bloco, plano: idx, palavras: palavras.length, palavrasDaFala, consertou: ok })
    return ok ? `${m[1]}${e.texto}` : linha
  })
  return { planos: saida, achados }
}
