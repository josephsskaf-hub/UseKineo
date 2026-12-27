import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711'
import { standardFilmFaq0212 } from '@/lib/seo/standardFilmFaq0212'

const frStandard = standardFilmFaq0212('fr')
const deStandard = standardFilmFaq0212('de')

type LocalizedH3 = {
  code: 'fr' | 'de'
  description: (credits: number) => string
  lead: (credits: number, starter: string) => string
  about: string
  cost: (credits: number, starter: string) => string
  faq: (credits: number, starter: string) => Array<{ q: string; a: string }>
  proofHeading: string
  proofLine: string
  howStart: string
}

export const H3_TURBO_LOCALIZED_UPDATED = '2026-12-27'

/** Only the two indexed languages with an existing engine translation. */
export const H3_TURBO_LOCALIZED: Partial<Record<string, LocalizedH3>> = {
  fr: {
    code: 'fr',
    description: credits => `Créez un film vertical avec ${STANDARD_FILM_NAME}, narration, sous-titres et musique dans Kineo. Un film de 60 secondes utilise ${credits} crédits.`,
    lead: (credits, starter) => `${frStandard ?? STANDARD_FILM_NAME} Un film de 60 secondes utilise ${credits} crédits. Les abonnements commencent à ${starter} USD par mois.`,
    about: frStandard ?? STANDARD_FILM_NAME,
    cost: (credits, starter) => `${credits} crédits pour un film narré de 60 secondes. Starter commence à ${starter} USD par mois. Les autres créations partagent le même solde. Le test gratuit dépend du pays et porte un filigrane ; vérifiez les options et le coût dans le Studio avant de générer.`,
    faq: (credits, starter) => [
      { q: 'Quel modèle crée les scènes ?', a: frStandard ?? STANDARD_FILM_NAME },
      { q: 'Combien coûte un film de 60 secondes ?', a: `${credits} crédits pour le parcours narré standard. Les abonnements commencent à ${starter} USD par mois. Le tableau détaille le coût des autres durées.` },
      { q: 'Pourquoi certains exemples indiquent-ils un autre modèle ?', a: 'Chaque vidéo conserve le nom du modèle qui a produit ses images.' },
      { q: 'Quelles sont les limites ?', a: 'Les visages, mains, textes et personnages peuvent varier entre les scènes et nécessiter une nouvelle tentative. Ce parcours ne garantit ni dialogue synchronisé sur les lèvres, ni reproduction exacte d’un produit, ni délai fixe, ni résultat d’audience. Vérifiez le film avant de le publier.' },
    ],
    proofHeading: 'Exemples de films Kineo existants',
    proofLine: 'Le badge de chaque film indique le modèle utilisé pour cet exemple.',
    howStart: 'Saisissez une idée ou collez votre texte de narration en français.',
  },
  de: {
    code: 'de',
    description: credits => `Erstelle mit ${STANDARD_FILM_NAME} einen vertikalen Film mit Sprecherstimme, Untertiteln und Musik. Ein Film von 60 Sekunden kostet ${credits} Credits.`,
    lead: (credits, starter) => `${deStandard ?? STANDARD_FILM_NAME} Ein 60-Sekunden-Film kostet ${credits} Credits. Abonnements beginnen bei ${starter} USD pro Monat.`,
    about: deStandard ?? STANDARD_FILM_NAME,
    cost: (credits, starter) => `${credits} Credits für einen fertig erzählten 60-Sekunden-Film. Starter beginnt bei ${starter} USD pro Monat. Andere Erstellungen nutzen dasselbe Guthaben. Der kostenlose Test hängt vom Land ab und hat ein Wasserzeichen. Prüfe Auswahl und Kosten vor der Generierung im Studio.`,
    faq: (credits, starter) => [
      { q: 'Welches Modell erzeugt die Szenen?', a: deStandard ?? STANDARD_FILM_NAME },
      { q: 'Was kostet ein 60-Sekunden-Film?', a: `${credits} Credits im Standardablauf mit Sprecherstimme. Abonnements beginnen bei ${starter} USD pro Monat. Die Tabelle zeigt die Kosten für weitere Längen.` },
      { q: 'Warum tragen einige Beispiele einen anderen Modellnamen?', a: 'Jeder Film behält den Namen des Modells, das ihn erzeugt hat.' },
      { q: 'Welche Grenzen gibt es?', a: 'Gesichter, Hände, Texte und Figuren können sich zwischen Szenen verändern und einen weiteren Versuch erfordern. Dieser Ablauf garantiert keine lippensynchronen Dialoge, exakte Produktwiedergabe, feste Fertigstellungszeit oder Zuschauerergebnisse. Prüfe den fertigen Film vor der Veröffentlichung.' },
    ],
    proofHeading: 'Vorhandene Kineo-Filmbeispiele',
    proofLine: 'Das Abzeichen jedes Films nennt das Modell dieses Beispiels.',
    howStart: 'Gib eine Idee ein oder füge deinen deutschen Sprechertext ein.',
  },
}
