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
  '(?:please )?(?:(?:the (?:film|video) (?:should )?)?(?:finish|ends?|close)(?: the (?:film|video))? (?:with|on)|(?:at the end|finally),?(?: (?:show|add|display))?|ending:|fade to black, then)',
  '(?:(?:o v[ií]deo |o filme )?(?:finalize|termin[ea]r?|encerre|finalizar|acabe) (?:com|em)|(?:no|ao) (?:final|fim),?(?: (?:mostre|exiba))?)',
  '(?:termina|terminar|finaliza|acaba|cierra) con|al final,?(?: muestra)?|(?:terminer|finir|termine[rz]?|finis) (?:par|avec)',
  'à la fin,?|am ende,?|(?:ende|beende(?: den film)?) mit|(?:termina|chiudi|concludi) con|alla fine,?|в конце,?|في النهاية،?',
  'sluit af met|eindig met|zakończ (?:film )?na|na końcu,?|(?:tutup|akhiri) dengan|en son,?|最後に|最后用',
].join('|')
const tela = 'black (?:title )?screen|black with the title|title (?:screen|card)|title|t[ií]tulo|titre|titel|tela (?:preta|de t[ií]tulo)|pantalla (?:negra|de t[ií]tulo)|[ée]cran noir|schwarze[rnms]? (?:bildschirm|tafel)|schermata nera|ч[её]рный экран|شاشة سوداء'
const mostra = '(?:displaying|showing)(?: the (?:following )?text)?|reading|saying|(?:that )?(?:says|reads)|text|(?:with|and)(?: (?:the )?(?:following )?(?:text|words|title))?|com(?: o texto| os dizeres| a frase| o título)?|escrit[oa]|dizendo|mostrando|con(?: el texto| la frase)?|que diga|avec(?: le texte)?|affichant|mit(?: dem text)?|con la scritta|с текстом|يظهر|に'
const artigo = '(?:(?:a|an|the|o|uma?|una?|un[eo]?|el|le|dem|ein(?:em|en|er)?) )?'
const cabecalho = new RegExp([
  String.raw`(?:^|[.!?。！？;\n][ \t]*|,[ \t]+(?=(?:${comando})))(?:- |\*\*|\[|scene \d+: )?`,
  String.raw`(?:(?:(?:${comando}|show|add|display|include|insert|use) )?${artigo}(?:black )?(?:${fim})|(?:${comando}) ${artigo}(?:${tela}))`,
  String.raw`(?: (?:${mostra}))?[ \t]*(?:[:：](?:\*\*)?|[-–—] |(?=["'“‘«„「『\n])|(?<=(?:escrit[oa]|words) ))[ \t]*`,
].join(''), 'iu')
const imagem = /schlussbild|片尾(?!卡)|结尾画面|最後の画面|마지막 화면|loppukuva|slutbild|sluttbilde|zárókép/iu
const recusa = /^(?:none|no(?: thanks| end card)?|n\/?a|nothing|not (?:needed|required)|skip(?: it)?|yes|optional|tbd|nenhum[ao]?|n[aã]o|nada|ningun[oa]?|nein|keine?s?|aucune?|non|nessun[oa]?|geen|brak|нет|なし|无|無|없음|\d+ ?(?:s|sec\w*|segundos?))[.!]?$/iu
const evitar = /(?:^|\n)[ \t]*(?:avoid|do not|don['’]t|negative prompt|without|no|evit[ea]|n[aã]o|sem|sin|kein\w*|sans)(?!\p{L})[^\n.!?]*[:：][^:：.!?]*$/iu
const rotulo = /^[\p{L}][\p{L}\p{M} \d_-]{0,30}[:：](?!\/\/)/u
const semTexto = /\b(?:no (?:on[- ]screen )?text|without text|sem texto|sin texto|sans texte|kein text|ohne text|senza testo)\b|без текста|بدون نص/iu
const instrucao = /^(?:fade (?:to|out)|no (?:captions?|subtitles?)|(?:voice[ -]?over|narrat(?:ion|or)|legendas?|subtitles?|captions?|cta|music|audio|scene|cena|visual|style|camera)\s*:|(?:show|add|include|insert|use|write|display|mostre|adicione|escreva) (?:a |the |uma? |my |your )|(?:the |your |my )?(?:channel name|logo|title|text|slogan)(?: here)?$)/iu
const pares: Record<string, string> = { '"': '"', "'": "'", '“': '”', '‘': '’', '«': '»', '„': '“', '「': '」', '『': '』' }

export function letras2812(linhas: string[]) { return Array.from(linhas.join('')).length }
export function linhasDaTela2812(valor: unknown): string[] | null {
  if (!Array.isArray(valor) || !valor.length || valor.length > 3) return null
  if (!valor.every(l => typeof l === 'string' && l.trim() && Array.from(l).length <= 60 &&
    !/[<>\[\]\p{Cc}\u2028\u2029]/u.test(l) && !instrucao.test(l) && !recusa.test(l) && !semTexto.test(l))) return null
  return letras2812(valor) <= 120 ? valor : null
}

export function separarTela2812(original: string, casa: boolean, modo: Modo = TELA_DO_FIM_2812) {
  const sem = { pedido: original, linhas: null }
  if (!telaLigada2812(casa, modo)) return sem
  const texto = original.replace(/\r\n?/g, '\n').trim()
  const sufixo = /(?:^|[.!?;\n] *)["“]([^"”\n]+)["”] in (?:white )?(?:letters|text) at the end[.!]?$/iu.exec(texto)
  const inicio = sufixo ?? cabecalho.exec(texto)
  if (!inicio) return sem
  const antes = texto.slice(0, inicio.index + (/^[.!?。！？]/.test(inicio[0]) ? 1 : 0)).trimEnd()
  if ((sufixo && cabecalho.test(antes)) || evitar.test(antes) || /(?:opening|intro|title of the film|in[ií]cio|abertura|cut to)\s*[:.‒—-]?\s*$/iu.test(antes)) return sem
  const resto = sufixo ? '"' + sufixo[1] + '"' : texto.slice(inicio.index + inicio[0].length)
  if (cabecalho.test(resto)) return sem
  let sobra = resto.trimStart()
  const lidas: string[] = []
  if (pares[sobra[0]]) {
    while (pares[sobra[0]] && lidas.length <= 3) {
      const ate = sobra.indexOf(pares[sobra[0]], 1)
      if (ate < 1) return sem
      lidas.push(...sobra.slice(1, ate).split('\n').map(l => l.trim()))
      sobra = sobra.slice(ate + 1).replace(/^[ \t]*[.,;]?[ \t]*/, '')
      if (!sobra.startsWith('\n') || !pares[sobra.trimStart()[0]]) break
      sobra = sobra.trimStart()
    }
    if (/^(?:while |and )?(?:the )?narrator/iu.test(sobra)) return sem
  } else {
    if (imagem.test(inicio[0])) return sem
    const partes = sobra.split('\n'), mesma = !resto.startsWith('\n')
    for (const [i, parte] of partes.entries()) {
      const l = parte.trim()
      if ((i && mesma) || rotulo.test(l) || semTexto.test(l)) break
      if (!l && lidas.length === 2 && /\bby /iu.test(lidas[1]) && /^\p{Lu}/u.test(partes[i + 1])) continue
      if (!l) break
      if (/[,(“"«「『]|(?:(?<!(?:^|[^\p{L}\d])\p{Lu})\.|[!?])\s+\S/u.test(l) /* o ponto de "B.A.D. INTENTIONS" e o de "J. Stone" não fecham frase */ || /^(?:our |your |the |my )?(?:logo|brand name|call to action|watermark|subtitles?|we hear|ouvimos|on entend)\b/iu.test(l)) return sem
      if (!/^(?:[\p{Lu}\p{Lt}\p{Lo}\d]|@[\p{L}\d_])/u.test(l) && !/^(?:https?:\/\/|[\w.-]+\.[a-z]{2,}(?:\/|$))/iu.test(l) && !(i && /^(?:by|por|par) \p{Lu}/u.test(l))) return sem
      lidas.push(l)
      sobra = partes.slice(i + 1).join('\n')
      if (lidas.length > 3) return sem
    }
  }
  if (inicio[0].includes('[') && lidas[0]?.endsWith(']')) lidas[0] = lidas[0].slice(0, -1)
  const linhas = linhasDaTela2812(lidas)
  if (linhas && /(?:narrat|voice[- ]?over|says?|diz|narrador|locu[cç][aã]o)/iu.test(antes) &&
    linhas.some(t => /^(?:subscribe|follow|like|join|inscreva|siga|curta|suscr[ií]bete)\b/iu.test(t) && antes.toLowerCase().includes(t.toLowerCase()))) return sem
  return linhas ? { linhas, pedido: [antes, sobra.trim()].filter(Boolean).join('\n\n') } : sem
}

export function telaDoFim2812(pedido: string): string[] | null {
  return separarTela2812(pedido, false, 'public').linhas
}

// A ideia de elenco viaja truncada. Na narração pronta, ela contém só a direção.
// Preserve o pedido integral apenas enquanto o roteiro aprovado ainda corresponde a ele.
export function originalComTela2812(ref: { ideia: string; roteiro: string; pronta?: boolean } | null, roteiro: string, plano: string | null, editada?: { origem: object; roteiro: string } | null) {
  const original = ref && (ref.roteiro === roteiro || (editada?.origem === ref && editada.roteiro === roteiro)) && (ref.pronta ? plano : ref.ideia)
  return original && telaDoFim2812(original) ? { pedido_com_tela_2812: original } : {}
}

type Pedido = { prompt?: string; original_idea?: string; dialogue_idea?: string; pedido_com_tela_2812?: unknown }
export function prepararTela2812(body: Pedido, inteiro: string | null, casa: boolean, gravada?: unknown) {
  if (!telaLigada2812(casa)) return null
  const bruto = [body.pedido_com_tela_2812, inteiro ?? body.original_idea, body.dialogue_idea, body.prompt]
    .find((t): t is string => typeof t === 'string' && !!telaDoFim2812(t))
  const salvas = linhasDaTela2812(gravada)
  if (!bruto) return salvas ? { linhas: salvas, limpo: body, inteiro } : null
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
