import { shortNarrationGuide } from '@/lib/shortNarrationGuide'
import { narrationWordCount } from '@/lib/textLanguage'

const copy = {
  en: ['words', 'For 15 seconds, aim for about', 'You can shorten the text before generating.', 'Edit script'],
  pt: ['palavras', 'Para 15 segundos, tente chegar perto de', 'Você pode encurtar o texto antes de gerar.', 'Editar roteiro'],
  es: ['palabras', 'Para 15 segundos, intenta usar unas', 'Puedes acortar el texto antes de generar.', 'Editar guion'],
  de: ['Wörter', 'Für 15 Sekunden empfehlen wir etwa', 'Du kannst den Text vor dem Erstellen kürzen.', 'Text bearbeiten'],
  fr: ['mots', 'Pour 15 secondes, visez environ', 'Vous pouvez raccourcir le texte avant la création.', 'Modifier le texte'],
  it: ['parole', 'Per 15 secondi, prova a usare circa', 'Puoi accorciare il testo prima di generare il video.', 'Modifica il testo'],
  ru: ['слов', 'Для 15 секунд лучше около', 'Текст можно сократить до создания.', 'Изменить текст'],
  he: ['מילים', 'ל-15 שניות כדאי בערך', 'אפשר לקצר את הטקסט לפני היצירה.', 'עריכת התסריט'],
  nl: ['woorden', 'Voor 15 seconden kun je mikken op ongeveer', 'Je kunt de tekst inkorten voor je de video maakt.', 'Tekst bewerken'],
  pl: ['słów', 'Na 15 sekund najlepiej około', 'Możesz skrócić tekst przed stworzeniem filmu.', 'Edytuj tekst'],
}

export function ShortSpeechHint({ ui, language, duration, script, onEdit }: {
  ui: string
  language: string
  duration: number
  script: string
  onEdit?: () => void
}) {
  if (duration !== 15) return null
  const words = narrationWordCount(script, language)
  const { max } = shortNarrationGuide(language)
  if (words <= max) return null
  const [unit, target, hint, edit] = copy[ui as keyof typeof copy] ?? copy.en
  return <div data-short-speech="" style={{ padding: '10px 14px', lineHeight: 1.5, fontSize: 14, borderInlineStart: '3px solid #efa446', background: 'rgba(239,164,70,.09)', borderRadius: 8 }}>
    <span role="status"><strong>{words} {unit}.</strong> {target} {max} {unit}. {hint}</span>
    {onEdit && <button type="button" className="cx-acao" style={{ textDecoration: 'underline', marginInlineStart: 6 }} onClick={onEdit}>{edit}</button>}
  </div>
}
