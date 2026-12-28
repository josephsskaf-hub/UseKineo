import { refusalWord, type SexualContentDecision, type SexualContentMatch } from './sexualContent'

/** Não espalhar a decisão inteira em analytics. O intervalo pertence só à caixa. */
export function refusalEvent(decision: SexualContentDecision, surface: 'studio' | 'studio_simple', consecutive: number) {
  return {
    surface, version: decision.version, named_person: decision.namedPerson,
    word: decision.match ? refusalWord(decision.match) : '', consecutive,
  }
}

/** Foco dentro do gesto, inclusive no iOS. A página e a área de texto rolam separadamente.
 * Medir a linha real com a mesma quebra de texto, sem escrever no valor nem perder o undo. */
export function selectRefusedWord(box: HTMLTextAreaElement | null, match: SexualContentMatch | null) {
  if (!box || !match) return
  box.focus({ preventScroll: true })
  box.setSelectionRange(match.start, match.end)
  box.scrollIntoView({ block: 'center', inline: 'nearest' })
  if (box.scrollHeight <= box.clientHeight) return

  const style = getComputedStyle(box)
  const mirror = document.createElement('div')
  Object.assign(mirror.style, {
    position: 'fixed', top: '0', left: '0', visibility: 'hidden', pointerEvents: 'none',
    boxSizing: 'border-box', width: box.clientWidth + 'px', padding: style.padding,
    font: style.font, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing,
    wordSpacing: style.wordSpacing, textIndent: style.textIndent, tabSize: style.tabSize,
    whiteSpace: style.whiteSpace, overflowWrap: style.overflowWrap, wordBreak: style.wordBreak,
    direction: style.direction, textTransform: style.textTransform,
  })
  mirror.textContent = box.value.slice(0, match.start)
  const word = document.createElement('span')
  word.textContent = match.text
  mirror.append(word, box.value.slice(match.end))
  document.body.append(mirror)
  const top = word.offsetTop - (box.clientHeight - word.offsetHeight) / 2
  mirror.remove()
  box.scrollTop = Math.max(0, top)
}
