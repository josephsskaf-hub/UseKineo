import type { PacoteDePublicacao } from '@/lib/publishPack'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

export type TextoDoPost = Pick<PacoteDePublicacao, 'ytTitle' | 'ytDescription' | 'tiktokCaption'>

// Só aceitar o resultado da consulta do filme que continua aberto.
export function lerTextoDoPost(data: unknown, id: string): TextoDoPost | null {
  if (!id || !data || typeof data !== 'object') return null
  const { forVideoId, pack } = data as { forVideoId?: unknown; pack?: Partial<TextoDoPost> }
  if (forVideoId !== id || !pack) return null
  const texto = (v: unknown) => typeof v === 'string' ? v.trim() : ''
  const ytTitle = texto(pack.ytTitle), ytDescription = texto(pack.ytDescription)
  if (!ytTitle || !ytDescription) return null
  return { ytTitle, ytDescription, tiktokCaption: texto(pack.tiktokCaption) || ytDescription }
}

export function legendaDaRede(pack: TextoDoPost, rede: 'youtube' | 'instagram' | 'tiktok') {
  // O YouTube tem campos separados. O título fica à mão no menu.
  return rede === 'youtube' ? pack.ytDescription : pack.tiktokCaption
}

export function hashtagsDoPost(pack: TextoDoPost) {
  const encontradas = new Map<string, string>()
  for (const texto of [pack.tiktokCaption, pack.ytDescription]) {
    for (const marca of texto.match(/(?:^|\s)#[\p{L}\p{M}\p{N}_]+/gu) ?? []) {
      const tag = marca.trim()
      if (!encontradas.has(tag.toLowerCase())) encontradas.set(tag.toLowerCase(), tag)
    }
  }
  return [...encontradas.values()].join(' ')
}

type Rotulos = readonly [section: string, title: string, caption: string, description: string, tags: string,
  copy: string, copied: string, sent: string, manual: string, hint: string]
const rotulos: Partial<Record<MenuLanguage, Rotulos>> & { en: Rotulos } = {
  en: ['Title, caption and hashtags', 'Title', 'Caption', 'Description', 'Hashtags', 'Copy', 'Copied', 'Caption copied. Paste it there.', 'Select the text to copy it manually.', 'Downloads the video, copies the caption and opens the upload page. You choose when to post.'],
  pt: ['Título, legenda e hashtags', 'Título', 'Legenda', 'Descrição', 'Hashtags', 'Copiar', 'Copiado', 'Legenda copiada. Cole na rede escolhida.', 'Selecione o texto para copiar manualmente.', 'Baixa o vídeo, copia a legenda e abre a rede. Você decide quando publicar.'],
  es: ['Título, texto y hashtags', 'Título', 'Texto', 'Descripción', 'Hashtags', 'Copiar', 'Copiado', 'Texto copiado. Pégalo allí.', 'Selecciona el texto para copiarlo.', 'Descarga el vídeo, copia el texto y abre la página de subida. Tú decides cuándo publicar.'],
  de: ['Titel, Text und Hashtags', 'Titel', 'Beitragstext', 'Beschreibung', 'Hashtags', 'Kopieren', 'Kopiert', 'Text kopiert. Füge ihn dort ein.', 'Wähle den Text zum Kopieren aus.', 'Lädt das Video herunter, kopiert den Text und öffnet die Upload-Seite. Du entscheidest, wann du postest.'],
  fr: ['Titre, légende et hashtags', 'Titre', 'Légende', 'Description', 'Hashtags', 'Copier', 'Copié', 'Légende copiée. Collez-la sur le réseau.', 'Sélectionnez le texte pour le copier.', 'Télécharge la vidéo, copie la légende et ouvre la page de mise en ligne. Vous décidez quand publier.'],
  it: ['Titolo, didascalia e hashtag', 'Titolo', 'Didascalia', 'Descrizione', 'Hashtag', 'Copia', 'Copiato', 'Didascalia copiata. Incollala lì.', 'Seleziona il testo per copiarlo.', 'Scarica il video, copia la didascalia e apre la pagina di caricamento. Decidi tu quando pubblicare.'],
  ru: ['Заголовок, подпись и хештеги', 'Заголовок', 'Подпись', 'Описание', 'Хештеги', 'Копировать', 'Скопировано', 'Подпись скопирована. Вставьте её там.', 'Выделите текст и скопируйте его вручную.', 'Видео скачается, подпись скопируется и откроется страница загрузки. Публикуете вы.'],
  he: ['כותרת, כיתוב והאשטגים', 'כותרת', 'כיתוב', 'תיאור', 'האשטגים', 'העתקה', 'הועתק', 'הכיתוב הועתק. אפשר להדביק אותו שם.', 'יש לבחור את הטקסט כדי להעתיק ידנית.', 'הסרטון יירד, הכיתוב יועתק ודף ההעלאה ייפתח. הפרסום בשליטתך.'],
  nl: ['Titel, bijschrift en hashtags', 'Titel', 'Bijschrift', 'Beschrijving', 'Hashtags', 'Kopiëren', 'Gekopieerd', 'Bijschrift gekopieerd. Plak het daar.', 'Selecteer de tekst om die te kopiëren.', 'Downloadt de video, kopieert het bijschrift en opent de uploadpagina. Jij kiest wanneer je publiceert.'],
  pl: ['Tytuł, podpis i hashtagi', 'Tytuł', 'Podpis', 'Opis', 'Hashtagi', 'Kopiuj', 'Skopiowano', 'Podpis skopiowany. Wklej go tam.', 'Zaznacz tekst, aby go skopiować.', 'Pobiera film, kopiuje podpis i otwiera stronę przesyłania. Ty decydujesz, kiedy opublikować.'],
}
export const rotulosDoPost = (idioma: MenuLanguage): Rotulos => rotulos[idioma] ?? rotulos.en
