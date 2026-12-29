import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

const chave = 'kineo:parada-editor:2812'
type Parada = { dono: string; motivo: string; idioma: string; assinante: boolean; aviso: string; rascunho: GuestFilmDraft }

// O limite de envio não pode impedir a edição do próprio excesso.
function editavel(r: GuestFilmDraft) {
  return typeof r?.text === 'string' && validEditorFilmDraft({ ...r, text: '' })
}

export function guardarParada(p: Parada, destino: string): boolean {
  try {
    if (!editavel(p.rascunho)) return false
    const s = window.sessionStorage
    s.removeItem('kineo:studio:go:v1')
    const valor = JSON.stringify({ ...p, destino, em: Date.now(), pagina: performance.timeOrigin })
    s.setItem(chave, valor)
    return s.getItem(chave) === valor
  } catch { return false }
}

export function consumirParada(dono: string | null): Parada | null {
  try {
    const s = window.sessionStorage, raw = s.getItem(chave)
    if (!raw) return null
    s.removeItem(chave)
    const p = JSON.parse(raw)
    // O Next troca de tela no mesmo documento. Outra aba pode herdar uma cópia do storage, mas tem outro relógio.
    return dono && p?.dono === dono && p.pagina === performance.timeOrigin &&
      p.destino === window.location.pathname + window.location.search && !window.location.hash &&
      Number.isFinite(p.em) && p.em <= Date.now() && Date.now() - p.em < 90_000 &&
      typeof p.aviso === 'string' && (motivosDeEdicao.has(p.motivo) || ['fala_curta_cliente','semInteiro','semGuarda','narracaoPronta','script_already_fits'].includes(p.motivo)) &&
      typeof p.idioma === 'string' && /^[a-z]{2}$/.test(p.idioma) &&
      typeof p.assinante === 'boolean' && editavel(p.rascunho) ? p : null
  } catch { return null }
}

export const motivosDeEdicao = new Set([
  'analyze_empty_prompt', 'generate_empty_prompt', 'analyze_prompt_empty', 'analyze_prompt_too_long', 'analyze_not_ok',
  'analyze_threw', 'analyze_timeout_50s', 'script_timeout_before_dispatch', 'scene_plan_timeout_before_dispatch', 'cinematic_prompt_too_long',
])

// As recusas que já chegam traduzidas e os prazos da tela conservam a própria frase.
export function avisoDaParada(frase: string, idioma: string) {
  const i = ['pt','es','de','fr','it','ru','he','nl','pl'].indexOf(idioma)
  // A análise de instruções pode responder na língua da narração em vez da língua da tela.
  const pedido = /^(Your request asks for|Seu pedido menciona|Tu solicitud menciona)/.test(frase)
  const roteiro = /^(This looks like a video request|Este texto parece (um pedido|una solicitud))/.test(frase)
  const n = frase.match(/[\d,]*\d/g) ?? []
  if (i < 0) {
    if (pedido && !frase.startsWith('Your')) return `You asked for ${n[0]} s and selected ${n[1]} s. Review the duration or adjust your request. Nothing was charged.`
    if (roteiro && !frase.startsWith('This')) return 'Paste only the narration to keep your words, or choose AI structuring for the video request. Nothing was charged.'
    return frase
  }
  if (/^Could not analyze (topic|that idea)\./.test(frase)) return [
    'Não foi possível analisar a ideia. Tente de novo.', 'No se pudo analizar la idea. Inténtalo de nuevo.', 'Die Idee konnte nicht analysiert werden. Versuche es erneut.',
    'Impossible d’analyser l’idée. Réessayez.', 'Non è stato possibile analizzare l’idea. Riprova.', 'Не удалось проанализировать идею. Попробуйте ещё раз.',
    'לא הצלחנו לנתח את הרעיון. נסו שוב.', 'De analyse van je idee is mislukt. Probeer het opnieuw.', 'Nie udało się przeanalizować pomysłu. Spróbuj ponownie.',
  ][i]
  if (/^(Type an idea first|Please describe your video idea|The idea box reached us empty)/.test(frase)) return [
    'Escreva sua ideia antes de gerar.', 'Escribe tu idea antes de generar.', 'Gib zuerst deine Idee ein.', 'Saisissez d’abord votre idée.', 'Scrivi prima la tua idea.',
    'Сначала введите идею.', 'קודם כתבו את הרעיון.', 'Vul eerst je idee in.', 'Najpierw wpisz swój pomysł.',
  ][i]
  if (frase.startsWith('Only the camera setting')) return [
    'Só recebemos o ajuste da câmera. Adicione sua ideia e gere de novo.', 'Solo llegó el ajuste de cámara. Añade tu idea y vuelve a generar.', 'Nur die Kameraeinstellung kam an. Ergänze deine Idee und starte erneut.',
    'Seul le réglage de la caméra est arrivé. Ajoutez votre idée et relancez.', 'È arrivata solo l’impostazione della camera. Aggiungi la tua idea e riprova.', 'Получены только настройки камеры. Добавьте идею и запустите снова.',
    'קיבלנו רק את הגדרות המצלמה. הוסיפו רעיון ונסו שוב.', 'Alleen de camera-instelling is ontvangen. Voeg je idee toe en start opnieuw.', 'Otrzymaliśmy tylko ustawienia kamery. Dodaj pomysł i spróbuj ponownie.',
  ][i]
  const gratis = ['Nada foi cobrado.', 'No se hizo ningún cargo.', 'Es wurde nichts berechnet.', 'Rien n’a été facturé.', 'Nessun addebito.', 'Списаний не было.', 'לא חויבתם.', 'Er is niets in rekening gebracht.', 'Nie pobrano opłaty.'][i]
  if (frase.startsWith('Your idea did not arrive in one piece')) return [
    'O texto chegou incompleto. Recarregue a página e cole de novo.', 'El texto llegó incompleto. Recarga la página y pégalo de nuevo.', 'Der Text kam unvollständig an. Lade die Seite neu und füge ihn erneut ein.',
    'Texte incomplet. Rechargez la page et collez-le à nouveau.', 'Testo incompleto. Ricarica la pagina e incollalo di nuovo.', 'Текст получен не полностью. Обновите страницу и вставьте его снова.',
    'הטקסט הגיע חלקית. רעננו את הדף והדביקו שוב.', 'De tekst kwam onvolledig aan. Herlaad de pagina en plak opnieuw.', 'Tekst jest niepełny. Odśwież stronę i wklej go ponownie.',
  ][i] + ' ' + gratis
  if (pedido && n.length === 2) return [
    `Você pediu ${n[0]} s e selecionou ${n[1]} s. Revise a duração ou o pedido.`, `Pediste ${n[0]} s y elegiste ${n[1]} s. Revisa la duración o la solicitud.`,
    `Gewünscht sind ${n[0]} s, ausgewählt sind ${n[1]} s. Passe die Dauer oder die Anfrage an.`, `Vous demandez ${n[0]} s et avez choisi ${n[1]} s. Vérifiez la durée ou la demande.`,
    `Hai richiesto ${n[0]} s e selezionato ${n[1]} s. Rivedi la durata o la richiesta.`, `Запрошено ${n[0]} с, выбрано ${n[1]} с. Проверьте длительность или запрос.`,
    `ביקשתם ${n[0]} שניות ובחרתם ${n[1]} שניות. בדקו את משך הסרט או את הבקשה.`, `Je vroeg om ${n[0]} s en koos ${n[1]} s. Controleer de duur of je aanvraag.`, `W opisie jest ${n[0]} s, a wybrano ${n[1]} s. Sprawdź czas lub opis.`,
  ][i] + ' ' + gratis
  if (roteiro) return [
    'Cole só a narração para manter suas palavras ou escolha a estruturação por IA para desenvolver a ideia.', 'Pega solo la narración para conservar tus palabras o elige la estructura con IA para desarrollar la idea.',
    'Füge nur den Sprechertext ein oder lass die KI deine Idee ausarbeiten.', 'Collez uniquement la narration ou choisissez la structuration par IA pour développer votre idée.',
    'Incolla solo la narrazione o scegli la modalità IA per sviluppare la tua idea.', 'Вставьте только текст диктора или выберите режим ИИ для разработки идеи.',
    'הדביקו רק את הקריינות או בחרו בבינה מלאכותית לפיתוח הרעיון.', 'Plak alleen de verteltekst of laat AI je idee uitwerken.', 'Wklej samą narrację lub wybierz tryb AI, aby rozwinąć pomysł.',
  ][i] + ' ' + gratis
  if (/^(Finish the sentence|That text is the Kineo page)/.test(frase)) return [
    'Complete a ideia com suas palavras ou cole seu roteiro.', 'Completa la idea con tus palabras o pega tu guion.', 'Beschreibe deine Idee mit eigenen Worten oder füge dein Skript ein.',
    'Précisez votre idée ou collez votre scénario.', 'Completa la tua idea o incolla il copione.', 'Опишите идею своими словами или вставьте сценарий.',
    'השלימו את הרעיון במילים שלכם או הדביקו תסריט.', 'Maak je idee af of plak je script.', 'Dokończ własny pomysł lub wklej swój scenariusz.',
  ][i] + ' ' + gratis
  if (/^Add (about \d+ more spoken words?|more spoken words)/.test(frase)) return [
    'Acrescente mais palavras ao diálogo.', 'Añade más palabras al diálogo.', 'Füge dem Dialog weitere Wörter hinzu.', 'Ajoutez des mots au dialogue.', 'Aggiungi parole al dialogo.',
    'Добавьте слова в диалог.', 'הוסיפו מילים לדיאלוג.', 'Voeg meer woorden toe aan de dialoog.', 'Dodaj więcej słów do dialogu.',
  ][i] + (n.length ? ' (≈ ' + n[0] + ')' : '')
  if (/^(Your text is [\d,]+ characters|Prompt is too long)/.test(frase) && n.length) {
    const max = n[n.length - 1], tamanho = n.length > 1 ? n[0] + (n.length === 3 ? ' (+' + n[1] + ')' : '') + ' / ' : ''
    return tamanho + max + ' ' + [
      'caracteres no máximo. Encurte o texto e tente de novo.', 'caracteres como máximo. Acorta el texto e inténtalo de nuevo.', 'Zeichen maximal. Kürze den Text und versuche es erneut.',
      'caractères maximum. Raccourcissez le texte et réessayez.', 'caratteri al massimo. Accorcia il testo e riprova.', 'символов максимум. Сократите текст и попробуйте снова.',
      'תווים לכל היותר. קצרו את הטקסט ונסו שוב.', 'tekens maximaal. Kort de tekst in en probeer het opnieuw.', 'znaków maksymalnie. Skróć tekst i spróbuj ponownie.',
    ][i] + (frase.includes('Nothing was charged') ? ' ' + gratis : '')
  }
  return frase
}
