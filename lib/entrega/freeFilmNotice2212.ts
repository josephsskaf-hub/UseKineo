// KINEO-AVISO-GRATIS-2212 — the film that was refused by the one-free-film rule used to end on "Generation failed · You can retry safely"
// with a blue Retry button. The server decides (freeAttemptUnavailable); this file only recognises that answer and holds the words.
// The copy never says which check refused the request, never promises a time and never invites another try.

/** True only for the server's own refusal of a free film: nothing charged and not worth repeating. */
export function freeFilmRefused(status: number, body: unknown): boolean {
  if (status !== 422 || !body || typeof body !== 'object') return false
  const b = body as Record<string, unknown>
  return b.reason === 'film_engine_unavailable' && b.freeAttemptUnavailable === true && b.charged === false && b.retryable === false
}

export type FreeFilmNoticeCopy = { title: string; body: string; again: string; plans: string; library: string; missing: string; support: string }

const EN: FreeFilmNoticeCopy = {
  title: 'Free film unavailable right now',
  body: 'We can’t start a free film for this request. No credits were used.',
  again: 'Pressing create again now won’t change this. To make films now, choose a plan.',
  plans: 'See plans', library: 'My videos', missing: 'Your first film never arrived?', support: 'Write to support',
}
const COPY: Record<string, FreeFilmNoticeCopy> = {
  en: EN,
  pt: {
    title: 'Filme grátis indisponível no momento',
    body: 'Não conseguimos iniciar o filme grátis neste pedido. Nenhum crédito foi usado.',
    again: 'Apertar criar de novo agora não muda isso. Para fazer filmes agora, escolha um plano.',
    plans: 'Ver planos', library: 'Meus vídeos', missing: 'Seu primeiro filme não chegou?', support: 'Fale com o suporte',
  },
  es: {
    title: 'Película gratis no disponible en este momento',
    body: 'No podemos empezar una película gratis con este pedido. No se usaron créditos.',
    again: 'Volver a pulsar crear ahora no cambiará esto. Para hacer películas ahora, elige un plan.',
    plans: 'Ver planes', library: 'Mis videos', missing: '¿Tu primera película no llegó?', support: 'Escribe al soporte',
  },
  de: {
    title: 'Gratisfilm gerade nicht verfügbar',
    body: 'Für diese Anfrage können wir keinen Gratisfilm starten. Es wurden keine Credits verbraucht.',
    again: 'Ein neuer Versuch ändert das gerade nicht. Wähle einen Plan, um jetzt Filme zu machen.',
    plans: 'Pläne ansehen', library: 'Meine Videos', missing: 'Dein erster Film ist nie angekommen?', support: 'Support schreiben',
  },
  fr: {
    title: 'Film gratuit indisponible pour le moment',
    body: 'Nous ne pouvons pas lancer un film gratuit pour cette demande. Aucun crédit n’a été utilisé.',
    again: 'Réessayer maintenant n’y changera rien. Pour créer des films maintenant, choisissez une offre.',
    plans: 'Voir les offres', library: 'Mes vidéos', missing: 'Votre premier film n’est jamais arrivé ?', support: 'Écrire au support',
  },
  it: {
    title: 'Film gratuito non disponibile al momento',
    body: 'Non possiamo avviare un film gratuito per questa richiesta. Nessun credito è stato usato.',
    again: 'Riprovare adesso non cambierà nulla. Per creare film adesso, scegli un piano.',
    plans: 'Vedi i piani', library: 'I miei video', missing: 'Il tuo primo film non è mai arrivato?', support: 'Scrivi all’assistenza',
  },
  ru: {
    title: 'Бесплатный фильм сейчас недоступен',
    body: 'Мы не можем начать бесплатный фильм по этому запросу. Кредиты не потрачены.',
    again: 'Повторное нажатие сейчас ничего не изменит. Чтобы делать фильмы сейчас, выберите план.',
    plans: 'Смотреть планы', library: 'Мои видео', missing: 'Ваш первый фильм так и не пришёл?', support: 'Написать в поддержку',
  },
  he: {
    title: 'סרט חינם לא זמין כרגע',
    body: 'אי אפשר להתחיל סרט חינם עבור הבקשה הזו. לא נוצלו קרדיטים.',
    again: 'לחיצה חוזרת על יצירה לא תשנה את זה כרגע. כדי ליצור סרטים עכשיו, בחרו תוכנית.',
    plans: 'לתוכניות', library: 'הסרטונים שלי', missing: 'הסרט הראשון שלכם לא הגיע?', support: 'כתבו לתמיכה',
  },
  nl: {
    title: 'Gratis film nu niet beschikbaar',
    body: 'We kunnen voor deze aanvraag geen gratis film starten. Er zijn geen credits gebruikt.',
    again: 'Nu opnieuw op maken drukken verandert dit niet. Kies een plan om nu films te maken.',
    plans: 'Plannen bekijken', library: 'Mijn video’s', missing: 'Is je eerste film nooit aangekomen?', support: 'Schrijf naar support',
  },
  pl: {
    title: 'Darmowy film jest teraz niedostępny',
    body: 'Nie możemy rozpocząć darmowego filmu dla tego zamówienia. Nie zużyto żadnych kredytów.',
    again: 'Ponowne naciśnięcie teraz tego nie zmieni. Aby robić filmy już teraz, wybierz plan.',
    plans: 'Zobacz plany', library: 'Moje filmy', missing: 'Twój pierwszy film nigdy nie dotarł?', support: 'Napisz do pomocy',
  },
}
export function freeFilmNoticeCopy(ui: string | null | undefined): FreeFilmNoticeCopy {
  return COPY[String(ui ?? 'en').toLowerCase().split('-')[0]] ?? EN
}
