import { EMBALAGEM_DO_MATERIAL_2612, recipienteComMaterial2612 } from '@/lib/cinematic/embalagemDoMaterial2612' // KINEO-EMBALAGEM-DO-MATERIAL-2612
// KINEO-CENA-PEDIDO-3010 — defeito 3 do revisor (29/10, 4 casos): lousa ("Gurdiola Bapiom"), celular, placa e pergaminho saem
// com letras sem sentido. O sufixo de sempre (textSafetySuffix) só NEGA ("no legible words, no letters") — e o motor não tem
// campo negativo: "no letters" ainda põe letra na cena. Aqui a superfície que costuma ganhar texto recebe o que ela MOSTRA,
// em frase positiva: a lousa mostra setas e círculos, a tela mostra luz difusa, a página mostra textura, a placa é cor lisa.
// Uma frase por tipo de superfície presente; cena sem nenhuma dessas superfícies: o MESMO prompt, byte a byte.

const SUPERFICIES: ReadonlyArray<{ re: RegExp; frase: string }> = [
  // KINEO-SUPERFICIE-PLURAL-1111 [CEO 11/11, prova do 2120f018] — as superfícies no PLURAL escapavam ("ancient scrolls unfurling" não casava
  // "scroll"): o pergaminho saiu com letra inventada nítida em 2 de 8 quadros. Agora singular e plural ("letters" fica de fora: é palavra da
  // própria proteção, "no letters").
  { re: /\b(?:chalkboards?|blackboards?|whiteboards?|tactics boards?|classroom boards?)\b/i, frase: 'the board is covered only in hand-drawn arrows, circles and simple diagrams' },
  { re: /\b(?:smartphones?|phones?|cellphones?|screens?|monitors?|laptops?|tablets?|displays?|tvs?)\b/i, frase: 'every screen glows with soft abstract light and colour' },
  { re: /\b(?:scrolls?|parchments?|manuscripts?|books?|page|pages|letter|diary|diaries|journals?|newspapers?|maps?|documents?|notebooks?|mapas?|cartas?|diários?|cadernos?|páginas?|(?:old|antique|vintage|aged|historical|victorian|yellowed) letters)\b/i, frase: 'every page shows only aged texture and faint decorative lines' },
  // KINEO-NEON-RUA-1811 [revisor 18/11, filme 37264253, H3 Max Turbo de reserva do grátis, nota 7] — "A close-up of a neon-lit city street at night" não
  // cita "sign": nenhuma frase positiva entrou e a foto-chave nasceu com letreiros de neon de letra inventada (0 a 3 s). Rua/cidade de neon TEM letreiro:
  // ganha a MESMA frase da placa. Só anexa; "neon" como cor ("neon green jacket", "neon pink lights") não é lugar e fica byte a byte.
  { re: /\b(?:signs?|signboards?|billboards?|placards?|posters?|banners?|plaques?|nameplates?|menus?|label|storefronts?|pharmacy|drugstore|shopfronts?|neon[-\s](?:lit|drenched|soaked|bathed|washed|lined|filled)|neon\s+(?:streets?|city|cityscapes?|alleys?|alleyways?|districts?|downtown|boulevards?|avenues?|nightlife|skylines?)|(?:lit|illuminated|lined|drenched|bathed|soaked|awash)\s+(?:up\s+)?(?:by|with|in)\s+(?:[a-z-]+\s+){0,3}neon)\b/i, frase: 'every sign is a plain block of colour' },
  // KINEO-EMBALAGEM-SEM-LETRA-0411 — manobiayousaf 04/11 (55221671, Seedance 1.5): farmácia com placa "FNSSFOCA" e frascos com rótulos sem sentido. Nem toda prateleira diz "sign": frasco, lata e caixa também recebem o que mostram.
  { re: /\b(?:bottles?|jars?|cans|tins|canned|packages?|packaging|packets?|cartons?|sachets?|supplements?|medicines?|medications?|pills?|cosmetics?|shelves)\b/i, frase: 'every bottle, box and package is one plain solid colour' },
  // KINEO-BALAO-SEM-LETRA-1111 [CEO 11/11, vigia do filme 4eb0c0c9, Kling 4 grátis em desenho] — "surrounded by comic bubbles depicting laughter"
  // virou balões com "HA HA!" e "SOOM!" no plano final: balão de quadrinho não era superfície. Agora é, e mostra só desenho.
  { re: /\b(?:speech|comic|thought|word|cartoon|chat)\s+(?:bubbles?|balloons?)\b|\bonomatopoeias?\b/i, frase: 'every comic bubble holds only simple drawn stars, hearts and swirls' },
]

/** KINEO-EMBALAGEM-SEM-LETRA-0411 — o texto pede letra de propósito (aspas, "says", "written", marca, logo): nada é acrescentado, a pessoa escolheu. */
const PEDE_LETRA_RE = /["“”]|\b(?:says?|saying|reads?|written|writes?|logo|logos|brand|branded|branding|packshot|product\s+shot|our\s+product)\b/i
export function comSuperficieDoPedido(prompt: string, pedido: string): string {
  return PEDE_LETRA_RE.test(String(pedido ?? '')) ? prompt : comSuperficieSemTexto(prompt)
}

/** As frases positivas das superfícies que a cena cita (na ordem fixa); [] = nenhuma superfície de texto. */
export function frasesDeSuperficie(prompt: string): string[] {
  // A proteção negativa que já vem no prompt ("no phone or computer screens… If a phone appears…") não é uma superfície da cena.
  const p = String(prompt ?? '').replace(/No readable text[^.]*\.(?:\s*If a phone appears[^.]*\.)?/gi, ' ').replace(/no readable text, letters, numbers, labels or signage[^,.]*/gi, ' ').replace(/(?:phone )?screen (?:is )?off or blurred/gi, ' ')
    // KINEO-SUPERFICIE-NEGADA-1111 [CEO 11/11 noite, filme da Mona Lisa 1911, H3 Max, 6,5] — a trava de época escreve "absolutely no present-day smartphones…
    // no LED screens", e a superfície NEGADA contava como presente: toda cena de época ganhava "Every screen glows with soft abstract light and colour."
    // e o motor desenhou a tela brilhando (em cima do baú, na moldura do avental). O que vem depois de "no / without / never" até a vírgula não está na cena.
    .replace(/\b(?:absolutely\s+)?(?:no|without|never)\b[^,;.]*/giu, ' ')
  return SUPERFICIE_DO_OBJETO_0412 ? frasesDoObjeto0412(p) : SUPERFICIES.filter((s) => s.re.test(p)).map((s) => s.frase)
}

// ═══ KINEO-SUPERFICIE-DO-OBJETO-0412 (N4-c) [CEO 04/12; varredura V3 do Gemini, docs/revisao-videos/varredura-0412/CASOS-N4-0412.md] ═══
// A frase positiva da superfície contradizia o objeto da cena (reproduzido na main 369b735a8 com as linhas reais do planos.jsonl):
// (1) "displays?" casava o VERBO ("a glass case displays tribal artifacts", 327b45f4 c4) e o "display of" ("a brilliant display of flowing Northern
//     Lights", 90ef8301 c3): o museu e a aurora ganhavam "Every screen glows…". Agora tela é palavra de tela; "display" só conta quando é aparelho
//     ("digital display", "LED display", "display screen").
// (2) documento, caderno e livro de hoje caíam no balde do pergaminho ("aged texture and faint decorative lines"): o escritório 3D do 50a39117 e o
//     diorama do 21fe3936 viraram papel velho. Rolo, pergaminho e manuscrito seguem envelhecidos; a página só envelhece quando a cena diz que o papel
//     é velho ou é de época ("Period setting:"); senão é folha limpa.
// (3) a 2ª metade de uma cena fundida (sem imagem-chave própria) herdava a frase da cena-mãe: o adolescente no espelho do 007f5539 c2 levava
//     "Every screen glows…" sem tela nenhuma (semSuperficieAlheia0412, chamada em lib/kling4QuatroPlanos planosPorSecao).
// Chave desligada = main byte a byte.
export const SUPERFICIE_DO_OBJETO_0412: boolean = true
export const PAGINA_LIMPA_0412 = 'clean paper, blurry print lines'
/** KINEO-SUPERFICIE-FACHADA-FOLHA-0612 [Missão 10x · 0612-0559-a70e1fd3 Jules Rimet, nota 4,5] — fecha os 2 buracos de superfície de texto:
 *  (1) fachadas de sede/edifício ("CBF headquarters facade") saíam com letreiro garatujado ("CONFERDSARÍON / ANONEFIPICÍAA");
 *  (2) folhas/papéis/relatórios ("crumpled brown paper sheet") saíam com texto garatujado invertido ocupando o desfecho.
 *  Chave desligada = origin/main 0982cde96 byte a byte. */
export const SUPERFICIE_FACHADA_FOLHA_0612: boolean = true
export const FACHADA_LISA_0612 = 'every building facade and entrance is plain unmarked stone or glass with no lettering'
const FACHADA_SEDE_0612 = /\b(?:headquarters|confederation|federation|building\s+facades?|facades?|building\s+entrances?|office\s+buildings?|municipal\s+buildings?|courthouses?|ministries|ministry|embassies|embassy|stadium\s+entrances?)\b/i
const FALSO_PAPEL_0612 = /\b(?:wallpaper|sandpaper|toilet\s+paper|tissue\s+paper|wrapping\s+paper|bed\s*sheets?|ice\s+sheets?|baking\s+sheets?|cookie\s+sheets?|metal\s+sheets?|steel\s+sheets?|copper\s+sheets?|gold\s+sheets?|musical\s+notes?|banknotes?|dollar\s+notes?|high\s+notes?|low\s+notes?|sweet\s+notes?|paper\s+planes?|paper\s+boats?|paper\s+lanterns?)\b/gi
const FOLHA_PAPEL_0612 = /\b(?:papers?|sheets?|contracts?|contratos?|documentos?|relatórios?|papéis|folhas?|notes?|reports?|dossiers?|case\s+files?|flyers?|leaflets?|folders?|envelopes?|clippings?)\b/i
const temFolhaPapel0612 = (p: string): boolean => FOLHA_PAPEL_0612.test(p.replace(FALSO_PAPEL_0612, ' '))
/** KINEO-SUPERFICIE-PLACA-ALERTA-0612 [Missão 10x · 06/12: 0512-1833 Kapa nota 6,0]:
 *  Quando a cena cita placa de alerta/perigo ("warning sign", "danger sign", "caution sign", "forbidden sign"), trocar o
 *  retângulo liso vazio ("plain block of colour") por pictograma geométrico sem palavras (triângulo de perigo / exclamação),
 *  evitando o absurdo de alguém apontar para uma placa amarela vazia. Placas comuns/neon seguem byte a byte. OFF = antes. */
export const SUPERFICIE_PLACA_ALERTA_0612: boolean = true
export const PLACA_ALERTA_ICONE_0612 = 'every warning sign displays only a bold simple geometric hazard triangle or exclamation icon with no words'
const PLACA_ALERTA_0612 = /\b(?:warning|danger|caution|hazard|safety|cliff|cliff[-\s]edge|stop|prohibited|forbidden|no[-\s]entry)\s+(?:signs?|signboards?|placards?)\b|\b(?:signs?|signboards?|placards?)\s+(?:warning|cautioning|marking\s+danger)\b/i
const TELA_0412 = /\b(?:smartphones?|phones?|cellphones?|screens?|monitors?|laptops?|tablets?|tvs?|(?:digital|led|lcd|oled|electronic|computer|video|touch|touchscreen|holographic|dashboard)\s+displays?|displays?\s+(?:screens?|panels?|monitors?))\b/i
const PAGINA_ANTIGA_0412 = /\b(?:scrolls?|parchments?|manuscripts?|pergaminhos?|manuscritos?)\b/i
const PAGINA_0412 = /\b(?:books?|page|pages|letter|diary|diaries|journals?|newspapers?|maps?|documents?|notebooks?|mapas?|cartas?|diários?|cadernos?|páginas?|(?:old|antique|vintage|aged|historical|victorian|yellowed) letters)\b/i
// A idade da pessoa, do prédio ou uma década recente não envelhecem o documento.
const PAPEL_VELHO_0412 = /\b(?:(?:old|ancient|antique|vintage|historical|aged|weathered|yellowed|period|victorian)(?:\s+\w+){0,2}\s+(?:maps?|letters?|diar(?:y|ies)|journals?)|(?:mapas?|cartas?|diários?)\s+(?:antig[oa]s?|de época)|weathered(?:\s+\w+){0,2}\s+(?:reports?|case files?)|medieval|victorian era|(?:Period setting:\s*\d{1,3}|1[0-8]\d\d|19[0-4]\d)s?(?![- ](?:year|page|word|dollar))|(?:[1-9]|1\d)(?:st|nd|rd|th)[- ]century)\b/i
const escapa0412 = (f: string) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function frasesDoObjeto0412(p: string): string[] {
  const base = SUPERFICIES.flatMap((s) => {
    if (s === SUPERFICIES[1]) return TELA_0412.test(p) ? [s.frase] : []
    if (s === SUPERFICIES[2]) return PAGINA_ANTIGA_0412.test(p) || (PAGINA_0412.test(p) && PAPEL_VELHO_0412.test(p)) ? [s.frase] : PAGINA_0412.test(p) ? [PAGINA_LIMPA_0412] : []
    if (s === SUPERFICIES[4] && s.re.test(p) && (recipienteComMaterial2612(p) || p.toLowerCase().includes(EMBALAGEM_DO_MATERIAL_2612) /* a regra do filme já está no plano */)) return [EMBALAGEM_DO_MATERIAL_2612] // KINEO-EMBALAGEM-DO-MATERIAL-2612 — a garrafa de vidro continua de vidro
    return s.re.test(p) ? [s.frase] : []
  })
  if (SUPERFICIE_FACHADA_FOLHA_0612) {
    if (!base.includes(SUPERFICIES[2].frase) && !base.includes(PAGINA_LIMPA_0412) && temFolhaPapel0612(p)) {
      base.push(PAPEL_VELHO_0412.test(p) ? SUPERFICIES[2].frase : PAGINA_LIMPA_0412)
    }
    if (FACHADA_SEDE_0612.test(p) && !base.includes(FACHADA_LISA_0612)) base.push(FACHADA_LISA_0612)
  }
  if (SUPERFICIE_PLACA_ALERTA_0612 && PLACA_ALERTA_0612.test(p)) {
    const idx = base.indexOf(SUPERFICIES[3].frase)
    if (idx >= 0) base[idx] = PLACA_ALERTA_ICONE_0612
    else if (!base.includes(PLACA_ALERTA_ICONE_0612)) base.push(PLACA_ALERTA_ICONE_0612)
  }
  return base
}

/** KINEO-SUPERFICIE-DO-OBJETO-0412 (3) — o plano sem as frases de superfície da cauda que o próprio corpo (antes de "no readable text") não cita.
 *  Só para o plano sem imagem-chave própria: o que ele não cita não está na imagem nem no texto. Chave desligada ou nada a tirar: o mesmo texto. */
export function semSuperficieAlheia0412(plano: string): string {
  const p = String(plano ?? '')
  const i = p.search(/,?\s*no readable text/u)
  if (!SUPERFICIE_DO_OBJETO_0412 || i < 0) return p
  const corpo = p.slice(0, i)
  const doCorpo = new Set(frasesDeSuperficie(corpo))
  let cauda = p.slice(i)
  for (const f of [
    ...SUPERFICIES.map((s) => s.frase),
    PAGINA_LIMPA_0412,
    EMBALAGEM_DO_MATERIAL_2612, // KINEO-EMBALAGEM-DO-MATERIAL-2612
    ...(SUPERFICIE_FACHADA_FOLHA_0612 ? [FACHADA_LISA_0612] : []),
    ...(SUPERFICIE_PLACA_ALERTA_0612 ? [PLACA_ALERTA_ICONE_0612] : []),
  ]) {
    if (doCorpo.has(f)) continue
    cauda = cauda.replace(new RegExp(`\\s*${escapa0412(f.charAt(0).toUpperCase() + f.slice(1))}\\.`, 'u'), '')
  }
  return corpo + cauda
}

/** O prompt com as superfícies descritas em positivo, no fim (a 1ª frase continua sendo a ação da cena). */
export function comSuperficieSemTexto(prompt: string): string {
  const extra = fraseUnicaDeSuperficie(prompt)
  if (!extra) return prompt
  const semPedido = semTextoPedidoNaSuperficie(prompt) // KINEO-SUPERFICIE-PLURAL-1111
  if (semPedido.includes(extra)) return semPedido
  return `${semPedido.replace(/[\s,.]+$/, '')}. ${extra}`
}

// KINEO-SUPERFICIE-PLURAL-1111 — o planejador pedia o texto em positivo ("ancient scrolls unfurling, revealing intricate text and symbols") e o
// "no readable text" do fim não vence um pedido positivo: o motor desenhou letra. Na cena com superfície de texto, o pedido de texto vira
// marcas ilegíveis no mesmo lugar. Quem pede letra de propósito (aspas, "says", logo, marca) passa por comSuperficieDoPedido, que nem chama isto.
const PEDIDO_DE_TEXTO_RE = /\b(revealing|showing|covered (?:in|with)|filled with|bearing|displaying|with)\s+((?:intricate|ancient|old|handwritten|faded|tiny|elegant|glowing|mysterious|cryptic|sacred|golden|ornate)\s+){0,3}(?:text|texts|writing|writings|words|script|scripture|scriptures|verses?|inscriptions?|calligraphy|handwriting)(?:\s+and\s+(?:symbols|drawings|illustrations|diagrams))?/giu
// KINEO-BALAO-SEM-LETRA-1111 — o balão que "mostra" riso, fala ou som pede letra ("HA HA!"): o que ele mostra vira desenho, no mesmo lugar.
const BALAO_DE_TEXTO_RE = /\b((?:speech|comic|thought|word|cartoon|chat)\s+(?:bubbles?|balloons?))\s+(?:depicting|showing|saying|reading|with|of|full of|filled with)\s+(?:the\s+|his\s+|her\s+|their\s+)?(?:laughter|laughs?|laughing|giggles?|words?|text|jokes?|sounds?|sound effects?|onomatopoeias?|exclamations?|dialogue|thoughts?)\b/giu
export function semTextoPedidoNaSuperficie(prompt: string): string {
  return String(prompt ?? '').replace(BALAO_DE_TEXTO_RE, (_m, balao: string) => `${balao} filled with drawn stars, hearts and swirls`).replace(PEDIDO_DE_TEXTO_RE, (_m, verbo: string) => `${verbo} faint marks too small to read`) // KINEO-PERGAMINHO-CURTO-1111 [CEO 11/11]: era "faint marks and symbols too small and soft to read" — longa demais, cortava a ação do plano do Kling 4 ("illuminated by a warm")
}

/** KINEO-BALAO-SEM-LETRA-1111 [CEO 11/11] — o plano JÁ COMPACTADO do Kling 4 (que termina em "Mouth closed, no speaking."): a metade da cena
 *  fundida nasce da pista e da fala da seção DEPOIS da proteção de superfície da cena ("…with comic bubbles of laughter" chegava cru). O
 *  pedido de texto vira desenho/marcas ilegíveis no lugar e a frase positiva da superfície entra antes da boca fechada, se couber no teto;
 *  plano sem superfície ou que já tem a frase: o mesmo texto, byte a byte. */
export function comSuperficieNoPlano(plano: string, teto = 512): string {
  const p = String(plano ?? '')
  const fim = ' Mouth closed, no speaking.'
  const original = p.endsWith(fim) ? p.slice(0, -fim.length) : p
  const todas = frasesDeSuperficie(original)
  const corpo = todas.includes(PAGINA_LIMPA_0412) ? original.replace('Every page shows only aged texture and faint decorative lines.', '') : original
  if (!todas.length) return p // sem superfície de texto, nada muda (como comSuperficieSemTexto)
  const faltam = todas.filter((f) => !corpo.toLowerCase().includes(f.toLowerCase()))
  const limpo = semTextoPedidoNaSuperficie(corpo)
  if (!faltam.length && limpo === corpo) return p
  const cauda = p.endsWith(fim) ? fim : ''
  const extra = faltam.map((f) => f.charAt(0).toUpperCase() + f.slice(1)).join('. ')
  const novo = extra ? `${limpo.replace(/[\s,.]+$/u, '')}. ${extra}.${cauda}` : `${limpo}${cauda}`
  if (Array.from(novo).length <= teto) return novo
  return Array.from(`${limpo}${cauda}`).length <= teto ? `${limpo}${cauda}` : p
}

/** Reconhece uma cláusula de superfície pela frase, não pelo objeto da cena. "The board is…" não traz a palavra que a pediu. */
export function ehFraseDeSuperficie(texto: string): boolean {
  const t = texto.trim().toLowerCase()
  return [...SUPERFICIES.map((s) => s.frase), PAGINA_LIMPA_0412, FACHADA_LISA_0612, PLACA_ALERTA_ICONE_0612, EMBALAGEM_DO_MATERIAL_2612]
    .some((f) => t.startsWith(f.toLowerCase()))
}

/** As frases das superfícies numa frase só ("The board is… Every screen…."); '' = nenhuma. */
export function fraseUnicaDeSuperficie(prompt: string): string {
  const frases = frasesDeSuperficie(prompt)
  return frases.length ? frases.map((f) => f.charAt(0).toUpperCase() + f.slice(1)).join('. ') + '.' : ''
}
