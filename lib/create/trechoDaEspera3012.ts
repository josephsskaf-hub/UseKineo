// A legenda pode chegar já limitada a 120 unidades. Uma borda sem pontuação
// nesse limite não comprova que a última palavra veio inteira.
export function trechoDaEspera(text: string, language: string, limit = 120): string {
  const value = text.trim()
  if (value.length < limit || (value.length === limit && /[\p{Sentence_Terminal}…]["'”’»）)]*$/u.test(value))) return value
  const locale = language === 'yue' ? 'zh-Hant' : language
  let end = 0
  if (typeof Intl.Segmenter === 'function') {
    for (const { index, segment } of new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(value)) {
      const boundary = index + segment.trimEnd().length
      if (boundary > limit || boundary === value.length) break
      end = boundary
    }
    if (end) return value.slice(0, end)
    for (const { index, segment, isWordLike } of new Intl.Segmenter(locale, { granularity: 'word' }).segment(value)) {
      if (index + segment.length >= limit) break
      if (isWordLike) end = index + segment.length
    }
  } else {
    const prefix = value.slice(0, limit)
    for (const match of prefix.matchAll(/\p{Sentence_Terminal}+["'”’»）)]*(?=\s|[^\p{L}]|$)|[。！？]/gu)) end = match.index + match[0].length
    if (end) return prefix.slice(0, end)
    end = prefix.search(/\s+\S*$/u)
  }
  return end > 0 ? value.slice(0, end) + '…' : '…'
}
