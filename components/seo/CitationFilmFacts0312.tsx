import { formatCheckoutMoney, TIER_PRICES } from '@/lib/checkoutPricing'
import { TIER_CREDITS, creditCostForDuration, creditosDesde, TRIAL_CREDITS_SHOWN } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { standardFilm15Offer } from '@/lib/cinematic/standardFilmOffer0212'
import { FILME_15S_MOTOR_NOME_0212 } from '@/lib/cinematic/filme15sSemH30212'
import { engineLabelFor } from '@/lib/engineLabel'
import { FREE_FILM_POLICY } from '@/lib/freeFilmPolicy'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { CITATION_FILM_REVIEW_DATE } from '@/lib/seo/citationFilmReview0312'

const text = {
  en: {
    heading: 'Film formats, credits and trial', updated: 'Reviewed', columns: ['Option', 'What you get', 'Credits or plan'],
    trial: 'First-film trial', trialOutput: 'vertical film with a watermark',
    region: 'For eligible new accounts in supported countries. Studio checks availability before generation.',
    account: 'For eligible new accounts. Studio checks availability before generation.',
    short: 'Paid Standard · 15 s · 9:16', longer: 'Paid Standard · 35 or 60 s',
    studio: 'Generated scenes, narration, captions and music. Check the selected model and format in Studio.',
    noStar: 'Without a star photo', perMonth: 'per month', unit: 'credits', plans: 'Check current plan terms',
  },
  de: {
    heading: 'Filmformate, Credits und Testangebot', updated: 'Geprüft am', columns: ['Option', 'Was du erhältst', 'Credits oder Abo'],
    trial: 'Erster Testfilm', trialOutput: 'Hochformat mit Wasserzeichen',
    region: 'Für berechtigte neue Konten in unterstützten Ländern. Studio prüft die Verfügbarkeit vor dem Start.',
    account: 'Für berechtigte neue Konten. Studio prüft die Verfügbarkeit vor dem Start.',
    short: 'Standard mit Abo · 15 s · 9:16', longer: 'Standard mit Abo · 35 oder 60 s',
    studio: 'Generierte Szenen, Sprecherstimme, Untertitel und Musik. Prüfe Modell und Format in Studio.',
    noStar: 'Ohne Starfoto', perMonth: 'pro Monat', unit: 'Credits', plans: 'Aktuelle Abobedingungen',
  },
  fr: {
    heading: 'Formats, crédits et essai', updated: 'Vérifié le', columns: ['Option', 'Ce que vous obtenez', 'Crédits ou abonnement'],
    trial: 'Premier film d’essai', trialOutput: 'film vertical avec filigrane',
    region: 'Pour les nouveaux comptes admissibles dans les pays pris en charge. Studio vérifie la disponibilité avant de lancer.',
    account: 'Pour les nouveaux comptes admissibles. Studio vérifie la disponibilité avant de lancer.',
    short: 'Standard payant · 15 s · 9:16', longer: 'Standard payant · 35 ou 60 s',
    studio: 'Scènes générées, narration, sous-titres et musique. Vérifiez le modèle et le format dans Studio.',
    noStar: 'Sans photo de vedette', perMonth: 'par mois', unit: 'crédits', plans: 'Consulter les offres actuelles',
  },
  es: {
    heading: 'Formatos, créditos y prueba', updated: 'Revisado el', columns: ['Opción', 'Qué recibes', 'Créditos o plan'],
    trial: 'Primer video de prueba', trialOutput: 'video vertical con marca de agua',
    region: 'Para cuentas nuevas elegibles en países compatibles. Studio comprueba la disponibilidad antes de generar.',
    account: 'Para cuentas nuevas elegibles. Studio comprueba la disponibilidad antes de generar.',
    short: 'Standard de pago · 15 s · 9:16', longer: 'Standard de pago · 35 o 60 s',
    studio: 'Escenas generadas, narración, subtítulos y música. Comprueba el modelo y el formato en Studio.',
    noStar: 'Sin foto de estrella', perMonth: 'al mes', unit: 'créditos', plans: 'Consultar las condiciones actuales',
  },
}

export default function CitationFilmFacts0312({ language = 'en' }: { language?: keyof typeof text }) {
  const t = text[language]
  const starter = formatCheckoutMoney('usd', TIER_PRICES.starter.usd)
  const cost = (seconds: number) => creditCostForDuration('cinematic_ai', true, seconds)
  const format = standardFilm15Offer(15, '9:16', undefined, language === 'es' ? 'en' : language)
  const formatText = language === 'es' && format
    ? `${FILME_15S_MOTOR_NOME_0212} primero, ${engineLabelFor(null, 'kling4')} como reserva y ${engineLabelFor(null, 'h3_max_turbo')} como último recurso.`
    : format
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(CITATION_FILM_REVIEW_DATE))
  const rows = [
    [t.trial, `${TRIAL_FREE_FILM_SECONDS} s · ${t.trialOutput}`, `${TRIAL_CREDITS_SHOWN} ${t.unit}. ${FREE_FILM_POLICY === 'pais_rico' ? t.region : t.account}`],
    [t.short, formatText ? `${t.noStar}: ${formatText}` : t.studio, `${cost(15)} ${t.unit}`],
    [t.longer, t.studio, `35 s: ${cost(35)} ${t.unit} · 60 s: ${cost(60)} ${t.unit}`],
    ['Starter', `${TIER_CREDITS.starter} ${t.unit} ${t.perMonth}`, `${starter} USD ${t.perMonth}`],
  ]
  return (
    <section data-citation-film-facts={language} aria-label={t.heading} style={{ margin: '24px 0', textAlign: 'left', color: 'inherit' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: 6 }}>{t.heading}</h2>
      <p style={{ fontSize: 14 }}>{t.updated} <time dateTime={CITATION_FILM_REVIEW_DATE}>{date}</time>{creditosDesde(CITATION_FILM_REVIEW_DATE, language)} · <a href="/pricing" style={{ color: 'inherit' }}>{t.plans}</a></p>
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', overflowWrap: 'anywhere', fontSize: 14 }}>
        <thead><tr>{t.columns.map(column => <th key={column} scope="col" style={{ padding: '10px 6px', borderBottom: '1px solid currentColor' }}>{column}</th>)}</tr></thead>
        <tbody>{rows.map(([name, detail, credits]) => <tr key={name}>
          <th scope="row" style={{ padding: '10px 6px', verticalAlign: 'top' }}>{name}</th>
          <td style={{ padding: '10px 6px', verticalAlign: 'top' }}>{detail}</td>
          <td style={{ padding: '10px 6px', verticalAlign: 'top' }}>{credits}</td>
        </tr>)}</tbody>
      </table>
    </section>
  )
}
