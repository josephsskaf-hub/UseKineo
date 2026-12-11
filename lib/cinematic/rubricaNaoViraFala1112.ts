// KINEO-RUBRICA-NAO-VIRA-FALA-1112 [CEO 11/12 15:20 · 15:40, via rápida; assinante c38b31d9, filme 4af81525, nota 6]
// Aos ~33 s a voz disse "an Instagram logo appears, capturing the bittersweet moment" — virou legenda e um logo do Instagram
// na cena. A frase veio do roteiro que a NOSSA IA escreveu (família classic, com pistas [Pexels: …]). Com as pistas, a rota
// trata o texto como verbatim e a guarda de meta-texto (cenasSemMetaTexto, lib/meta95/ideiaNoEscritor.ts) só roda com
// verbatim=false — e nem ela reconhecia "X logo appears".
//
// A regra: frase que DESCREVE A TELA ou A MONTAGEM ("a logo appears", "the title fades in", "cut to", "fade to black",
// "Text on screen:", "[Pexels: …]") nunca vai à voz nem à legenda, em todo caminho (verbatim ou IA), para todas as contas.
// Sai a FRASE INTEIRA (nunca palavra a palavra, molde de lib/modelRefusal.ts); as outras ficam byte a byte.
// O conjunto é ESTREITO de propósito, porque também roda no roteiro colado pelo cliente: "A shadow appears at the window"
// é história e fica; só elementos gráficos de tela (logo, título, legenda, texto, banner, cartão…) e verbos de montagem no
// começo da oração saem. Módulo puro (sem rede, sem banco, sem env).

export type ModoRubrica1112 = 'off' | 'internal' | 'public'

/** 'public' = todas as contas (CEO 15:40: "nasce para todos"). 'off' = origin/main 78db61aeb. */
export const RUBRICA_NAO_VIRA_FALA_1112: ModoRubrica1112 = 'public'
export const RUBRICA_NAO_VIRA_FALA_VERSAO_1112 = 'rubrica_nao_vira_fala_1112_v4' // v2: KINEO-RUBRICA-PT-1112 · v3: KINEO-RUBRICA-PT-VOLTA-1112 · v4: KINEO-RUBRICA-EN-1112
export const RUBRICA_NAO_VIRA_FALA_EVENTO_1112 = 'ai_stage_direction_removed'

export function rubricaLigada1112(modo: ModoRubrica1112 = RUBRICA_NAO_VIRA_FALA_1112, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata)
}

// Elemento gráfico de TELA (nunca gente, bicho ou objeto da história).
// KINEO-RUBRICA-ESTREITA-1112 [CEO 11/12 16:01: "ehRubrica1112 tira frase de HISTÓRIA"] — saíram da lista o que a história usa:
// text (sozinho), banner, handle, username; os possessivos (his/her/their/its/our) no artigo; music/visual/cut/graphic/overlay
// como rótulo; transition/wipe/pan/zoom como verbo de montagem; e a montagem só conta em oração curta, sem vírgula nem verbo.
const ELEMENTO_DE_TELA = String.raw`(?:logo|logotype|title(?:\s+card)?|caption|subtitle|on[- ]?screen\s+text|text\s+overlay|graphic|overlay|lower[- ]third|end\s+card|end\s+screen|watermark|hashtag|progress\s+bar|call[- ]to[- ]action|cta|thumbnail|split[- ]screen|freeze[- ]frame|(?:subscribe|like|follow|share)\s+(?:button|icon)|notification\s+bell)s?` // KINEO-RUBRICA-PT-1112: + botão de rede social
// KINEO-RUBRICA-VOLTA-1112 [VOLTA do kineo 3d, CEO 17:08: "RUBRICA apaga história"] — "The logo appears on the sealed envelope and reveals her
// father was there." e "A watermark appears on the forged bill when held to the lamp." são história. Regra: só é rubrica quando o lugar é a TELA e a
// frase TERMINA ali. Verbo ambíguo (aparecer, surgir, ser mostrado: a história também usa) só com lugar de tela ou sem lugar; verbo de montagem
// (fades in, pops up, slides in…) aceita lugar curto ("over the city"). Qualquer continuação ("and reveals…", "when…", "to be fake") = fica.
// Única cauda aceita: o fecho que fala do próprio filme (", capturing the bittersweet moment" — o 4af81525, ~33 s).
const VERBO_AMBIGUO = String.raw`(?:appears?|appearing|shows?\s+up|comes?\s+up|is\s+shown|are\s+shown|flashes|flashing)`
const VERBO_DE_TELA = String.raw`(?:pops?\s+up|popping\s+up|fades?\s+in|fading\s+in|slides?\s+in|sliding\s+in|is\s+displayed|are\s+displayed|zooms?\s+in|animates?\s+in|flickers?\s+on|lights?\s+up\s+(?:on|across)\s+the\s+screen)`
const LUGAR_DE_TELA = String.raw`(?:on[- ]?screen|on\s+(?:the\s+)?screen|in\s+the\s+(?:(?:top|bottom|upper|lower)\s+)?(?:(?:left|right)\s+)?corner|at\s+the\s+(?:top|bottom)(?:\s+of\s+the\s+(?:screen|frame))?|over\s+the\s+(?:footage|image|video|shot|scene|frame)|across\s+the\s+(?:screen|frame)|to\s+the\s+(?:left|right)\s+of\s+the\s+(?:screen|frame)|in\s+the\s+(?:center|centre|middle)\s+of\s+the\s+(?:screen|frame))`
const LUGAR_CURTO = String.raw`(?:${LUGAR_DE_TELA}|(?:over|across|on|in|at|above|below)\s+(?:the\s+)?(?:[\p{L}\p{N}'’-]+\s+){0,2}[\p{L}\p{N}'’-]+)`
const FECHO_DO_FILME = String.raw`(?:,\s*(?:capturing|marking|closing|ending|sealing|framing)\s+the\s+(?:[\p{L}'’-]+\s+){0,2}(?:moment|scene|story|video|film|clip|end))?`

// KINEO-RUBRICA-PT-1112 [CEO 11/12 17:29 e 18:05: sobras + rubrica em português] — (a) o elemento de tela abrindo a frase, sem artigo
// ("On-screen text appears at the top."), com as mesmas travas: lugar de tela e a frase termina ali.
const RUBRICA_SEM_ARTIGO_1112 = new RegExp(String.raw`^\s*${ELEMENTO_DE_TELA}\s+(?:then\s+|slowly\s+|suddenly\s+|briefly\s+)?(?:${VERBO_AMBIGUO}(?:\s+${LUGAR_DE_TELA})?|${VERBO_DE_TELA}(?:\s+${LUGAR_CURTO})?)${FECHO_DO_FILME}\s*[.!…]*\s*$`, 'iu')
// (b) o espelho em PORTUGUÊS, estreito do mesmo jeito: só elemento gráfico de tela; verbo ambíguo (aparece, surge, é mostrado) só com
// lugar de TELA ou sem lugar; verbo de montagem aceita lugar curto; nenhuma continuação ("e revela…", "quando…"). Em português o
// adjetivo vem depois do nome ("o logo do Instagram aparece"): até 3 palavras depois do elemento, nunca conjunção nem verbo de fala.
// JS: \b não enxerga acento; os limites aqui são espaço, pontuação ou fim.
const ELEMENTO_DE_TELA_PT = String.raw`(?:logo(?:tipo|marca)?s?|t[íi]tulos?|legendas?|textos?\s+(?:na\s+tela|em\s+tela|sobrepostos?)|marcas?\s+d['’]\s?[áa]gua|hashtags?|barras?\s+de\s+progresso|cart(?:ão|ões|ao|oes)\s+fina(?:l|is)|cartelas?|telas?\s+fina(?:l|is)|bot(?:ão|ões|ao|oes)\s+de\s+(?:inscri[çc][ãa]o|inscrever-se|seguir|curtir|compartilhar)|sininho|miniaturas?|tela\s+dividida|gr[áa]ficos?|chamadas?\s+para\s+a[çc][ãa]o)`
const DEPOIS_DO_ELEMENTO_PT = String.raw`(?:\s+(?!(?:que|e|ou|mas|quando|onde|como|se|diz|dizia|revela|revelava|mostra|mostrava)(?=\s|[.!…,]|$))[\p{L}\p{N}'’&-]+){0,3}?`
// KINEO-RUBRICA-PT-VOLTA-1112 [VOLTA do kineo 3d 19:07, CEO 19:13]: "ser exibido" também é verbo da história ("A legenda do mapa é exibida no museu"):
// passa a AMBÍGUO, só com lugar de TELA ou sem lugar. Os verbos de montagem que sobram só existem na tela (fade, pular na tela, deslizar).
const VERBO_AMBIGUO_PT = String.raw`(?:aparecem?|surgem?|[ée]\s+mostrad[oa]|s[ãa]o\s+mostrad[oa]s|piscam?|[ée]\s+exibid[oa]|s[ãa]o\s+exibid[oa]s)`
const VERBO_DE_TELA_PT = String.raw`(?:pulam?\s+na\s+tela|saltam?\s+na\s+tela|deslizam?(?:\s+para\s+dentro)?|entram?\s+em\s+fade|aparecem?\s+em\s+fade|surgem?\s+em\s+fade|se\s+acendem?\s+na\s+tela|sobem?\s+na\s+tela)`
const LUGAR_DE_TELA_PT = String.raw`(?:na\s+tela|em\s+tela|no\s+canto(?:\s+(?:superior|inferior))?(?:\s+(?:esquerdo|direito))?(?:\s+da\s+tela)?|na\s+parte\s+(?:de\s+cima|de\s+baixo|superior|inferior)(?:\s+da\s+tela)?|no\s+(?:topo|rodap[ée])(?:\s+da\s+tela)?|no\s+centro\s+da\s+tela|sobre\s+(?:a|o)\s+(?:imagem|v[íi]deo|cena|filmagem|quadro|tomada)|[àa]\s+(?:esquerda|direita)\s+do\s+quadro)`
const LUGAR_CURTO_PT = String.raw`(?:${LUGAR_DE_TELA_PT}|(?:sobre|em|no|na|nos|nas|acima\s+d[oa]s?|abaixo\s+d[oa]s?)\s+(?:[\p{L}\p{N}'’-]+\s+){0,2}[\p{L}\p{N}'’-]+)`
const FECHO_DO_FILME_PT = String.raw`(?:,\s*(?:capturando|marcando|fechando|encerrando|selando|emoldurando)\s+(?:[\p{L}'’-]+\s+){0,2}(?:momento|cena|hist[óo]ria|v[íi]deo|filme|clipe|fim|final)(?:\s+[\p{L}'’-]+)?)?`
// KINEO-RUBRICA-PT-VOLTA-1112 — ORAÇÃO AUTÔNOMA: o elemento de tela abre a frase (só artigo e até 2 palavras antes, ou um conector de
// abertura: "E", "Então,", "Depois,", "No final,"). Oração subordinada ou com adjunto da história na frente fica: "No escuro, o sininho
// aparece", "Ela reconhece o São Jorge quando o logotipo aparece" (VOLTA do kineo 3d 19:07).
const RUBRICA_PT_CRUA_1112 = new RegExp(String.raw`^\s*(?:(?:e|ent[ãa]o|depois|agora|por\s+fim|no\s+final|em\s+seguida)\s*,?\s+)?(?:(?:um|uma|o|a|os|as|uns|umas)\s+(?:[\p{L}\p{N}'’&-]+\s+){0,2}?)?${ELEMENTO_DE_TELA_PT}${DEPOIS_DO_ELEMENTO_PT}\s+(?:ent[ãa]o\s+|devagar\s+|de\s+repente\s+|rapidamente\s+)?(?:${VERBO_AMBIGUO_PT}(?:\s+${LUGAR_DE_TELA_PT})?|${VERBO_DE_TELA_PT}(?:\s+${LUGAR_CURTO_PT})?)${FECHO_DO_FILME_PT}\s*[.!…]*\s*$`, 'iu')
// KINEO-RUBRICA-EN-1112 [VOLTA do kineo 3d 19:37 sobre 0ee431164, CEO 19:44] — "A legenda do mapa aparece." é história (o navegador
// desenrolou o mapa na frase anterior): o elemento seguido de complemento COMUM ("do mapa", "da carta", "do livro") só é rubrica com o
// lugar de TELA ou o verbo de montagem. Nome próprio ("do Instagram", "da Nike") continua sendo marca na tela e sai.
const COMPLEMENTO_DO_ELEMENTO_PT_1112 = new RegExp(String.raw`(?:^|[\s,;:—–])${ELEMENTO_DE_TELA_PT}\s+(?:d(?:e|o|a|os|as)|d['’])\s*([\p{L}\p{N}]+)`, 'iu')
const TELA_OU_MONTAGEM_PT_1112 = new RegExp(String.raw`(?:^|\s)(?:${LUGAR_DE_TELA_PT}|${VERBO_DE_TELA_PT})(?=[\s.!…,]|$)`, 'iu')
function complementoDaHistoriaPt1112(t: string): boolean {
  const m = COMPLEMENTO_DO_ELEMENTO_PT_1112.exec(t)
  if (!m) return false
  const p = m[1]
  const comum = p.charAt(0) !== p.charAt(0).toUpperCase() // começa em minúscula: substantivo comum, não marca
  return comum && !TELA_OU_MONTAGEM_PT_1112.test(t)
}
const RUBRICA_PT_1112 = { test: (t: string): boolean => RUBRICA_PT_CRUA_1112.test(t) && !complementoDaHistoriaPt1112(t) }
// KINEO-RUBRICA-EN-1112 [CEO 19:44, caso bb2ea299] — a DESCRIÇÃO VISUAL narrada: "Fachada real da AGROPLANALTO — convidativa e profissional."
// Substantivo de imagem (fachada, vista, interior…) + nome + travessão + só adjetivos (até 6 palavras, sem pronome, artigo, verbo ou
// preposição). É pedido de imagem que a IA pôs na fala; sai da VOZ e nunca do plano de imagem (não entra em ehRubricaDeTela1112).
// "Fachada da casa — ela nunca mais voltou." fica (pronome e verbo na cauda).
const DESCRICAO_VISUAL_PT_1112 = /^\s*(?:fachada|vista(?:\s+a[ée]rea)?|imagem|foto(?:grafia)?|interior|exterior|entrada|vitrine|detalhe|panor[âa]mica|close)(?=\s)(?:\s+[\p{L}\p{N}'’&.-]+){0,7}?\s+[—–-]\s+([\p{L}'’-]+(?:(?:\s*,\s*|\s+)[\p{L}'’-]+){0,5})\s*[.!…]*\s*$/iu
const NAO_E_ADJETIVO_PT_1112 = new Set(('o a os as um uma uns umas ele ela eles elas eu tu nós vós você vocês me te se lhe lhes nos que quem onde quando como ' +
  'não nunca já mais muito é era foi são eram está estão estava tem têm tinha vai vão ser estar ter há seu sua seus suas meu minha nosso nossa ' +
  'por para pra com sem de do da dos das d no na nas em ao aos à às pelo pela até sobre entre mas ou porque pois').split(' '))
const VERBO_FLEXIONADO_PT_1112 = /(?:ou|iu|ava|avam|aram|eram|iram|ndo)$/iu
function descricaoVisualPt1112(t: string): boolean {
  const m = DESCRICAO_VISUAL_PT_1112.exec(t)
  if (!m) return false
  const palavras = m[1].toLowerCase().split(/[\s,]+/).filter((w) => w && w !== 'e')
  return palavras.length > 0 && palavras.every((w) => !NAO_E_ADJETIVO_PT_1112.has(w) && !VERBO_FLEXIONADO_PT_1112.test(w))
}
const RUBRICA_PT_PREFIXO_1112 = /^\s*(?:na\s+tela|texto\s+na\s+tela|texto\s+em\s+tela|legenda|t[íi]tulo|cartela|cart[ãa]o\s+final|tela\s+final|sfx|b-?roll|cena\s*\d+|tomada\s*\d+)\s*[:\-–—]/iu
const RUBRICA_PT_PREFIXO_DE_TELA_1112 = /^\s*(?:na\s+tela|texto\s+na\s+tela|texto\s+em\s+tela|legenda|t[íi]tulo|cartela|cart[ãa]o\s+final|tela\s+final|gr[áa]fico)\s*[:\-–—]/iu

const RUBRICAS_1112: ReadonlyArray<{ test(t: string): boolean }> = [
  // "an Instagram logo appears", "the title fades in", "a big red subtitle pops up", "the TikTok logo is shown"
  // KINEO-RUBRICA-EN-1112 [CEO 19:40/19:44] — ORAÇÃO AUTÔNOMA, como no português: o elemento abre a frase (artigo + até 4 palavras, ou um conector de
  // abertura: "And", "Then,", "Finally,", "In the end,"). "She smiles when the logo appears." e "In the dark, the title appears." ficam.
  new RegExp(String.raw`^\s*(?:(?:and|then|now|finally|at\s+the\s+end|in\s+the\s+end|and\s+then)\s*,?\s+)?(?:an?|the|one|big|bold|final)\s+(?:[\p{L}\p{N}'’&-]+\s+){0,4}${ELEMENTO_DE_TELA}\s+(?:then\s+|slowly\s+|suddenly\s+|briefly\s+)?(?:${VERBO_AMBIGUO}(?:\s+${LUGAR_DE_TELA})?|${VERBO_DE_TELA}(?:\s+${LUGAR_CURTO})?)${FECHO_DO_FILME}\s*[.!…]*\s*$`, 'iu'), // KINEO-RUBRICA-VOLTA-1112: termina na tela
  // "on screen, the words …", "on-screen: …", "text on screen: …", "Caption: …", "SFX: …", "Title card: …"
  /^\s*(?:on[- ]?screen|text\s+on\s+screen|on[- ]?screen\s+text|caption|subtitle|title\s+card|sfx|b-?roll|scene\s*\d+|shot\s*\d+|end\s+card)\s*[:\-–—]/iu,
  /^\s*on[- ]?screen\s*,/iu,
  // verbo de MONTAGEM no começo da oração: "Cut to the airport.", "Fade to black.", "Smash cut to …", "Dissolve to …"
  // só oração curta (até 6 palavras), sem vírgula e sem verbo de história: "Cut to the chase, he never loved her." fica
  // KINEO-RUBRICA-VOLTA-1112: "into" saiu — "Cut into the wood slowly.", "Fade into the crowd.", "Dissolve into tears." são história
  /^\s*(?:smash\s+cut|match\s+cut|hard\s+cut|jump\s+cut|cut|dissolve|fade)\s+(?:to|in|out|back)\b(?!\s+the\s+chase)(?:\s+[^\s,;:]+){0,4}?\s*[.!…]*$/iu,
  // "Flashback to autumn leaves..." (o mesmo 4af81525, ~5 s): rubrica de montagem narrada
  /^\s*(?:flashback|flash[- ]forward|back\s+to\s+the\s+present)\s*(?:to\b|[:.,…]|$)/iu,
  /^\s*(?:close-?up|extreme\s+close-?up|wide\s+shot|medium\s+shot|aerial\s+shot|establishing\s+shot|tracking\s+shot|over[- ]the[- ]shoulder\s+shot|slow[- ]motion\s+shot)\s+(?:of|on)\b/iu,
  // rubrica entre parênteses: "(SFX: …)", "(music swells)", "(beat)", "(pause)"
  /^\s*\((?:sfx|music|beat|pause|silence|transition|cut|fade|on[- ]?screen)[^)]*\)\s*$/iu,
  // KINEO-RUBRICA-PT-1112 — a frase sem artigo e o espelho em português
  RUBRICA_SEM_ARTIGO_1112,
  RUBRICA_PT_1112,
  RUBRICA_PT_PREFIXO_1112,
  { test: descricaoVisualPt1112 }, // KINEO-RUBRICA-EN-1112 — "Fachada da X — convidativa e profissional." (só na fala)
  /^\s*na\s+tela\s*,/iu,
  // montagem: "Corta para o aeroporto.", "Fade out.", "Corte para preto." — oração curta, sem vírgula e sem conjunção ("Corta pra cozinha e chora" fica)
  /^(?!.*\s(?:e|que|mas|enquanto)\s)\s*(?:corta|corte|cortamos|dissolve|fade|funde)\s+(?:para|pra|in|out|de\s+volta)(?=[\s.!…]|$)(?:\s+[^\s,;:]+){0,4}?\s*[.!…]*$/iu,
  /^\s*(?:flashback|flash[- ]?forward|de\s+volta\s+ao\s+presente)\s*(?:para(?=\s)|[:.,…]|$)/iu,
  /^\s*(?:close(?:-?up)?|plano\s+(?:geral|aberto|fechado|m[ée]dio|detalhe|a[ée]reo)|tomada\s+a[ée]rea)\s+(?:de|do|da|dos|das|em|no|na|nos|nas)(?=\s)/iu,
  /^\s*\((?:sfx|m[úu]sica|pausa|sil[êe]ncio|transi[çc][ãa]o|corte|fade|na\s+tela|batida)[^)]*\)\s*$/iu,
]

/** A frase (sem as pistas entre colchetes) é rubrica de tela/montagem, não fala. Frase que era SÓ pista ("[Pexels: …]") também. */
export function ehRubrica1112(frase: string | null | undefined): boolean {
  const bruta = String(frase ?? '').trim()
  if (!bruta) return false
  const t = bruta.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!t) return /\[[^\]]*\]/.test(bruta)
  return RUBRICAS_1112.some((re) => re.test(t))
}

// KINEO-JUIZ-PLANO-SO-TELA-1112 [revisão da CEO 11/12 16:3x] — no PLANO DE IMAGEM a direção de câmera É o pedido ("Close-up of Emma's hands
// holding a small velvet box." é o assunto do plano, não rubrica). Só o elemento gráfico de TELA sai do plano: os dois primeiros padrões
// (logo/título/legenda que "aparece"; "on-screen: …", "Caption: …") e "On screen, …". "Cut to", "Zoom in", "Close-up of", "Flashback to" FICAM.
const RUBRICA_DE_TELA_PREFIXO_1112 = /^\s*(?:on[- ]?screen|text\s+on\s+screen|on[- ]?screen\s+text|caption|subtitle|title(?:\s+card)?|graphic|overlay|end\s+card)\s*[:\-–—]/iu
export function ehRubricaDeTela1112(frase: string | null | undefined): boolean {
  const bruta = String(frase ?? '').trim()
  if (!bruta) return false
  const t = bruta.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!t) return /\[[^\]]*\]/.test(bruta)
  return RUBRICAS_1112[0].test(t) || RUBRICA_DE_TELA_PREFIXO_1112.test(t) || /^\s*on[- ]?screen\s*,/iu.test(t) ||
    RUBRICA_SEM_ARTIGO_1112.test(t) || RUBRICA_PT_1112.test(t) || RUBRICA_PT_PREFIXO_DE_TELA_1112.test(t) || /^\s*na\s+tela\s*,/iu.test(t) // KINEO-RUBRICA-PT-1112
}

/** Frases da fala, na ordem: corte depois de . ! ? … (inclusive "...") seguido de espaço. */
export function frasesDaFala1112(texto: string): string[] {
  return String(texto ?? '').split(/(?<=[.!?…])\s+/).map((f) => f.trim()).filter(Boolean)
}

/** Tira da fala as frases de rubrica, INTEIRAS; as outras frases ficam exatamente como estão. */
export function falaSemRubrica1112(texto: string): { texto: string; removidas: string[] } {
  const original = String(texto ?? '')
  const frases = frasesDaFala1112(original)
  const removidas = frases.filter((f) => ehRubrica1112(f))
  if (removidas.length === 0) return { texto: original, removidas }
  return { texto: frases.filter((f) => !ehRubrica1112(f)).join(' '), removidas }
}

const CABECALHO_E_PISTAS_1112 = /^(\s*(?:(?:HOOK|MICRO\s+REWARD\s*\d*|ESCALATION|RHYTHM|PAYOFF)\b[^:\n[]*:\s*)?(?:\[[^\]]*\]\s*)*)([\s\S]*)$/i
const SO_CABECALHO_1112 = /^\s*(?:HOOK|MICRO\s+REWARD\s*\d*|ESCALATION|RHYTHM|PAYOFF)\b[^:\n[]*:?\s*$/i

/**
 * O roteiro (marcado ou não) sem rubrica: linha a linha, o cabeçalho (HOOK…:) e as pistas [Pexels: …] do começo ficam (são
 * estrutura, o parser as tira da fala); da fala saem só frases inteiras de rubrica. Linha cuja fala era toda rubrica sai
 * inteira, com a pista dela (nenhum bloco mudo).
 */
export function roteiroSemRubrica1112(script: string): { script: string; removidas: string[] } {
  const bruto = String(script ?? '')
  const crlf = bruto.includes('\r\n')
  const linhas = bruto.replace(/\r\n/g, '\n').split('\n')
  const removidas: string[] = []
  const saida: string[] = []
  for (const linha of linhas) {
    if (!linha.trim() || SO_CABECALHO_1112.test(linha)) { saida.push(linha); continue }
    const m = CABECALHO_E_PISTAS_1112.exec(linha)
    const prefixo = m ? m[1] : ''
    const fala = m ? m[2] : linha
    if (!fala.trim()) { saida.push(linha); continue }
    const r = falaSemRubrica1112(fala)
    if (r.removidas.length === 0) { saida.push(linha); continue }
    removidas.push(...r.removidas)
    if (!r.texto.trim()) continue
    saida.push(prefixo + r.texto)
  }
  if (removidas.length === 0) return { script: bruto, removidas }
  const out = saida.join('\n')
  return { script: crlf ? out.replace(/\n/g, '\r\n') : out, removidas }
}

/** As cenas sem rubrica na fala; a legenda acompanha a fala nova. Muda as cenas no lugar; devolve o que saiu e de quais cenas. */
export function cenasSemRubrica1112<T extends { voiceover: string; caption: string }>(cenas: T[], legenda: (fala: string) => string): { removidas: string[]; cenas: number[] } {
  const removidas: string[] = []
  const indices: number[] = []
  const comFala = cenas.filter((c) => typeof c.voiceover === 'string' && c.voiceover.trim()).length
  cenas.forEach((c, i) => {
    if (typeof c.voiceover !== 'string' || !c.voiceover.trim()) return
    const r = falaSemRubrica1112(c.voiceover)
    if (r.removidas.length === 0) return
    // KINEO-RUBRICA-VOLTA-1112 [VOLTA do kineo 3d, item 2] — cena só de rubrica ("An Instagram logo appears.") perde a fala, como faz
    // cenasSemMetaTexto (a guarda de cena sem fala segue valendo). Só fica como está quando é a ÚNICA cena com fala (o filme não sai mudo).
    if (!r.texto.trim() && comFala <= 1) return
    removidas.push(...r.removidas)
    indices.push(i)
    c.voiceover = r.texto
    c.caption = legenda(r.texto)
  })
  return { removidas, cenas: indices }
}
