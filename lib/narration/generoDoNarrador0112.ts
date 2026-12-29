// ═══ KINEO-FILTROS-2-3-0112 (c) [dono 01/12 22:47, Mesa do Gemini: "quando o pedido diz o gênero do narrador, a voz escolhida respeita"] ═══
// A voz da narração nasce de selectPersonaForScript (lib/narration/niche-mapping.ts) pelo NICHO do texto: um pedido de mistério com "female narrator"
// saía na onyx (grave, masculina); "narradora" num filme de bicho, idem. Este módulo PURO (sem rede, sem banco, sem import) lê o gênero pedido e troca
// só a VOZ da persona escolhida (ritmo, ganchos e tudo mais ficam). Quem pede nada: o de sempre, byte a byte.
//   · generoDoNarradorPedido(texto) — só o pedido EXPLÍCITO de narrador ou de voz da narração ("male narrator", "narrated by a woman", "voz masculina",
//     "narradora", "female voiceover"; a lista exata vem abaixo, na volta 2). Os dois gêneros
//     no mesmo pedido, ou nenhum: null. "Narrador" sozinho (o genérico do português) não decide nada.
//   · personaComGenero(persona, genero) — a voz trocada pela do gênero pedido quando a da persona é do outro gênero ou neutra (onyx para homem, nova
//     para mulher: as vozes que a casa já usa no inglês e que soam naturais em pt/es). O id ElevenLabs da persona sai junto (ele é da voz antiga).
//   · O gênero viaja assinado no claim (response.narration_gender) do /api/generate-video-cinematic ao /api/compose e ao aquecimento do clique
//     (generoDoNarradorNoClaim): a chave do cache da voz já inclui a voz, então um aquecimento sem o gênero só erra o cache, nunca a voz.
export type GeneroDoNarrador = 'male' | 'female'
export const GENERO_DO_NARRADOR_0112_VERSAO = 'genero_do_narrador_0112_v1'

// KINEO-FILTROS-2-3-0112 (c) volta 2 [revisor independente 02/12] — só conta PEDIDO EXPLÍCITO de narrador ou de voz da narração: "A woman's voice whispers
// from the fog" e "a male host interviews…" são cena, não pedido. Valem: "male/female narrator", "male/female narration", "male/female voice-over",
// "male/female storyteller", "narrated by a man/woman", "narrator: male", "voz masculina/feminina" (sem "uma voz … sussurra"), "narradora", "locutora",
// "narrador homem/masculino". "male voice" solto e "man's voice" solto não contam.
// volta 3 [revisor independente 02/12: VOLTA] — "narradora"/"locutora" soltas e "female narrator" no meio da história contavam: "A locutora da rádio
// desaparece", "A história de uma narradora que perdeu a voz", "The female narrator of the novel is unreliable", "Ouviu-se voz feminina no corredor" davam
// female. Agora só conta INSTRUÇÃO DE PRODUÇÃO: (1) um verbo de pedido antes ("use a male voice", "with a female narrator", "com narração feminina",
// "quero voz masculina", "con voz femenina"); (2) "narrated/voiced/told by a woman", "narrado por uma mulher"; (3) "female voiceover", "female narrator
// voice" (termo de produção); (4) rótulo "Narrator: female", "Voz: masculina"; (5) entre parênteses ou colchetes "(female narrator)"; (6) a frase
// inteira que ABRE ou FECHA o pedido é só o marcador ("Female narrator.", "Narradora.", "Voz masculina, tom grave."). Personagem da história não conta.
type Partes = { en: string; pt: string; so: string }
const PARTES: Record<GeneroDoNarrador, Partes> = {
  male: { en: 'male|man|masculine', pt: 'masculin[oa]|de homem|homem|de hombre|hombre|masculine', so: 'narrateur|locutor homem' },
  female: { en: 'female|woman|feminine', pt: 'feminin[oa]|femenin[oa]|de mulher|mulher|de mujer|mujer|féminine', so: 'narradora|locutora|narratrice' },
}
const ADJ_DE_VOZ = '(?:(?:deep|calm|warm|soft|young|old|older|british|american|strong|gentle|dramatic|clear|natural|friendly|grave|suave|calma|calmo|jovem|joven|grav[ea]|quente|cálida|calida)\\s+)?'
const TERMO_EN = 'narrator|narration|voice-?over|voiceover|storyteller'
const TERMO_PT = 'narrador|narradora|narração|narracao|narración|narracion|locutor|locutora|locução|locucao|locución|locucion|voz|voix|narrateur'
const VERBO_EN = 'use|using|with|want|need|prefer|choose|pick|get|in'
const VERBO_PT = 'com|con|avec|usar|use|usa|usando|quero|queria|prefiro|prefiero|quiero|escolha|elige|pon|ponha|coloque'
function padroes(g: GeneroDoNarrador): RegExp[] {
  const p = PARTES[g]
  const B = '(?<![\\p{L}])', E = '(?![\\p{L}])'
  return [
    // (1) verbo de pedido + (artigo) + adjetivo de voz? + gênero + termo; "voice" sozinho só com verbo que não é "with/in" (um robô "with a male voice" é cena)
    new RegExp(`${B}(?:${VERBO_EN})\\s+(?:(?:a|an|the)\\s+)?${ADJ_DE_VOZ}(?:${p.en})\\s+(?:${TERMO_EN})${E}`, 'iu'),
    new RegExp(`${B}(?:use|using|want|need|prefer|choose|pick)\\s+(?:(?:a|an|the)\\s+)?${ADJ_DE_VOZ}(?:${p.en})\\s+voice${E}`, 'iu'),
    new RegExp(`${B}(?:${VERBO_PT})\\s+(?:(?:um|uma|un|una|une)\\s+)?(?:${TERMO_PT})\\s+(?:${p.pt})${E}`, 'iu'),
    ...(g === 'female' ? [new RegExp(`${B}(?:${VERBO_PT}|por)\\s+(?:(?:uma|una|une)\\s+)?(?:narradora|locutora|narratrice)${E}`, 'iu')] : []),
    // (2) narrado por
    new RegExp(`${B}(?:narrated|voiced|told|read)\\s+by\\s+(?:a\\s+|an\\s+)?(?:${p.en})(?:\\s+(?:voice|narrator))?${E}`, 'iu'),
    new RegExp(`${B}(?:narrated|voiced)\\s+by\\s+(?:a|an)\\s+${ADJ_DE_VOZ}(?:${p.en})${E}`, 'iu'), // "narrated by a young woman"
    new RegExp(`${B}(?:narrad[oa]|contad[oa]|locutad[oa])\\s+(?:por|par)\\s+(?:um|uma|un|una|une)\\s+(?:${p.pt})${E}`, 'iu'),
    // (3) termo de produção
    new RegExp(`${B}(?:${p.en})\\s+(?:voice-?over|voiceover|narrator\\s+voice|voice\\s+narration)${E}`, 'iu'),
    // (4) O rótulo é lido à parte, antes de juntar as linhas.
    // (5) entre parênteses ou colchetes
    new RegExp(`[(\\[]\\s*${ADJ_DE_VOZ}(?:(?:${p.en})\\s+(?:${TERMO_EN}|voice)|(?:${TERMO_PT})\\s+(?:${p.pt})|${p.so})\\s*[)\\]]`, 'iu'),
  ]
}
const PADROES: Record<GeneroDoNarrador, RegExp[]> = { male: padroes('male'), female: padroes('female') }
/** (6) a frase que abre ou fecha o pedido é só o marcador: "Female narrator.", "Narradora.", "Voz masculina, tom grave.", "Male voiceover please". */
function marcadorDaPonta(frase: string, g: GeneroDoNarrador): boolean {
  const p = PARTES[g]
  const resto = '(?:\\s*[,;-]\\s*(?:(?:tom|tone|tono|ritmo|pace|calm|warm|deep|grave|suave|calmo|calma|lento|slow|please|por favor|s\\.v\\.p\\.)[\\p{L}\\s]{0,24}))?'
  return new RegExp(`^${ADJ_DE_VOZ}(?:(?:${p.en})\\s+(?:${TERMO_EN}|voice)|(?:${TERMO_PT})\\s+(?:${p.pt})|${p.so})(?:\\s+(?:please|por favor))?${resto}[.!]?$`, 'iu').test(frase.trim())
}

// A descrição pode ter vários adjetivos e idiomas dos dois lados do gênero. A janela fixa evita
// reler a linha inteira a cada "voice". Depois do termo, só aceitamos atributos, para não ler a fala.
const TERMOS = TERMO_EN + '|' + TERMO_PT + '|voice|stimme|sprecher|sprecherin|erzähler|erzählerin|voce|narratore|narratrice|голос|диктор|рассказчик|קול|קריינות|stem|verteller|vertelster|głos|lektor|lektorka|narracja'
const NARRACAO = new RegExp('^(?:' + TERMOS + ')$', 'u')
const ROTULO = new RegExp('(?<!\\p{L})((?:' + TERMOS + '|voice[ ‐‑]over)[*_~#\x60 \\t]*[:=])([^.!?;:\\n\\r)\\]=]*)', 'giu')
const VOZ_SIMPLES = /^(?:voice|voz|stimme|voix|voce|голос|קול|stem|głos)$/u
const MASCULINO = /^(?:male|masculin[eoa]?|männlich(?:e[nrm]?)?|maschile|мужск(?:ой|им|ого)|זכרי|גברי|mannelijke?|męskim?)$/u
const FEMININO = /^(?:female|feminin[eoa]?|femenin[oa]|féminine?|weiblich(?:e[nrm]?)?|femminile|женск(?:ий|им|ого)|נשי|vrouwelijke?|żeńskim?|kobiecy)$/u
const GRAVE = /^(?:deep|grave|profund[oa]|tief(?:e[nrm]?)?|profond[aeo]?|глубокий|низкий|עמוק|diepe?|głęboki|niski)$/u
const PEDIDO = /^(?:use|using|want|need|prefer|choose|pick|add|include|make|give|select|usar|usa|usando|quero|queria|quiero|prefiro|prefiero|escolha|elige|pon|ponha|coloque|adicione|añade|nutze|verwende|utilise|utiliser|utilizza|используй|добавь|הוסף|gebruik|voeg|użyj|dodaj)$/u
const ARTIGO = /^(?:a|an|the|um|uma|un|una|une|o|la|el|le|ein|eine|einen|een|il)$/u
const LIGACAO = /^(?:,|\/|and|or|e|ou|y|und|et|en|i|и)$/u
const COM = /^(?:with|in|com|con|avec|mit|met)$/u
const NARRADORA = /^(?:narradora|locutora|narratrice)$/u
const JANELA = 20
const CENA = /^(?:of|who|whose|that|which|is|was|were|are|has|had|his|her|its|my|their|our|from|by|on|at|as|to|for|about|through|without|no|not|avoid|de|da|do|del|na|que|di|du|von|van|с|из|z|host|singer|character|music)$/u
const FALA = /^(?:says?|said|whispers?|whispering|coming|calling|speaking|sussurr\p{L}*|susurr\p{L}*|eco[aó]\p{L}*|diz|dice|responde|grita|fala|surge|chama)$/u
const OUVIU = /^(?:heard|hears?|ouviu|escutou|oyó|escuchó|hörte|entendu|sentì|hoorde|(?:у?слышал|узнал)[аои]?|שמע[הו]?|זיהה|זיהו|(?:u?słyszał|rozpoznał)[ao]?)$/u
const ATRIBUTO = /^(?:ai|ia|calm|steady|natural|clear|warm|soft|slow|mature|rich|low|powerful|confident|cinematic|dramatic|documentary|professional|engaging|friendly|british|american|english|calm[ao]|seren[ao]|suave|profesional|profissional|potente|cálida|tranquil[ao]|douce|calme|posée|calda|ruhige|warme|спокойный|רגוע|rustige|spokojny)$/u

function sinal(s: string): boolean {
  return GRAVE.test(s) || MASCULINO.test(s) || FEMININO.test(s)
}

// "Male lions" e "deep, dark water" começam como atributos. Só a descrição inteira decide.
const QUALIDADES = new Set((
  'accent tone pace pitch tempo speed delivery style sound rhythm tom tono ritmo sotaque acento ton timbre ' +
  'young old older middle aged age years early mid late adult senior strong gentle quiet crisp authoritative articulate ' +
  'energetic neutral tender wistful velvety hushed expressive voiced soothing consistent relaxed measured ' +
  'pausada clara madura jovem joven cálido quente posée naturelle chiara serena naturale sanfte klare tiefe ' +
  'ровный мягкий ясный ברור חם טבעי zachte kalme ciepły wyraźny naturalny ' +
  'indian hinglish russian polish scottish brazilian welsh canadian australian japanese belgian irish south african ' +
  'spanish portuguese french german italian dutch hebrew hindi arabic chinese latin us uk ' +
  'brasileira portuguesa mexicana española deutsche englische française canadienne italiana inglese ' +
  'русский английский ישראלי אנגלי nederlandse vlaamse polski angielski'
).split(' '))
function atributoDoRotulo(s: string): boolean {
  return sinal(s) || ATRIBUTO.test(s) || NARRACAO.test(s) || QUALIDADES.has(s) || ARTIGO.test(s)
    || LIGACAO.test(s) || COM.test(s) || /^(?:\d{1,3}s?|man|woman|homem|mulher|hombre|mujer|de|please)$/u.test(s)
}

/** "Voz masculina profunda, grave y dramática": o gênero colado no termo da voz vale, mesmo com uma palavra desconhecida mais adiante. "Female voiceover artists" é gente da história. */
function generoColado(s: string[], g: RegExp): boolean {
  const seguePedido = (k: number) => s[k] === undefined || atributoDoRotulo(s[k])
  return s.some((x, i) => {
    if (!g.test(x)) return false
    if (NARRACAO.test(s[i - 1] ?? '')) return seguePedido(i + 1)
    for (let k = i + 1; k < s.length && k <= i + 4; k++) { if (NARRACAO.test(s[k])) return seguePedido(k + 1); if (!atributoDoRotulo(s[k])) return false }
    return false
  })
}

function inicioDaDescricao(p: string[], termo: number): number {
  let item = -1
  for (let i = termo - 1; i >= 0 && termo - i <= JANELA; i--) {
    const palavra = p[i]
    if (PEDIDO.test(palavra) || /^[\n.!?;•|([–—]$/u.test(palavra)) return Math.max(item, i + 1)
    if (/^[:=]$/u.test(palavra)) return NARRACAO.test(p[i - 1]) || !VOZ_SIMPLES.test(p[termo]) /* "Style: calm female narrator" */ ? Math.max(item, i + 1) : item
    if (COM.test(palavra)) return VOZ_SIMPLES.test(p[termo]) ? -1 : Math.max(item, i + 1)
    if (LIGACAO.test(palavra)) {
      // A vírgula pode separar itens ou adjetivos. Antes de aceitar o item, descarte "with a ... voice".
      if (item >= 0) return item
      if (!sinal(p[i - 1]) && !LIGACAO.test(p[i - 1]) && !LIGACAO.test(p[i - 2])) item = i + 1
      continue
    }
    if (ARTIGO.test(palavra)) {
      if (i === 0 || LIGACAO.test(p[i - 1]) || /^[\n•(–—-]$/u.test(p[i - 1])) return Math.max(item, i + 1)
      if (PEDIDO.test(p[i - 1]) || COM.test(p[i - 1]) || /^[:=]$/u.test(p[i - 1])) continue
      return p[item - 1] === ',' ? item : -1
    }
    if (CENA.test(palavra) || FALA.test(palavra) || OUVIU.test(palavra) || NARRACAO.test(palavra) || !/^[\p{L}\p{M}-]+$/u.test(palavra)) return item
  }
  return termo <= JANELA ? Math.max(item, 0) : item
}

function fimDaDescricao(p: string[], termo: number, temPrefixo: boolean): number {
  let i = termo + 1
  if ((temPrefixo || NARRADORA.test(p[termo])) && /^[:=]$/u.test(p[i])) return i
  if (/^[:=(\[]$/u.test(p[i])) i++
  const posposto = /^(?:voz|voix|voce|קול|narrador|narração|narración|locutor)$/u.test(p[termo])
  for (; i < p.length && i - termo <= JANELA; i++) {
    const palavra = p[i]
    if (sinal(palavra) || ATRIBUTO.test(palavra)) continue
    if (temPrefixo && /^(?:voice|with)$/u.test(palavra)) return i
    if (p[i + 1] === ',' && sinal(p[i + 2]) && /^\p{L}+$/u.test(palavra) && !CENA.test(palavra)) continue
    if (LIGACAO.test(palavra)) {
      if (FALA.test(p[i + 1]) || /^(?:from|who)$/u.test(p[i + 1])) return -1
      if (temPrefixo) {
        // "deep voice, female" completa a voz. "male narrator and female narrator" abre outra.
        if (sinal(p[i + 1]) && (i + 2 === p.length || /^[\n.,;:!?)\]]$/u.test(p[i + 2]))) return i + 2
        return i
      }
      if (sinal(p[i + 1]) || ATRIBUTO.test(p[i + 1]) || (p[i + 2] === ',' && sinal(p[i + 3]))) continue
      return i
    }
    if (/^[\n.;:!?|)\]–—-]$/u.test(palavra) || /^(?:please|speaking|reading|for|to|over)$/u.test(palavra)) return i
    if (!posposto || CENA.test(palavra) || FALA.test(palavra) || ARTIGO.test(palavra) || NARRACAO.test(palavra) || !/^\p{L}+$/u.test(palavra)) return -1
  }
  return i === p.length ? i : -1
}

/** O gênero explícito vale mais que o timbre. Só sem ele "grave" aponta para a voz masculina da casa. */
export function generoDoNarradorPedido(texto: unknown): GeneroDoNarrador | null {
  const pedido = typeof texto === 'string' ? texto.replace(/[ \t]+/g, ' ').trim() : ''
  if (!pedido) return null
  let m = false, f = false, grave = false
  // Retire também a fala rejeitada para que outra regra não releia um termo dentro dela.
  const t = pedido.replace(ROTULO, (_, titulo: string, corpo: string) => {
    const palavras = corpo.toLowerCase().replace(/voice[ ‐‑-]over/gu, 'voiceover').match(/[\p{L}\p{M}]+|\d+s?/gu) || []
    if (palavras.every(atributoDoRotulo)) {
      m ||= palavras.some((s) => MASCULINO.test(s) || /^(?:man|homem|hombre)$/u.test(s))
      f ||= palavras.some((s) => FEMININO.test(s) || NARRADORA.test(s) || /^(?:woman|mulher|mujer)$/u.test(s))
      grave ||= palavras.some((s) => GRAVE.test(s))
    } else { m ||= generoColado(palavras, MASCULINO); f ||= generoColado(palavras, FEMININO) }
    return titulo
  })
  const frases = t.split(/(?<=[.!?])\s+|\n+/u).map((s) => s.trim()).filter(Boolean)
  const pontas = frases.length > 0 ? [frases[0], frases[frases.length - 1]] : []
  const linha = t.replace(/\s+/g, ' ')
  const pede = (g: GeneroDoNarrador) => PADROES[g].some((re) => re.test(linha)) || pontas.some((f) => marcadorDaPonta(f, g))
  m ||= pede('male')
  f ||= pede('female')
  const p = t.toLowerCase().replace(/[*_~\x60#]/g, ' ').replace(/voice[ -‐‑]over/gu, 'voiceover')
    .match(/[\p{L}\p{M}]+|\n|[^\s]/gu) || []
  for (let i = 0; i < p.length; i++) {
    if (!NARRACAO.test(p[i])) continue
    const inicio = inicioDaDescricao(p, i)
    if (inicio < 0) continue
    const fim = fimDaDescricao(p, i, p.slice(inicio, i).some(sinal))
    if (fim < 0) continue
    const descricao = p.slice(inicio, fim)
    m ||= descricao.some((s) => MASCULINO.test(s))
    f ||= descricao.some((s) => FEMININO.test(s)) || /^(?:sprecherin|erzählerin|vertelster|lektorka)$/u.test(p[i])
      || (NARRADORA.test(p[i]) && (descricao.length > 1 || /^[:,=]$/u.test(p[i + 1])))
    grave ||= descricao.some((s) => GRAVE.test(s))
  }
  if (m || f) return m === f ? null : m ? 'male' : 'female'
  return grave ? 'male' : null
}

/** O gênero de cada voz da OpenAI que a casa usa (alloy é neutra: nenhum pedido a aceita como a do gênero). */
export const GENERO_DA_VOZ_0112: Readonly<Record<string, GeneroDoNarrador | 'neutra'>> = {
  onyx: 'male', echo: 'male', fable: 'male', ash: 'male', ballad: 'male', verse: 'male',
  nova: 'female', shimmer: 'female', coral: 'female', sage: 'female',
  alloy: 'neutra',
}
export const VOZ_DO_GENERO_0112 = { male: 'onyx', female: 'nova' } as const

/** A voz que fala: a da persona, ou a do gênero pedido quando a da persona não é dele. */
export function vozComGenero<V extends string>(voz: V, genero: GeneroDoNarrador | null | undefined): V | (typeof VOZ_DO_GENERO_0112)[GeneroDoNarrador] {
  if (genero !== 'male' && genero !== 'female') return voz
  return GENERO_DA_VOZ_0112[voz] === genero ? voz : VOZ_DO_GENERO_0112[genero]
}

/** volta 3 [revisor 02/12: com a ElevenLabs ligada, "male" caía na Rachel]: o gênero das vozes ElevenLabs que as personas usam (lib/narration/personas.ts)
 *  e a voz ElevenLabs de cada gênero (Adam e Rachel, já da casa). Id fora da tabela não serve como do gênero. */
export const GENERO_DA_VOZ_ELEVEN_0112: Readonly<Record<string, GeneroDoNarrador>> = {
  '21m00Tcm4TlvDq8ikWAM': 'female', // Rachel
  EXAVITQu4vr4xnSDxMaL: 'female', // Bella
  pNInz6obpgDQGcFmaJgB: 'male', // Adam
  VR6AewLTigWG4xSOukaG: 'male', // Arnold
  ErXwobaYiN019PkySvjV: 'male', // Antoni
  TxGEqnHWrfWFTfGW9XjX: 'male', // Josh
}
export const VOZ_ELEVEN_DO_GENERO_0112 = { male: 'pNInz6obpgDQGcFmaJgB', female: '21m00Tcm4TlvDq8ikWAM' } as const
/** A voz ElevenLabs que fala: a da persona se já é do gênero pedido; senão a do gênero. Sem pedido: a da persona (ou nada). */
export function vozElevenComGenero(id: string | undefined, genero: GeneroDoNarrador | null | undefined): string | undefined {
  if (genero !== 'male' && genero !== 'female') return id
  return id && GENERO_DA_VOZ_ELEVEN_0112[id] === genero ? id : VOZ_ELEVEN_DO_GENERO_0112[genero]
}

/** A persona com a voz do gênero pedido (o resto igual), na OpenAI e na ElevenLabs. Sem pedido ou as duas vozes já do gênero: o MESMO objeto. */
export function personaComGenero<P extends { voice: string; elevenVoiceId?: string }>(persona: P, genero: GeneroDoNarrador | null | undefined): P {
  const voz = vozComGenero(persona.voice, genero)
  const eleven = vozElevenComGenero(persona.elevenVoiceId, genero)
  if (voz === persona.voice && eleven === persona.elevenVoiceId) return persona
  return { ...persona, voice: voz, elevenVoiceId: eleven } as P
}

/** O gênero assinado no claim (response.narration_gender); qualquer outra coisa = null (o de sempre). */
export function generoDoNarradorNoClaim(response: unknown): GeneroDoNarrador | null {
  const r = response && typeof response === 'object' ? (response as Record<string, unknown>) : null
  const g = r?.narration_gender
  return g === 'male' || g === 'female' ? g : null
}
