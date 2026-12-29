type Modo = 'off' | 'internal' | 'public'
export const TELA_DO_FIM_2812: Modo = 'internal'
export function telaLigada2812(casa: boolean, modo: Modo = TELA_DO_FIM_2812) {
  return modo === 'public' || (modo === 'internal' && casa === true)
}

// O cabeçalho precisa iniciar uma instrução. Uma tela mencionada dentro da história não basta.
const fim = [
  'end(?:ing)?[ -]?(?:card|screen|title)|(?:final|closing) (?:title(?: card| screen)?|screen|card|slide)',
  '(?:tela|cart[aã]o|t[ií]tulo) (?:final|de encerramento)|(?:pantalla|tarjeta|cartela|t[ií]tulo) (?:final|de cierre)',
  '(?:[ée]cran|carton|titre) (?:final|de fin|de cl[ôo]ture)|(?:schermata|cartello|titolo) (?:finale|di chiusura)',
  'schluss(?:bild|tafel|titel|karte)|end(?:bildschirm|karte|tafel)|eind(?:kaart|scherm|titel)|karta końcowa|ekran końcowy',
  'финальн(?:ый (?:титр|экран)|ая заставка)|заключительный титр|фінальний екран|son ekran|kapanış (?:kartı|ekranı)',
  'شاشة (?:النهاية|ختامية)|بطاقة (?:النهاية|ختامية)|अंतिम (?:स्क्रीन|कार्ड)|आखिरी स्क्रीन|শেষ পর্দা|آخری اسکرین',
  'layar (?:akhir|penutup)|kartu penutup|màn hình (?:cuối|kết thúc)|skrin akhir|หน้าจอสุดท้าย',
  '片尾(?:字幕|画面|畫面|卡)?|结尾画面|エンドカード|最後の画面|엔딩 카드|마지막 화면|מסך סיום',
  'ecran final|τελική οθόνη|závěrečná karta|záverečná karta|краен екран|završni ekran|končni zaslon|zárókép',
  'loppukuva|slutbild|slutskærm|sluttbilde|sluttskjerm|eindskerm',
].join('|')
const comando = [
  '(?:please )?(?:(?:finish|end|close)(?: the (?:film|video))? (?:with|on)|(?:at the end|finally),?(?: (?:show|add|display))?|cut to)',
  '(?:show|add|display|include|insert|use)(?= (?:(?:a|an|the) )?(?:black )?(?:end|final|closing))',
  '(?:(?:finalize|termine|terminar|encerre|finalizar|acabe) (?:com|em)|(?:no|ao) final,? *(?:mostre|exiba)?)',
  '(?:termina|terminar|finaliza|acaba|cierra) con|al final,? *(?:muestra)?|(?:terminer|finir|termine[rz]?|finis) (?:par|avec)',
  'à la fin,?|am ende,?|(?:ende|beende) mit|(?:termina|chiudi|concludi) con|alla fine,?|в конце,?|في النهاية،?',
  'sluit af met|eindig met|zakończ (?:film )?na|na końcu,?|(?:tutup|akhiri) dengan|en son,?|最後に|最后用',
].join('|')
const tela = 'black (?:title )?screen|title (?:screen|card)|tela (?:preta|de t[ií]tulo)|pantalla (?:negra|de t[ií]tulo)|[ée]cran noir|schwarze[rms]? (?:bildschirm|tafel)|schermata nera|ч[её]рный экран|شاشة سوداء'
const mostra = '(?:displaying|showing)(?: the (?:following )?text)?|reading|saying|that (?:says|reads)|with(?: the (?:following )?text)?|com(?: o texto| os dizeres)?|escrito|dizendo|mostrando|escrita|con(?: el texto)?|que diga|avec(?: le texte)?|affichant|mit(?: dem text)?|con la scritta|с текстом|يظهر|に'
const cabecalho = new RegExp([
  String.raw`(?:^|[.!?。！？;\n][ \t]*|,[ \t]+(?=(?:${comando})))`,
  String.raw`(?:(?:${comando})[ \t]+)?(?:(?:a|an|the|uma?|una?|un[eo]?|ein(?:em|en|er)?) )?`,
  String.raw`(?:(?:black )?(?:${fim})|(?:${tela}))[ \t]*(?:(?:${mostra})[ \t]*)?(?=[:："'“‘«„「『\n])`,
].join(''), 'iu')
const semTexto = /\b(?:no (?:on[- ]screen )?text|without text|sem texto|sin texto|sans texte|kein text|ohne text|senza testo)\b|без текста|بدون نص/iu
const instrucao = /^(?:fade (?:to|out)|no (?:captions?|subtitles?)|(?:voice[ -]?over|narrat(?:ion|or)|legendas?|subtitles?|captions?|cta|music|audio|scene|cena|visual|style|camera)\s*:|(?:show|add|include|insert|use|write|display|mostre|adicione|escreva) (?:a |the |uma? |my |your )|(?:the |your |my )?(?:channel name|logo|title|text|slogan)(?: here)?$)/iu
const pares: Record<string, string> = { '"': '"', "'": "'", '“': '”', '‘': '’', '«': '»', '„': '“', '「': '」', '『': '』' }

export function letras2812(linhas: string[]) { return Array.from(linhas.join('')).length }
export function linhasDaTela2812(valor: unknown): string[] | null {
  if (!Array.isArray(valor) || !valor.length || valor.length > 3) return null
  if (!valor.every(l => typeof l === 'string' && l.trim() && Array.from(l).length <= 60 &&
    !/[<>\[\]\p{Cc}\u2028\u2029]/u.test(l) && !instrucao.test(l) && !semTexto.test(l))) return null
  return letras2812(valor) <= 120 ? valor : null
}

export function separarTela2812(original: string, casa: boolean, modo: Modo = TELA_DO_FIM_2812) {
  const sem = { pedido: original, linhas: null }
  if (!telaLigada2812(casa, modo)) return sem
  const texto = original.replace(/\r\n?/g, '\n').trim()
  const inicio = cabecalho.exec(texto)
  if (!inicio || semTexto.test(texto)) return sem
  const antes = texto.slice(0, inicio.index + (/^[.!?。！？]/.test(inicio[0]) ? 1 : 0)).trimEnd()
  const resto = texto.slice(inicio.index + inicio[0].length).replace(/^[:：]?[ \t]*/, '')
  const [bloco, ...depois] = resto.split(/\n[ \t]*\n/)
  if (depois.length && !new RegExp(fim, 'iu').test(inicio[0]) && !new RegExp(comando, 'iu').test(inicio[0])) return sem
  if (cabecalho.test(resto) || /(?:opening|intro|title of the film|in[ií]cio|abertura)\s*[:.—-]?\s*$/iu.test(antes)) return sem
  let literal = bloco.trim()
  const fecha = pares[literal[0]]
  if (fecha && literal.indexOf(fecha, 1) >= literal.length - 2) {
    if (literal.endsWith(fecha + '.')) literal = literal.slice(0, -1)
    if (literal.endsWith(fecha)) literal = literal.slice(1, -1)
  }
  const linhas = linhasDaTela2812(literal.split('\n').map(l => {
    const t = l.trim(), par = pares[t[0]]
    return !par ? t : t.endsWith(par) && t.indexOf(par, 1) === t.length - 1 ? t.slice(1, -1) : ''
  }))
  if (linhas && /(?:narrat|voice[- ]?over|says?|diz|narrador|locu[cç][aã]o)/iu.test(antes) &&
    linhas.some(t => /^(?:subscribe|follow|like|join|inscreva|siga|curta|suscr[ií]bete)\b/iu.test(t) && antes.toLowerCase().includes(t.toLowerCase()))) return sem
  return linhas ? { linhas, pedido: [antes, ...depois].filter(Boolean).join('\n\n') } : sem
}

export function telaDoFim2812(pedido: string): string[] | null {
  return separarTela2812(pedido, false, 'public').linhas
}

// A ideia de elenco viaja truncada. Na narração pronta, ela contém só a direção.
// Preserve o pedido integral apenas enquanto o roteiro aprovado ainda corresponde a ele.
export function originalComTela2812(ref: { ideia: string; roteiro: string; pronta?: boolean } | null, roteiro: string, plano: string | null) {
  const original = ref?.roteiro === roteiro && (ref.pronta ? plano : ref.ideia)
  return original && telaDoFim2812(original) ? { pedido_com_tela_2812: original } : {}
}

type Pedido = { prompt?: string; original_idea?: string; dialogue_idea?: string; pedido_com_tela_2812?: unknown }
export function prepararTela2812(body: Pedido, inteiro: string | null, casa: boolean) {
  if (!telaLigada2812(casa)) return null
  const bruto = [body.pedido_com_tela_2812, inteiro, body.original_idea, body.dialogue_idea, body.prompt]
    .find((t): t is string => typeof t === 'string' && !!telaDoFim2812(t))
  if (!bruto) return null
  const { linhas, pedido } = separarTela2812(bruto, casa)
  const limpar = (t: string) => t === bruto ? pedido : bruto.startsWith(t) ? pedido.slice(0, t.length) : separarTela2812(t, casa).pedido
  const limpo = { ...body }
  delete limpo.pedido_com_tela_2812
  for (const campo of ['prompt', 'original_idea', 'dialogue_idea'] as const) {
    const t = body[campo]
    if (typeof t === 'string') limpo[campo] = limpar(t)
  }
  return { linhas, limpo, inteiro: inteiro && limpar(inteiro) }
}
