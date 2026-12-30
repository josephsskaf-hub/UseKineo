// KINEO-FALA-X-IMAGEM-2026-09-16 — a cena mostra o que a fala diz.
//
// Fundador (16/09, noite): "os vídeos não estão coerentes, essa é a minha maior preocupação."
// O quadro /admin/coerencia mostrou ONDE: a narração é fiel ao pedido (texto 90-100), mas a
// imagem de cada cena não mostra o que a fala daquela cena diz (visual 50-60 em 5 dos 22 Seedance
// de 48 h). Casos reais de 16/09:
//   · aadarshvy29 — fala: "In 2024, more than 10 million educated young Indians entered the job
//     market… Mumbai…"; cenas: "19th-century Indian ink pot", "mahogany conference table with a
//     gold-embossed name badge", "IBM typewriter on a polished mahogany desk". Nada disso é a fala.
//   · lennartdenstad — fala: "a pink supercar crashes through the glass doors of a bank"; cena 1:
//     "close-up of shattered glass and neon reflections, the aftermath". A ação virou resíduo.
// A causa é a instrução do roteirista visual ("EXTREMELY cinematic… camera, lighting, palette,
// atmosphere"): para ser "cinematográfico" o modelo inventa objetos, épocas e cenários que a fala
// não tem. O filtro determinístico (scrubInventedSetting) só pega ano/nome próprio; o contrato de
// cena (sceneTruth) só conhece 5 entidades. Nenhum dos dois vê "ink pot" numa fala sobre emprego.
//
// Este módulo é o supervisor de continuidade: UMA chamada por filme, antes de qualquer gasto no
// fornecedor, recebe cada cena (fala + plano) e devolve KEEP ou REWRITE. Regra única: quem vê o
// plano sem som precisa entender a fala — mesmo sujeito, mesmo lugar/época, mesma ação/objeto.
// Cinematográfico é câmera e luz SOBRE a coisa dita, nunca outra coisa. Corrige em vez de bloquear
// (lição do #349), falha aberta (qualquer erro = planos originais), custo ~US$ 0,002, ~3-6 s.

export const LEITOR_HUMANO_2912: 'public' | 'internal' | 'off' = 'internal'
export function leitorHumano2912(casa: boolean, modo: typeof LEITOR_HUMANO_2912 = LEITOR_HUMANO_2912): boolean {
  return modo === 'public' || (modo === 'internal' && casa)
}

/** Uma pergunta sobre a imagem, independente da identificação do elenco. */
export const perguntaHumana2912 = 'For each shot set human_visible to a boolean. Judge only what the camera shows, ignoring narration, cast descriptions and technical exclusions like "No people". True for any actual human, even unnamed, a crowd, a partial body, face, hand, silhouette or human shadow. False if people are only depicted in statues, paintings, photos or dolls, mentioned in object names, or implied as absent owners of objects. An animal referred to by a human pronoun is still an animal.'

export type AlignScene = { authorImage?: string; voiceover: string; shot: string }
// KINEO-LIVRO-DE-ESTADO-2026-09-19 — o estado de cada personagem/objeto recorrente, cena a cena, como o supervisor
// o leu ("big sock: blue; small sock: red"). Vai para o evento scene_speech_alignment (states) e alimenta o juiz.
export type AlignRewrite = { index: number; before: string; shot: string; why: string; state?: string }
export type AlignState = { index: number; state: string }
export type AlignReport = { /** KINEO-AJUSTE-SEM-ESCRITA-2612 — reescritas recusadas por acrescentar placa, mapa, logotipo… */ text_refused?: number; scenes: number; rewritten: number; kept: number; examples: Array<{ scene: number; why: string; before: string; after: string }>; ms: number; model: string }
export type AlignResult = { humanos?: (boolean | undefined)[]; rewritten: AlignRewrite[]; relato: AlignReport; states: AlignState[] }

// KINEO-SEM-LETRAS-2026-09-21 — cópia LITERAL de sceneStyle.NO_TEXT_OBJECT_DIRECTION (este módulo é puro, sem imports:
// o guardião o executa em sandbox). test-sem-letras confere que as duas cópias são idênticas.
const NO_TEXT_OBJECT_DIRECTION =
  'Never make a text-bearing object the subject of a shot (newspaper, headline, article, document, map with labels, sign, ' +
  'plaque, historical marker, inscription, engraved stone, placard, nameplate, tombstone, ' +
  'sonar or radar readout, chart, screen, phone display, coordinates): video models cannot write and produce garbled ' +
  'foreign letters. Show such things as texture or light instead — aged paper out of focus, glowing seabed terrain without ' +
  'labels, the glow of a screen on a face, a hand over a blurred page — and never describe words, numbers or captions inside the frame. ' +
  'When the narration states a name, a date or a fact, show the place, the person or the era it belongs to — never an object that ' +
  'mentions, reads, displays or commemorates it. ' +
  // KINEO-ESCRITOR-SEM-LEITURA-1111 [CEO 11/11, item 4] — o filme do El Niño pediu "weather station showing a high temperature reading",
  // "thermometer reading significantly above average" e "overlay graphics": a regra não falava de aparelho com valor nem de gráfico por cima.
  'Never ask a device to show a value: no reading, measurement, number, percentage, temperature, speed, score, time or calendar day ' +
  'on a thermometer, gauge, dial, meter, scale, clock, speedometer, calendar or weather station — show the device as a physical object ' +
  'with its face out of focus, or show the real thing it measures. Never add overlay graphics, infographics, data overlays, lists or on-screen labels.'

// KINEO-PISTA-NAO-MANDA-0411 — cópia LITERAL de pistaNaoManda.REGRA_DA_PISTA (este módulo é puro, sem imports). Só entra quando o tópico tem marca [Pexels: …].
const REGRA_DA_PISTA =
  'KINEO-PISTA-NAO-MANDA-0411: a [Pexels: ...] tag or "visual hint" is a stock-footage search term, not the request. It may add to a shot but never replaces the narration. ' +
  'When the line names a concrete subject, the shot shows that subject doing that action, with the term at most as its surroundings ("A plane vanished" + "foggy forest" = the plane disappearing above the forest, never the forest alone). ' +
  'When the line is vague or only a pronoun or a name, the term says what it refers to, so use it ("She sank fast" + "old ship sinking" = the ship; "I am Tod!" + "fox cub waving" = Tod is a fox cub; "Something terrible happened!" + "broken toy" = the broken toy). ' +
  'Leave the term out only where it contradicts the line.'

export const SPEECH_IMAGE_ALIGN_EVENT = 'scene_speech_alignment'
// v2 (19/09, fundador: "vai, sobe o livro de estado"): caso das meias (Axel, Veo, 00:39 BRT) — a cena 4 dizia "large
// WHITE sock" quando a história já a tinha pintado de azul; a cena 6 dizia "transforming from blue back to white" e o
// still que semeia o Veo saiu AZUL, o vídeo não completou a mudança e o filme terminou com as meias azuis; o gerador
// ainda enfeitou a sala com um cachorro. Três regras novas: (1) estado herdado — cada plano mostra o estado que vale
// NAQUELE momento da história; (2) mudança = resultado — plano de transformação é rendido já no estado final, nunca
// "de X para Y" (o still é o primeiro quadro; o gerador raramente termina a mudança); (3) sem enfeite — nada de
// personagem, bicho, gente ou objeto que a história não tem. O supervisor devolve o estado por cena.
export const SPEECH_IMAGE_ALIGN_VERSION = 'fala_x_imagem_v2_estado'

export const SPEECH_IMAGE_ALIGN_ENABLED = !['0', 'false', 'no', 'off'].includes(
  (process.env.KINEO_SPEECH_IMAGE_ALIGN ?? '').trim().toLowerCase(),
)

/** Mensagens do supervisor. Exportado para o guardião provar o que o modelo lê. */
// KINEO-PLANO-SEM-LUGAR-2511 (A) — cópia LITERAL de pistaNaoManda.REGRA_DA_PISTA_CLIMA_2511 (este módulo é puro, sem imports). Só com pistaDeClima (a chave, só a casa).
const REGRA_DA_PISTA_CLIMA_2511 =
  'KINEO-PISTA-DE-CLIMA-2511: when the term only describes surroundings (weather, light, mood or a place) and names no person, creature or object that the Topic is about, it is never the whole shot; ' +
  'when the line is vague, the shot shows the central subject of the Topic inside those surroundings.'
type AlignInput = { topic: string; scenes: AlignScene[]; pistaDeClima?: boolean; openingSubject?: string; lerPresenca?: boolean }
const formatoComPresenca = { type: 'json_schema', json_schema: { name: 'align_shots', strict: true, schema: {
  type: 'object', additionalProperties: false, required: ['scenes'], properties: { scenes: { type: 'array', items: {
    type: 'object', additionalProperties: false, required: ['i', 'action', 'shot', 'why', 'state', 'human_visible'],
    properties: { i: { type: 'integer' }, action: { type: 'string', enum: ['keep', 'rewrite'] },
      shot: { type: 'string' }, why: { type: 'string' }, state: { type: 'string' }, human_visible: { type: 'boolean' } },
  } } },
} } }

export function buildAlignMessages(input: AlignInput) {
  const openingSubject = typeof input.openingSubject === 'string' ? input.openingSubject.replace(/\s+/g, ' ').trim().slice(0, 140) : ''
  const system =
    'You are the continuity supervisor of a short narrated film made shot by shot by an AI video generator. ' +
    'For each scene you get the SPOKEN LINE (the narration the viewer hears during that shot) and the current SHOT description (the prompt the generator will render). ' +
    'THE RULE: a viewer with the sound off must still understand the spoken line from the shot alone — same subject (who/what), same place and era, the same action or object the line talks about. ' +
    'Cinematic means camera and light ON the thing being said, never a different thing. ' +
    'REWRITE the shot when it depicts something the line does not talk about (invented props, another era, generic luxury/vintage/office objects, an unrelated place, an "aftermath" instead of the action), or when it misses the line\'s key action or object. ' +
    'KEEP the shot when it already shows the line; do not rewrite for taste. ' +
    // KINEO-LIVRO-DE-ESTADO-2026-09-19 — ver o cabeçalho da versão v2.
    'STATE LEDGER: first list every recurring character or object of the story and its visible state (color, size, condition, position) as the lines declare it; carry each state FORWARD until a later line changes it. ' +
    'Every shot must show the state in force AT THAT LINE (a sock that turned blue two lines ago is still blue now). ' +
    'When a line CHANGES a state (turns blue, becomes white again, breaks, grows), describe the shot in the RESULT state with the change already complete — never "transforming from X to Y": the generator seeds the shot from a still of the first frame and rarely finishes a change. ' +
    'The LAST scene must show the FINAL state of every recurring character exactly as the story ends. ' +
    'NO EXTRAS: when the subjects are objects or characters, the shot must not add other characters, animals, people or props the story does not mention; append "no other characters, no animals, no people, no added props" to such shots. ' +
    'A shot in the wrong state or with extras counts as a REWRITE. ' +
    // KINEO-SEM-LETRAS-2026-09-21 — o supervisor reescrevia cenas pedindo mapa/artigo/jornal (Atlantis) → letras inventadas.
    NO_TEXT_OBJECT_DIRECTION + ' A shot whose subject is a text-bearing object counts as a REWRITE. ' +
    (/\[\s*pexels/i.test(input.topic) ? REGRA_DA_PISTA + ' ' : '') + // KINEO-PISTA-NAO-MANDA-0411 (bcd18c51: reprovou a floresta e a reescreveu floresta)
    (input.pistaDeClima === true && /\[\s*pexels/i.test(input.topic) ? REGRA_DA_PISTA_CLIMA_2511 + ' ' : '') + // KINEO-PLANO-SEM-LUGAR-2511 (A)
    (openingSubject ? `KINEO-ABERTURA-SUJEITO-0412: Scene 1 has a vague hook; its opening shot MUST show "${openingSubject}" inside Scene 1's atmosphere — KEEP if present, REWRITE to show it if Scene 1 is only an empty path, street, corridor, sky or landscape. ` : '') + // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
    'When rewriting: one clear subject doing the action of the line, concrete and literal, in the era and place the line implies, max 55 words, English, no on-screen text, keep any existing "faceless / no real face / silhouette / from behind" constraint and keep it for named real people. Keep the film\'s established look if the current shot states one (e.g. "photorealistic", "3D animated"). ' +
    'Reply ONLY with JSON: {"scenes":[{"i":<scene number>,"action":"keep"|"rewrite","shot":"<new shot when rewrite, else empty>","why":"<max 12 words>","state":"<visible state of each recurring character/object at this line, e.g. big sock: blue; small sock: red — empty when the story has none>"}]} with exactly one entry per scene.' +
    (input.lerPresenca ? '\nAdd human_visible to each entry. Classify author_image when supplied, otherwise the resulting shot after any rewrite. ' + perguntaHumana2912 : '')
  const lines = input.scenes
    .map((s, i) => `Scene ${i + 1}\n  spoken: "${s.voiceover.replace(/\s+/g, ' ').trim().slice(0, 400)}"\n  shot: "${s.shot.replace(/\s+/g, ' ').trim().slice(0, 500)}"${input.lerPresenca && s.authorImage ? '\n  author_image: ' + JSON.stringify(s.authorImage) : ''}${i === 0 && openingSubject ? `\n  opening_subject_from_scene_2: "${openingSubject}"` : ''}`)
    .join('\n')
  const user = `FILM TOPIC (what the customer asked for): """${input.topic.replace(/\s+/g, ' ').trim().slice(0, 1200)}"""\n\nSCENES:\n${lines}`
  return [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: user },
  ]
}

// KINEO-AJUSTE-SEM-ESCRITA-2612 — a regra acima proíbe placa, mapa, logotipo e mensagem na tela, e mesmo assim o supervisor punha um deles em 10 de 400 reescritas: a floresta da ilha virou
// "a sign indicating no entry", e o filme abriu com uma placa de letras tortas. Reescrita que acrescenta coisa escrita que nem a cena nem a fala tinham não vale: fica a cena de antes.
// cada coisa escrita pertence a um grupo; o grupo vale quando a cena de antes ou a fala já o traziam. A cena vem sempre em inglês, e a fala vem na língua do
// filme, por isso cada grupo tem as palavras das línguas do catálogo. O que está negado ("no sign of life", "no on-screen text") e o que alguém diz ('saying "wait"') não contam.
export type GrupoEscrito2612 = 'placa' | 'jornal' | 'mapa' | 'grafico' | 'logo' | 'legenda' | 'calendario' | 'mensagem'

const DE_PALAVRA = '(?<![\\p{L}\\p{N}])', ATE_PALAVRA = '(?![\\p{L}\\p{N}])', palavra2612 = (corpo: string) => new RegExp(`${DE_PALAVRA}(?:${corpo})${ATE_PALAVRA}`, 'iu')
/** "signs the treaty", "maps the stars": ali a palavra é verbo */
const VERBO = '(?!\\s+(?:the|an?|his|her|their|its|it|this|that|these|those|both|each|every|all|another|one|two|three|papers?|documents?|contracts?|treat(?:y|ies)|autographs?|off|up|out)(?![\\p{L}]))'
const COR = '(?:bold|glowing|neon|painted|carved|engraved|printed|floating|scrawled|written|handwritten|illuminated|giant|large|huge|red|white|black|gold(?:en)?|cryptic|strange)'

const NA_CENA: Record<GrupoEscrito2612, RegExp> = {
  placa: palavra2612(`(?<!(?:peace|hand|victory|vital)\\s)signs?${ATE_PALAVRA}(?!\\s+(?:of|language)(?![\\p{L}]))${VERBO}|signage|sign\\s?posts?|sign\\s?boards?|placards?|(?<!four-)posters?|billboards?|banners?|labels?|plaques?|nameplates?|name\\s*tags?|price\\s+tags?|licen[cs]e\\s+plates?|(?:notice|bulletin)\\s*boards?|chalkboards?|whiteboards?|scoreboards?|(?:warning|printed|posted|official|public|eviction|wanted|paper)\\s+notices?|graffiti|inscriptions?|lettering|${COR}\\s+(?:${COR}\\s+)?(?:text|words|writing)|(?:board|plate|wall|door|screen|paper|page|stone)\\s+(?:reading|that\\s+(?:reads|says))`),
  jornal: palavra2612('newspapers?|headlines?|front\\s+pages?'),
  mapa: palavra2612(`maps?${ATE_PALAVRA}${VERBO}|atlas(?:es)?`),
  grafico: palavra2612(`charts?${ATE_PALAVRA}${VERBO}|flow\\s?charts?|graphs?|diagrams?|infographics?`),
  logo: palavra2612('logos?|logotypes?|brand\\s+names?'),
  legenda: palavra2612('captions?|subtitles?|on-?screen\\s+text|text\\s+overlays?|title\\s+cards?'),
  calendario: palavra2612('calendars?'),
  mensagem: palavra2612('text\\s+(?:messages?|notifications?)|notifications?|(?:handwritten|sticky|scribbled|typed)\\s+notes?'),
}
const NA_FALA: Record<GrupoEscrito2612, RegExp> = {
  placa: palavra2612(
    'placas?|cartaz(?:es)?|faixas?|r[óo]tulos?|etiquetas?|avisos?|letreiros?|picha\\p{L}*|grafites?|escrit[oa]s?|outdoors?|lousa|carteles?|cartel|letreros?|señal(?:es)?|pancartas?|grafitis?|pizarras?' +
    '|panneaux?|enseignes?|affiches?|pancartes?|étiquettes?|écriteaux?|écrite?s?|bannières?|\\p{L}*schild(?:er|es)?|plakate?|aufkleber|etikett\\p{L}*|tafeln?|schriftzug|aufschrift|geschrieben' +
    '|cartell[oi]|insegn[ae]|manifest[oi]|targ(?:a|he)|etichett[ae]|avvis[oi]|scritt[aeo]|striscion[ei]|lavagn[ae]|bord(?:en|je)?|etiket\\p{L}*|geschreven|opschrift|spandoek' +
    '|tablic\\p{L}*|znaki?|plakat\\p{L}*|napis\\p{L}*|szyld\\p{L}*|etykiet\\p{L}*|tabela\\p{L}*|levha\\p{L}*|afiş\\p{L}*|pankart\\p{L}*|yazı\\p{L}*|papan|tanda|spanduk|tulisan|tertulis' +
    '|skylt\\p{L}*|skilt\\p{L}*|affisch\\p{L}*|cedul\\p{L}*|nápis\\p{L}*|plakát\\p{L}*|natpis\\p{L}*|znak\\p{L}*|afiș\\p{L}*|semn(?:ul|e|ele)?|etichet\\p{L}*|tábl\\p{L}*|felirat\\p{L}*|kyltti\\p{L}*|juliste\\p{L}*' +
    '|вывеск\\p{L}*|таблич\\p{L}*|знак\\p{L}*|плакат\\p{L}*|надпис\\p{L}*|этикет\\p{L}*|написан\\p{L}*|табел\\p{L}*|напис\\p{L}*|вивіск\\p{L}*'),
  jornal: palavra2612('jorna(?:l|is)|manchetes?|periódicos?|diarios?|titulares?|journ(?:al|aux)|zeitung\\p{L}*|schlagzeile\\p{L}*|giornal[ei]|krant\\p{L}*|gazet\\p{L}*|koran|tidning\\p{L}*|avis(?:en|er)?|novin\\p{L}*|ziar\\p{L}*|újság\\p{L}*|sanomaleh\\p{L}*|газет\\p{L}*|вестник\\p{L}*'),
  mapa: palavra2612('map[aeouyęąi]\\p{L}*|cartes?|(?:land|schatz)?karten?|kaart(?:en)?|mapp[ae]|harita\\p{L}*|peta|kart(?:et|or|a|an)?|hart[aăi]\\p{L}*|térkép\\p{L}*|kartta\\p{L}*|карт\\p{L}*|мап\\p{L}*'),
  grafico: palavra2612('gr[áa]fic[oi]s?|graphiques?|grafik\\p{L}*|diagramm?\\p{L}*|grafiek\\p{L}*|wykres\\p{L}*|график\\p{L}*'),
  logo: palavra2612('logo\\p{L}*|marcas?|marques?|marken?|march(?:io|i)|merk(?:en)?|логотип\\p{L}*|бренд\\p{L}*'),
  legenda: palavra2612('legendas?|subtítulos?|sous-titres?|untertitel\\p{L}*|sottotitol[oi]|ondertitel\\p{L}*|napisy|altyazı\\p{L}*|субтитр\\p{L}*'),
  calendario: palavra2612('calend[áa]rios?|calendriers?|calendari|kalend\\p{L}*|takvim\\p{L}*|календар\\p{L}*'),
  mensagem: palavra2612('messages?|texts?|texted|notes?|mensage(?:m|ns)|mensajes?|bilhetes?|recados?|notas?|nachricht(?:en)?|zettel|messagg[io]|bigliett[oi]|bericht(?:en|je)?|briefje\\p{L}*|mesaj\\p{L}*|wiadomoś\\p{L}*|karteczk\\p{L}*|pesan|meddelande\\p{L}*|melding\\p{L}*|besked\\p{L}*|zpráv\\p{L}*|poruk\\p{L}*|üzenet\\p{L}*|viesti\\p{L}*|сообщени\\p{L}*|записк\\p{L}*|повідомлен\\p{L}*'),
}
/** Escritas sem espaço entre palavras, ou com prefixo colado: basta conter. */
const SEM_ESPACO: Record<GrupoEscrito2612, RegExp> = {
  placa: /لافت|لوح|ملصق|مكتوب|علام|बोर्ड|साइन|पोस्टर|लिखा|तख्ती|看板|標識|ポスター|文字|貼り紙|牌|标语|標語|海报|海報|간판|표지판|포스터|글씨|글자|biển báo|áp phích/u,
  jornal: /جريد|صحيف|अखबार|अख़बार|新聞|报纸|報紙|신문/u, mapa: /خريط|خرائط|नक्श|नक़्श|मानचित्र|地図|地图|地圖|지도|bản đồ/u, grafico: /بياني|ग्राफ|グラフ|图表|圖表|그래프|biểu đồ/u,
  logo: /شعار|लोगो|ロゴ|标志|標誌|로고/u, legenda: /ترجم|字幕|자막/u, calendario: /تقويم|कैलेंडर|カレンダー|日历|日曆|달력/u, mensagem: /رسال|संदेश|मैसेज|चिट्ठी|メッセージ|メモ|短信|纸条|메시지|쪽지|tin nhắn/u,
}
const GRUPOS = Object.keys(NA_CENA) as GrupoEscrito2612[]

const DIZ = /(?:say(?:s|ing)?|said|shout(?:s|ing)?|whisper(?:s|ing)?|ask(?:s|ing)?|call(?:s|ing)?|yell(?:s|ing)?|cr(?:y|ies|ying)|scream(?:s|ing)?|mouth(?:s|ing)?|repl(?:y|ies|ying)|answer(?:s|ing)?)\s*[,:]?\s*$/iu
const ESCRITO_ANTES = /(?:read(?:s|ing)?|display(?:s|ing)?|show(?:s|ing)?|flash(?:es|ing)?|words?|titled?|labell?ed|spell(?:s|ing)?|written|painted|carved|engraved|inscribed|marked|text|sign|banner|board)\s*:?\s*(?:as\s+|with\s+)?$/iu
const ESCRITO_DEPOIS = /^\s*(?:painted|written|carved|engraved|printed|sign\b|neon|light|in\s+(?:red|white|bold|neon|gold|black|large)\b)/iu
/** Palavras entre aspas que estão pintadas, escritas ou acesas na cena; a fala de alguém não é isso. */
function temLetreiro(texto: string): boolean {
  for (const m of texto.matchAll(/["“«]([^"”»\n]{2,60})["”»]/gu)) {
    const antes = texto.slice(0, m.index), depois = texto.slice(m.index + m[0].length), letras = m[1].replace(/[^\p{L}]/gu, '')
    if (ESCRITO_ANTES.test(antes) || ESCRITO_DEPOIS.test(depois)) return true
    if (letras.length > 1 && letras === letras.toUpperCase() && letras !== letras.toLowerCase() && !DIZ.test(antes)) return true
  }
  return false
}
/** A cena sem o que ela mesma nega: "no sign of life", "no on-screen text", "without any logo". */
// O "no" vale até o fim da coisa negada: em "No people and a weathered warning sign", a placa está na cena.
const semNegado = (t: string) => t.replace(/(?<![\p{L}])(?:no|without(?:\s+any)?|free\s+of|not\s+an?|never\s+an?)\s+(?:(?!\s(?:and|but|while|as)\s+(?:an?|the|one|two|three|his|her|its|their|some)\s)[^,.;:()])*/giu, ' ')

const naCena = (texto: string): Set<GrupoEscrito2612> => { const t = semNegado(texto), g = new Set(GRUPOS.filter((x) => NA_CENA[x].test(t))); if (temLetreiro(texto)) g.add('placa'); return g }
/** As coisas escritas que a reescrita acrescentou à cena, e que nem a cena de antes nem a fala traziam. */
export function escritaAcrescentada2612(antes: string, depois: string, fala: string): GrupoEscrito2612[] {
  const nova = naCena(depois)
  if (!nova.size) return []
  const tinha = naCena(antes), dita = String(fala ?? '').normalize('NFC')
  return [...nova].filter((g) => !tinha.has(g) && !NA_CENA[g].test(dita) && !NA_FALA[g].test(dita) && !SEM_ESPACO[g].test(dita))
}
/** Do JSON do modelo para a lista de reescritas aceitas. Exportado para o guardião. */
export function parseAlignReply(raw: string, scenes: AlignScene[]): AlignRewrite[] {
  return parseAlignReplyFull(raw, scenes).rewritten
}
/** KINEO-LIVRO-DE-ESTADO-2026-09-19 — reescritas + estado por cena (o estado vale para KEEP e REWRITE). */
export function parseAlignReplyFull(raw: string, scenes: AlignScene[]): { rewritten: AlignRewrite[]; states: AlignState[]; humanos?: (boolean | undefined)[]; semEscrita?: number } {
  let parsed: { scenes?: unknown }
  try {
    parsed = JSON.parse(raw) as { scenes?: unknown }
  } catch {
    return { rewritten: [], states: [] }
  }
  if (!Array.isArray(parsed.scenes)) return { rewritten: [], states: [] }
  const out: AlignRewrite[] = []
  const states: AlignState[] = []
  let semEscrita = 0
  for (const item of parsed.scenes as Array<Record<string, unknown>>) {
    const i = typeof item?.i === 'number' ? Math.round(item.i) - 1 : -1
    if (i < 0 || i >= scenes.length) continue
    const state = typeof item.state === 'string' ? item.state.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
    if (state && !states.some((x) => x.index === i)) states.push({ index: i, state })
    if (item.action !== 'rewrite') continue
    const shot = typeof item.shot === 'string' ? item.shot.replace(/\s+/g, ' ').trim() : ''
    // Reescrita vazia, curta demais ou idêntica não vale; só uma por cena.
    if (shot.length < 15 || shot === scenes[i].shot.trim()) continue
    if (out.some((o) => o.index === i)) continue
    if (escritaAcrescentada2612(scenes[i].shot, shot, scenes[i].voiceover).length > 0) { semEscrita++; continue } // KINEO-AJUSTE-SEM-ESCRITA-2612
    out.push({ index: i, before: scenes[i].shot, shot: shot.slice(0, 600), why: typeof item.why === 'string' ? item.why.slice(0, 120) : '', ...(state ? { state } : {}) })
  }
  // Uma linha ambígua ou uma reescrita descartada não pode decidir pela imagem original.
  const humanos = scenes.map((s, i) => {
    const linhas = parsed.scenes as Array<Record<string, unknown>>
    const daCena = linhas.filter(x => x?.i === i + 1)
    const x = daCena[0]
    if (daCena.length !== 1 || typeof x.human_visible !== 'boolean') return
    if (x.action === 'keep' || (x.action === 'rewrite' && (s.authorImage || out.some(r => r.index === i)))) return x.human_visible
  })
  return { rewritten: out, states, ...(humanos.some(h => h !== undefined) ? { humanos } : {}), ...(semEscrita > 0 ? { semEscrita } : {}) }
}

/**
 * Alinha os planos à fala. Devolve null quando não há o que fazer ou quando algo falha (os planos
 * originais seguem). Nunca lança.
 */
export async function alignShotsToSpeech(
  input: AlignInput, // KINEO-PLANO-SEM-LUGAR-2511 (A) // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
  // KINEO-KLING25-PLANOS-5S-2026-09-28 — `maxTokens`: o Kling 2.5 manda o dobro de cenas (até 12) e cada reescrita custa
  // ~150 tokens; com o teto fixo de 1.400 o JSON sairia cortado e o supervisor inteiro cairia (falha aberta). Ausente = 1.400.
  opts?: { timeoutMs?: number; fetchImpl?: typeof fetch; model?: string; maxTokens?: number },
): Promise<AlignResult | null> {
  if (!SPEECH_IMAGE_ALIGN_ENABLED) return null
  const started = Date.now()
  const scenes = input.scenes.filter((s) => s.voiceover.trim() && s.shot.trim())
  if (scenes.length === 0 || scenes.length !== input.scenes.length) return null
  const key = process.env.OPENAI_API_KEY
  if (!key) return null
  const model = opts?.model ?? 'gpt-4o-mini'
  const doFetch = opts?.fetchImpl ?? fetch
  const ctrl = new AbortController()
  const limite = opts?.timeoutMs ?? 9_000
  const timer = setTimeout(() => ctrl.abort(), limite)
  try {
    const enviar = (lerPresenca: boolean) => doFetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: typeof opts?.maxTokens === 'number' && opts.maxTokens > 0 ? Math.round(opts.maxTokens) : 1400,
        response_format: lerPresenca ? formatoComPresenca : { type: 'json_object' },
        messages: buildAlignMessages({ topic: input.topic, scenes, lerPresenca, ...(input.pistaDeClima === true ? { pistaDeClima: true } : {}), ...(input.openingSubject ? { openingSubject: input.openingSubject } : {}) }), // KINEO-PLANO-SEM-LUGAR-2511 (A) // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
      }),
    })
    let presenca = input.lerPresenca === true
    let res = await enviar(presenca)
    // A recusa do schema não deve custar o alinhamento. Mesmo sinal e prazo.
    if (presenca && res.status === 400 && !ctrl.signal.aborted && Date.now() - started < limite) {
      presenca = false
      res = await enviar(false)
    }
    if (!res.ok || ctrl.signal.aborted) return null
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const { rewritten, states, semEscrita, humanos } = parseAlignReplyFull(data.choices?.[0]?.message?.content ?? '', scenes)
    const ms = Date.now() - started
    if (ctrl.signal.aborted || ms >= limite) return null
    return {
      rewritten,
      states,
      ...(presenca && humanos ? { humanos } : {}),
      relato: {
        ...(semEscrita ? { text_refused: semEscrita } : {}),
        scenes: scenes.length,
        rewritten: rewritten.length,
        kept: scenes.length - rewritten.length,
        examples: rewritten.slice(0, 3).map((r) => ({ scene: r.index + 1, why: r.why, before: r.before.slice(0, 140), after: r.shot.slice(0, 140) })),
        ms,
        model,
      },
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
