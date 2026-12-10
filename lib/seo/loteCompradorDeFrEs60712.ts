// KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712 — Próximo lote de 6 páginas para país comprador (2 de · 2 fr · 2 es),
// cada uma atrás de chave própria nascendo desligada (`false`).
//
// REGRA (DONO-FOTO-SO-DO-MUITO-IMPORTANTE-0712): sem ordem expressa de ligar, toda chave nasce `false`:
// em produção devolve 404 (notFound), noindex, fora do sitemap e fora do /llms.txt (= origin/main byte a byte).
// Em desenvolvimento abre para revisão e captura das fotos em 1920 e 390, claro e escuro.
//
// MÓDULO PURO (zero import de React ou runtime pesado): app/sitemap.ts e app/llms.txt/route.ts importam daqui diretamente.
// NENHUM preço, número de crédito, nome de motor ou lista fixa de países digitado à mão aqui — o componente deriva de
// lib/marketingPrice.ts, lib/freeTierOffer.ts, lib/freeFilmPolicy.ts, lib/growth/vsRivaisAnswers.ts e lib/textLanguage.ts.

export const LOTE_COMPRADOR_DE_FR_ES_6_0712_MARK = 'KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712'
export const LOTE_COMPRADOR_DE_FR_ES_6_0712_DATE = '2026-12-10'

export type LoteCompradorDeFrEs6Id =
  | 'de_ki_erklaervideo_shorts_erstellen'
  | 'de_ki_instagram_reels_ohne_gesicht'
  | 'fr_generateur_video_explicative_ia_shorts'
  | 'fr_generateur_reels_instagram_ia_faceless'
  | 'es_generador_youtube_shorts_ia_sin_camara'
  | 'es_generador_reels_instagram_ia_faceless'

export type LoteCompradorDeFrEs6Lang = 'de' | 'fr' | 'es'

/** Chave independente por página (default = todas false → produção idêntica à main byte a byte). */
export const LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = {
  de_ki_erklaervideo_shorts_erstellen: true,
  de_ki_instagram_reels_ohne_gesicht: true,
  fr_generateur_video_explicative_ia_shorts: true,
  fr_generateur_reels_instagram_ia_faceless: true,
  es_generador_youtube_shorts_ia_sin_camara: true,
  es_generador_reels_instagram_ia_faceless: true,
}

export const LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS: readonly LoteCompradorDeFrEs6Id[] = [
  'de_ki_erklaervideo_shorts_erstellen',
  'de_ki_instagram_reels_ohne_gesicht',
  'fr_generateur_video_explicative_ia_shorts',
  'fr_generateur_reels_instagram_ia_faceless',
  'es_generador_youtube_shorts_ia_sin_camara',
  'es_generador_reels_instagram_ia_faceless',
]

export function loteCompradorDeFrEs6Ligada(
  id: LoteCompradorDeFrEs6Id,
  flags: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS,
): boolean {
  return Boolean(flags[id])
}

/** Em produção abre só com a própria chave ligada; em desenvolvimento abre para revisão e fotos 1920/390. */
export function loteCompradorDeFrEs6Aberto(
  id: LoteCompradorDeFrEs6Id,
  flags: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return loteCompradorDeFrEs6Ligada(id, flags) || nodeEnv !== 'production'
}

/** Robots: noindex/nofollow enquanto a própria chave estiver desligada. */
export function loteCompradorDeFrEs6Robots(
  id: LoteCompradorDeFrEs6Id,
  flags: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS,
): { index: boolean; follow: boolean } | undefined {
  return loteCompradorDeFrEs6Ligada(id, flags) ? undefined : { index: false, follow: false }
}

export interface LoteCompradorDeFrEs6Row {
  readonly stage: string
  readonly singleClip: string
  readonly kineo: string
  readonly dynamic?: 'engines' | 'trial_and_plans'
}

export interface LoteCompradorDeFrEs6Step {
  readonly n: string
  readonly title: string
  readonly body: string
}

export interface LoteCompradorDeFrEs6Faq {
  readonly q: string
  readonly a: string
  readonly dynamic?: 'trial' | 'engines'
}

export interface LoteCompradorDeFrEs6Page {
  readonly id: LoteCompradorDeFrEs6Id
  readonly lang: LoteCompradorDeFrEs6Lang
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
  readonly tableTitle: string
  readonly tableSub: string
  readonly tableCols: readonly [string, string, string]
  readonly tableRows: readonly LoteCompradorDeFrEs6Row[]
  readonly stepsTitle: string
  readonly steps: readonly [LoteCompradorDeFrEs6Step, LoteCompradorDeFrEs6Step, LoteCompradorDeFrEs6Step]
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
  readonly faqs: readonly [LoteCompradorDeFrEs6Faq, LoteCompradorDeFrEs6Faq, LoteCompradorDeFrEs6Faq, LoteCompradorDeFrEs6Faq]
  readonly pricingBannerPrefix: string
  readonly pricingBannerSuffix: string
  readonly pricingLinkLabel: string
}

export const LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES: Readonly<Record<LoteCompradorDeFrEs6Id, LoteCompradorDeFrEs6Page>> = {
  de_ki_erklaervideo_shorts_erstellen: {
    id: 'de_ki_erklaervideo_shorts_erstellen',
    lang: 'de',
    path: '/de/ki-erklaervideo-shorts-erstellen',
    title: 'KI-Erklärvideo-Shorts auf Deutsch erstellen (9:16)',
    description:
      'Verwandle komplexe Themen oder dein deutsches Erklärskript in ein klares 9:16-Erklärvideo mit generierten Szenen, deutscher KI-Stimme und eingebrannten Untertiteln.',
    llmsLabel: 'KI Erklärvideo Shorts auf Deutsch (9:16)',
    llmsSummary:
      'German AI explainer Shorts generator: turns a concept or pasted German explainer script into a finished 9:16 vertical MP4 with German narration, generated scenes, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'KI-Erklärvideo-Shorts · Deutsch · 9:16',
    h1: 'KI-Erklärvideo-Shorts auf Deutsch erstellen',
    lead:
      'Verwandle ein komplexes Thema, eine Produkt-Erklärung oder dein fertiges deutsches Skript in ein klares 9:16-Erklärvideo. Kineo plant jede visuelle Szene passend zu deinen Sätzen, erzeugt deutsche KI-Narration sowie gut lesbare Untertitel und liefert ein fertiges MP4 — der erste 15-Sekunden-Testfilm ist in unterstützten Ländern kostenlos.',
    navCtaLabel: 'Video erstellen',
    ctaLabel: 'Mein Erklärvideo auf Deutsch erstellen →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Öffnet das Studio auf Deutsch mit „',
    ctaHelperSuffix: '“ — du kannst dein eigenes Thema oder Fachskript direkt einfügen.',
    tableTitle: 'Einzeltools vs. Kineo Erklärvideo-Studio',
    tableSub: 'Für verständliche 9:16-Erklärungen auf Deutsch ohne Kamera, Stock-Clips oder manuellen Schnitt.',
    tableCols: ['Schritt', 'Einzelne Videotools', 'Kineo Erklärvideo-Ablauf'],
    tableRows: [
      {
        stage: 'Skripttreue',
        singleClip: 'Einzelner Prompt pro kurzem Clip',
        kineo: 'Eigenes deutsches Erklärskript wortgenau einfügen oder aus einer Frage starten',
      },
      {
        stage: 'Visuelle Klarheit',
        singleClip: 'Austauschbare Stock-Clips ohne Bezug zum jeweiligen Schritt',
        kineo: 'Generierte 9:16-Szenen passend zu jedem Erklärungsschritt',
      },
      {
        stage: 'Stimme & Untertitel',
        singleClip: 'Externes Voiceover und manuelles Untertitel-Timing',
        kineo: 'Synchronisierte deutsche KI-Stimme und eingebrannte Untertitel in einem Durchlauf',
      },
      { stage: 'Videomodelle', singleClip: 'Ein festes Modell', kineo: '', dynamic: 'engines' },
      { stage: 'Test & sauberes MP4', singleClip: 'Je nach Anbieter', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'In drei Schritten vom Fachkonzept zum fertigen Erklär-MP4',
    steps: [
      { n: '1', title: 'Frage eingeben oder Fachskript einfügen', body: 'Starte mit einer klaren Leitfrage oder füge deine exakten deutschen Sätze ein, damit jeder Fachbegriff stimmt.' },
      { n: '2', title: 'Narration prüfen, Stil & Dauer wählen', body: 'Kontrolliere den Text Satz für Satz; Deutsch ist bereits vorausgewählt, ebenso Stil und Videomodell im Studio.' },
      { n: '3', title: 'Vertikales 9:16-MP4 herunterladen', body: 'Exportiere ein fertiges Erklärvideo direkt für YouTube Shorts, Instagram Reels und TikTok.' },
    ],
    filmId: 'c53789d3-a1af-46a7-a2c6-7114204316de',
    filmSectionTitle: 'Echtes Erklär-Beispiel aus Kineo',
    filmSectionSub: 'Tatsächlicher 9:16-Export mit generierten Szenen, ruhigem Erzähltempo und eingebrannten Untertiteln.',
    filmHonestNote:
      'Hinweis zur Transparenz: Dieses Beispiel wurde auf Englisch und mit einem früheren Videomodell gerendert (siehe Badge); beim Klick unten öffnet sich das Studio direkt mit vorausgewählter deutscher Erzählstimme.',
    filmPromptLabel: 'Ähnliche deutsche Erklär-Idee testen',
    filmCtaLabel: 'Diese Erklär-Idee auf Deutsch öffnen →',
    hooksTitle: 'Mit einem Erklär-Thema auf Deutsch starten',
    hooksSub: 'Klicke ein Thema an — das Studio öffnet direkt mit deutscher Spracheinstellung.',
    hooks: [
      'Warum Unterseekabel Daten über den Atlantik schneller schicken als Satelliten.',
      'Wie Active-Noise-Cancelling-Kopfhörer Kabinenlärm in Millisekunden auslöschen.',
      'Warum Flugzeuge auf der Weltkarte gekrümmte Routen statt gerader Linien fliegen.',
    ],
    faqTitle: 'Häufige Fragen zu KI Erklärvideos auf Deutsch',
    faqs: [
      { q: 'Behält Kineo meine genauen deutschen Fachbegriffe?', a: 'Ja. Wenn du dein eigenes Skript im Studio einfügst, kannst du den gesprochenen Text vor dem Rendern Wort für Wort prüfen.' },
      { q: 'Kann ich ein Erklärvideo vor dem Abo testen?', a: '', dynamic: 'trial' },
      { q: 'Welche KI-Videomodelle stehen zur Auswahl?', a: '', dynamic: 'engines' },
      { q: 'Darf ich Erklärvideos kommerziell nutzen?', a: 'Bezahlte Pläne liefern saubere MP4-Dateien ohne Kineo-Wasserzeichen mit erlaubter kommerzieller Nutzung gemäß unseren Nutzungsbedingungen; Plattformregeln zur Monetarisierung gelten separat.' },
    ],
    pricingBannerPrefix: 'Regelmäßig Erklärvideos ohne Wasserzeichen exportieren: Bezahlte Pläne starten ab ',
    pricingBannerSuffix: ' — vergleiche Monats- und Jahresoptionen.',
    pricingLinkLabel: 'Aktuelle Pläne & Preise ansehen →',
  },

  de_ki_instagram_reels_ohne_gesicht: {
    id: 'de_ki_instagram_reels_ohne_gesicht',
    lang: 'de',
    path: '/de/ki-instagram-reels-ohne-gesicht',
    title: 'KI Instagram Reels ohne Gesicht erstellen (Deutsch, 9:16)',
    description:
      'Erstelle vertikale 9:16 Instagram Reels ohne Gesicht und ohne Kamera auf Deutsch: KI-Szenen, deutsche Erzählstimme, Untertitel und fertiges MP4 in einem Ablauf.',
    llmsLabel: 'KI Instagram Reels ohne Gesicht auf Deutsch (9:16)',
    llmsSummary:
      'German faceless Instagram Reels AI generator: produces ready-to-post 9:16 vertical MP4 Reels with German voiceover, generated scenes, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Instagram Reels ohne Gesicht · Deutsch · 9:16',
    h1: 'KI Instagram Reels ohne Gesicht auf Deutsch erstellen',
    lead:
      'Veröffentliche vertikale 9:16 Instagram Reels, ohne vor der Kamera zu stehen oder Stunden in einer Schnitt-Timeline zu verbringen. Gib eine Idee oder ein kurzes deutsches Skript ein — Kineo generiert jede Szene, spricht den Text auf Deutsch ein, brennt auf dem Smartphone gut lesbare Untertitel ein und exportiert ein fertiges MP4 (erster 15-Sekunden-Testfilm kostenlos in unterstützten Ländern).',
    navCtaLabel: 'Reel erstellen',
    ctaLabel: 'Mein Instagram Reel auf Deutsch erstellen →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Öffnet das Studio auf Deutsch mit „',
    ctaHelperSuffix: '“ — ersetze den Satz jederzeit durch deinen eigenen Reel-Hook.',
    tableTitle: 'Einzel-Apps vs. Kineo Faceless-Reels-Studio',
    tableSub: 'Ein fertiges 9:16-MP4, das direkt auf Instagram Reels, YouTube Shorts und TikTok funktioniert.',
    tableCols: ['Schritt', 'Getrennte Reel-Apps', 'Kineo Faceless-Reels-Ablauf'],
    tableRows: [
      { stage: 'Hochformat 9:16', singleClip: 'Clips mit falschem Seitenverhältnis zuschneiden', kineo: 'Fertiges 9:16-Hochformat-MP4 direkt für Instagram Reels' },
      { stage: 'Ohne Kamera', singleClip: 'Selbst filmen oder Tonspur einzeln aufnehmen', kineo: 'Kein Gesicht und kein Mikrofon nötig — deutsche KI-Stimme synchron zum Bild' },
      { stage: 'Mobile Untertitel', singleClip: 'Untertitel nachträglich am Smartphone nachjustieren', kineo: 'Eingebrannte Untertitel innerhalb der sicheren Zone fürs Smartphone' },
      { stage: 'Videomodelle', singleClip: 'Stock-Material oder ein einziges Modell', kineo: '', dynamic: 'engines' },
      { stage: 'Test & ohne Wasserzeichen', singleClip: 'Je nach Tool verschieden', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'In drei Schritten zum fertigen Faceless Instagram Reel',
    steps: [
      { n: '1', title: 'Reel-Hook schreiben oder Skript einfügen', body: 'Starte mit einem starken Einstiegssatz oder füge deinen fertigen deutschen Text ein.' },
      { n: '2', title: 'Stimme, Bildstil und Dauer festlegen', body: 'Deutsch ist direkt vorgewählt; wähle im Studio Look, Videomodell und Länge.' },
      { n: '3', title: 'Exportieren und direkt auf Reels posten', body: 'Lade eine saubere 9:16-MP4-Datei für Instagram Reels, Shorts und TikTok herunter.' },
    ],
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
    filmSectionTitle: 'Echter vertikaler 9:16-Film aus Kineo',
    filmSectionSub: 'Unbearbeiteter vertikaler Export mit Bildausschnitt, Erzählstimme und eingebrannten Untertiteln für mobile Feeds.',
    filmHonestNote:
      'Hinweis zur Transparenz: Dieses Beispiel wurde auf Englisch und mit einem früheren Videomodell gerendert (siehe Badge); die Buttons auf dieser Seite öffnen das Studio direkt auf Deutsch.',
    filmPromptLabel: 'Ähnliche deutsche Reel-Idee testen',
    filmCtaLabel: 'Diese Reel-Idee auf Deutsch öffnen →',
    hooksTitle: 'Sofort mit einem deutschen Reel-Hook starten',
    hooksSub: 'Wähle eine Idee aus und passe jeden Satz im Studio vor dem Rendern an.',
    hooks: [
      'In Dublin lag 150 Jahre lang eine mittelalterliche Burg versteckt – in den Mauern eines unscheinbaren Gebäudes.',
      'Der leise Architektur-Trick, mit dem Luxushotels ihre Lobbys sofort ruhiger wirken lassen.',
      'Warum eine schmale Gasse in Kyoto nach Sonnenuntergang bis heute komplett autofrei bleibt.',
    ],
    faqTitle: 'Häufige Fragen zu Faceless Instagram Reels',
    faqs: [
      { q: 'Kann ich dasselbe 9:16-MP4 auch auf YouTube Shorts und TikTok hochladen?', a: 'Ja. Kineo exportiert eine standardisierte 9:16-MP4-Datei ohne plattformspezifische Overlays, geeignet für Reels, Shorts und TikTok.' },
      { q: 'Kann ich ein Reel vor einem Abo ausprobieren?', a: '', dynamic: 'trial' },
      { q: 'Welche KI-Videomodelle kann ich auswählen?', a: '', dynamic: 'engines' },
      { q: 'Sind Exporte in bezahlten Plänen ohne Wasserzeichen?', a: 'Ja. Bezahlte Pläne exportieren saubere MP4-Dateien ohne Kineo-Wasserzeichen und erlauben kommerzielle Nutzung gemäß unseren Nutzungsbedingungen.' },
    ],
    pricingBannerPrefix: 'Veröffentliche jede Woche Faceless Reels ohne Wasserzeichen — bezahlte Pläne starten ab ',
    pricingBannerSuffix: ' (alle Tarife und Guthaben im Überblick).',
    pricingLinkLabel: 'Aktuelle Pläne & Preise ansehen →',
  },

  fr_generateur_video_explicative_ia_shorts: {
    id: 'fr_generateur_video_explicative_ia_shorts',
    lang: 'fr',
    path: '/fr/generateur-video-explicative-ia-shorts',
    title: 'Générateur de vidéos explicatives IA 9:16 en français',
    description:
      'Transformez un concept complexe ou votre script pédagogique en vidéo explicative verticale 9:16 avec voix off française, scènes générées et sous-titres incrustés.',
    llmsLabel: 'Générateur de vidéos explicatives IA 9:16 en français',
    llmsSummary:
      'French AI explainer Shorts generator: turns a concept or pasted French script into a finished 9:16 narrated explainer MP4 with generated scenes, French voiceover, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Vidéos explicatives IA · Français · 9:16',
    h1: 'Générateur de vidéos explicatives IA avec voix française',
    lead:
      'Transformez un concept technique, une vulgarisation scientifique ou votre script pédagogique en vidéo verticale 9:16 claire et rythmée. Kineo découpe chaque étape en scènes générées, conserve vos phrases exactes lorsque vous collez votre texte, ajoute une voix off française et des sous-titres lisibles, puis exporte un seul MP4 (premier film test de 15 s gratuit dans les pays éligibles).',
    navCtaLabel: 'Créer une vidéo',
    ctaLabel: 'Créer ma vidéo explicative en français →',
    heroPricingLabel: 'Voir les offres et tarifs →',
    ctaHelperPrefix: 'Ouvre le Studio en français avec « ',
    ctaHelperSuffix: ' » — remplacez par votre propre sujet ou collez votre script.',
    tableTitle: 'Outils séparés vs. Studio explicatif Kineo',
    tableSub: 'Pensé pour livrer des explications visuelles nettes en français sans jongler entre quatre applications.',
    tableCols: ['Étape', 'Outils vidéo isolés', 'Flux explicatif Kineo'],
    tableRows: [
      {
        stage: 'Fidélité au script',
        singleClip: 'Un prompt séparé à réécrire par plan',
        kineo: 'Collez votre script français exact ou partez d’une seule question',
      },
      {
        stage: 'Clarté visuelle',
        singleClip: 'Banques d’images génériques sans lien précis',
        kineo: 'Scènes générées calées sur chaque étape de l’explication',
      },
      {
        stage: 'Voix & sous-titres',
        singleClip: 'Voix off externe + synchronisation manuelle',
        kineo: 'Narration IA en français et sous-titres incrustés en une seule passe',
      },
      { stage: 'Moteurs vidéo', singleClip: 'Un seul modèle figé', kineo: '', dynamic: 'engines' },
      { stage: 'Essai & export propre', singleClip: 'Variable selon l’éditeur', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Trois étapes d’une idée technique au MP4 explicatif 9:16',
    steps: [
      { n: '1', title: 'Saisissez un sujet ou collez votre script', body: 'Posez une question précise ou collez votre texte en français pour conserver chaque terme tel quel.' },
      { n: '2', title: 'Vérifiez la narration et choisissez le style', body: 'Le français est présélectionné dans le Studio ; contrôlez le texte, le moteur vidéo et la durée.' },
      { n: '3', title: 'Téléchargez votre MP4 9:16 prêt à publier', body: 'Exportez une vidéo explicative prête pour YouTube Shorts, Instagram Reels et TikTok.' },
    ],
    filmId: 'fe055601-0668-4d33-be49-82c1cb033779',
    filmSectionTitle: 'Exemple explicatif réel généré avec Kineo',
    filmSectionSub: 'Export 9:16 réel montrant le découpage visuel, la voix posée et les sous-titres incrustés.',
    filmHonestNote:
      'Note de transparence : cette démonstration a été générée en anglais, avec un moteur antérieur (voir le badge) ; les boutons de cette page ouvrent le Studio directement en français.',
    filmPromptLabel: 'Essayer un angle explicatif similaire en français',
    filmCtaLabel: 'Ouvrir cette explication en français →',
    hooksTitle: 'Démarrez avec un sujet explicatif prêt en français',
    hooksSub: 'Cliquez sur une idée pour ouvrir le Studio avec la narration française déjà sélectionnée.',
    hooks: [
      'Pourquoi les câbles sous-marins transportent internet plus vite que les satellites.',
      'Comment un casque à réduction de bruit annule le grondement d’un avion en quelques millisecondes.',
      'Pourquoi la trajectoire des avions paraît toujours courbée sur une carte plane.',
    ],
    faqTitle: 'Questions fréquentes — Vidéos explicatives IA en français',
    faqs: [
      { q: 'Kineo conserve-t-il mon vocabulaire technique exact ?', a: 'Oui. Collez votre propre script dans le Studio pour préserver vos phrases parlées exactes et relire le texte avant le rendu.' },
      { q: 'Puis-je tester une vidéo explicative avant de payer ?', a: '', dynamic: 'trial' },
      { q: 'Quels moteurs vidéo IA puis-je choisir ?', a: '', dynamic: 'engines' },
      { q: 'Puis-je utiliser ces vidéos explicatives à des fins commerciales ?', a: 'Les offres payantes fournissent un MP4 sans filigrane avec usage commercial autorisé selon nos conditions d’utilisation ; la monétisation dépend des règles de chaque plateforme.' },
    ],
    pricingBannerPrefix: 'Prêt pour des vidéos explicatives sans filigrane ? Les offres payantes commencent dès ',
    pricingBannerSuffix: ' — comparez les formules mensuelles et annuelles.',
    pricingLinkLabel: 'Voir les offres et tarifs actuels →',
  },

  fr_generateur_reels_instagram_ia_faceless: {
    id: 'fr_generateur_reels_instagram_ia_faceless',
    lang: 'fr',
    path: '/fr/generateur-reels-instagram-ia-faceless',
    title: 'Générateur de Reels Instagram IA faceless (9:16, français)',
    description:
      'Publiez des Reels Instagram 9:16 faceless en français sans caméra ni montage : scènes IA générées, voix off française, sous-titres incrustés et MP4 fini.',
    llmsLabel: 'Générateur de Reels Instagram IA faceless en français (9:16)',
    llmsSummary:
      'French faceless Instagram Reels AI generator: turns a hook or script into a vertical 9:16 MP4 with French voiceover, generated scenes, and mobile-safe burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Reels Instagram faceless · Français · 9:16',
    h1: 'Générateur de Reels Instagram IA faceless en français',
    lead:
      'Publiez des Reels Instagram 9:16 sans jamais passer devant la caméra ni faire de montage sur une timeline. Saisissez une accroche ou collez votre script en français : Kineo génère les scènes, ajoute la voix off française, incruste des sous-titres lisibles sur mobile et exporte un MP4 prêt pour Reels, YouTube Shorts et TikTok (premier film test de 15 s gratuit dans les pays éligibles).',
    navCtaLabel: 'Créer un Reel',
    ctaLabel: 'Créer mon Reel faceless en français →',
    heroPricingLabel: 'Voir les offres et tarifs →',
    ctaHelperPrefix: 'Ouvre le Studio en français avec « ',
    ctaHelperSuffix: ' » — personnalisez l’accroche ou collez votre propre texte.',
    tableTitle: 'Chaîne manuelle vs. Studio Reels faceless Kineo',
    tableSub: 'Un seul MP4 vertical 9:16 prêt à diffuser sur Instagram Reels, Shorts et TikTok.',
    tableCols: ['Étape', 'Outils Reels séparés', 'Flux Reels faceless Kineo'],
    tableRows: [
      { stage: 'Format vertical 9:16', singleClip: 'Plans exportés à des ratios disparates', kineo: 'MP4 vertical 9:16 calibré d’emblée pour Instagram Reels' },
      { stage: 'Sans caméra ni micro', singleClip: 'Tournage ou prise de voix à part', kineo: 'Aucune caméra requise — voix off française synchronisée à chaque plan' },
      { stage: 'Sous-titres mobiles', singleClip: 'Recalage manuel dans une appli mobile', kineo: 'Sous-titres incrustés synchronisés dès l’export' },
      { stage: 'Moteurs vidéo', singleClip: 'Banque stock ou un seul modèle', kineo: '', dynamic: 'engines' },
      { stage: 'Essai & sans filigrane', singleClip: 'Variable selon l’outil', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Trois étapes vers un Reel Instagram faceless fini',
    steps: [
      { n: '1', title: 'Écrivez une accroche ou collez un script', body: 'Partez d’une phrase forte ou collez votre script complet en français.' },
      { n: '2', title: 'Choisissez voix, style visuel et durée', body: 'Le français est déjà sélectionné dans le Studio ; sélectionnez votre moteur vidéo avant de générer.' },
      { n: '3', title: 'Exportez et publiez en 9:16', body: 'Téléchargez un seul MP4 compatible Instagram Reels, YouTube Shorts et TikTok.' },
    ],
    filmId: '83db8b63-b654-491e-a0aa-86ce1bc1f3d7',
    filmSectionTitle: 'Film vertical 9:16 réel créé avec Kineo',
    filmSectionSub: 'Export vertical brut montrant le cadrage, la voix off et les sous-titres pour les flux mobiles.',
    filmHonestNote:
      'Note de transparence : cet exemple a été généré en anglais, avec un moteur antérieur (voir le badge) ; les boutons ci-dessous ouvrent le Studio avec le français présélectionné.',
    filmPromptLabel: 'Tester une accroche Reel similaire en français',
    filmCtaLabel: 'Ouvrir cette idée de Reel en français →',
    hooksTitle: 'Démarrez avec une idée de Reel faceless en français',
    hooksSub: 'Choisissez une accroche pour ouvrir le Studio en français et l’adapter.',
    hooks: [
      'En 1958, un glissement de roche en Alaska a déclenché la vague la plus haute jamais mesurée.',
      'Le détail architectural discret que les grands hôtels utilisent pour apaiser instantanément leurs halls.',
      'Pourquoi un village alpin européen reste totalement interdit aux voitures depuis plus d’un siècle.',
    ],
    faqTitle: 'Questions fréquentes — Reels Instagram faceless',
    faqs: [
      { q: 'Puis-je republier le même MP4 sur Reels, Shorts et TikTok ?', a: 'Oui. Kineo exporte un MP4 vertical 9:16 standard sans habillage propre à un réseau, réutilisable sur Reels, Shorts et TikTok.' },
      { q: 'Puis-je tester un Reel faceless avant de m’abonner ?', a: '', dynamic: 'trial' },
      { q: 'Quels moteurs vidéo IA sont proposés dans Kineo ?', a: '', dynamic: 'engines' },
      { q: 'L’export payant retire-t-il le filigrane ?', a: 'Oui. Les abonnements payants débloquent l’export MP4 sans filigrane Kineo avec usage commercial autorisé selon nos conditions d’utilisation.' },
    ],
    pricingBannerPrefix: 'Publiez des Reels faceless en français sans filigrane chaque semaine : abonnements dès ',
    pricingBannerSuffix: ' — découvrez tous les plans.',
    pricingLinkLabel: 'Voir les offres et tarifs actuels →',
  },

  es_generador_youtube_shorts_ia_sin_camara: {
    id: 'es_generador_youtube_shorts_ia_sin_camara',
    lang: 'es',
    path: '/es/generador-youtube-shorts-ia-sin-camara',
    title: 'Generador de YouTube Shorts con IA sin cámara en español (9:16)',
    description:
      'Crea YouTube Shorts verticales 9:16 sin cámara ni rostro en español: escribe una idea o pega tu guion para obtener escenas IA, voz en español y subtítulos en un MP4.',
    llmsLabel: 'Generador de YouTube Shorts con IA sin cámara en español (9:16)',
    llmsSummary:
      'Spanish faceless YouTube Shorts AI generator without camera: converts a Spanish idea or pasted script into a finished 9:16 MP4 with Spanish voiceover, generated scenes, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'YouTube Shorts sin cámara · Español · 9:16',
    h1: 'Generador de YouTube Shorts con IA sin cámara en español',
    lead:
      'Produce YouTube Shorts verticales 9:16 sin grabarte, sin micrófono y sin editar en línea de tiempo. Escribe una idea o pega tu guion en español y Kineo genera cada escena, añade locución IA en español, incrusta subtítulos sincronizados y entrega un MP4 listo para publicar (primer video de prueba de 15 s gratis en países compatibles).',
    navCtaLabel: 'Crear Short',
    ctaLabel: 'Crear mi YouTube Short en español →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Abre el Studio en español con «',
    ctaHelperSuffix: '» — puedes editar cada frase o pegar tu propio guion.',
    tableTitle: 'Apps separadas vs. Estudio de Shorts sin cámara Kineo',
    tableSub: 'Del guion en español al MP4 vertical 9:16 listo para tu canal faceless en una sola pasada.',
    tableCols: ['Paso', 'Herramientas sueltas', 'Flujo YouTube Shorts Kineo'],
    tableRows: [
      { stage: 'Sin cámara ni rostro', singleClip: 'Buscar clips de archivo a mano uno por uno', kineo: 'Escenas 9:16 generadas a medida para cada frase del guion' },
      { stage: 'Voz en español', singleClip: 'Generador de audio externo difícil de cuadrar', kineo: 'Locución IA en español sincronizada automáticamente con las escenas' },
      { stage: 'Subtítulos y MP4', singleClip: 'Editor aparte para subtítulos y exportación', kineo: 'Subtítulos quemados legibles en móvil + MP4 9:16 terminado' },
      { stage: 'Motores de video', singleClip: 'Un único modelo cerrado', kineo: '', dynamic: 'engines' },
      { stage: 'Prueba y MP4 limpio', singleClip: 'Varía según plataforma', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Tres pasos para publicar un YouTube Short sin cámara',
    steps: [
      { n: '1', title: 'Escribe una idea o pega tu guion', body: 'Empieza con un tema corto o pega tu texto exacto en español sin reescribirlo.' },
      { n: '2', title: 'Revisa el texto, estilo y motor', body: 'El español ya viene preseleccionado en el Studio; elige el motor de video y la duración.' },
      { n: '3', title: 'Descarga el MP4 vertical 9:16', body: 'Obtén un archivo listo para subir a YouTube Shorts, Reels y TikTok.' },
    ],
    filmId: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5',
    filmSectionTitle: 'Ejemplo real de Short generado con Kineo',
    filmSectionSub: 'Exportación vertical 9:16 real con escenas generadas, narración y subtítulos incrustados.',
    filmHonestNote:
      'Nota de transparencia: este ejemplo se renderizó en inglés, con un motor anterior (ver la insignia); los botones de esta página abren el Studio directamente con voz y subtítulos en español.',
    filmPromptLabel: 'Probar una idea parecida en español',
    filmCtaLabel: 'Abrir esta idea en español →',
    hooksTitle: 'Empieza con una idea lista para YouTube Shorts',
    hooksSub: 'Haz clic en cualquier premisa para abrir el Studio con narración en español.',
    hooks: [
      'El bergantín Mary Celeste, hallado a la deriva e intacto en pleno Atlántico en 1872 sin rastro de su tripulación.',
      'Por qué una isla deshabitada del mar del Norte cambia lentamente de posición cada década.',
      'El reloj astronómico medieval que sigue funcionando con engranajes mecánicos seis siglos después.',
    ],
    faqTitle: 'Preguntas frecuentes — YouTube Shorts sin cámara',
    faqs: [
      { q: '¿La voz y los subtítulos se generan realmente en español?', a: 'Sí. Al entrar desde esta página, el Studio abre con español preseleccionado para la locución y los subtítulos incrustados.' },
      { q: '¿Puedo probar un Short antes de suscribirme?', a: '', dynamic: 'trial' },
      { q: '¿Qué motores de video con IA incluye Kineo?', a: '', dynamic: 'engines' },
      { q: '¿Los planes de pago quitan la marca de agua?', a: 'Sí. Los planes de pago exportan archivos MP4 sin marca de agua de Kineo y permiten uso comercial según nuestros Términos de uso; la monetización depende de las normas de cada plataforma.' },
    ],
    pricingBannerPrefix: 'Publica YouTube Shorts sin cámara ni marca de agua cada semana: planes desde ',
    pricingBannerSuffix: ' — compara opciones mensuales y anuales.',
    pricingLinkLabel: 'Ver planes y precios actuales →',
  },

  es_generador_reels_instagram_ia_faceless: {
    id: 'es_generador_reels_instagram_ia_faceless',
    lang: 'es',
    path: '/es/generador-reels-instagram-ia-faceless',
    title: 'Generador de Reels de Instagram con IA faceless en español (9:16)',
    description:
      'Crea Reels de Instagram 9:16 faceless en español sin grabarte ni editar en línea de tiempo: escenas IA, voz en español, subtítulos legibles y un solo MP4.',
    llmsLabel: 'Generador de Reels de Instagram con IA faceless en español (9:16)',
    llmsSummary:
      'Spanish faceless Instagram Reels AI generator: creates ready-to-upload 9:16 vertical Reels with Spanish voiceover, generated scenes, and burned-in captions in one MP4; first 15-second test film free in supported countries.',
    eyebrow: 'Instagram Reels faceless · Español · 9:16',
    h1: 'Generador de Reels de Instagram con IA faceless en español',
    lead:
      'Publica Reels verticales 9:16 para Instagram sin salir en cámara ni editar clip por clip. Escribe un gancho o pega tu guion en español y Kineo genera las escenas, narra en español, quema subtítulos adaptados al móvil y exporta un MP4 listo para Instagram Reels, YouTube Shorts y TikTok (primer video de prueba de 15 s gratis en países compatibles).',
    navCtaLabel: 'Crear Reel',
    ctaLabel: 'Crear mi Reel faceless en español →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Abre el Studio en español con «',
    ctaHelperSuffix: '» — sustitúyelo por tu propio gancho o guion.',
    tableTitle: 'Edición manual vs. Estudio de Reels faceless Kineo',
    tableSub: 'Un solo MP4 vertical 9:16 pensado para cuentas faceless en Instagram Reels, Shorts y TikTok.',
    tableCols: ['Paso', 'Apps separadas para Reels', 'Flujo Reels faceless Kineo'],
    tableRows: [
      { stage: 'Formato 9:16', singleClip: 'Recortar clips con proporciones distintas', kineo: 'MP4 vertical 9:16 ya encuadrado para Instagram Reels' },
      { stage: 'Cámara y locución', singleClip: 'Grabarse o locutar en otra aplicación', kineo: 'Sin salir en cámara — voz IA en español sincronizada al ritmo visual' },
      { stage: 'Subtítulos en móvil', singleClip: 'Reajustar tiempos de subtítulos en el teléfono', kineo: 'Subtítulos incrustados en zona segura en una sola pasada' },
      { stage: 'Motores de video', singleClip: 'Clips de stock o un solo motor rígido', kineo: '', dynamic: 'engines' },
      { stage: 'Prueba y MP4 limpio', singleClip: 'Varía según servicio', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Tres pasos para crear un Reel faceless terminado',
    steps: [
      { n: '1', title: 'Escribe un gancho o pega tu guion', body: 'Empieza con una frase potente o pega tus líneas habladas exactas en español.' },
      { n: '2', title: 'Elige estilo visual, motor y duración', body: 'El español queda preseleccionado en el Studio; revisa la narración antes de renderizar.' },
      { n: '3', title: 'Exporta y comparte en 9:16', body: 'Descarga un único MP4 listo para Instagram Reels, YouTube Shorts y TikTok.' },
    ],
    filmId: '16742e11-a2fc-4e0a-a49a-2862e0ee36b0',
    filmSectionTitle: 'Video vertical 9:16 real hecho con Kineo',
    filmSectionSub: 'Exportación vertical real mostrando encuadre móvil, ritmo narrativo y subtítulos incrustados.',
    filmHonestNote:
      'Nota de transparencia: este ejemplo se renderizó en inglés con Veo 3.1, un motor que ya no está en el catálogo; los botones de abajo abren el Studio con español preseleccionado.',
    filmPromptLabel: 'Probar un gancho de Reel parecido en español',
    filmCtaLabel: 'Abrir esta idea de Reel en español →',
    hooksTitle: 'Empieza con una idea lista para Instagram Reels',
    hooksSub: 'Elige cualquier gancho vertical para abrir el Studio en español y ajustar el guion.',
    hooks: [
      'En 1971 un pasajero saltó en paracaídas desde un avión comercial y desapareció para siempre.',
      'El truco silencioso de diseño que usan los hoteles boutique para reducir el ruido visual.',
      'Por qué una estación ferroviaria histórica en los Alpes sigue funcionando sin autos alrededor.',
    ],
    faqTitle: 'Preguntas frecuentes — Reels de Instagram faceless',
    faqs: [
      { q: '¿Puedo publicar el mismo MP4 en Reels, YouTube Shorts y TikTok?', a: 'Sí. Kineo exporta un MP4 vertical 9:16 estándar sin marcas de otra red social, listo para reutilizar en Reels, Shorts y TikTok.' },
      { q: '¿Puedo probar un Reel faceless antes de pagar?', a: '', dynamic: 'trial' },
      { q: '¿Qué motores de video con IA ofrece Kineo?', a: '', dynamic: 'engines' },
      { q: '¿Los planes de pago exportan sin marca de agua?', a: 'Sí. Los planes de pago entregan MP4 limpios sin marca de agua de Kineo y admiten uso comercial según nuestros Términos de uso.' },
    ],
    pricingBannerPrefix: 'Publica Reels faceless en español sin marca de agua cada semana: planes desde ',
    pricingBannerSuffix: ' — consulta tarifas y créditos.',
    pricingLinkLabel: 'Ver planes y precios actuales →',
  },
}

export function loteCompradorDeFrEs6Page(id: LoteCompradorDeFrEs6Id): LoteCompradorDeFrEs6Page {
  return LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES[id]
}

/** Link enxuto para /create/film sem utm_content redundante (ROBOS-APURADO-0612). */
export function loteCompradorDeFrEs6IdeaHref(id: LoteCompradorDeFrEs6Id, prompt: string): string {
  const page = LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES[id]
  const q = new URLSearchParams({
    prompt,
    language: page.lang,
    intent_campaign: `seo_comprador_defres_0712_${page.id}`,
    utm_source: 'seo',
    utm_medium: 'organic',
  })
  return `/create/film?${q.toString()}`
}

/** Caminhos para app/sitemap.ts — retorna [] quando todas as 6 chaves estão desligadas (= main byte a byte). */
export function loteCompradorDeFrEs6SitemapPaths(
  flags: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS,
): string[] {
  return LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS
    .filter((id) => loteCompradorDeFrEs6Ligada(id, flags))
    .map((id) => LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES[id].path)
}

/** Linhas para /llms.txt — retorna '' quando todas as 6 chaves estão desligadas (= main byte a byte). */
export function loteCompradorDeFrEs6LlmsLines(
  base: string,
  flags: Readonly<Record<LoteCompradorDeFrEs6Id, boolean>> = LOTE_COMPRADOR_DE_FR_ES_6_0712_FLAGS,
): string {
  const active = LOTE_COMPRADOR_DE_FR_ES_6_0712_IDS.filter((id) => loteCompradorDeFrEs6Ligada(id, flags))
  if (active.length === 0) return ''
  return active
    .map((id) => {
      const p = LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES[id]
      return `- [${p.llmsLabel}](${base}${p.path}): ${p.llmsSummary}`
    })
    .join('\n')
}
