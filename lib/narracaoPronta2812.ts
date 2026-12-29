// OBRA 34 — extrair por posição. Nada de normalizar, traduzir ou corrigir o que está entre aspas.
// Os códigos vão também para script_written: 1 = aspas, 2 = dois pontos, 3 = cena a cena.
export type NarracaoPronta2812 = { fala: string; direcao: string; fora?: string; como: 1 | 2 | 3 }

const rotulos = [
  'exact script|script|narration|narrator(?: says| reads)?|voice[ ‑–-]?over|v\\.?o\\.?|read this|say exactly',
  'guion(?: exacto)?|guión(?: exacto)?|narración|voz en off|narrador(?:a)?(?: dice| lee)?|lee esto|di exactamente',
  'roteiro(?: exato)?|narração|locução|voz em off|narrador(?:a)?(?: diz| lê)?|leia (?:isto|isso)|diga exatamente',
  'voix[ -]?off|narrateur(?: dit| lit)?|narratrice(?: dit| lit)?|lis ceci|dites exactement|texte à lire|scénario',
  'sprechertext|erzähler(?:in)?(?: sagt| liest)?|off[ -]?text|skript|drehbuch|lies das|sag genau',
  'copione|sceneggiatura|narrazione|voce (?:narrante|fuori campo)|narratore(?: dice| legge)?|leggi questo|di[’\'] esattamente',
  'verteller(?: zegt| leest)?|verteltekst|vertelling|spreektekst|lees dit|zeg precies',
  'scenariusz|narracja|lektor(?: mówi| czyta)?|tekst lektora|przeczytaj to|powiedz dokładnie',
  'сценарий|закадровый (?:текст|голос)|голос за кадром|диктор(?: говорит| читает)?|рассказчик(?: говорит| читает)?|повествование|прочитай это|скажи точно',
  'senaryo|anlatım|seslendirme(?: metni)?|anlatıcı(?: diyor| okur)?|bunu oku|aynen söyle',
  'naskah|narasi|sulih suara|narator(?: berkata| membaca)?|baca ini|katakan persis',
  'स्क्रिप्ट|पटकथा|वाचन|कथावाचन|कथावाचक(?: कहता है| पढ़ता है)?|वॉइस[ -]?ओवर|वॉयस[ -]?ओवर|यह पढ़ें|ठीक यही कहें',
  'النص(?: الحرفي)?|السيناريو|نص التعليق الصوتي|التعليق الصوتي|تعليق صوتي|السرد|الراوي(?: يقول| يقرأ)?|(?:يقول|يقرأ) الراوي|اقرأ هذا|قل بالضبط',
].join('|')
const marca = new RegExp(
  '(?<![\\p{L}\\p{M}\\p{N}_])(?:' + rotulos + ')(?![\\p{L}\\p{M}\\p{N}_])' +
  '[ \\t*_]*(?:[:：][*_]*\\s*|(?:[–—-]\\s*)?(?=["“„‟«»‹‘‚\\x27「『＂]))', 'giu')

const pares: Record<string, string> = {
  '"': '"', "'": "'", '“': '”', '„': '“”', '‟': '”', '‘': '’', '‚': '‘’',
  '«': '»', '»': '«', '‹': '›', '「': '」', '『': '』', '＂': '＂',
}
function fechaAspas(texto: string, inicio: number): number {
  const abre = texto[inicio]
  let nivel = 1
  for (let i = inicio + 1; i < texto.length; i++) {
    const c = texto[i]
    if (texto[i - 1] === '\\') continue
    if (pares[abre].includes(c)) {
      if ((c === "'" || c === '’') && /[\p{L}\p{M}\p{N}]/u.test(texto[i + 1] ?? '')) continue
      if (--nivel === 0) return i
    } else if (c === abre) nivel++
  }
  return -1
}

const ordens = [
  'show|include|use|do not|don’t|don\'t|finish|add|end with|cut to|avoid|display',
  'muestra|muestre|incluye|utiliza|usa|no inventes|termina|mostre|inclua|utilize|não invente|termine',
  'montre[rz]?|incluez|utilisez|ne pas|zeige?|verwende|füge|mostra|includi|toon|gebruik',
  'pokaż|użyj|dodaj|покажи(?:те)?|добавь|используй(?:те)?|göster|kullan|tampilkan|gunakan',
  'दिखाएं|दिखाएँ|जोड़ें|اعرض|أظهر|استخدم|لا تضف',
].join('|')
const ordem = new RegExp('(?:^|(?<=[.!?؟।;…])\\s+|\\r?\\n\\s*)[-*# ]*(?:' + ordens + ')(?=\\s|:)', 'iu')
const titulo = /(?:^|\s+)[*#-]*\s*(?:(?:format|aspect ratio|shot list|style|music|sound|audio|visuals?|footage|shots?|camera|lighting|text|title|captions?|on[- ]screen text|subtitles?|sfx|música|estilo|imagens|visuais|musique|bild|musik|immagini|muzyka|музыка|müzik|musik|संगीत|الموسيقى)|(?:scene|cena|escena|scène|szene|scena|scène|сцена|sahne|adegan|दृश्य|المشهد)\s*\d+)\s*[*]*[:：]/iu
const cabecalho = /\r?\n[ \t]*(?:#{1,6}\s+|(?:[-*•]\s*)?[\p{L}\p{N}][\p{L}\p{M}\p{N} _/-]{0,38}[:：](?!\d)|(?:scene|cena|escena|scène|szene|scena|сцена|sahne|adegan|दृश्य|المشهد)\s*\p{N}+(?![\p{L}\p{N}]))/iu
const personagem = /(?:^|\n|[.!?]\s+)\s*[-–—]?\s*\p{L}[\p{L}\p{M}'’-]{1,24}(?: \p{L}[\p{L}\p{M}'’-]+)?\s*[:：]/u
const exemplo = /(?:example|sample|style|like this|reference|ejemplo|estilo|exemplo|exemple|beispiel|esempio|voorbeeld|przykład|пример|örnek|contoh|उदाहरण|مثال|lyrics|letra da música|song|caption|post|title|subtitles?|on[- ]screen|screen text|título|legenda|texto (?:na|de) tela|dialogue|diálogo|do not read|don't read)(?![\p{L}\p{M}])[^.!?\n]{0,60}$/iu
const encomenda = /(?:write|generate|rewrite|create|escreva|escribe|crie|redacta|no|without|sem|sin|não leia|don't use|do not use)\s+(?:(?:a|the|an|short|new|um|un|uma|this|my|your|a new)\s+){0,3}$/iu
const instrucao = /^(?:write|create|make|generate|tell a story|describe|talk about|start with|escreva|crie|escribe|wide shot|close[- ]up|camera|lyrics?|caption|title|on[- ]screen text|example|style|dialogue|scene\s*\d|cena\s*\d)\b/iu

const palavras = (s: string) => s.split(/\s+/u).filter(w => /[\p{L}\p{N}]/u.test(w))
// Uma referência dentro de uma frase pode ser uma hora, um resultado ou um versículo.
const relogio = '(?:\\d{1,2}:)?\\d{1,2}:[0-5]\\d'
const faixa = relogio + '(?:[ \\t]*[-–—][ \\t]*' + relogio + ')?'
// No começo da linha só conta como tempo do filme o que cabe num filme: "0:05 – 0:12" sai; "05:30 and the street is empty" é a história, e fica.
const doFilme = '(?:\\d{1,2}:)?0?[0-3]:[0-5]\\d', faixaDoFilme = doFilme + '(?:[ \\t]*[-–—][ \\t]*' + doFilme + ')?(?!\\d)'
const tempo = new RegExp('^[ \\t]*' + faixaDoFilme + '(?![ \\t]*[ap]\\.?m\\b)(?=[ \\t:|–—-]|$)[ \\t]*[:|–—-]?[ \\t]*' +
  '|(?:\\[[ \\t]*' + faixa + '[ \\t]*\\]|\\([ \\t]*' + faixa + '[ \\t]*\\)):?', 'gimu')
export function semTempos2812(pedido: string) {
  const busca = new RegExp(marca)
  let limpo = '', cursor = 0
  while (busca.exec(pedido)) {
    const i = busca.lastIndex, aspas = !!pares[pedido[i]], inicio = i + Number(aspas)
    const bloco = pedido.slice(inicio)
    const fim = aspas ? fechaAspas(pedido, i) : inicio + Math.min(bloco.length, ...[titulo, marca].map(re => bloco.search(re)).filter(i => i >= 0))
    const ate = fim < inicio ? pedido.length : fim
    limpo += pedido.slice(cursor, inicio) + pedido.slice(inicio, ate).replace(tempo, ' ')
    cursor = busca.lastIndex = ate
  }
  return limpo + pedido.slice(cursor)
}

export function narracaoPronta2812(pedido: string): NarracaoPronta2812 | null {
  const falas: string[] = [], resto: string[] = []
  let cursor = 0, aspas = false
  // Regex local: uma busca seguinte nunca herda o lastIndex deste pedido.
  const busca = new RegExp(marca)
  for (let m; (m = busca.exec(pedido));) {
    const antes = pedido.slice(cursor, m.index)
    // Sem um fim inequívoco entre duas falas, não mova uma frase do meio para o final.
    if (falas.length && !aspas && antes.trim() && titulo.exec(antes.trim())?.index !== 0 && !/^scene\s+\d+$/i.test(antes.trim())) return null
    if (exemplo.test(antes) || encomenda.test(antes)) return null
    const inicio = busca.lastIndex
    aspas = !!pares[pedido[inicio]]
    let fim: number
    if (aspas) {
      fim = fechaAspas(pedido, inicio)
      if (fim < 0) return null
    } else {
      const bloco = pedido.slice(inicio)
      fim = inicio + Math.min(...[ordem, titulo, cabecalho, marca].map(re => {
        const pos = bloco.search(re)
        return pos < 0 ? bloco.length : pos
      }))
    }
    const fala = pedido.slice(inicio + Number(aspas), fim).trim()
    if (!fala || fala.search(tempo) >= 0 || personagem.test(fala) || instrucao.test(fala)) return null
    falas.push(fala)
    resto.push(antes)
    cursor = busca.lastIndex = fim + Number(aspas)
  }
  if (!falas.length) return null
  const fala = falas.join(' ')
  const sobra = pedido.slice(cursor).trim()
  const fora = aspas ? '' : sobra.slice(0, titulo.exec(sobra)?.index).trim()
  if (palavras(fala).length < 8 || palavras(fora).length > palavras(fala).length) return null
  resto.push(sobra)
  return { fala, ...(fora && { fora }), direcao: resto.map(t => t.trim()).filter(Boolean).join('\n'), como: falas.length > 1 ? 3 : aspas ? 1 : 2 }
}
