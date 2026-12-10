// KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 — 6 páginas de alta intenção comercial "Alternativa a InVideo AI / CapCut"
// em países compradores de língua alemã, francesa e espanhola (2 de · 2 fr · 2 es), cada uma atrás de chave própria
// nascendo desligada (`false`).
//
// POR QUE ESTAS 6: em produção, `/vs/invideo` em EN converteu 50% de cadastro→pagante e existem 25+ páginas /vs/* em EN,
// mas 0 páginas de alternativa a InVideo AI ou CapCut em alemão, francês ou espanhol.
//
// REGRA (DONO-FOTO-SO-DO-MUITO-IMPORTANTE-0712): toda chave nasce `false`:
//   · em produção devolve 404 (notFound), noindex/nofollow, fora do sitemap e fora do /llms.txt (= origin/main byte a byte);
//   · em desenvolvimento abre para revisão e captura das fotos em 1920 e 390, claro e escuro.
//
// FATO DE CONCORRENTE (contrato de lib/seo/seoLote0112.ts):
//   · ZERO preço de concorrente chutado ou digitado em dólar/euro;
//   · apenas contrastes de fluxo verificados nas páginas oficiais em 2026-12-10 (InVideo AI: https://invideo.io/ e
//     https://invideo.io/pricing; CapCut: https://www.capcut.com/ e https://www.capcut.com/pricing), com link direto
//     e data explícita em cada página;
//   · preço, motores, duração grátis e idiomas da Kineo são derivados em runtime de lib/marketingPrice.ts,
//     lib/freeTierOffer.ts, lib/growth/vsRivaisAnswers.ts e lib/textLanguage.ts.
//
// MÓDULO PURO (zero import de React ou runtime pesado): app/sitemap.ts e app/llms.txt/route.ts importam daqui diretamente.

export const LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_MARK = 'KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712'
export const LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_DATE = '2026-12-10'
/** Data em que os fatos oficiais de InVideo AI e CapCut foram lidos nas páginas inicial e de preços. */
export const LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO = '2026-12-10'
// KINEO-LIGA-PAGINAS-COMPRADOR-1012 — releitura de invideo.io e capcut.com em 10/12: os dois TAMBÉM geram vídeo a partir de
// texto (InVideo: script/ideia → plano de cenas; CapCut: AI Video Generator de texto ou imagens). Saíram as frases não
// conferidas na fonte (cobrança por assento, variação de preço por região). A data das páginas sai desta constante.
const [RIVALS_Y, RIVALS_M, RIVALS_D] = LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO.split('-')
/** Data da conferência no formato do idioma: dd.mm.aaaa (de). */
export const RIVALS_CHECKED_DE = `${RIVALS_D}.${RIVALS_M}.${RIVALS_Y}`
/** Data da conferência no formato do idioma: dd/mm/aaaa (fr, es). */
export const RIVALS_CHECKED_FR_ES = `${RIVALS_D}/${RIVALS_M}/${RIVALS_Y}`

export type LoteAlternativaDeFrEs6Id =
  | 'de_invideo_alternative_deutsch'
  | 'de_capcut_alternative_ki_shorts'
  | 'fr_alternative_invideo_francais'
  | 'fr_alternative_capcut_video_ia'
  | 'es_alternativa_invideo_espanol'
  | 'es_alternativa_capcut_videos_ia'

export type LoteAlternativaLang = 'de' | 'fr' | 'es'
export type LoteAlternativaRival = 'invideo' | 'capcut'

/** Chave independente por página (default = todas false → produção idêntica à main byte a byte). */
export const LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = {
  de_invideo_alternative_deutsch: true,
  de_capcut_alternative_ki_shorts: true,
  fr_alternative_invideo_francais: true,
  fr_alternative_capcut_video_ia: true,
  es_alternativa_invideo_espanol: true,
  es_alternativa_capcut_videos_ia: true,
}

export const LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_IDS: readonly LoteAlternativaDeFrEs6Id[] = [
  'de_invideo_alternative_deutsch',
  'de_capcut_alternative_ki_shorts',
  'fr_alternative_invideo_francais',
  'fr_alternative_capcut_video_ia',
  'es_alternativa_invideo_espanol',
  'es_alternativa_capcut_videos_ia',
]

export function loteAlternativaLigada(
  id: LoteAlternativaDeFrEs6Id,
  flags: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
): boolean {
  return Boolean(flags[id])
}

/** Em produção abre só com a própria chave ligada; em desenvolvimento abre para revisão e fotos 1920/390. */
export function loteAlternativaAberto(
  id: LoteAlternativaDeFrEs6Id,
  flags: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return loteAlternativaLigada(id, flags) || nodeEnv !== 'production'
}

/** Robots: noindex/nofollow enquanto a própria chave estiver desligada. */
export function loteAlternativaRobots(
  id: LoteAlternativaDeFrEs6Id,
  flags: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
): { index: boolean; follow: boolean } | undefined {
  return loteAlternativaLigada(id, flags) ? undefined : { index: false, follow: false }
}

export interface LoteAlternativaRow {
  readonly criterion: string
  readonly rival: string
  readonly kineo: string
  readonly dynamic?: 'engines' | 'trial_and_plans'
}

export interface LoteAlternativaStep {
  readonly n: string
  readonly title: string
  readonly body: string
}

export interface LoteAlternativaFaq {
  readonly q: string
  readonly a: string
  readonly dynamic?: 'trial' | 'engines'
}

export interface LoteAlternativaPage {
  readonly id: LoteAlternativaDeFrEs6Id
  readonly lang: LoteAlternativaLang
  readonly rival: LoteAlternativaRival
  readonly rivalName: string
  readonly rivalPricingUrl: string
  readonly rivalHomeUrl: string
  readonly path: string
  readonly title: string
  readonly description: string
  readonly llmsLabel: string
  readonly llmsSummary: string
  readonly eyebrow: string
  readonly h1: string
  readonly lead: string
  readonly navCtaLabel: string
  readonly ctaLabel: string
  readonly heroPricingLabel: string
  readonly ctaHelperPrefix: string
  readonly ctaHelperSuffix: string
  readonly sourceNotePrefix: string
  readonly sourceNoteLinkLabel: string
  readonly tableTitle: string
  readonly tableSub: string
  readonly tableCols: readonly [string, string, string]
  readonly tableRows: readonly LoteAlternativaRow[]
  readonly fitTitle: string
  readonly stayWithRivalTitle: string
  readonly stayWithRivalBody: string
  readonly switchToKineoTitle: string
  readonly switchToKineoBody: string
  readonly stepsTitle: string
  readonly steps: readonly [LoteAlternativaStep, LoteAlternativaStep, LoteAlternativaStep]
  readonly filmId: string
  readonly filmSectionTitle: string
  readonly filmSectionSub: string
  readonly filmHonestNote: string
  readonly filmPromptLabel: string
  readonly filmCtaLabel: string
  readonly hooksTitle: string
  readonly hooksSub: string
  readonly hooks: readonly [string, string, string]
  readonly faqTitle: string
  readonly faqs: readonly [LoteAlternativaFaq, LoteAlternativaFaq, LoteAlternativaFaq, LoteAlternativaFaq]
  readonly pricingBannerPrefix: string
  readonly pricingBannerLink: string
  readonly defaultPrompt: string
}

export const LOTE_ALTERNATIVAS_DE_FR_ES_6_PAGES: Readonly<Record<LoteAlternativaDeFrEs6Id, LoteAlternativaPage>> = {
  // ── 1. DE · InVideo AI Alternative ─────────────────────────────────────────
  de_invideo_alternative_deutsch: {
    id: 'de_invideo_alternative_deutsch',
    lang: 'de',
    rival: 'invideo',
    rivalName: 'InVideo AI',
    // fonte: https://invideo.io/ (página inicial lida em 2026-12-10; a de preços, https://invideo.io/pricing, só é linkada)
    rivalHomeUrl: 'https://invideo.io/',
    rivalPricingUrl: 'https://invideo.io/pricing',
    path: '/de/invideo-alternative-deutsch',
    title: 'InVideo AI Alternative auf Deutsch: Fertige 9:16-Shorts ohne Timeline',
    description:
      'Vergleich auf Deutsch: InVideo AI verbindet KI-Generierung mit Mehrspur-Timeline und Stock-Clips; Kineo liefert aus einem Thema einen fertigen 9:16-Short mit Stimme und Untertiteln.',
    llmsLabel: 'InVideo AI Alternative Deutsch (DE)',
    llmsSummary:
      `German workflow comparison against InVideo AI for creators who want one finished narrated 9:16 Short without timeline editing; rival facts sourced and dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'INVIDEO AI ALTERNATIVE · DEUTSCH',
    h1: 'InVideo AI Alternative auf Deutsch für fertige 9:16-Shorts',
    lead: 'InVideo AI kombiniert KI-Generierung aus Skript oder Idee mit einer Mehrspur-Timeline, eigenen Aufnahmen und Stock-Material. Kineo richtet sich an deutschsprachige Kanäle, die aus einer Idee oder einem Skript einen fertigen, vertonten 9:16-Short ohne Schnittprogramm exportieren wollen.',
    navCtaLabel: 'Short erstellen',
    ctaLabel: 'Deutschen Short starten →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Erster Testfilm mit',
    ctaHelperSuffix:
      'Länge kostenlos in unterstützten Ländern (mit Wasserzeichen, ohne Kreditkarte).',
    sourceNotePrefix: `Angaben zu InVideo AI geprüft auf den offiziellen Seiten (Stand ${RIVALS_CHECKED_DE}):`,
    sourceNoteLinkLabel: 'invideo.io/pricing',
    tableTitle: 'InVideo AI vs. Kineo im Arbeitsablauf',
    tableSub: 'Kein geratener Preisvergleich — nur der reale Ablauf von der Idee bis zum fertigen MP4.',
    tableCols: ['Schritt', `InVideo AI (Stand ${RIVALS_CHECKED_DE})`, 'Kineo (ohne Timeline)'],
    tableRows: [
      {
        criterion: 'Ausgangspunkt',
        rival: 'Eigene Clips hochladen oder ein Skript bzw. eine Idee in einen Shot-Plan verwandeln, der sich vor dem Generieren anpassen lässt (Quelle: invideo.io).',
        kineo: 'Ein Thema oder dein eigenes deutsches Skript genügt — kein Ausgangsmaterial nötig.',
      },
      {
        criterion: 'Schnitt & Montage',
        rival: 'Bearbeitung auf einer Mehrspur-Timeline, mit KI-Agenten, die in Alltagssprache beschriebene Änderungen umsetzen (Quelle: invideo.io).',
        kineo: 'Szenenplanung, KI-Sprecher, mobil lesbare Untertitel und 9:16-Export in einem Durchlauf.',
      },
      {
        criterion: 'Bildmaterial',
        rival: 'Generative Modelle plus Premium-Stock-Clips je nach Tarif (Quelle: invideo.io).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Veröffentlichung',
        rival: `Auf den geprüften Seiten wird keine direkte Veröffentlichung oder Planung für soziale Netzwerke genannt (Stand ${RIVALS_CHECKED_DE}).`,
        kineo: 'Du lädst das fertige 9:16-MP4 herunter und veröffentlichst selbst auf YouTube, TikTok oder Reels.',
      },
      {
        criterion: 'Test & Pläne',
        rival: 'Aktuelle Preise und Credits stehen auf der offiziellen Preisseite von InVideo AI.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Wann welches Werkzeug besser passt',
    stayWithRivalTitle: 'Bleib bei InVideo AI, wenn …',
    stayWithRivalBody:
      'du eigenes Videomaterial schneiden, auf einer Mehrspur-Timeline feinjustieren oder mit KI-Agenten und einer Stock-Bibliothek arbeiten willst.',
    switchToKineoTitle: 'Wechsle zu Kineo, wenn …',
    switchToKineoBody:
      'du Faceless-Shorts auf Deutsch produzierst und aus einer Idee oder einem Skript direkt ein fertiges 9:16-MP4 mit Stimme und Untertiteln brauchst.',
    stepsTitle: 'So entsteht dein Short in Kineo (3 Schritte)',
    steps: [
      {
        n: '1',
        title: 'Idee oder deutsches Skript eingeben',
        body: 'Beschreibe das Thema oder füge deinen fertigen Text ein. Kineo strukturiert Hook, Szenen und Tempo automatisch.',
      },
      {
        n: '2',
        title: 'Stimme, Sprache und Motor wählen',
        body: 'Stelle Deutsch für Stimme und Untertitel ein und wähle den Videomotor direkt im Studio.',
      },
      {
        n: '3',
        title: 'Fertiges 9:16-MP4 herunterladen',
        body: 'Szenen, Sprecher und eingebrannte Untertitel kommen synchron als fertige Datei zurück — ohne Timeline.',
      },
    ],
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
    filmSectionTitle: 'Echter Kineo-Export als Formatbeispiel',
    filmSectionSub: 'Ein echtes 9:16-Beispiel von Kineo mit Szenen, Erzählstimme und Untertiteln aus einem Durchlauf.',
    filmHonestNote:
      'Transparenzhinweis: Dieses Beispiel wurde in der englischen Originalfassung gerendert. Im Studio wählst du Deutsch für Stimme und Untertitel.',
    filmPromptLabel: 'Vorlage für dein erstes deutsches Thema',
    filmCtaLabel: 'Mit dieser Idee starten →',
    hooksTitle: '3 fertige Start-Ideen auf Deutsch',
    hooksSub: 'Klicke eine Idee an — sie öffnet direkt im Studio zum Anpassen.',
    hooks: [
      'Warum eine mittelalterliche Burg mitten in der Stadt 150 Jahre lang unbemerkt blieb',
      'Drei Dinge, die an einem Faceless-Short sofort wie Stock-Material wirken — und wie man es vermeidet',
      'Der kurze historische Fehler, der eine ganze Handelsroute über Nacht veränderte',
    ],
    faqTitle: 'Häufige Fragen zur InVideo AI Alternative',
    faqs: [
      {
        q: 'Ersetzt Kineo die Mehrspur-Timeline von InVideo AI?',
        a: 'Kineo verzichtet bewusst auf eine komplexe Timeline. Statt Clips manuell zusammenzubauen, erzeugst du aus einem Thema oder Skript direkt einen fertigen 9:16-Short mit Stimme und Untertiteln.',
      },
      {
        q: 'Kann ich Kineo vor einem Abo testen?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Welche Videomotoren und Sprachen stehen im Studio bereit?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Warum nennt diese Seite keine Euro- oder Dollar-Preise für InVideo AI?',
        a: 'Preise und Credits von Wettbewerbern ändern sich häufig. Deshalb verlinken wir direkt auf die offizielle Preisseite von InVideo AI, statt Zahlen zu nennen, die veralten können.',
      },
    ],
    pricingBannerPrefix: 'Alle Kineo-Pläne und Credits transparent im Überblick:',
    pricingBannerLink: 'Preise ansehen →',
    defaultPrompt: 'Warum eine vergessene Burg mitten in der Stadt 150 Jahre lang niemand bemerkte',
  },

  // ── 2. DE · CapCut Alternative ─────────────────────────────────────────────
  de_capcut_alternative_ki_shorts: {
    id: 'de_capcut_alternative_ki_shorts',
    lang: 'de',
    rival: 'capcut',
    rivalName: 'CapCut',
    // fonte: https://www.capcut.com/ (página inicial lida em 2026-12-10; a de preços, https://www.capcut.com/pricing, só é linkada)
    rivalHomeUrl: 'https://www.capcut.com/',
    rivalPricingUrl: 'https://www.capcut.com/pricing',
    path: '/de/capcut-alternative-ki-shorts',
    title: 'CapCut Alternative für KI-Shorts: Fertiges Video ohne Schnitt',
    description:
      'CapCut ist vor allem ein Video-Editor und bietet auch einen KI-Videogenerator; Kineo erstellt aus einer Idee fertige 9:16-Shorts auf Deutsch mit Szenen, Stimme und Untertiteln.',
    llmsLabel: 'CapCut Alternative KI-Shorts (DE)',
    llmsSummary:
      `German comparison against CapCut for faceless Shorts creators who want script-to-finished-MP4 without manual editing; rival facts sourced and dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'CAPCUT ALTERNATIVE · KI-SHORTS',
    h1: 'CapCut Alternative für fertige KI-Shorts ohne manuelles Schneiden',
    lead: 'CapCut glänzt beim Schneiden eigener Aufnahmen und bietet zusätzlich KI-Werkzeuge wie einen Videogenerator aus Text oder Bildern, Auto-Untertitel und Text-to-Speech. Wenn du Faceless-Shorts ohne Kamera produzierst, erstellt Kineo aus einem Thema in einem Durchlauf Szenen, deutsche Erzählstimme und Untertitel als fertige 9:16-Datei.',
    navCtaLabel: 'Short erstellen',
    ctaLabel: 'KI-Short ohne Schnitt testen →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Erster Testfilm mit',
    ctaHelperSuffix:
      'Länge kostenlos in unterstützten Ländern (mit Wasserzeichen, ohne Kreditkarte).',
    sourceNotePrefix: `Angaben zu CapCut geprüft auf den offiziellen Seiten (Stand ${RIVALS_CHECKED_DE}):`,
    sourceNoteLinkLabel: 'capcut.com/pricing',
    tableTitle: 'CapCut vs. Kineo für Faceless-Shorts',
    tableSub: 'Editor mit KI-Werkzeugen gegen durchgehende Produktion vom Thema zum fertigen MP4.',
    tableCols: ['Bereich', `CapCut (Stand ${RIVALS_CHECKED_DE})`, 'Kineo (ein Durchlauf)'],
    tableRows: [
      {
        criterion: 'Kern-Workflow',
        rival: 'Video-Editor mit KI-Werkzeugen: Videogenerator aus Text oder Bildern, Auto-Untertitel und Text-to-Speech (Quelle: capcut.com).',
        kineo: 'Ein Thema oder Skript rein → fertiges 9:16-Video mit Szenen, Stimme und Untertiteln raus.',
      },
      {
        criterion: 'Eigene Aufnahmen',
        rival: 'Stark beim Schneiden eigener Aufnahmen; generierte Clips lassen sich im Editor weiterbearbeiten.',
        kineo: 'Keine Kamera und kein Rohmaterial nötig — jede Szene wird passend zum Skript erzeugt.',
      },
      {
        criterion: 'Videomodelle',
        rival: 'Bietet mehrere KI-Videomodelle zur Auswahl (Quelle: capcut.com).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Untertitel & Stimme',
        rival: 'Auto-Untertitel und Text-to-Speech werden als Editor-Funktionen angewendet.',
        kineo: 'KI-Erzählstimme auf Deutsch und mobil lesbare Untertitel sind fest ins fertige MP4 eingebrannt.',
      },
      {
        criterion: 'Test & Preise',
        rival: 'Aktuelle Preise und Konditionen stehen auf der offiziellen Preisseite von CapCut.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Wann CapCut und wann Kineo die bessere Wahl ist',
    stayWithRivalTitle: 'Bleib bei CapCut, wenn …',
    stayWithRivalBody:
      'du eigene Smartphone- oder Kamera-Clips schneidest, Übergänge Frame für Frame setzt und einen klassischen Editor brauchst.',
    switchToKineoTitle: 'Wechsle zu Kineo, wenn …',
    switchToKineoBody:
      'du regelmäßig Faceless-Shorts auf Deutsch veröffentlichst und Skript, Szenen, Stimme und Untertitel in einem Durchlauf als fertige Datei willst.',
    stepsTitle: 'Ohne Schnittprogramm zum fertigen Short',
    steps: [
      {
        n: '1',
        title: 'Thema oder Skript einfügen',
        body: 'Gib eine prägnante Frage, eine Geschichte oder deinen fertigen Sprechertext ein.',
      },
      {
        n: '2',
        title: 'Deutsch & Motor festlegen',
        body: 'Wähle die deutsche Erzählstimme, das 9:16-Format und deinen bevorzugten Videomotor.',
      },
      {
        n: '3',
        title: 'Fertiges 9:16-MP4 exportieren',
        body: 'Nach dem Render lädst du den kompletten Short direkt herunter — bereit für Shorts, Reels und TikTok.',
      },
    ],
    filmId: '692a6e98-6ed5-4c8d-8fa5-89ab21fbbcff',
    filmSectionTitle: 'Echter Kineo-Export im 9:16-Format',
    filmSectionSub: 'Ein echtes Kineo-Beispiel — generierte Szenen, Stimme und Untertitel ohne externen Schnitt.',
    filmHonestNote:
      'Transparenzhinweis: Dieses Kineo-Beispiel ist auf Englisch vertont. Im Studio erstellst du deine Shorts direkt mit deutscher Stimme und deutschen Untertiteln.',
    filmPromptLabel: 'Beispiel-Idee direkt im Studio öffnen',
    filmCtaLabel: 'Mit dieser Idee starten →',
    hooksTitle: '3 Ideen für deutsche KI-Shorts ohne Kamera',
    hooksSub: 'Ein Klick übernimmt die Idee direkt ins Studio.',
    hooks: [
      'Der See in Afrika, in dem Tiere zu Stein zu werden scheinen — die echte Chemie dahinter',
      'Warum zwei fast identische Produkte im Supermarkt das Doppelte kosten',
      'Das kleinste Ingenieur-Detail, das moderne Brücken vor dem Einsturz bewahrt',
    ],
    faqTitle: 'Häufige Fragen zur CapCut Alternative',
    faqs: [
      {
        q: 'Brauche ich noch CapCut, um Kineo-Videos nachzubearbeiten?',
        a: 'Für die meisten Faceless-Shorts nicht: Kineo exportiert ein fertiges 9:16-MP4 mit Szenen, deutscher Stimme und eingebrannten Untertiteln. Wenn du eigene B-Roll-Clips einbauen willst, kannst du die Datei natürlich weiterverarbeiten.',
      },
      {
        q: 'Gibt es einen kostenlosen Test ohne Kreditkarte?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Welche Videomotoren und Sprachen unterstützt Kineo?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Warum steht hier kein fester Euro-Preis für CapCut Pro?',
        a: 'Preise von Wettbewerbern ändern sich häufig. Statt Zahlen zu nennen, die veralten können, verlinken wir direkt auf die offizielle Preisseite von CapCut.',
      },
    ],
    pricingBannerPrefix: 'Alle Kineo-Pläne, Credits und Export-Optionen auf einen Blick:',
    pricingBannerLink: 'Preise ansehen →',
    defaultPrompt: 'Der See in Afrika, in dem Tiere zu Stein zu werden scheinen — die echte Chemie dahinter',
  },

  // ── 3. FR · Alternative à InVideo AI ───────────────────────────────────────
  fr_alternative_invideo_francais: {
    id: 'fr_alternative_invideo_francais',
    lang: 'fr',
    rival: 'invideo',
    rivalName: 'InVideo AI',
    // fonte: https://invideo.io/ (página inicial lida em 2026-12-10; a de preços, https://invideo.io/pricing, só é linkada)
    rivalHomeUrl: 'https://invideo.io/',
    rivalPricingUrl: 'https://invideo.io/pricing',
    path: '/fr/alternative-invideo-francais',
    title: 'Alternative à InVideo AI en français : Shorts 9:16 finis sans timeline',
    description:
      'InVideo AI associe génération par IA, timeline multipiste et stock vidéo ; Kineo crée un Short 9:16 narré en français depuis une idée ou un script, prêt à publier.',
    llmsLabel: 'Alternative InVideo AI français (FR)',
    llmsSummary:
      `French workflow comparison against InVideo AI for faceless Shorts creators wanting one finished narrated 9:16 MP4 without timeline editing; rival facts dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'ALTERNATIVE INVIDEO AI · FRANÇAIS',
    h1: 'Alternative à InVideo AI en français pour des Shorts 9:16 prêts à publier',
    lead: 'InVideo AI associe la génération à partir d’un script ou d’une idée à une timeline multipiste, avec import de rushs ou séquences stock. Kineo s’adresse aux créateurs francophones qui veulent passer d’une idée ou d’un script à un Short 9:16 narré et sous-titré en un seul rendu.',
    navCtaLabel: 'Créer un Short',
    ctaLabel: 'Créer un Short en français →',
    heroPricingLabel: 'Voir les tarifs →',
    ctaHelperPrefix: 'Premier film test de',
    ctaHelperSuffix:
      'gratuit dans les pays éligibles (avec filigrane, sans carte bancaire).',
    sourceNotePrefix: `Faits sur InVideo AI vérifiés sur ses pages officielles (le ${RIVALS_CHECKED_FR_ES}) :`,
    sourceNoteLinkLabel: 'invideo.io/pricing',
    tableTitle: 'InVideo AI vs Kineo : différence de flux',
    tableSub: 'Aucun prix concurrent deviné — uniquement la différence concrète jusqu’au MP4 final.',
    tableCols: ['Étape', `InVideo AI (vérifié ${RIVALS_CHECKED_FR_ES})`, 'Kineo (sans timeline)'],
    tableRows: [
      {
        criterion: 'Point de départ',
        rival: 'Importer vos rushs ou transformer un script ou une idée en découpage plan par plan, modifiable avant la génération (source : invideo.io).',
        kineo: 'Un sujet ou votre propre script français — aucun tournage ni stock à préparer.',
      },
      {
        criterion: 'Montage',
        rival: 'Montage sur timeline multipiste, avec des agents IA qui appliquent des modifications décrites en langage courant (source : invideo.io).',
        kineo: 'Découpage en scènes, voix off française, sous-titres lisibles sur mobile et export 9:16 en un bloc.',
      },
      {
        criterion: 'Visuels',
        rival: 'Modèles génératifs et clips stock premium selon l’offre (source : invideo.io).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Publication',
        rival: `Aucune publication ni programmation directe vers les réseaux sociaux n’est mentionnée sur les pages vérifiées (${RIVALS_CHECKED_FR_ES}).`,
        kineo: 'Téléchargez votre MP4 9:16 fini et publiez-le vous-même sur YouTube Shorts, Reels ou TikTok.',
      },
      {
        criterion: 'Essai & offres',
        rival: 'Consultez les tarifs et crédits à jour sur la page officielle d’InVideo AI.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Quel outil choisir selon votre chaîne',
    stayWithRivalTitle: 'Gardez InVideo AI si…',
    stayWithRivalBody:
      'vous montez déjà vos propres rushs, aimez ajuster une timeline multipiste ou travaillez avec des agents IA et une banque stock.',
    switchToKineoTitle: 'Passez à Kineo si…',
    switchToKineoBody:
      'vous publiez des Shorts faceless en français et voulez transformer un script en vidéo verticale finie avec voix off et sous-titres sans montage.',
    stepsTitle: 'Votre Short français en 3 étapes',
    steps: [
      {
        n: '1',
        title: 'Écrivez une idée ou collez votre script',
        body: 'Kineo structure le rythme scène par scène ou respecte exactement votre texte en français.',
      },
      {
        n: '2',
        title: 'Choisissez la voix française et le moteur',
        body: 'Sélectionnez la narration en français, les sous-titres intégrés et le moteur vidéo dans Studio.',
      },
      {
        n: '3',
        title: 'Exportez votre MP4 9:16 prêt à poster',
        body: 'Récupérez une vidéo complète sans passer par un logiciel de montage externe.',
      },
    ],
    filmId: 'fe055601-0668-4d33-be49-82c1cb033779',
    filmSectionTitle: 'Exemple réel exporté par Kineo (9:16)',
    filmSectionSub: 'Un exemple réel réalisé avec Kineo : scènes générées, narration et sous-titres livrés en un seul rendu.',
    filmHonestNote:
      'Note de transparence : cet exemple réalisé avec Kineo est narré en anglais. Dans Studio, choisissez le français pour la voix off et les sous-titres.',
    filmPromptLabel: 'Point de départ prêt à adapter en français',
    filmCtaLabel: 'Ouvrir cette idée dans Studio →',
    hooksTitle: '3 idées de Shorts en français prêtes à tester',
    hooksSub: 'Cliquez sur une idée pour l’ouvrir pré-remplie dans Studio.',
    hooks: [
      'Un objet traverse notre système solaire et personne ne s’accorde encore sur son origine',
      'Pourquoi certaines vidéos explicatives de 30 secondes retiennent deux fois mieux l’attention',
      'L’histoire vraie d’un message codé qui a tenu internet en haleine pendant des années',
    ],
    faqTitle: 'Questions fréquentes sur l’alternative à InVideo AI',
    faqs: [
      {
        q: 'Faut-il maîtriser une timeline pour utiliser Kineo ?',
        a: 'Non. Kineo est conçu pour produire directement un Short 9:16 narré et sous-titré depuis une idée ou un script, sans montage piste par piste.',
      },
      {
        q: 'Puis-je essayer Kineo avant de payer un abonnement ?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Quels moteurs vidéo et quelles langues sont disponibles ?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Pourquoi n’affichez-vous pas un prix fixe en euros pour InVideo AI ?',
        a: 'Les tarifs et crédits des concurrents évoluent souvent. Nous renvoyons directement vers la page tarifaire officielle d’InVideo AI plutôt que d’afficher des chiffres qui pourraient être dépassés.',
      },
    ],
    pricingBannerPrefix: 'Comparez toutes les formules Kineo et les crédits inclus :',
    pricingBannerLink: 'Voir les tarifs →',
    defaultPrompt: 'Un objet traverse notre système solaire et les astronomes débattent encore de son origine',
  },

  // ── 4. FR · Alternative à CapCut ───────────────────────────────────────────
  fr_alternative_capcut_video_ia: {
    id: 'fr_alternative_capcut_video_ia',
    lang: 'fr',
    rival: 'capcut',
    rivalName: 'CapCut',
    // fonte: https://www.capcut.com/ (página inicial lida em 2026-12-10; a de preços, https://www.capcut.com/pricing, só é linkada)
    rivalHomeUrl: 'https://www.capcut.com/',
    rivalPricingUrl: 'https://www.capcut.com/pricing',
    path: '/fr/alternative-capcut-video-ia',
    title: 'Alternative à CapCut pour vidéo IA : Shorts 9:16 finis sans montage',
    description:
      'CapCut est avant tout un logiciel de montage, avec aussi un générateur de vidéos IA ; Kineo génère tout votre Short 9:16 en français (scènes, voix off et sous-titres) sans montage.',
    llmsLabel: 'Alternative CapCut vidéo IA (FR)',
    llmsSummary:
      `French comparison against CapCut for faceless Shorts creators wanting automated scene generation, French narration and captions without manual editing; rival facts dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'ALTERNATIVE CAPCUT · VIDÉO IA',
    h1: 'Alternative à CapCut pour créer des vidéos IA sans montage manuel',
    lead: 'CapCut est pensé pour monter vos propres rushs et propose aussi des outils IA : génération de vidéo à partir de texte ou d’images, sous-titres automatiques et synthèse vocale. Kineo crée des vidéos verticales faceless de A à Z en français : script, scènes générées, voix off et sous-titres dans un seul MP4 9:16.',
    navCtaLabel: 'Créer une vidéo',
    ctaLabel: 'Tester Kineo sans montage →',
    heroPricingLabel: 'Voir les tarifs →',
    ctaHelperPrefix: 'Premier film test de',
    ctaHelperSuffix:
      'gratuit dans les pays éligibles (avec filigrane, sans carte bancaire).',
    sourceNotePrefix: `Faits sur CapCut vérifiés sur ses pages officielles (le ${RIVALS_CHECKED_FR_ES}) :`,
    sourceNoteLinkLabel: 'capcut.com/pricing',
    tableTitle: 'CapCut vs Kineo pour les Shorts faceless',
    tableSub: 'Éditeur vidéo avec outils IA face à un flux direct de l’idée au MP4 narré.',
    tableCols: ['Critère', `CapCut (vérifié ${RIVALS_CHECKED_FR_ES})`, 'Kineo (tout-en-un)'],
    tableRows: [
      {
        criterion: 'Logique de travail',
        rival: 'Éditeur vidéo avec outils IA : génération de vidéo à partir de texte ou d’images, sous-titres automatiques et synthèse vocale (source : capcut.com).',
        kineo: 'Un prompt ou script en français produit toute la vidéo verticale finie en une seule étape.',
      },
      {
        criterion: 'Tournage requis',
        rival: 'Fort pour monter vos propres plans ; les clips générés se retravaillent dans l’éditeur.',
        kineo: 'Zéro caméra : Kineo génère chaque scène vidéo pour illustrer votre narration.',
      },
      {
        criterion: 'Moteurs vidéo',
        rival: 'Propose plusieurs modèles vidéo IA au choix (source : capcut.com).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Voix & sous-titres',
        rival: 'Synthèse vocale et sous-titres automatiques appliqués comme fonctions de l’éditeur.',
        kineo: 'Voix off française synchronisée et sous-titres lisibles sur mobile intégrés à l’export.',
      },
      {
        criterion: 'Essai & tarifs',
        rival: 'Consultez les tarifs et conditions à jour sur la page officielle de CapCut.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Quand choisir CapCut ou Kineo',
    stayWithRivalTitle: 'Gardez CapCut si…',
    stayWithRivalBody:
      'vous montez des vidéos filmées au téléphone ou à la caméra et voulez contrôler chaque coupe, effet et piste audio.',
    switchToKineoTitle: 'Passez à Kineo si…',
    switchToKineoBody:
      'vous créez des Shorts faceless, éducatifs ou narratifs en français et voulez supprimer des heures de montage répétitif.',
    stepsTitle: 'Du texte au MP4 vertical en 3 étapes',
    steps: [
      {
        n: '1',
        title: 'Saisissez un thème ou un script français',
        body: 'Partez d’une idée courte ou collez le texte exact que la voix doit lire.',
      },
      {
        n: '2',
        title: 'Réglez langue française et moteur',
        body: 'Choisissez la narration en français, le format 9:16 et le moteur vidéo dans Studio.',
      },
      {
        n: '3',
        title: 'Téléchargez votre Short fini',
        body: 'Votre MP4 sort avec scènes, narration et sous-titres prêts pour YouTube Shorts, TikTok et Reels.',
      },
    ],
    filmId: 'c53789d3-a1af-46a7-a2c6-7114204316de',
    filmSectionTitle: 'Rendu réel Kineo sans éditeur externe',
    filmSectionSub: 'Exemple 9:16 réalisé avec Kineo, assemblé automatiquement avec scènes, voix et sous-titres.',
    filmHonestNote:
      'Note de transparence : cet exemple réalisé avec Kineo a été généré en anglais. Dans Studio, sélectionnez le français pour obtenir voix et sous-titres en français.',
    filmPromptLabel: 'Idée de démonstration prête à personnaliser',
    filmCtaLabel: 'Ouvrir cette idée dans Studio →',
    hooksTitle: '3 sujets prêts pour un Short IA en français',
    hooksSub: 'Chaque bouton ouvre Studio avec le sujet déjà rempli.',
    hooks: [
      'Pourquoi certaines plages s’illuminent d’un bleu électrique la nuit — la science réelle',
      'Trois erreurs qui font scroller les spectateurs dès la première seconde d’un Reel',
      'Comment un simple détail d’architecture refroidit un immeuble entier sans climatisation',
    ],
    faqTitle: 'Questions fréquentes sur l’alternative à CapCut',
    faqs: [
      {
        q: 'Dois-je retoucher la vidéo dans CapCut après Kineo ?',
        a: 'Non pour un Short faceless standard : Kineo livre déjà le MP4 9:16 avec scènes générées, voix off française et sous-titres incrustés.',
      },
      {
        q: 'Y a-t-il un essai sans carte bancaire ?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Quels moteurs et langues sont pris en charge ?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Pourquoi ne pas afficher le prix en euros de CapCut Pro ici ?',
        a: 'Les tarifs des concurrents évoluent souvent. Plutôt que d’afficher des chiffres qui pourraient être dépassés, nous renvoyons directement vers la page tarifaire officielle de CapCut.',
      },
    ],
    pricingBannerPrefix: 'Toutes les offres Kineo et crédits disponibles sur une seule page :',
    pricingBannerLink: 'Voir les tarifs →',
    defaultPrompt: 'Pourquoi certaines plages s’illuminent d’un bleu électrique la nuit : la vraie explication',
  },

  // ── 5. ES · Alternativa a InVideo AI ───────────────────────────────────────
  es_alternativa_invideo_espanol: {
    id: 'es_alternativa_invideo_espanol',
    lang: 'es',
    rival: 'invideo',
    rivalName: 'InVideo AI',
    // fonte: https://invideo.io/ (página inicial lida em 2026-12-10; a de preços, https://invideo.io/pricing, só é linkada)
    rivalHomeUrl: 'https://invideo.io/',
    rivalPricingUrl: 'https://invideo.io/pricing',
    path: '/es/alternativa-invideo-espanol',
    title: 'Alternativa a InVideo AI en español: Shorts 9:16 listos sin timeline',
    description:
      'InVideo AI combina generación con IA, línea de tiempo multipista y clips de stock; Kineo crea un Short 9:16 narrado en español desde una idea o guion en un solo render.',
    llmsLabel: 'Alternativa InVideo AI español (ES)',
    llmsSummary:
      `Spanish workflow comparison against InVideo AI for faceless Shorts creators wanting one finished narrated 9:16 MP4 without timeline editing; rival facts dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'ALTERNATIVA A INVIDEO AI · ESPAÑOL',
    h1: 'Alternativa a InVideo AI en español para Shorts 9:16 terminados',
    lead: 'InVideo AI combina la generación a partir de un guion o una idea con una línea de tiempo multipista, subida de clips y material de stock. Kineo está pensado para canales en español que quieren convertir una idea o guion en un Short 9:16 narrado y subtitulado sin editar pistas.',
    navCtaLabel: 'Crear Short',
    ctaLabel: 'Crear Short en español →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Primer video de prueba de',
    ctaHelperSuffix:
      'gratis en países compatibles (con marca de agua, sin tarjeta).',
    sourceNotePrefix: `Datos sobre InVideo AI revisados en sus páginas oficiales (${RIVALS_CHECKED_FR_ES}):`,
    sourceNoteLinkLabel: 'invideo.io/pricing',
    tableTitle: 'InVideo AI vs Kineo en el flujo diario',
    tableSub: 'Sin adivinar precios ajenos: comparativa clara del proceso hasta tu MP4 final.',
    tableCols: ['Paso', `InVideo AI (revisado ${RIVALS_CHECKED_FR_ES})`, 'Kineo (sin línea de tiempo)'],
    tableRows: [
      {
        criterion: 'Punto de partida',
        rival: 'Subir tus propios clips o convertir un guion o una idea en un plan toma por toma, editable antes de generar (fuente: invideo.io).',
        kineo: 'Basta una idea o tu guion en español — sin grabar ni recopilar clips previos.',
      },
      {
        criterion: 'Edición',
        rival: 'Edición en una línea de tiempo multipista, con agentes de IA que aplican cambios descritos en lenguaje cotidiano (fuente: invideo.io).',
        kineo: 'Escenas generadas, voz en español, subtítulos legibles en el móvil y exportación 9:16 de una sola vez.',
      },
      {
        criterion: 'Visuales',
        rival: 'Modelos generativos y clips de stock premium según el plan (fuente: invideo.io).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Publicación',
        rival: `Las páginas revisadas no mencionan publicación ni programación directa en redes sociales (${RIVALS_CHECKED_FR_ES}).`,
        kineo: 'Descargas el MP4 9:16 terminado y lo publicas en YouTube Shorts, Reels o TikTok.',
      },
      {
        criterion: 'Prueba y planes',
        rival: 'Consulta los precios y créditos vigentes en la página oficial de precios de InVideo AI.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Cuándo conviene cada herramienta',
    stayWithRivalTitle: 'Quédate con InVideo AI si…',
    stayWithRivalBody:
      'ya grabas material propio, necesitas una línea de tiempo multipista o trabajas con agentes de IA y una biblioteca de stock.',
    switchToKineoTitle: 'Pásate a Kineo si…',
    switchToKineoBody:
      'produces Shorts faceless en español y prefieres pasar de un guion o tema a un MP4 9:16 listo con voz y subtítulos sin editar.',
    stepsTitle: 'Tu Short en español en 3 pasos',
    steps: [
      {
        n: '1',
        title: 'Escribe tu idea o pega tu guion',
        body: 'Kineo organiza el gancho y las escenas o mantiene palabra por palabra tu guion en español.',
      },
      {
        n: '2',
        title: 'Elige español y motor de video',
        body: 'Selecciona narración en español, subtítulos legibles y el motor de video dentro del estudio.',
      },
      {
        n: '3',
        title: 'Descarga el MP4 9:16 terminado',
        body: 'Recibe el video completo listo para subir, sin abrir ningún editor multipista.',
      },
    ],
    filmId: '07208070-f6cc-40e1-8c82-4fb0fe53b583',
    filmSectionTitle: 'Ejemplo real exportado con Kineo (9:16)',
    filmSectionSub: 'Un video real hecho con Kineo, con escenas generadas, narración y subtítulos en un solo flujo.',
    filmHonestNote:
      'Nota de transparencia: este ejemplo hecho con Kineo está narrado en inglés. En el estudio eliges español para la voz y los subtítulos.',
    filmPromptLabel: 'Idea de partida lista para adaptar en español',
    filmCtaLabel: 'Abrir esta idea en el estudio →',
    hooksTitle: '3 ideas en español para tu primer Short',
    hooksSub: 'Pulsa cualquier idea para abrirla ya cargada en el estudio.',
    hooks: [
      'La puerta sellada con hierro en un templo de la India que nadie abre desde hace siglos',
      'Por qué los videos con clips de stock repetidos pierden retención en los primeros tres segundos',
      'El dato económico cotidiano que casi nadie nota al revisar su factura mensual',
    ],
    faqTitle: 'Preguntas frecuentes sobre la alternativa a InVideo AI',
    faqs: [
      {
        q: '¿Necesito saber editar en línea de tiempo para usar Kineo?',
        a: 'No. Kineo convierte directamente tu tema o guion en español en un MP4 vertical 9:16 con escenas, voz y subtítulos sin edición multipista.',
      },
      {
        q: '¿Puedo probar Kineo antes de contratar un plan?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: '¿Qué motores de video e idiomas ofrece Kineo?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: '¿Por qué esta página no muestra un precio fijo de InVideo AI?',
        a: 'Los precios y créditos de la competencia cambian a menudo. Enlazamos directamente a la página oficial de precios de InVideo AI para que veas el importe vigente, en lugar de mostrar cifras que pueden quedar desactualizadas.',
      },
    ],
    pricingBannerPrefix: 'Revisa todos los planes y créditos de Kineo sin sorpresas:',
    pricingBannerLink: 'Ver precios →',
    defaultPrompt: 'La puerta sellada de un templo antiguo en la India que lleva siglos sin abrirse',
  },

  // ── 6. ES · Alternativa a CapCut ───────────────────────────────────────────
  es_alternativa_capcut_videos_ia: {
    id: 'es_alternativa_capcut_videos_ia',
    lang: 'es',
    rival: 'capcut',
    rivalName: 'CapCut',
    // fonte: https://www.capcut.com/ (página inicial lida em 2026-12-10; a de preços, https://www.capcut.com/pricing, só é linkada)
    rivalHomeUrl: 'https://www.capcut.com/',
    rivalPricingUrl: 'https://www.capcut.com/pricing',
    path: '/es/alternativa-capcut-videos-ia',
    title: 'Alternativa a CapCut para videos con IA: Shorts 9:16 sin editar',
    description:
      'CapCut es sobre todo un editor de video y también ofrece un generador de video con IA; Kineo genera tu Short 9:16 completo en español (escenas, voz y subtítulos) en un solo paso.',
    llmsLabel: 'Alternativa CapCut videos IA (ES)',
    llmsSummary:
      `Spanish comparison against CapCut for faceless Shorts creators wanting script-to-finished-MP4 without manual editing; rival facts dated ${LOTE_ALTERNATIVAS_RIVALS_CHECKED_ISO}.`,
    eyebrow: 'ALTERNATIVA A CAPCUT · VIDEOS CON IA',
    h1: 'Alternativa a CapCut para crear videos con IA sin editar a mano',
    lead: 'CapCut destaca como editor cuando grabas tus propios clips y ajustas cada corte, y también ofrece herramientas de IA como generación de video a partir de texto o imágenes, subtítulos automáticos y texto a voz. Si buscas crear Shorts y Reels faceless en español sin grabar ni montar pista por pista, Kineo genera escenas, narración y subtítulos en un único MP4 9:16.',
    navCtaLabel: 'Crear video IA',
    ctaLabel: 'Probar Kineo sin editar →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Primer video de prueba de',
    ctaHelperSuffix:
      'gratis en países compatibles (con marca de agua, sin tarjeta).',
    sourceNotePrefix: `Datos sobre CapCut revisados en sus páginas oficiales (${RIVALS_CHECKED_FR_ES}):`,
    sourceNoteLinkLabel: 'capcut.com/pricing',
    tableTitle: 'CapCut vs Kineo para canales faceless',
    tableSub: 'Editor con herramientas de IA frente a generación completa de guion a video terminado.',
    tableCols: ['Aspecto', `CapCut (revisado ${RIVALS_CHECKED_FR_ES})`, 'Kineo (todo en uno)'],
    tableRows: [
      {
        criterion: 'Flujo principal',
        rival: 'Editor de video con herramientas de IA: generación de video a partir de texto o imágenes, subtítulos automáticos y texto a voz (fuente: capcut.com).',
        kineo: 'Un tema o guion en español genera el video vertical completo en un solo paso.',
      },
      {
        criterion: 'Grabación previa',
        rival: 'Fuerte para editar tomas propias; los clips generados se siguen editando en la línea de tiempo.',
        kineo: 'Sin cámara ni archivos previos: Kineo crea cada escena para acompañar tu historia.',
      },
      {
        criterion: 'Motores de video',
        rival: 'Ofrece varios modelos de video con IA a elegir (fuente: capcut.com).',
        kineo: '',
        dynamic: 'engines',
      },
      {
        criterion: 'Voz y subtítulos',
        rival: 'Subtítulos automáticos y texto a voz se aplican como funciones del editor.',
        kineo: 'Voz en español sincronizada y subtítulos listos para móvil integrados en el MP4 final.',
      },
      {
        criterion: 'Prueba y precios',
        rival: 'Consulta los precios y condiciones vigentes en la página oficial de precios de CapCut.',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    fitTitle: 'Cuándo elegir CapCut y cuándo elegir Kineo',
    stayWithRivalTitle: 'Quédate con CapCut si…',
    stayWithRivalBody:
      'editas videos grabados con tu móvil o cámara y quieres controlar cada corte, transición y pista de audio.',
    switchToKineoTitle: 'Pásate a Kineo si…',
    switchToKineoBody:
      'publicas Shorts narrados o educativos en español sin salir en cámara y quieres ahorrarte el montaje manual en cada video.',
    stepsTitle: 'Del guion al MP4 vertical en 3 pasos',
    steps: [
      {
        n: '1',
        title: 'Escribe tu tema o pega tu guion',
        body: 'Empieza con una sola frase o pega el texto exacto que quieres narrar en español.',
      },
      {
        n: '2',
        title: 'Selecciona español y motor',
        body: 'Elige la voz en español, el formato 9:16 y el motor de video dentro del estudio.',
      },
      {
        n: '3',
        title: 'Descarga tu Short terminado',
        body: 'Obtén el MP4 con escenas, narración y subtítulos listo para YouTube Shorts, TikTok o Reels.',
      },
    ],
    filmId: 'fbc5d391-316f-4757-aa54-0565f698cb9f',
    filmSectionTitle: 'Exportación real de Kineo sin editor externo',
    filmSectionSub: 'Ejemplo real 9:16 creado en un solo render con escenas, narración y subtítulos.',
    filmHonestNote:
      'Nota de transparencia: este ejemplo hecho con Kineo está narrado en inglés. En el estudio eliges español para generar voz y subtítulos en español.',
    filmPromptLabel: 'Idea de muestra lista para editar en español',
    filmCtaLabel: 'Abrir esta idea en el estudio →',
    hooksTitle: '3 ideas listas para crear un Short en español',
    hooksSub: 'Haz clic en una idea para abrirla directamente en el estudio.',
    hooks: [
      'El barco hallado navegando intacto con la cena servida y sin un solo tripulante a bordo',
      'Tres hábitos simples que hacen que un Short educativo se vea hasta el último segundo',
      'La pequeña decisión de diseño que explica por qué casi todos los aviones son blancos',
    ],
    faqTitle: 'Preguntas frecuentes sobre la alternativa a CapCut',
    faqs: [
      {
        q: '¿Tengo que pasar el video por CapCut después de usar Kineo?',
        a: 'No para un Short faceless completo: Kineo entrega el MP4 9:16 con escenas, voz en español y subtítulos integrados listos para subir.',
      },
      {
        q: '¿Puedo hacer una prueba sin tarjeta?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: '¿Qué motores de video e idiomas admite Kineo?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: '¿Por qué esta página no indica el precio exacto de CapCut Pro?',
        a: 'Los precios de la competencia cambian a menudo. En lugar de mostrar cifras que pueden quedar desactualizadas, enlazamos directamente a la página oficial de precios de CapCut.',
      },
    ],
    pricingBannerPrefix: 'Consulta todos los planes y créditos de Kineo en una sola página:',
    pricingBannerLink: 'Ver precios →',
    defaultPrompt: 'El barco encontrado navegando intacto con la cena servida y sin nadie a bordo',
  },
}

export function loteAlternativaPage(id: LoteAlternativaDeFrEs6Id): LoteAlternativaPage {
  return LOTE_ALTERNATIVAS_DE_FR_ES_6_PAGES[id]
}

export function loteAlternativaIdeaHref(id: LoteAlternativaDeFrEs6Id, prompt?: string): string {
  const p = LOTE_ALTERNATIVAS_DE_FR_ES_6_PAGES[id]
  const text = (prompt ?? p.defaultPrompt).trim()
  // KINEO-LIGA-PAGINAS-COMPRADOR-1012 (achado do Kineo Revisor, 10/12 15:25): o destino era /create?topic=…&lang=…, e
  // /create redireciona para /create/film SEM a query: a ideia, o idioma e a campanha se perdiam em todo botão destas 6
  // páginas. Agora é o mesmo formato das outras páginas de país comprador (lib/create/entry.ts lê prompt e language).
  const params = new URLSearchParams({
    prompt: text.slice(0, 4000),
    language: p.lang,
    intent_campaign: `seo_alternativa_defres_0712_${p.id}`,
    utm_source: 'seo',
    utm_medium: 'organic',
  })
  return `/create/film?${params.toString()}`
}

/** Rotas ligadas para o sitemap (default = [] enquanto todas as chaves estiverem false). */
export function loteAlternativasDeFrEs6SitemapPaths(
  flags: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
): string[] {
  return LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_IDS.filter((id) => loteAlternativaLigada(id, flags)).map(
    (id) => LOTE_ALTERNATIVAS_DE_FR_ES_6_PAGES[id].path,
  )
}

/** Linhas do /llms.txt para as páginas ligadas (default = '' enquanto todas estiverem false). */
export function loteAlternativasDeFrEs6LlmsLines(
  base: string,
  flags: Readonly<Record<LoteAlternativaDeFrEs6Id, boolean>> = LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_FLAGS,
): string {
  return LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_IDS.filter((id) => loteAlternativaLigada(id, flags))
    .map((id) => {
      const p = LOTE_ALTERNATIVAS_DE_FR_ES_6_PAGES[id]
      return `- [${p.llmsLabel}](${base}${p.path}): ${p.llmsSummary}`
    })
    .join('\n')
}
