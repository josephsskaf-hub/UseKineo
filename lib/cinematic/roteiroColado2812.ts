// ROTEIRO-COLADO-2812 — quem cola o próprio roteiro não põe etiqueta de imagem nas partes. Sem etiqueta, o filme de 15 s cortava o texto em três pedaços do mesmo tamanho, às vezes no meio da frase, e a imagem de cada
// pedaço era escrita por um modelo pequeno que só via o roteiro, nunca o pedido. Aqui o roteiro ganha partes: cada uma acaba no fim de uma frase ou de uma ação, e a imagem dela é escrita pelo mesmo escritor forte dos
// roteiros com etiqueta, que lê o pedido inteiro. A narração não muda: as partes são os pedaços dela, na ordem, e a voz continua lendo o texto original.
// Uma porta só, antes de qualquer cena mudar: ou as imagens de todas as partes chegam a tempo, inteiras e conferidas, ou o filme inteiro é o de antes, letra por letra. O texto aprovado entra no lugar do texto do escritor
// de sempre, no começo da linha: a foto, a ficha e todas as proteções dos planos vêm depois dele, como sempre vieram.
import { joinNarrationTokens, narrationTokens } from '@/lib/textLanguage'
import { REGRA_SEM_NOME_PROPRIO, topicoComoDado } from '@/lib/kling4PlanoDaFala1911'
import { cortaInteiro, PLANO_DA_FALA_TETO, quemSemEstilo } from '@/lib/kling4QuatroPlanos'

export const ROTEIRO_COLADO_2812_VERSAO = 'roteiro_colado_2812_v1'
export const ROTEIRO_COLADO_2812_EVENTO = 'roteiro_colado_2812'
export type ModoRoteiroColado2812 = 'off' | 'casa' | 'public'
/** 'casa' = só a conta da casa. 'off' = o corte e a imagem de antes, letra por letra. Desligada em 30/12/2026, no fim do teste. */
export const ROTEIRO_COLADO_2812: ModoRoteiroColado2812 = 'off'
/** A casa desliga num pedido com `roteiro_colado_2812: false`. No pedido "como cliente", que não leva chave da casa, só pedindo com true. O cliente não liga nem desliga. */
export function roteiroColadoLigado2812(o: { casa: boolean; comoCliente?: boolean; pedido?: unknown }, modo: ModoRoteiroColado2812 = ROTEIRO_COLADO_2812): boolean {
  if (modo === 'off') return false
  if (o.casa && o.pedido === false) return false
  return modo === 'public' || (o.casa && (!o.comoCliente || o.pedido === true))
}

// ═══ O corte: só no fim de frase ou de ação ═══
const FECHO = `["”“»«’'›)\\]」』】》]*`
const FIM_DE_FRASE = new RegExp(`[.!?…。！？؟۔।]${FECHO}$`, 'u'), FIM_DE_ACAO = new RegExp(`[,;:—–،؛、，；：]${FECHO}$`, 'u'), RETICENCIAS = new RegExp(`(?:\\.{2,}|…)${FECHO}$`, 'u'), EXCLAMA_E_FECHA = /[!?！？؟]["”»」』]+$/u
/** "o moinho, que meu pai construiu": a oração que explica a palavra de antes não se separa dela. */
const EXPLICA = /^(?:que|quem|cuj[oa]s?|onde|qua(?:l|is)|which|who|whom|whose|where|quien(?:es)?|cuy[oa]s?|donde|cual(?:es)?|qui|dont|où|che|cui|dove|welche[rnsm]?|deren|dessen|котор\p{L}+|где|الذي|التي|الذين|जो|जिस\p{L}*)$/iu
/** Um símbolo sozinho (emoji, travessão, aspas) fica com o que veio antes. */
const SEM_LETRA = /^[^\p{L}\p{N}]+$/u, EMOJI = /\p{Extended_Pictographic}/u
const ABREVIATURA = /^["“«(]*(?:mr|mrs|ms|dr|dra|prof|st|sr|sra|srta|jr|vs|etc|no|nr|núm|approx|inc|ltd|mt|fig|vol|pp?|cap|av|mme|mlle|hr|fr|bzw|ca|usw|evtl|z\.b|d\.h|e\.g|i\.e|a\.m|p\.m|ул|гг?|т\.е|т\.д)\.$/iu, INICIAIS = /^["“«(]*(?:\p{Lu}\.){1,4}$/u, NUMERO = /^\d{1,3}[.)]$/u
/** "One." "Number two." "3." — a contagem de uma lista falada. Ela abre o item, e nunca fica sozinha nem com o item de antes. */
const CONTA = /^(?:one|two|three|four|five|six|seven|first|second|third|fourth|fifth|un[oa]?|dos|tres|cuatro|cinco|primer[oa]|segund[oa]|tercer[oa]|um|dois|duas|três|quatro|primeir[oa]|terceir[oa]|deux|trois|quatre|cinq|premier|première|deuxième|troisième|eins|zwei|drei|vier|fünf|erstens|zweitens|drittens|due|tre|quattro|cinque|prim[oa]|second[oa]|terz[oa]|raz|dwa|trzy|cztery|bir|iki|üç|dört|один|два|три|четыре|первое|второе|третье|एक|दो|तीन|चार|واحد|اثنان|ثلاثة|אחת|שתיים|שלוש|\d{1,2})$/iu
/** "In 1872," "One morning," — diz quando ou onde, e ainda não aconteceu nada. */
const ABRE_COM_TEMPO = /^["“«(]*(?:in|on|at|by|after|before|during|since|until|from|under|over|inside|near|once|every|each|deep|far|long|last|one|when|while|if|as|though|although|because|en|desde|durante|tras|antes|después|hace|cada|cuando|mientras|si|em|n[oa]s?|há|após|depois|quando|enquanto|se|dans|au|aux|à|sur|sous|depuis|pendant|après|avant|quand|lorsque|im|am|an|auf|nach|vor|seit|während|eines|jede[nrs]?|als|wenn|в|во|на|под|после|до|однажды|когда|если)$/iu
/** "So when I sent it," — a ligação do começo não conta: quem diz se é só o quando é a palavra seguinte. */
const LIGA = /^(?:so|and|but|then|now|y|e|mas|pero|entonces|então|et|mais|alors|und|aber|dann|и|но|а)$/iu
const nuas = (t: string): string => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), ehPalavra = (t: string): boolean => /[\p{L}\p{N}]/u.test(t)
const COMPACTO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

type Corte = { /** o corte fica antes desta palavra */ em: number; tipo: 'frase' | 'acao'; dentro: boolean; tempo: boolean; antesDaConta: boolean }
/** Os fins de linha do texto como a pessoa colou, contados em palavras da narração. A linha que quebra no meio da frase (a próxima começa em minúscula) não conta. */
function finsDeLinha(T: readonly string[], cru: string): Set<number> {
  const so = (t: string): string => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), onde = T.map((t, i) => [so(t), i] as const).filter(([t]) => t), fins = new Set<number>()
  let p = 0
  for (const linha of cru.split(/\r?\n/u)) {
    const L = narrationTokens(linha).map(so).filter(Boolean), fim = L.slice(-3)
    if (!fim.length) continue
    for (let i = p; i + fim.length <= onde.length && i <= p + L.length + 6; i++) if (fim.every((w, k) => onde[i + k][0] === w)) { p = i + fim.length; if (p < onde.length && !/^[^\p{L}\p{N}]*\p{Ll}/u.test(T[onde[p][1]])) fins.add(onde[p][1]); break }
  }
  return fins
}
/** Para cada palavra: há aspas ou parênteses abertos antes dela? Cada língua fecha do seu jeito: “…”, „…“, «…», »…«, "…". */
function abertos(T: readonly string[]): boolean[] {
  const texto = T.join(' '), aoContrario = texto.includes('»') && (!texto.includes('«') || texto.indexOf('»') < texto.indexOf('«')), pilha: string[] = [] // o sinal que fecha cada um
  const FECHA: Record<string, string> = { '“': '”', '„': '“”', '「': '」', '『': '』', '"': '"', '(': ')', '[': ']', ...(aoContrario ? { '»': '«' } : { '«': '»' }) }
  return [false, ...T.map((t) => { for (const c of t) { if (pilha.length && pilha[pilha.length - 1].includes(c)) pilha.pop(); else if (FECHA[c]) pilha.push(FECHA[c]) } return pilha.length > 0 })]
}
function cortesPossiveis(T: readonly string[], cru: string, aberto: readonly boolean[]): Corte[] {
  const linhas = finsDeLinha(T, cru), achados: Corte[] = []
  let comeco = 0 // onde a frase começou
  for (let i = 1; i < T.length; i++) {
    if (SEM_LETRA.test(T[i])) continue // o símbolo solto fica com o que veio antes: o corte, se houver, é depois dele
    let j = i - 1, emoji = false
    while (j > 0 && SEM_LETRA.test(T[j]) && !FIM_DE_ACAO.test(T[j]) && !FIM_DE_FRASE.test(T[j])) { emoji = emoji || EMOJI.test(T[j]); j-- }
    const fim = T[j], minuscula = /^[^\p{L}\p{N}]*\p{Ll}/u.test(T[i]), semPonto = ABREVIATURA.test(fim) || (INICIAIS.test(fim) && !(FIM_DE_FRASE.test(T[i]) && CONTA.test(nuas(T[i])))) /* "in the key of A. Three." acaba a frase; "J. Smith" não */
    const frase = linhas.has(i) || (emoji && !minuscula) || (/[」』]$/u.test(fim) && !/^(?:と|って|、)/u.test(T[i])) /* 「…」 fecha a frase, se não vem quem falou */ || (FIM_DE_FRASE.test(fim) && !semPonto && !(minuscula && (RETICENCIAS.test(fim) || EXCLAMA_E_FECHA.test(fim))))
    // "in cantina… ma i topi" separa duas ações; "one tent, one trombone" é uma lista de coisas, e não separa nada
    const deLista = [T[i - 2], T[i - 3]].some((t) => !!t && nuas(t) !== '' && nuas(t).toLowerCase() === nuas(T[i]).toLowerCase())
    const acao = !frase && !semPonto && !deLista && !EXPLICA.test(nuas(T[i])) && (FIM_DE_ACAO.test(fim) || (minuscula && RETICENCIAS.test(fim)))
    if (!frase && !acao) continue
    const palavras = T.slice(comeco, i).filter(ehPalavra)
    const depois = T.slice(i, i + 3), proximaFrase = depois.findIndex((t) => FIM_DE_FRASE.test(t) || FIM_DE_ACAO.test(t)), abre = proximaFrase < 0 ? [] : depois.slice(0, proximaFrase + 1).filter(ehPalavra)
    achados.push({ em: i, tipo: frase ? 'frase' : 'acao', dentro: aberto[i], tempo: acao && palavras.length <= 8 && ABRE_COM_TEMPO.test(nuas(palavras[LIGA.test(nuas(palavras[0] ?? '')) ? 1 : 0] ?? '')), antesDaConta: frase && ((abre.length > 0 && abre.length <= 2 && CONTA.test(nuas(abre[abre.length - 1]))) || NUMERO.test(T[i])) })
    if (frase) comeco = i
  }
  return achados
}

/** Um plano de menos palavras que isto passa rápido demais para se ver. */
const MINIMO_DE_PALAVRAS = 4, MAXIMO_DE_PLANOS = 5
/** Quanto pesa cada escolha: cortar numa vírgula, dentro de uma fala, no meio de um item da lista; e deixar duas frases, ou duas ações, no mesmo plano, que é como a segunda some do filme. Quatro planos é o filme mais comum. */
const PESO = { acao: 0.6, tempo: 1.6, dentro: 1.2, noItem: 1.5, juntaFrases: 0.6, juntaAcoes: 0.2, juntaCurta: 0.15, juntaItens: 2.5, planos: { 3: 0.2, 4: 0, 5: 0.5 } as Record<number, number>, longo: 12 } as const
export interface Colado2812 {
  /** o texto de cada plano, na ordem: juntos, são a narração inteira */ planos: string[]
  /** os planos de cada uma das três cenas */ cenas: number[][]
  /** o roteiro tinha menos de três partes: estes planos são a mesma parte, em momentos seguidos */ juntos: number[][]
}
/** A narração em partes; `maximo` = 3 no filme em que cada plano precisa ser uma cena inteira. null = texto curto demais para três planos: fica como antes. */
export function partesDoColado2812(narracao: string, cru: string = narracao, maximo = MAXIMO_DE_PLANOS): Colado2812 | null {
  const T = narrationTokens(narracao), n = T.length, W = T.filter(ehPalavra).length
  if (W < MINIMO_DE_PALAVRAS * 2) return null
  const soma = [0]; for (const t of T) soma.push(soma[soma.length - 1] + (ehPalavra(t) ? 1 : 0))
  const pal = (a: number, b: number): number => soma[b] - soma[a], compacto = COMPACTO.test(narracao)
  const aberto = abertos(T), todos = cortesPossiveis(T, cru, aberto), lista = todos.filter((c) => c.antesDaConta).length >= 2
  // a vírgula só vale entre duas ações de verdade, com três palavras ou mais de cada lado
  const vizinho = (k: number, lado: -1 | 1): number => { const x = todos[k + lado]; return x ? x.em : lado < 0 ? 0 : n }
  let bons = todos.filter((c, k) => c.tipo === 'frase' || (!c.dentro && pal(vizinho(k, -1), c.em) >= MINIMO_DE_PALAVRAS - 1 && pal(c.em, vizinho(k, 1)) >= MINIMO_DE_PALAVRAS - 1))
  if (bons.length > 18) bons = bons.filter((c) => c.tipo === 'frase').slice(0, 18)
  const noItem = (c: Corte): boolean => lista && !c.antesDaConta && todos.some((x) => x.antesDaConta && x.em < c.em)
  const custo = (cortes: readonly Corte[]): number => {
    const limites = [0, ...cortes.map((c) => c.em), n], N = limites.length - 1, media = W / N
    let v = PESO.planos[N] ?? 0
    for (let k = 0; k < N; k++) { const w = pal(limites[k], limites[k + 1]); if (w < MINIMO_DE_PALAVRAS) return Infinity; v += ((w - media) / media) ** 2 + (w > PESO.longo ? ((w - PESO.longo) / 8) ** 2 : 0) }
    for (const c of cortes) v += (c.tipo === 'acao' ? PESO.acao : 0) + (c.tempo ? PESO.tempo : 0) + (c.dentro ? PESO.dentro : 0) + (noItem(c) ? PESO.noItem : 0)
    for (const c of bons) if (!cortes.includes(c)) v += c.tipo === 'acao' ? (c.tempo ? 0 : PESO.juntaAcoes) : c.antesDaConta ? PESO.juntaItens : noItem(c) ? 0.1 : c.dentro ? 0 : Math.min(pal(vizinho(todos.indexOf(c), -1), c.em), pal(c.em, vizinho(todos.indexOf(c), 1))) < MINIMO_DE_PALAVRAS ? PESO.juntaCurta : PESO.juntaFrases
    return v
  }
  // sem espaço entre as palavras, a cena que junta duas partes não se lê de volta letra por letra: três partes, uma por cena
  const melhor = (de: number, ate: number): Corte[] | null => {
    let otimo: Corte[] | null = null, menor = Infinity
    const visita = (escolhidos: Corte[], k: number): void => {
      if (escolhidos.length >= de) { const v = custo(escolhidos); if (v < menor) { menor = v; otimo = [...escolhidos] } }
      if (escolhidos.length === ate) return
      for (let x = k; x < bons.length; x++) visita([...escolhidos, bons[x]], x + 1)
    }
    visita([], 0); return otimo
  }
  let limites: number[]
  const juntos: number[][] = []
  const cheio = melhor(2, compacto ? 2 : Math.max(2, Math.min(maximo, MAXIMO_DE_PLANOS) - 1))
  if (cheio) limites = [0, ...cheio.map((c) => c.em), n]
  else {
    // menos de três partes: nenhuma imagem nasce de meia frase. A parte mais longa ganha dois momentos (ou três, se for a única), e quem escreve as imagens lê a parte inteira
    const partes = [0, ...(melhor(1, 1) ?? []).map((c) => c.em), n], quantos = partes.slice(1).map(() => 1)
    while (quantos.reduce((a, b) => a + b, 0) < 3) { const k = quantos.map((q, i) => pal(partes[i], partes[i + 1]) / q).reduce((m, v, i, a) => (v > a[m] ? i : m), 0); quantos[k]++ }
    limites = [0]; let plano = 0
    quantos.forEach((q, i) => {
      const [a, b] = [partes[i], partes[i + 1]]
      for (let k = 1; k < q; k++) { // perto do meio, de preferência numa vírgula
        const alvo = soma[a] + (pal(a, b) * k) / q; let em = -1, dist = Infinity
        for (let x = limites[limites.length - 1] + 1; x < b; x++) { if (SEM_LETRA.test(T[x])) continue; const d = Math.abs(soma[x] - alvo) - (FIM_DE_ACAO.test(T[x - 1]) ? pal(a, b) * 0.2 : 0) + (aberto[x] ? pal(a, b) : 0); if (d < dist && pal(limites[limites.length - 1], x) > 0 && pal(x, b) > 0) { dist = d; em = x } }
        if (em > 0) limites.push(em)
      }
      limites.push(b)
      if (q > 1) juntos.push(Array.from({ length: q }, (_, k) => plano + k)); plano += q
    })
    if (limites.length !== 4) return null
  }
  const N = limites.length - 1, planos = Array.from({ length: N }, (_, k) => joinNarrationTokens(T.slice(limites[k], limites[k + 1])))
  // três cenas de planos vizinhos: a maior, a menor possível; no empate, o fim fica sozinho, e depois o começo
  let cenas: number[][] = [], chave = [Infinity]
  for (let a = 1; a < N - 1; a++) for (let b = a + 1; b < N; b++) { const k = [Math.max(pal(limites[0], limites[a]), pal(limites[a], limites[b]), pal(limites[b], limites[N])), N - b === 1 ? 0 : 1, a === 1 ? 0 : 1], menor = k.findIndex((x, i) => x !== (chave[i] ?? Infinity)); if (menor >= 0 && k[menor] < (chave[menor] ?? Infinity)) { chave = k; const i = Array.from({ length: N }, (_, x) => x); cenas = [i.slice(0, a), i.slice(a, b), i.slice(b)] } }
  return { planos, cenas, juntos }
}
/** As falas das cenas de hoje, juntas de novo: o mesmo texto, já sem os rótulos que a voz não lê. */
export const coladoDasCenas2812 = (falas: readonly string[], cru: string, maximo?: number): Colado2812 | null => partesDoColado2812(joinNarrationTokens(falas.flatMap((f) => narrationTokens(f))), cru, maximo)
/** A fala de uma cena: os planos dela, juntos como estavam na narração. */
export const falaDaCena2812 = (c: Colado2812, cena: number): string => joinNarrationTokens(c.cenas[cena].flatMap((k) => narrationTokens(c.planos[k])))

// ═══ O que o escritor lê ═══
/** O que a pessoa escreveu sobre a imagem vale mais que a imaginação do escritor. */
export const REGRA_DO_COLADO_2812 = 'The SCRIPT is the customer\'s own text and is read aloud exactly as written; you write only the picture of each line. ' +
  'Whatever the REQUEST or the SCRIPT says about how things look comes before your own ideas: the place, the time of day, the weather, the season, the visual style, who is who, how many there are. Keep it in every shot it applies to, in the same words, and never replace it. ' +
  'Clothes, age, hair and colours: write them only when the customer wrote them, in the customer\'s words, and never add any. ' +
  'A line that names no place stays in the last place the script named. Show the action of the line itself, with every object it names, never only its subject.'
const iguala = (t: string): string => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** O pedido inteiro e o roteiro inteiro, cercados como dado. O pedido que é o próprio roteiro não vai duas vezes. */
export function topicoDoColado2812(a: { pedido: unknown; roteiro: string; colado: Pick<Colado2812, 'juntos'> }): string {
  const p = typeof a.pedido === 'string' ? a.pedido.trim().slice(0, 5_000) : '', r = a.roteiro.trim().slice(0, 5_000), repetido = !p || iguala(r).includes(iguala(p)) || iguala(p) === iguala(r)
  // só os números das cenas: nada do que a pessoa escreveu sai da cerca
  const momentos = a.colado.juntos.map((j) => `RULE: Scenes ${j.map((k) => k + 1).join(' and ')} are one single sentence of the script, cut only for timing: read their narrations together. Each one shows its own moment of that whole sentence, in order, with the same people and place.`)
  return [topicoComoDado(`${repetido ? '' : `REQUEST (the customer's own words): ${p}\n\n`}SCRIPT: ${r}`), `RULE: ${REGRA_SEM_NOME_PROPRIO}`, `RULE: ${REGRA_DO_COLADO_2812}`, ...momentos].join('\n\n')
}

// ═══ A porta: ou as imagens de todas as partes servem, ou o filme inteiro fica no caminho de antes ═══
/** Tudo o que a peça pode somar ao filme, do pedido ao escritor até a última conferência. Um prazo só. */
export const COLADO_TETO_MS = 8_000
/** Uma imagem escrita de verdade: três palavras ou mais, feitas de letras. "????????" e "ok" não são. */
export function textoServe2812(t: string): boolean {
  const letras = (t.match(/\p{L}/gu) ?? []).length, sinais = t.replace(/\s/gu, '').length
  return letras >= 12 && letras / Math.max(1, sinais) >= 0.6 && t.split(/\s+/u).filter(ehPalavra).length >= 3 && new Set(t.toLowerCase().match(/\p{L}/gu) ?? []).size >= 5
}
/** Quantas letras a imagem de uma parte tem no plano dela, ao lado da ficha mais longa do filme, da época e da proteção do fim. A roupa de época da ficha entra no plano depois e não disputa este espaço. A imagem que não cabe viraria a fala crua, e só naquele plano. */
export function espacoDaImagem2812(fichas: readonly string[]): number {
  const letras = (t: string): number => Array.from(t).length, quem = Math.max(110, ...fichas.map((f) => letras(quemSemEstilo(`Identity: ${f.replace(/;\s*period look:[\s\S]*$/u, '')}.`))))
  return PLANO_DA_FALA_TETO - letras('Photoreal film. Period setting: 1971 (1970s). no readable text, letters, numbers, labels or signage anywhere in the frame Mouth closed, no speaking.') - quem - 6
}
export type MotivoDaPorta2812 = 'prazo' | 'erro' | 'incompleto' | 'protecao' | 'nao_cabe' | 'nome' | 'nome_sem_resposta'
export interface PortaDoColado2812 { /** a imagem de cada parte, na ordem; null = nada muda no filme */ textos: string[] | null; motivo: MotivoDaPorta2812 | null; ms: number }
/** Pede as imagens de todas as partes numa vez, passa cada uma pelas proteções de texto do filme e confere os nomes. Nunca lança, e nunca devolve só algumas. */
export async function portaDoColado2812(a: {
  partes: number
  /** `sinal` dispara quando o prazo vence: a chamada em curso é cortada e nenhuma outra começa */ escrever: (sinal: AbortSignal) => Promise<readonly (string | null | undefined)[] | null>
  /** as letras que a imagem tem no plano (espacoDaImagem2812): cabe inteira, ou até o fim de uma frase dela, ou não serve */ espaco: number
  /** as proteções de texto; null = esta imagem não serve */ protege: (texto: string) => Promise<string | null> | string | null
  /** as posições que nomeiam um terceiro; null = não deu para conferir */ nomes: (textos: readonly string[]) => Promise<readonly number[] | null>
  tetoMs?: number
}): Promise<PortaDoColado2812> {
  const t0 = Date.now(), teto = a.tetoMs ?? COLADO_TETO_MS, fora = (motivo: MotivoDaPorta2812): PortaDoColado2812 => ({ textos: null, motivo, ms: Date.now() - t0 })
  const corte = new AbortController(); let relogio: ReturnType<typeof setTimeout> | null = null, passou = false // depois do prazo nada novo começa: quem ainda estava respondendo termina sozinho
  const acabou = new Promise<PortaDoColado2812>((ok) => { relogio = setTimeout(() => { passou = true; corte.abort(); ok(fora('prazo')) }, teto) })
  const confere = async (): Promise<PortaDoColado2812> => {
    const crus = await a.escrever(corte.signal), limpos = (Array.isArray(crus) ? crus : []).map((x) => String(x ?? '').replace(/\s+/gu, ' ').trim())
    if (limpos.length !== a.partes || !limpos.every(textoServe2812) || new Set(limpos.map((x) => x.toLowerCase())).size !== limpos.length) return fora('incompleto')
    const prontos: string[] = []
    for (const t of limpos) {
      if (passou) return fora('prazo')
      const p = await a.protege(t); if (p === null || !textoServe2812(p)) return fora('protecao')
      const inteira = cortaInteiro(p, a.espaco, true); if (inteira === null || !textoServe2812(inteira)) return fora('nao_cabe')
      prontos.push(inteira)
    }
    if (passou) return fora('prazo')
    const comNome = await a.nomes(prontos)
    if (comNome === null) return fora('nome_sem_resposta')
    return comNome.length ? fora('nome') : { textos: prontos, motivo: null, ms: Date.now() - t0 }
  }
  try { return await Promise.race([confere().catch(() => fora('erro')), acabou]) } finally { if (relogio) clearTimeout(relogio) }
}
