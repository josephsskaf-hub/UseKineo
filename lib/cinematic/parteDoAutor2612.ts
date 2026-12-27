// PARTE-DO-AUTOR-2612 — nenhuma parte que o autor escreveu fica sem a imagem dela.
//
// O caso (ensaio de 26/12, 22:35): roteiro marcado de 10 partes para 60 s, num desenho. Viraram 7 cenas, e três delas juntaram duas partes. O plano de cada parte nasce do plano pronto da cena: sai a imagem da
// cena, entra a imagem da parte, e o entorno (estilo, elenco, regras) fica (planoPorParte2412). Para isso o texto da cena tinha de estar no plano pronto letra por letra. Só que, entre um passo e outro, a casa
// reescreve o plano: quem não é gente e tem ficha perde a descrição que brigaria com ela ("a tiny sleepy moon rests on a cloud" sai "the moon rests on a cloud"), apelido vira nome, palavra proibida sai. O texto
// não era mais achado, a cena ficava com um plano só, e a segunda parte dela nunca aparecia no filme.
//   1 · A IMAGEM DA CENA É ACHADA MESMO REESCRITA: as palavras dela são alinhadas com as do plano pronto.
//   2 · SE NEM ASSIM, a parte ganha um plano do mesmo construtor de toda cena (a rota passa a função): mesmo estilo, mesmo elenco, mesmas regras, com o texto da marca do autor.
//   3 · A FALA DA CENA NÃO PRECISA SER IGUAL À DAS PARTES: uma limpeza de um lado só (o nome de quem fala, em 26/12 à noite) fazia a conta exata falhar no filme inteiro, e nenhuma parte juntada tinha plano.
//   4 · A PARTE LONGA NÃO FICA PARADA: a que passa de 9 s, e a última quando tem duas frases, ganha um segundo plano. O texto do autor não muda (pedacosDaFala2612), e a câmera que ele escreveu também não.
// Módulo puro, sem rede.
import { isSocialCta } from '@/lib/shortFilmScript'
import { unconfirmedClaim } from '@/lib/cinematic/shotFidelity'
import { semDescricaoConcorrente } from '@/lib/cinematic/juizFicha'
import { PLANO_DITO_2612 } from '@/lib/cinematic/enquadramento2612'

export type ModoParteDoAutor2612 = 'off' | 'internal' | 'public'
/** 'internal' = só a conta da casa, até a CEO ver um filme de verdade. Abrir para todos: 'public' aqui e na linha de baixo. 'off' = a parte de uma cena reescrita volta a ficar sem imagem, como antes. */
export const PARTE_DO_AUTOR_2612: ModoParteDoAutor2612 = 'internal'
/** O segundo plano da parte longa, que só existe com a chave de cima ligada para a conta. 'ultima' = só a última parte do filme ganha mais um plano. 'off' = a parte longa volta a ser um plano só. */
export const SEGUNDO_OLHAR_2612: ModoParteDoAutor2612 | 'ultima' = 'internal'
export const PARTE_DO_AUTOR_2612_VERSAO = 'parte_do_autor_2612_v1'
export const parteDoAutorLigada2612 = (casa: boolean, modo: ModoParteDoAutor2612 = PARTE_DO_AUTOR_2612): boolean => modo === 'public' || (modo === 'internal' && casa)
export const segundoOlharLigado2612 = (casa: boolean, ultima = true, modo: ModoParteDoAutor2612 | 'ultima' = SEGUNDO_OLHAR_2612): boolean => parteDoAutorLigada2612(casa) && (modo === 'public' || (modo === 'internal' && casa) || (modo === 'ultima' && ultima))

// ═══ 1. A imagem da cena dentro do plano pronto ═══
interface Palavra { p: string; de: number; ate: number; peso: number }
/** Palavra de ligação pesa pouco: "the", "in" e "of" estão em qualquer frase da moldura. */
const LIGACAO = /^(?:a|an|the|of|in|on|at|to|by|for|and|or|with|as|is|are|his|her|its|their|from|into|over|under|no|not)$/u
const palavrasDe = (t: string): Palavra[] => [...t.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map((m) => {
  const p = m[0].normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()
  return { p, de: m.index ?? 0, ate: (m.index ?? 0) + m[0].length, peso: LIGACAO.test(p) ? 0.25 : 1 }
})
const IGUAL = 2, DIFERENTE = -1, ABRE_VAO = -0.7, SEGUE_VAO = -0.12

/** O melhor trecho de `b` que conta a mesma coisa que `a`, com palavras trocadas, tiradas ou acrescentadas no meio (alinhamento local, vão barato de seguir). Devolve os pares de palavras iguais. */
function alinhadas(a: readonly Palavra[], b: readonly Palavra[]): Array<[number, number]> {
  const n = b.length + 1
  const h = new Float64Array(n * (a.length + 1)), e = new Float64Array(h.length).fill(-1e9), f = new Float64Array(h.length).fill(-1e9)
  const veio = new Uint8Array(h.length), veioE = new Uint8Array(h.length), veioF = new Uint8Array(h.length) // h: 1 = par, 2 = vão no plano, 3 = vão na cena; e/f: 1 = o vão segue
  let maior = 0, onde = 0
  for (let i = 1; i <= a.length; i++) for (let j = 1; j < n; j++) {
    const c = i * n + j, cima = c - n, lado = c - 1
    e[c] = Math.max(h[lado] + ABRE_VAO, e[lado] + SEGUE_VAO); veioE[c] = e[lado] + SEGUE_VAO > h[lado] + ABRE_VAO ? 1 : 0
    f[c] = Math.max(h[cima] + ABRE_VAO, f[cima] + SEGUE_VAO); veioF[c] = f[cima] + SEGUE_VAO > h[cima] + ABRE_VAO ? 1 : 0
    const par = h[cima - 1] + (a[i - 1].p === b[j - 1].p ? IGUAL * a[i - 1].peso : DIFERENTE)
    const v = Math.max(0, par, e[c], f[c])
    h[c] = v; veio[c] = v <= 0 ? 0 : v === par ? 1 : v === e[c] ? 2 : 3
    if (v > maior) { maior = v; onde = c }
  }
  const pares: Array<[number, number]> = []
  let c = onde
  while (c > 0 && veio[c]) {
    const i = Math.floor(c / n), j = c % n
    if (veio[c] === 1) { if (a[i - 1].p === b[j - 1].p) pares.push([i - 1, j - 1]); c -= n + 1; continue }
    const vao = veio[c] === 2 ? veioE : veioF, passo = veio[c] === 2 ? 1 : n
    while (vao[c]) c -= passo
    c -= passo
  }
  return pares.reverse()
}

// ═══ 0. De quem é a fala de cada cena ═══
export interface TrechoDaCena2612 { parte: number; fala: string }
const letrasDe = (w: string) => w.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
/**
 * Que partes do autor cada cena fala, e que pedaço da fala é de cada uma. A conta exata continua sendo a de sempre (partesPorCena2412). Esta vale quando a fala mudou de um lado só, ou quando a cena foi dividida: as
 * palavras que ficaram, na ordem, dizem de quem é cada trecho. null = menos da metade de alguma parte está nas cenas, ou uma cena não fala nada delas.
 */
export function partesNasCenas2612(partes: readonly string[], falas: ReadonlyArray<string | null | undefined>): TrechoDaCena2612[][] | null {
  const a = partes.flatMap((t, parte) => limpa(t).split(' ').map((w) => ({ parte, p: letrasDe(w) })).filter((x) => x.p)), b = falas.flatMap((t, cena) => limpa(t).split(' ').filter(Boolean).map((w) => ({ cena, w, p: letrasDe(w) })))
  const n = b.length + 1, maior = new Uint16Array((a.length + 1) * n)
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) maior[i * n + j] = a[i].p === b[j].p ? maior[(i + 1) * n + j + 1] + 1 : Math.max(maior[(i + 1) * n + j], maior[i * n + j + 1])
  const dono: Array<number | null> = b.map(() => null), achadas = partes.map(() => 0)
  for (let i = 0, j = 0; i < a.length && j < b.length;) { if (a[i].p === b[j].p) { dono[j] = a[i].parte; achadas[a[i].parte]++; i++; j++ } else if (maior[(i + 1) * n + j] >= maior[i * n + j + 1]) i++; else j++ }
  if (partes.some((_, k) => achadas[k] * 2 < Math.max(1, a.filter((x) => x.parte === k).length))) return null
  const saida: TrechoDaCena2612[][] = []
  for (let c = 0; c < falas.length; c++) {
    const daCena = b.flatMap((x, j) => (x.cena === c ? [{ w: x.w, parte: dono[j] }] : [])), primeira = daCena.find((x) => x.parte !== null)
    if (!primeira || primeira.parte === null) return null
    // palavra que só a cena tem fica com quem fala antes dela; no começo da cena, com quem fala depois
    let de: number = primeira.parte
    const trechos: Array<{ parte: number; ws: string[] }> = []
    for (const x of daCena) { de = x.parte ?? de; const t = trechos[trechos.length - 1]; if (t && t.parte === de) t.ws.push(x.w); else trechos.push({ parte: de, ws: [x.w] }) }
    saida.push(trechos.map((t) => ({ parte: t.parte, fala: t.ws.join(' ') })))
  }
  return saida
}

/** As partes sem o nome de quem fala, só quando é exatamente assim que a fala das cenas ficou. null = ninguém mexe nelas: numa frase que segue de uma parte para a outra ("The boy asks" + "Dad: where is it?") o nome fica na cena, e tirar só da parte desfaria a conta que batia. */
export function partesComoAsCenas2612(partes: readonly string[], semNome: readonly string[], cenas: ReadonlyArray<string | null | undefined>): string[] | null {
  const junta = (v: ReadonlyArray<string | null | undefined>) => limpa(v.map(limpa).join(' ')), fala = junta(cenas)
  const fecha = (v: readonly string[]) => ` ${fala}`.endsWith(` ${junta(v)}`) // em palavra inteira: "light" não é o fim de "daylight"
  return !fecha(partes) && fecha(semNome) ? [...semNome] : null
}

export interface LugarDaImagem2612 { de: number; ate: number }
/** Quantas palavras a mais ou a menos cabem na ponta que foi reescrita, antes de o trecho deixar de ser a frase da cena. */
const FOLGA_DA_PONTA = 14
const FIM_DA_IMAGEM = /[.!?…]+(?=\s|$)|,?\s+faceless cinematic b-roll\b/u

/**
 * Onde está, no plano pronto, a imagem que a cena descreve. Letra por letra e uma vez só = aquele lugar, como sempre. Reescrita = o trecho em que as palavras dela estão, até a fronteira da frase.
 * null = menos da metade da cena está ali, ou ela aparece duas vezes: não dá para saber.
 */
export function lugarDaImagem2612(plano: string, imagem: string): LugarDaImagem2612 | null {
  const exato = plano.indexOf(imagem)
  if (imagem && exato >= 0) return plano.indexOf(imagem, exato + 1) >= 0 ? null : { de: exato, ate: exato + imagem.length }
  const a = palavrasDe(imagem), total = a.reduce((s, x) => s + x.peso, 0)
  const acha = (texto: string): { lugar: LugarDaImagem2612; parte: number } | null => {
    const b = palavrasDe(texto), pares = a.length && b.length ? alinhadas(a, b) : []
    if (!pares.length) return null
    const [a0, b0] = pares[0], [a1, b1] = pares[pares.length - 1]
    let de = b[b0].de, ate = b[b1].ate
    if (a0 > 0) { // a primeira palavra da cena foi trocada: o trecho começa no começo da frase
      const antes = texto.slice(0, de), fronteiras = [...antes.matchAll(/[.!?:]["'”’)]*\s+/gu)], ultima = fronteiras[fronteiras.length - 1], comeco = ultima ? (ultima.index ?? 0) + ultima[0].length : 0
      if (palavrasDe(antes.slice(comeco)).length <= a0 + FOLGA_DA_PONTA) de = comeco
    }
    if (a1 < a.length - 1) { // e a última também: vai até o fim da frase
      const fim = FIM_DA_IMAGEM.exec(texto.slice(ate)), resto = fim ? texto.slice(ate, ate + fim.index) : null
      if (resto !== null && palavrasDe(resto).length <= a.length - 1 - a1 + FOLGA_DA_PONTA) ate += resto.length
    }
    const certas = pares.filter(([i]) => a[i].peso === 1).length
    return { lugar: { de, ate }, parte: certas >= Math.min(3, a.filter((x) => x.peso === 1).length) ? pares.reduce((s, [i]) => s + a[i].peso, 0) / total : 0 }
  }
  const achado = acha(plano)
  if (!achado || achado.parte < 0.5) return null
  const { de, ate } = achado.lugar, outra = acha(plano.slice(0, de) + ' '.repeat(ate - de) + plano.slice(ate))
  return outra && outra.parte >= achado.parte * 0.9 ? null : achado.lugar
}

/**
 * As palavras do autor voltam para o plano da cena. A regra que tira a descrição de quem não é gente existe para o NOSSO escritor não inventar outro desenho em cada cena; o que o autor escreveu na marca é o
 * desenho dele ("the small sleepy moon"), e sem isso a ficha dizia só "the moon is a moon". Só devolve quando foi essa regra, e mais nada, que mexeu no texto, e quando tudo o que ela tirou está nas marcas.
 */
export function comAsPalavrasDoAutor2612(plano: string, imagem: string, nucleos: readonly string[], marcas: readonly string[]): string {
  const dela = limpa(imagem).replace(/[.\s]+$/u, '')
  if (!dela || plano.includes(dela)) return plano
  const doAutor = marcas.map(limpa).join(' | ').toLowerCase()
  let tirada = dela, tudo = true
  for (const n of nucleos) {
    const nova = semDescricaoConcorrente(tirada, n)
    if (nova === tirada) continue
    // cada "a small sleepy moon" que virou "the moon" tem de estar escrito numa marca, sem o artigo
    for (const m of tirada.matchAll(new RegExp(`\\b(?:a|an|the)\\s+((?:[\\p{L}-]+,?\\s+){1,4}${n})(?![\\p{L}-])`, 'giu'))) if (semDescricaoConcorrente(m[0], n) !== m[0] && !doAutor.includes(m[1].toLowerCase())) tudo = false
    tirada = nova
  }
  const onde = tirada === dela || !tudo ? -1 : plano.indexOf(tirada)
  return onde < 0 || plano.indexOf(tirada, onde + 1) >= 0 ? plano : plano.slice(0, onde) + dela + plano.slice(onde + tirada.length)
}

// ═══ 2. A parte longa ═══
/** Um plano parado por mais que isto cansa: a parte que passa daqui ganha um segundo plano. */
export const PLANO_LONGO_S_2612 = 9
/** A última parte do filme com duas frases ganha um plano por frase a partir daqui. */
export const FECHO_DE_DUAS_FRASES_S_2612 = 6
/** O menor pedaço: uma frase inteira pode durar o piso de um plano; um corte no meio dela, não. */
const FRASE_MIN_S = 2, PEDACO_MIN_S = 3, PEDACOS_MAX = 4
const FIM_DE_FRASE = /[.!?…]["'”’»)\]]{0,3}$/u, PAUSA = /[,;:—–]["'”’»)\]]{0,3}$/u, ABREVIACAO = /(?:^|[\s(])(?:\p{Lu}\.){1,3}$|(?:^|[\s(])(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Sra|Jr|vs|etc|Capt|Lt|Sgt|Gen|Col)\.$/u
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/gu, ' ').trim()

/** A fala da parte em pedaços, um por plano, sem perder nem trocar palavra. Corta no fim de frase mais perto do meio; sem frase, na vírgula; sem vírgula, entre duas palavras. Curta = ela inteira. */
export function pedacosDaFala2612(fala: string, segundos: (texto: string) => number, ultima: boolean, max = PEDACOS_MAX): string[] {
  const texto = limpa(fala), ws = texto.split(' '), total = segundos(texto)
  const longa = total > PLANO_LONGO_S_2612
  if (max < 2 || ws.length < 2 || !(longa || (ultima && total >= FECHO_DE_DUAS_FRASES_S_2612))) return [texto]
  let corte = 0, menor = Infinity, dito = 0
  for (let i = 1; i < ws.length; i++) {
    dito += ws[i - 1].length + 1
    const a = (total * dito) / (texto.length + 1), z = total - a, antes = ws.slice(Math.max(0, i - 2), i).join(' ')
    const frase = FIM_DE_FRASE.test(ws[i - 1]) && !ABREVIACAO.test(antes) && !/^\p{Ll}/u.test(ws[i])
    if (!longa && !frase) continue
    if (Math.min(a, z) < (frase ? FRASE_MIN_S : PEDACO_MIN_S)) continue
    const custo = Math.abs(a - total / 2) + (frase ? 0 : PAUSA.test(ws[i - 1]) ? 3 : 5)
    if (custo < menor) { menor = custo; corte = i }
  }
  if (!corte) return [texto]
  const antes = pedacosDaFala2612(ws.slice(0, corte).join(' '), segundos, false, max - 1)
  return [...antes, ...pedacosDaFala2612(ws.slice(corte).join(' '), segundos, false, max - antes.length)]
}

/** O mesmo momento, visto de outro ponto: a imagem vem inteira depois desta frase, e o gesto não se repete. */
export const OUTRO_OLHAR_2612 = 'The same moment a little later, seen from another side of the same place, the gesture already done, any steady motion going on:'
/** O que este pedaço da fala não mostra (pergunta, boato, chamada): o lugar da marca depois do que aconteceu, sem repetir o gesto e sem mandar na câmera. */
export const DEPOIS_2612 = 'The same place a moment later, after what just happened, any steady motion going on:'
// O autor escreveu de onde se olha, ou que não há corte. Na dúvida conta como câmera: o pior que acontece é a parte longa ficar num plano só, como sempre ficou.
const CAMERA_DITA = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[
  'cameras?|shots?|footage|framing|viewpoint|pov|overhead|aerial|drone|zoom\\p{L}*|(?:slow )?pan(?:s|ning)? (?:left|right|up|down|across|over|along|around|to)|panning|tilt(?:s|ing)? (?:up|down)|doll(?:y|ies)|handheld|tripod|steadicam|gimbal|fisheye|telephoto|macro|montage|hyperlapse|time ?lapse|split screen|top down|bird ?s? eye|eye level|first person|in profile',
  '(?:locked|static|fixed|stationary|wide|low|high|dutch) (?:off|angle|camera|frame|view|composition)|(?:side|front|rear|back|top|close|distant|street level|ground level|panoramic) view|(?:one|single|long|unbroken|continuous) take|(?:no|without) cuts?|uncut|(?:from|seen|viewed) (?:above|below|behind|afar|a distance|the (?:side|front|back)|across|through|inside|outside|high|from|by)',
  'camaras?|[cz]enital|contrapicado|(?:plano|angulo|toma) picado|travelling|(?:primer(?:isimo)?|primeirissimo|primeiro|gran|segundo) plano|plano (?:general|geral|medio|detal[lh]?e|fi[jx]o|abi?erto|fechado|cerrado|secuencia|sequencia|americano|aereo|corto|largo|entero|inteiro|conjunto)|vista (?:aerea|superior|lateral|frontal|panoramica|desde|dall|do alto|de (?:cima|arriba|pajaro|passaro|lado|frente|drone?|lejos|longe))|toma(?:da)? (?:aerea|fi[jx]a|unica|continua)|(?:sin|sem|senza|sans|ohne|bez) (?:cortes?|tagli|coupures?|schnitte?|ciec)|(?:desde|de|por) (?:arriba|abajo|atras|cima|baixo|tras|lejos|longe)|close (?:n[ao]s?|em|d[aeo]s?)',
  '(?:tres )?gros plan|plan (?:large|fixe|moyen|serre|general|rapproche|sequence|americain|aerien|ogolny|pe[lł]ny|sredni|bliski|daleki|mediu|apropiat|detaliu|fix|d ensemble)|vue (?:aerienne|plongeante|panoramique|de (?:dessus|haut|cote|face|dos|drone|loin)|du (?:ciel|dessus|haut)|d en haut)|(?:contre )?plongee|panoramique|prim[oi] pian[oi]|primissim[oi] pian[oi]|piano (?:sequenza|americano|medio)|camp[oi] (?:lung|lunghissim|medi|total|largh)\\p{L}+|dall alto|dal basso|inquadratura|ripresa|carrellata',
  '(?:nah|gross|groß|detail|luft|drohnen|weitwinkel|profil)aufnahmen?|halbtotale|totale (?:des|der|vom|von|auf|mit)|halbnah|(?:vogel|frosch)perspektive|weitwinkel|kamera\\p{L}*|schwenk|standbild|von (?:oben|unten|hinten|der seite)|van boven(?:af)?|luchtopname|vogel(?:perspectief|vlucht)|zblizeni\\p{L}*|ujeci\\p{L}*|(?:widok )?z (?:gory|do[lł]u|boku|ty[lł]u|lotu ptaka|drona)|yak[iı]n (?:plan|cekim)|genel plan|genis (?:plan|ac[iı])|kus bak[iı]s[iı]|sabit (?:plan|cekim)|(?:hava|yukar[iı]|asag[iı])dan|tek plan|kozeli|nagytotal|premier plan|madartavlat|(?:felul|alul)(?:nezet|rol)|may quay|(?:can|toan) canh|tu tren cao|dari atas|jarak dekat',
  'камер\\p{L}*|(?:крупн|общ|средн|дальн|близ|едър|загальн|велик|одн)\\p{L}* план\\p{L}*|(?:вид )?(?:сверху|снизу|сбоку|сзади|згори|знизу|отгоре|отдолу)|с высоты|птичьего полета|аэросъ\\p{L}*|съемк\\p{L}*|зйомк\\p{L}*|кадр\\p{L}*|панорам\\p{L}*|статичн\\p{L}*|без склеек|καμερ\\p{L}*|κοντινο|πλανο|απο (?:ψηλα|πανω|κατω)',
].join('|')})(?![\\p{L}\\p{N}])`, 'iu')
const CAMERA_DITA_SEM_ESPACO = /كاميرا|لقط[ةه]|من فوق|من (?:ال)?[أا]على|عن قرب|دوربین|نمای|از بالا|کیمر|מצלמה|תקריב|צילום|מלמעלה|कैमर|क्लोज|शॉट|กล้อง|มุมสูง|特写|特寫|镜头|鏡頭|俯拍|俯视|俯瞰|航拍|空撮|全景|近景|远景|遠景|仰拍|鸟瞰|カメラ|クローズアップ|アングル|카메라|클로즈업|부감|항공/u
/** A câmera é do autor, tenha a marca o tamanho que tiver ("fixed camera on the empty pier"): a parte fica num plano só. */
export const cameraDoAutor2612 = (imagem: string): boolean => {
  const t = limpa(imagem), nua = t.normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase().replace(/[-‐‑–’'_/]+/gu, ' ')
  return PLANO_DITO_2612.test(t) || CAMERA_DITA.test(nua) || CAMERA_DITA_SEM_ESPACO.test(t)
}
/** O que este pedaço da fala dá para mostrar: as frases inteiras que afirmam alguma coisa. Pergunta, boato, chamada ("Follow for more") e resto de frase não viram ação: null. O rótulo de quem fala ("Moon: —") sai. */
export function oQueMostrar2612(pedaco: string, comecaFrase: boolean): string | null {
  if (!comecaFrase || !FIM_DE_FRASE.test(pedaco) || /^\P{L}*\p{Ll}/u.test(pedaco)) return null
  const frases = pedaco.replace(/\p{Extended_Pictographic}[\uFE0F\u200D]*/gu, ' ').replace(/(^|[\s.!?])\p{Lu}[\p{L} ]{1,24}:\s*(?=[—–"“«¡¿-])/gu, '$1').split(/(?<=[.!?…]["'”’»)\]]{0,3})\s+(?=[^\p{Ll}])/u)
    .filter((f) => !unconfirmedClaim(f) && !isSocialCta(f) && !/^\P{L}*(?:follow|subscribe|stay tuned|comment|share|like)\b/iu.test(f))
  const mostra = limpa(frases.join(' '))
  return mostra.split(' ').length >= 4 ? mostra : null
}

/** Quanto a voz leva para dizer um texto, em letras com os espaços (events `voz_gemini_2212`, 65 falas em 13 línguas, 23 a 26/12): perto de 15,5 por segundo nos alfabetos, 11,5 nas outras escritas.
 *  Só decide qual parte é longa: o segundo de cada corte vem da voz medida. */
export const segundosDaFala2612 = (texto: string): number => { const t = limpa(texto); return t.length / ((t.match(/[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/gu)?.length ?? 0) * 2 >= (t.match(/\p{L}/gu)?.length ?? 0) ? 15.5 : 11.5) }

/** O mesmo, dentro de um filme: quando o texto todo é curto para a duração pedida, a montagem estica a voz ou deixa a última imagem mais tempo, e cada parte fica mais na tela do que a fala diz (até 1,3 vez). */
export function segundosNoFilme2612(narracao: string, duracao: number, velocidade: number | null = 1): (fala: string) => number {
  const v = velocidade || 1, voz = segundosDaFala2612(narracao) / v, escala = voz > 0 ? Math.min(1.3, Math.max(1, (duracao * 0.97) / voz)) : 1
  return (fala) => (segundosDaFala2612(fala) / v) * escala
}

export interface ParteComOlhar2612 { prompt: string; voiceover: string; inteiro?: string | null; /** 1, 2… = mais um plano da MESMA parte do autor, e não outra parte */ olhar?: number }
/** O tempo da parte longa dividido entre os planos dela pelas letras, e não pelas palavras: "Relâmpagos iluminaram Constantinopla inteira" são quatro palavras e 3 s de voz. O peso da parte inteira não muda. */
export function pesosDosOlhares2612(partes: ReadonlyArray<{ voiceover: string; olhar?: number }>, pesos: readonly number[]): number[] {
  const r = [...pesos]
  for (let i = 0; i < partes.length;) {
    let fim = i + 1
    while (partes[fim]?.olhar) fim++
    const letras = partes.slice(i, fim).map((p) => Math.max(1, limpa(p.voiceover).length)), soma = letras.reduce((a, b) => a + b, 0), peso = pesos.slice(i, fim).reduce((a, b) => a + b, 0)
    if (fim - i > 1) letras.forEach((n, k) => { r[i + k] = (peso * n) / soma })
    i = fim
  }
  return r
}
/** As partes sem os planos a mais: quando não cabe tudo no bloco, quem fica é a parte do autor. */
export function semOlhares2612<P extends ParteComOlhar2612>(partes: readonly P[]): P[] {
  const r: P[] = []
  for (const p of partes) { const antes = r[r.length - 1]; if (p.olhar && antes) r[r.length - 1] = { ...antes, voiceover: limpa(`${antes.voiceover} ${p.voiceover}`) }; else r.push(p) }
  return r
}
/** De qual parte do autor, dentro da cena, é o plano de número `ordem` (0 = a primeira). A foto da cena mostra a primeira: o plano de outra parte não parte dessa foto, nem obedece a ela. */
export const qualParte2612 = (partes: ReadonlyArray<{ olhar?: number }> | undefined, ordem: number): number => Math.max(0, (partes ?? []).slice(0, ordem + 1).filter((p) => !p.olhar).length - 1)
