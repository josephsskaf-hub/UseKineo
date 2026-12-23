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
  title: 'The free film is one per person',
  body: 'We can’t start another free film for this request. No credits were used.',
  again: 'Pressing create again now won’t change this. To keep making films, choose a plan.',
  plans: 'See plans', library: 'My videos', missing: 'Your first film never arrived?', support: 'Write to support',
}
const COPY: Record<string, FreeFilmNoticeCopy> = {
  en: EN,
  pt: {
    title: 'O filme grátis é um por pessoa',
    body: 'Não dá para começar outro filme grátis neste pedido. Nenhum crédito foi usado.',
    again: 'Apertar criar de novo agora não muda isso. Para continuar fazendo filmes, escolha um plano.',
    plans: 'Ver planos', library: 'Meus vídeos', missing: 'Seu primeiro filme não chegou?', support: 'Fale com o suporte',
  },
  es: {
    title: 'La película gratis es una por persona',
    body: 'No podemos empezar otra película gratis con este pedido. No se usaron créditos.',
    again: 'Volver a pulsar crear ahora no cambiará esto. Para seguir haciendo películas, elige un plan.',
    plans: 'Ver planes', library: 'Mis videos', missing: '¿Tu primera película no llegó?', support: 'Escribe al soporte',
  },
  de: {
    title: 'Der Gratisfilm gilt einmal pro Person',
    body: 'Für diese Anfrage können wir keinen weiteren Gratisfilm starten. Es wurden keine Credits verbraucht.',
    again: 'Ein neuer Versuch ändert das gerade nicht. Wähle einen Plan, um weitere Filme zu machen.',
    plans: 'Pläne ansehen', library: 'Meine Videos', missing: 'Dein erster Film ist nie angekommen?', support: 'Support schreiben',
  },
  fr: {
    title: 'Le film gratuit, c’est un par personne',
    body: 'Nous ne pouvons pas lancer un autre film gratuit pour cette demande. Aucun crédit n’a été utilisé.',
    again: 'Réessayer maintenant n’y changera rien. Pour continuer à créer des films, choisis une offre.',
    plans: 'Voir les offres', library: 'Mes vidéos', missing: 'Ton premier film n’est jamais arrivé ?', support: 'Écrire au support',
  },
  it: {
    title: 'Il film gratuito è uno a persona',
    body: 'Non possiamo avviare un altro film gratuito per questa richiesta. Nessun credito è stato usato.',
    again: 'Riprovare adesso non cambierà nulla. Per continuare a creare film, scegli un piano.',
    plans: 'Vedi i piani', library: 'I miei video', missing: 'Il tuo primo film non è mai arrivato?', support: 'Scrivi all’assistenza',
  },
}
export function freeFilmNoticeCopy(ui: string | null | undefined): FreeFilmNoticeCopy {
  return COPY[String(ui ?? 'en').toLowerCase().split('-')[0]] ?? EN
}
