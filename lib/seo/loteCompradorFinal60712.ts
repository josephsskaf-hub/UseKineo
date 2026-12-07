// KINEO-LOTE-COMPRADOR-FINAL6-0712 — 6 páginas restantes (#3, #4, #7, #9, #10, #12) do lote de 12 para país comprador
// (en, de, fr, es), fechando 12/12 da frota (4 en · 3 de · 3 fr · 2 es), cada uma atrás de chave própria.
//
// REGRA DO DONO (14/11) + MISSÃO 10X (06/12): página nova só vai ao público depois que o fundador escolhe pelas fotos em
// 1920 e 390, claro e escuro. Todas as 6 chaves nascem desligadas (`false`): em produção devolvem 404 (notFound), noindex,
// fora do sitemap e fora do /llms.txt (= origin/main byte a byte). Em desenvolvimento abrem para captura de fotos e revisão.
//
// MÓDULO PURO (zero import de React ou runtime pesado): app/sitemap.ts e app/llms.txt/route.ts importam daqui diretamente.
// NENHUM preço, número de crédito, nome de motor ou lista fixa de países digitado à mão aqui — o componente deriva de
// lib/marketingPrice.ts, lib/freeTierOffer.ts, lib/freeFilmPolicy.ts, lib/growth/vsRivaisAnswers.ts e lib/textLanguage.ts.

export const LOTE_COMPRADOR_FINAL6_0712_MARK = 'KINEO-LOTE-COMPRADOR-FINAL6-0712'
export const LOTE_COMPRADOR_FINAL6_0712_DATE = '2026-12-07'

export type LoteCompradorFinal6Id =
  | 'ai_explainer_shorts_generator'
  | 'ai_faceless_reels_generator'
  | 'de_ki_youtube_shorts_ohne_kamera'
  | 'fr_generateur_youtube_shorts_ia_voix_francaise'
  | 'fr_video_histoire_ia_faceless'
  | 'es_generador_videos_historia_ia'

export type LoteCompradorFinal6Lang = 'en' | 'de' | 'fr' | 'es'

/** Chave independente por página (ligadas por ordem do dono "Liga tudo A", 07/12 16:50; voltar a false fecha em 404/noindex). */
export const LOTE_COMPRADOR_FINAL6_0712_FLAGS: Readonly<Record<LoteCompradorFinal6Id, boolean>> = {
  ai_explainer_shorts_generator: true,
  ai_faceless_reels_generator: true,
  de_ki_youtube_shorts_ohne_kamera: true,
  fr_generateur_youtube_shorts_ia_voix_francaise: true,
  fr_video_histoire_ia_faceless: true,
  es_generador_videos_historia_ia: true,
}

export const LOTE_COMPRADOR_FINAL6_0712_IDS: readonly LoteCompradorFinal6Id[] = [
  'ai_explainer_shorts_generator',
  'ai_faceless_reels_generator',
  'de_ki_youtube_shorts_ohne_kamera',
  'fr_generateur_youtube_shorts_ia_voix_francaise',
  'fr_video_histoire_ia_faceless',
  'es_generador_videos_historia_ia',
]

export function loteCompradorFinal6Ligada(
  id: LoteCompradorFinal6Id,
  flags: Readonly<Record<LoteCompradorFinal6Id, boolean>> = LOTE_COMPRADOR_FINAL6_0712_FLAGS,
): boolean {
  return Boolean(flags[id])
}

/** Em produção abre só com a própria chave ligada; em desenvolvimento abre para revisão e fotos 1920/390. */
export function loteCompradorFinal6Aberto(
  id: LoteCompradorFinal6Id,
  flags: Readonly<Record<LoteCompradorFinal6Id, boolean>> = LOTE_COMPRADOR_FINAL6_0712_FLAGS,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return loteCompradorFinal6Ligada(id, flags) || nodeEnv !== 'production'
}

/** Robots: noindex/nofollow enquanto a própria chave estiver desligada. */
export function loteCompradorFinal6Robots(
  id: LoteCompradorFinal6Id,
  flags: Readonly<Record<LoteCompradorFinal6Id, boolean>> = LOTE_COMPRADOR_FINAL6_0712_FLAGS,
): { index: boolean; follow: boolean } | undefined {
  return loteCompradorFinal6Ligada(id, flags) ? undefined : { index: false, follow: false }
}

export interface LoteCompradorFinal6Row {
  readonly stage: string
  readonly singleClip: string
  readonly kineo: string
  readonly dynamic?: 'engines' | 'trial_and_plans'
}

export interface LoteCompradorFinal6Step {
  readonly n: string
  readonly title: string
  readonly body: string
}

export interface LoteCompradorFinal6Faq {
  readonly q: string
  readonly a: string
  readonly dynamic?: 'trial' | 'engines'
}

export interface LoteCompradorFinal6Page {
  readonly id: LoteCompradorFinal6Id
  readonly lang: LoteCompradorFinal6Lang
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
  readonly tableRows: readonly LoteCompradorFinal6Row[]
  readonly stepsTitle: string
  readonly steps: readonly [LoteCompradorFinal6Step, LoteCompradorFinal6Step, LoteCompradorFinal6Step]
  readonly filmId: string
  readonly filmSectionTitle: string
  readonly filmSectionSub: string
  readonly filmHonestNote?: string
  readonly filmPromptLabel: string
  readonly filmCtaLabel: string
  readonly hooksTitle: string
  readonly hooksSub: string
  readonly hooks: readonly [string, string, string]
  readonly faqTitle: string
  readonly faqs: readonly [LoteCompradorFinal6Faq, LoteCompradorFinal6Faq, LoteCompradorFinal6Faq, LoteCompradorFinal6Faq]
  readonly pricingBannerPrefix: string
  readonly pricingBannerSuffix: string
  readonly pricingLinkLabel: string
}

export const LOTE_COMPRADOR_FINAL6_0712_PAGES: Readonly<Record<LoteCompradorFinal6Id, LoteCompradorFinal6Page>> = {
  ai_explainer_shorts_generator: {
    id: 'ai_explainer_shorts_generator',
    lang: 'en',
    path: '/ai-explainer-shorts-generator',
    title: 'AI Explainer Shorts Generator With Voiceover & Captions',
    description:
      'Turn a complex concept or how-it-works script into a clear 9:16 vertical Short with generated scenes, AI voiceover, burned-in captions, and optional music.',
    llmsLabel: 'AI Explainer Shorts Generator (9:16)',
    llmsSummary:
      'Turns a topic or pasted explainer script into a finished vertical 9:16 narrated Short with scenes, synced voiceover, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'AI explainer shorts · 9:16 vertical',
    h1: 'AI Explainer Shorts Generator',
    lead:
      'Turn a complex concept, how-it-works breakdown, or educational script into a clear 9:16 vertical Short. Kineo plans each visual beat, keeps your exact spoken lines when you paste a script, adds clean AI voiceover and burned-in captions, and exports one MP4 — with your first 15-second test film free in supported countries.',
    navCtaLabel: 'Create explainer Short',
    ctaLabel: 'Create my explainer Short →',
    heroPricingLabel: 'See plans & pricing →',
    ctaHelperPrefix: 'Opens Studio pre-filled with “',
    ctaHelperSuffix: '” — replace it with your own concept or script.',
    tableTitle: 'Single-clip AI tools vs. Kineo explainer Short studio',
    tableSub: 'Built for clear visual explanations that ship in one pass instead of stitching apps together.',
    tableCols: ['Stage', 'Single-clip tools', 'Kineo explainer workflow'],
    tableRows: [
      {
        stage: 'Script fidelity',
        singleClip: 'Separate prompt per visual clip',
        kineo: 'Paste your exact explainer script or start from one question',
      },
      {
        stage: 'Visual clarity',
        singleClip: 'Generic stock loops unrelated to the step',
        kineo: 'Generated scenes matched to each explanation beat',
      },
      {
        stage: 'Voice & captions',
        singleClip: 'External TTS plus manual subtitle timing',
        kineo: 'Synced AI narration and mobile-safe burned-in captions in one pass',
      },
      { stage: 'Video engines', singleClip: 'One locked model', kineo: '', dynamic: 'engines' },
      { stage: 'Trial & clean export', singleClip: 'Varies by provider', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Three steps from concept to finished explainer MP4',
    steps: [
      { n: '1', title: 'Enter a topic or paste your script', body: 'Drop in a clear question or your full spoken breakdown so every technical term stays accurate.' },
      { n: '2', title: 'Review the narration and pick style', body: 'Check the script beat by beat, pick narration language, visual style, and duration.' },
      { n: '3', title: 'Download the vertical 9:16 MP4', body: 'Export one narrated, captioned video ready for YouTube Shorts, Reels, and TikTok.' },
    ],
    filmId: 'c53789d3-a1af-46a7-a2c6-7114204316de',
    filmSectionTitle: 'Real explainer Short made with Kineo',
    filmSectionSub: 'Actual exported 9:16 explainer film showing pacing, narration, and burned-in captions.',
    filmPromptLabel: 'Try a similar explainer prompt',
    filmCtaLabel: 'Open this explainer in Studio →',
    hooksTitle: 'Start with an explainer angle',
    hooksSub: 'Click any explainer premise to open Studio with English pre-selected and edit every word.',
    hooks: [
      'Why fiber optic cables carry internet under the ocean without losing signal.',
      'How noise-canceling headphones erase cabin roar in milliseconds.',
      'Why planes fly curved paths on flat maps instead of straight lines.',
    ],
    faqTitle: 'Explainer Shorts FAQ',
    faqs: [
      { q: 'Will Kineo keep my exact technical wording?', a: 'Yes. Paste your own script to keep your exact spoken lines and review the text before rendering.' },
      { q: 'Can I test an explainer Short before paying?', a: '', dynamic: 'trial' },
      { q: 'Which AI video engines can I choose?', a: '', dynamic: 'engines' },
      { q: 'Can I publish explainer Shorts commercially?', a: 'Paid plans unlock watermark-free MP4 exports permitted for commercial use under Kineo Terms (/terms). Platform monetization rules depend on YouTube, Instagram, or TikTok.' },
    ],
    pricingBannerPrefix: 'Ready for watermark-free explainer Shorts? Paid plans start at ',
    pricingBannerSuffix: ' — compare monthly and annual options.',
    pricingLinkLabel: 'See current plans & pricing →',
  },

  ai_faceless_reels_generator: {
    id: 'ai_faceless_reels_generator',
    lang: 'en',
    path: '/ai-faceless-reels-generator',
    title: 'AI Faceless Instagram Reels Generator (9:16 Vertical)',
    description:
      'Publish vertical 9:16 faceless Instagram Reels without a camera or timeline editor: generated scenes, AI voiceover, mobile-safe captions, and one MP4 export.',
    llmsLabel: 'AI Faceless Instagram Reels Generator (9:16)',
    llmsSummary:
      'Creates ready-to-post 9:16 faceless Instagram Reels from one idea or pasted script with generated scenes, AI voiceover, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Faceless Instagram Reels · 9:16 vertical',
    h1: 'AI Faceless Instagram Reels Generator',
    lead:
      'Publish vertical 9:16 faceless Instagram Reels without stepping in front of a camera or editing on a timeline. Enter one idea or paste a short script, and Kineo generates every scene, adds AI voiceover, burns in mobile-safe captions, and exports one MP4 ready for Reels, YouTube Shorts, and TikTok.',
    navCtaLabel: 'Create faceless Reel',
    ctaLabel: 'Create my faceless Reel →',
    heroPricingLabel: 'See plans & pricing →',
    ctaHelperPrefix: 'Opens Studio with “',
    ctaHelperSuffix: '” — replace it with your own Reel hook or script.',
    tableTitle: 'Manual Reels stack vs. Kineo faceless Reels studio',
    tableSub: 'One vertical 9:16 MP4 ready to upload across Instagram Reels, Shorts, and TikTok.',
    tableCols: ['Stage', 'Separate Reels tools', 'Kineo faceless Reels workflow'],
    tableRows: [
      { stage: 'Output format', singleClip: 'Clips exported at mismatched sizes', kineo: 'Finished 9:16 vertical MP4 sized for Instagram Reels' },
      { stage: 'Camera & voice', singleClip: 'Filming or recording mic audio manually', kineo: 'Zero camera needed — AI voiceover synced to every beat' },
      { stage: 'Mobile captions', singleClip: 'Re-timing captions inside a phone editor', kineo: 'Burned-in captions timed to narration in one pass' },
      { stage: 'Video engines', singleClip: 'Stock B-roll or one rigid engine', kineo: '', dynamic: 'engines' },
      { stage: 'Trial & clean export', singleClip: 'Varies by tool', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Three steps to a finished faceless Reel',
    steps: [
      { n: '1', title: 'Write one Reel hook or paste a script', body: 'Start with a single premise or paste the exact spoken lines you want narrated.' },
      { n: '2', title: 'Pick voice, visual look, and duration', body: 'Review your script, choose your narration language and video engine inside Studio.' },
      { n: '3', title: 'Export and cross-post in 9:16', body: 'Download one finished MP4 ready for Instagram Reels, YouTube Shorts, and TikTok.' },
    ],
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
    filmSectionTitle: 'Real 9:16 vertical film made with Kineo',
    filmSectionSub: 'Unedited vertical export showing framing, narration, and burned-in captions for mobile feeds.',
    filmPromptLabel: 'Try a similar faceless Reel hook',
    filmCtaLabel: 'Open this Reel idea in Studio →',
    hooksTitle: 'Start with a ready faceless Reel idea',
    hooksSub: 'Pick any vertical hook to open Studio and customize the script before generating.',
    hooks: [
      'A medieval castle in Dublin hid in plain sight behind city walls for 150 years.',
      'The quiet architecture trick luxury hotels use to make lobbies feel twice as calm.',
      'Why one narrow Japanese street still bans cars after dark every single night.',
    ],
    faqTitle: 'Faceless Instagram Reels FAQ',
    faqs: [
      { q: 'Can I cross-post the same MP4 to Reels, Shorts, and TikTok?', a: 'Yes. Kineo exports a standard 9:16 vertical MP4 without platform-specific overlays, so one file works across Instagram Reels, YouTube Shorts, and TikTok.' },
      { q: 'Can I test a faceless Reel before subscribing?', a: '', dynamic: 'trial' },
      { q: 'Which AI video engines does Kineo offer?', a: '', dynamic: 'engines' },
      { q: 'Are exports watermark-free on paid plans?', a: 'Yes. Paid plans export clean MP4 files without the Kineo watermark and allow commercial usage per Kineo Terms (/terms).' },
    ],
    pricingBannerPrefix: 'Publish watermark-free faceless Reels every week. Paid plans start at ',
    pricingBannerSuffix: ' — see every tier and credit allowance.',
    pricingLinkLabel: 'See current plans & pricing →',
  },

  de_ki_youtube_shorts_ohne_kamera: {
    id: 'de_ki_youtube_shorts_ohne_kamera',
    lang: 'de',
    path: '/de/ki-youtube-shorts-ohne-kamera',
    title: 'Faceless YouTube Shorts mit KI erstellen (Deutsch, 9:16)',
    description:
      'Produziere faceless YouTube Shorts im 9:16-Hochformat ohne Kamera: Idee oder Skript eingeben, deutsche KI-Stimme, Szenen und Untertitel als fertiges MP4.',
    llmsLabel: 'Faceless YouTube Shorts ohne Kamera (Deutsch, 9:16)',
    llmsSummary:
      'German faceless YouTube Shorts generator: turns a German idea or pasted script into a finished 9:16 MP4 with German voiceover, generated scenes, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Faceless YouTube Shorts · Deutsch · 9:16',
    h1: 'Faceless YouTube Shorts ohne Kamera auf Deutsch',
    lead:
      'Produziere faceless YouTube Shorts im 9:16-Hochformat komplett ohne Kamera, Mikrofon und Schnittprogramm: Idee oder deutsches Skript eingeben, KI-Stimme, generierte Szenen und eingebrannte Untertitel automatisch erstellen lassen und als fertiges MP4 herunterladen — ohne Wasserzeichen in bezahlten Plänen (erster 15-Sekunden-Testfilm kostenlos in unterstützten Ländern).',
    navCtaLabel: 'Deutschen Short erstellen',
    ctaLabel: 'Meinen deutschen Short erstellen →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Öffnet das Studio auf Deutsch mit „',
    ctaHelperSuffix: '“ — du kannst jeden Satz frei ändern.',
    tableTitle: 'Einzeltools vs. Kineo Faceless-Shorts-Studio',
    tableSub: 'Vom deutschen Skript bis zum fertigen 9:16-MP4 in einem einzigen Ablauf.',
    tableCols: ['Schritt', 'Einzelne KI-Tools', 'Kineo Faceless-Studio'],
    tableRows: [
      { stage: 'Ohne Kamera', singleClip: 'Stock-Clips manuell zusammensuchen', kineo: 'Generierte 9:16-Szenen passend zu jeder gesprochenen Zeile' },
      { stage: 'Deutsche Stimme', singleClip: 'Externes Voiceover-Tool nötig', kineo: 'Deutsche KI-Erzählstimme direkt auf die Szenen abgestimmt' },
      { stage: 'Untertitel & Export', singleClip: 'Separates Schnittprogramm für Untertitel', kineo: 'Synchronisierte eingebrannte Untertitel + fertiges MP4' },
      { stage: 'Videomotoren', singleClip: 'Ein starres Modell', kineo: '', dynamic: 'engines' },
      { stage: 'Test & sauberes MP4', singleClip: 'Je nach Anbieter', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'In drei Schritten zum fertigen Faceless Short',
    steps: [
      { n: '1', title: 'Thema oder deutsches Skript eingeben', body: 'Starte mit einem Satz oder füge dein fertiges deutsches Skript wortgenau ein.' },
      { n: '2', title: 'Skript prüfen, Stil & Dauer wählen', body: 'Prüfe den Text im Studio und wähle Sprache (Deutsch vorausgewählt), Stil und Videomodell.' },
      { n: '3', title: 'Fertiges 9:16-MP4 herunterladen', body: 'Lade das fertige Video direkt für YouTube Shorts, Reels und TikTok herunter.' },
    ],
    filmId: '94d551a3-fe7a-4903-8c2b-f252bed39c4c',
    filmSectionTitle: 'Echter Kineo-Kurzfilm als Beispiel',
    filmSectionSub: 'Fertiges 9:16-Formatbeispiel mit generierten Szenen, Stimme und eingebrannten Untertiteln.',
    filmHonestNote:
      'Hinweis zur Transparenz: Dieses Beispiel wurde auf Englisch gerendert; beim Klick unten öffnet sich das Studio direkt mit vorausgewählter deutscher Erzählstimme (language=de).',
    filmPromptLabel: 'Ähnliche deutsche Short-Idee testen',
    filmCtaLabel: 'Diese Idee auf Deutsch öffnen →',
    hooksTitle: 'Direkt mit einer deutschen Idee starten',
    hooksSub: 'Klicke eine Vorlage an — das Studio öffnet direkt mit deutscher Sprachauswahl.',
    hooks: [
      'Der Mathematiker, der ein einfaches Lottosystem nutzte und vierzehn Mal gewann.',
      'Warum eine unbewohnte Nordseeinsel jedes Jahr still ein Stück weiterwandert.',
      'Die vergessene Uhr in einer Alpenstadt, die seit 300 Jahren rückwärts zählt.',
    ],
    faqTitle: 'Häufige Fragen zu Faceless YouTube Shorts',
    faqs: [
      { q: 'Erscheinen Stimme und Untertitel wirklich auf Deutsch?', a: 'Ja. Über diese Seite ist Deutsch direkt vorausgewählt, sodass Erzählstimme und eingebrannte Untertitel auf Deutsch erzeugt werden.' },
      { q: 'Kann ich Kineo vor einem Abo testen?', a: '', dynamic: 'trial' },
      { q: 'Welche KI-Videomotoren stehen zur Auswahl?', a: '', dynamic: 'engines' },
      { q: 'Sind Videos in bezahlten Plänen ohne Wasserzeichen?', a: 'Ja. Bezahlte Pläne exportieren saubere MP4-Dateien ohne Kineo-Wasserzeichen und erlauben kommerzielle Nutzung gemäß Nutzungsbedingungen (/terms); Monetarisierung richtet sich nach den Plattformregeln.' },
    ],
    pricingBannerPrefix: 'Regelmäßig Faceless Shorts ohne Wasserzeichen veröffentlichen: Bezahlte Pläne starten ab ',
    pricingBannerSuffix: ' — alle Tarife im Überblick.',
    pricingLinkLabel: 'Aktuelle Pläne & Preise ansehen →',
  },

  fr_generateur_youtube_shorts_ia_voix_francaise: {
    id: 'fr_generateur_youtube_shorts_ia_voix_francaise',
    lang: 'fr',
    path: '/fr/generateur-youtube-shorts-ia-voix-francaise',
    title: 'Générateur de YouTube Shorts IA avec voix off française',
    description:
      'Créez des YouTube Shorts 9:16 narrés en français à partir d’une idée ou de votre script : scènes IA, voix off française, sous-titres incrustés et MP4 prêt à publier.',
    llmsLabel: 'Générateur de YouTube Shorts IA avec voix off française (9:16)',
    llmsSummary:
      'French YouTube Shorts AI generator with French voiceover, generated scenes, and burned-in captions in a single 9:16 MP4; first 15-second test film free in supported countries.',
    eyebrow: 'YouTube Shorts IA · Voix off française · 9:16',
    h1: 'Générateur de YouTube Shorts IA avec voix off française',
    lead:
      'Créez des YouTube Shorts 9:16 narrés en français à partir d’une idée ou de votre propre script, sans caméra ni logiciel de montage. Kineo génère chaque scène, ajoute la voix off française, incruste les sous-titres synchronisés et exporte un MP4 propre dans les offres payantes (premier film test de 15 s gratuit dans les pays éligibles).',
    navCtaLabel: 'Créer un Short FR',
    ctaLabel: 'Créer mon Short en français →',
    heroPricingLabel: 'Voir les offres et tarifs →',
    ctaHelperPrefix: 'Ouvre le Studio en français avec « ',
    ctaHelperSuffix: ' » — modifiez librement le sujet ou collez votre script.',
    tableTitle: 'Outils séparés vs. Studio YouTube Shorts Kineo',
    tableSub: 'Script, voix off française, scènes 9:16 et sous-titres synchronisés dans un seul flux.',
    tableCols: ['Étape', 'Chaîne d’outils séparés', 'Studio Kineo (voix française)'],
    tableRows: [
      { stage: 'Point de départ', singleClip: 'Un prompt visuel par plan', kineo: 'Une idée courte ou votre script français complet collé tel quel' },
      { stage: 'Voix off française', singleClip: 'Générateur audio externe à resynchroniser', kineo: 'Narration IA en français calée automatiquement sur chaque scène' },
      { stage: 'Sous-titres & MP4', singleClip: 'Montage manuel sur timeline', kineo: 'Sous-titres incrustés lisibles sur mobile + MP4 9:16 fini' },
      { stage: 'Moteurs vidéo', singleClip: 'Un seul modèle figé', kineo: '', dynamic: 'engines' },
      { stage: 'Essai & sans filigrane', singleClip: 'Variable selon l’outil', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Trois étapes vers un YouTube Short narré en français',
    steps: [
      { n: '1', title: 'Saisissez une idée ou collez votre script', body: 'Partez d’une phrase ou collez vos lignes exactes en français.' },
      { n: '2', title: 'Vérifiez le texte et choisissez le style', body: 'Le français est présélectionné dans Studio ; ajustez le rythme, le style visuel et le moteur.' },
      { n: '3', title: 'Téléchargez votre MP4 9:16', body: 'Exportez un Short prêt pour YouTube Shorts, Reels et TikTok.' },
    ],
    filmId: '692a6e98-6ed5-4c8d-8fa5-89ab21fbbcff',
    filmSectionTitle: 'Exemple réel produit avec Kineo',
    filmSectionSub: 'Export vertical 9:16 illustrant le découpage en scènes, la narration et les sous-titres incrustés.',
    filmHonestNote:
      'Note de transparence : cette démonstration a été générée en anglais ; les boutons de cette page ouvrent Studio directement en français (language=fr).',
    filmPromptLabel: 'Essayer une idée similaire en français',
    filmCtaLabel: 'Ouvrir cette idée en français →',
    hooksTitle: 'Démarrez avec un sujet prêt en français',
    hooksSub: 'Cliquez sur une idée pour ouvrir Studio avec la narration française déjà sélectionnée.',
    hooks: [
      'Il existe un lac en Afrique dont les eaux calcifient les animaux qui y tombent.',
      'Pourquoi une horloge médiévale tourne encore sans électricité depuis six siècles.',
      'Le tunnel ferroviaire oublié sous une capitale européenne que presque personne n’a vu.',
    ],
    faqTitle: 'Questions fréquentes — YouTube Shorts IA en français',
    faqs: [
      { q: 'La voix off et les sous-titres sortent-ils bien en français ?', a: 'Oui. Les liens de cette page pré-sélectionnent le français dans Studio pour la narration vocale et les sous-titres incrustés.' },
      { q: 'Puis-je tester un Short avant de m’abonner ?', a: '', dynamic: 'trial' },
      { q: 'Quels moteurs vidéo IA puis-je sélectionner ?', a: '', dynamic: 'engines' },
      { q: 'L’export payant est-il sans filigrane et utilisable commercialement ?', a: 'Oui. Les formules payantes débloquent l’export MP4 sans filigrane et autorisent l’usage commercial selon nos conditions (/terms) ; la monétisation dépend des règles de chaque plateforme.' },
    ],
    pricingBannerPrefix: 'Publiez des YouTube Shorts en français sans filigrane : abonnements dès ',
    pricingBannerSuffix: ' — consultez les formules mensuelles et annuelles.',
    pricingLinkLabel: 'Voir les offres et tarifs actuels →',
  },

  fr_video_histoire_ia_faceless: {
    id: 'fr_video_histoire_ia_faceless',
    lang: 'fr',
    path: '/fr/video-histoire-ia-faceless',
    title: 'Générateur de vidéos d’histoires IA faceless (9:16)',
    description:
      'Transformez un récit, un mystère ou une histoire courte en vidéo verticale 9:16 faceless en français : scènes générées, voix off et sous-titres en un seul MP4.',
    llmsLabel: 'Vidéos d’histoires IA faceless en français (9:16)',
    llmsSummary:
      'French faceless AI story video generator for Shorts, Reels, and TikTok: generates scenes, French narration, and burned-in captions into one 9:16 MP4; first 15-second test film free in supported countries.',
    eyebrow: 'Histoires IA faceless · Français · 9:16',
    h1: 'Créez des vidéos d’histoires IA faceless en français',
    lead:
      'Transformez un récit, un mystère ou une histoire courte en vidéo verticale 9:16 sans jamais apparaître à l’écran. Kineo génère les scènes, la narration en français, les sous-titres incrustés et une musique optionnelle en une seule étape (premier film test de 15 s gratuit dans les pays éligibles ; export sans filigrane sur abonnement).',
    navCtaLabel: 'Créer une histoire IA',
    ctaLabel: 'Créer ma vidéo d’histoire →',
    heroPricingLabel: 'Voir les offres et tarifs →',
    ctaHelperPrefix: 'Ouvre Studio en français avec « ',
    ctaHelperSuffix: ' » — remplacez par votre propre histoire.',
    tableTitle: 'Montage manuel vs. Studio d’histoires faceless Kineo',
    tableSub: 'Conçu pour les chaînes narratives faceless en français sur Shorts, Reels et TikTok.',
    tableCols: ['Étape', 'Montage traditionnel', 'Studio d’histoires Kineo'],
    tableRows: [
      { stage: 'Récit & rythme', singleClip: 'Découpage manuel scène par scène', kineo: 'Votre histoire ou idée structurée en plans narratifs 9:16' },
      { stage: 'Ambiance visuelle', singleClip: 'Images fixes ou clips génériques', kineo: 'Scènes vidéo générées cohérentes avec le récit' },
      { stage: 'Voix & sous-titres', singleClip: 'Enregistrement vocal + sous-titrage à part', kineo: 'Voix off française + sous-titres incrustés en une passe' },
      { stage: 'Moteurs vidéo', singleClip: 'Un seul outil limité', kineo: '', dynamic: 'engines' },
      { stage: 'Essai & export propre', singleClip: 'Variable', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Trois étapes pour transformer une histoire en vidéo 9:16',
    steps: [
      { n: '1', title: 'Collez votre récit ou écrivez une prémisse', body: 'Un mystère en une phrase ou votre script narratif complet en français.' },
      { n: '2', title: 'Ajustez la narration et le style visuel', body: 'Relisez le texte dans Studio, choisissez le moteur vidéo et la durée adaptée.' },
      { n: '3', title: 'Téléchargez et continuez la série', body: 'Exportez votre MP4 vertical prêt à publier et poursuivez vers un épisode suivant.' },
    ],
    filmId: '1901f2bb-2b87-4e78-acb9-e850505b1cbf',
    filmSectionTitle: 'Film d’histoire réel généré avec Kineo',
    filmSectionSub: 'Rendu réel 9:16 montrant l’enchaînement narratif, la voix off et les sous-titres.',
    filmHonestNote:
      'Note de transparence : cet exemple a été généré en anglais ; les boutons ci-dessous ouvrent Studio avec le français présélectionné (language=fr).',
    filmPromptLabel: 'Essayer une histoire similaire en français',
    filmCtaLabel: 'Ouvrir cette histoire dans Studio →',
    hooksTitle: 'Idées d’histoires faceless en français',
    hooksSub: 'Sélectionnez une prémisse narrative pour ouvrir Studio en français.',
    hooks: [
      'En 2012, un message anonyme en ligne a recruté des esprits brillants : presque personne n’a vu la fin.',
      'Le gardien de phare qui a laissé un carnet parfaitement intact avant de disparaître sans trace.',
      'La lettre scellée dans un mur parisien qui ne devait être ouverte qu’un siècle plus tard.',
    ],
    faqTitle: 'Questions fréquentes — Vidéos d’histoires faceless',
    faqs: [
      { q: 'Puis-je garder mes propres phrases mot pour mot ?', a: 'Oui. Collez votre récit complet dans Studio pour conserver vos lignes parlées exactes avant de lancer le rendu.' },
      { q: 'Comment tester avant de choisir un abonnement ?', a: '', dynamic: 'trial' },
      { q: 'Quels moteurs vidéo sont disponibles dans Kineo ?', a: '', dynamic: 'engines' },
      { q: 'Puis-je monétiser mes histoires faceless ?', a: 'Les offres payantes fournissent un MP4 sans filigrane avec usage commercial autorisé (/terms). La monétisation dépend des règles de YouTube, TikTok ou Instagram.' },
    ],
    pricingBannerPrefix: 'Débloquez l’export sans filigrane pour vos séries faceless dès ',
    pricingBannerSuffix: ' — comparez les plans.',
    pricingLinkLabel: 'Consulter les tarifs actuels →',
  },

  es_generador_videos_historia_ia: {
    id: 'es_generador_videos_historia_ia',
    lang: 'es',
    path: '/es/generador-videos-historia-ia',
    title: 'Generador de videos de historias con IA en español (9:16)',
    description:
      'Crea videos verticales 9:16 de historias narradas en español para YouTube Shorts, Reels y TikTok: escenas IA, voz en español y subtítulos en un solo MP4.',
    llmsLabel: 'Generador de videos de historias con IA en español (9:16)',
    llmsSummary:
      'Spanish AI story video generator for Shorts, Reels, and TikTok: converts a Spanish premise or pasted script into a finished 9:16 MP4 with Spanish voiceover, generated scenes, and burned-in captions; first 15-second test film free in supported countries.',
    eyebrow: 'Historias con IA · Español · 9:16',
    h1: 'Generador de videos de historias con IA y voz en español',
    lead:
      'Crea videos verticales 9:16 de historias narradas en español para YouTube Shorts, Reels y TikTok sin grabarte ni editar en línea de tiempo. Escribe una premisa o pega tu guion y Kineo genera las escenas, la voz en español, los subtítulos sincronizados y música opcional en un solo paso (primer video de prueba de 15 s gratis en países compatibles).',
    navCtaLabel: 'Crear historia en español',
    ctaLabel: 'Crear mi video de historia →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Abre el estudio en español con «',
    ctaHelperSuffix: '» — puedes cambiar cualquier frase o pegar tu guion.',
    tableTitle: 'Herramientas sueltas vs. Estudio de historias Kineo',
    tableSub: 'Pensado para canales faceless de historias y misterios narrados en español.',
    tableCols: ['Paso', 'Apps separadas', 'Flujo de historias Kineo'],
    tableRows: [
      { stage: 'Entrada narrativa', singleClip: 'Un prompt distinto para cada clip', kineo: 'Una premisa breve o tu guion completo en español' },
      { stage: 'Escenas 9:16', singleClip: 'Clips mudos o video de archivo repetido', kineo: 'Escenas generadas para cada momento de la historia' },
      { stage: 'Voz y subtítulos', singleClip: 'Locución aparte más editor de subtítulos', kineo: 'Voz IA en español y subtítulos sincronizados en una pasada' },
      { stage: 'Motores de video', singleClip: 'Un solo modelo cerrado', kineo: '', dynamic: 'engines' },
      { stage: 'Prueba y MP4 limpio', singleClip: 'Varía según herramienta', kineo: '', dynamic: 'trial_and_plans' },
    ],
    stepsTitle: 'Tres pasos de tu historia al MP4 vertical 9:16',
    steps: [
      { n: '1', title: 'Escribe tu historia o pega el guion', body: 'Empieza con una premisa de misterio o pega tus líneas exactas en español.' },
      { n: '2', title: 'Revisa el texto y elige estilo y motor', body: 'El español queda preseleccionado; revisa la narración antes de generar.' },
      { n: '3', title: 'Descarga y publica en 9:16', body: 'Recibe un MP4 listo para YouTube Shorts, Reels y TikTok.' },
    ],
    filmId: '07208070-f6cc-40e1-8c82-4fb0fe53b583',
    filmSectionTitle: 'Historia real generada con Kineo',
    filmSectionSub: 'Exportación vertical 9:16 real mostrando ritmo visual, narración y subtítulos quemados.',
    filmHonestNote:
      'Nota de transparencia: este ejemplo se renderizó en inglés; los botones de esta página abren el estudio directamente con voz y subtítulos en español (language=es).',
    filmPromptLabel: 'Probar una historia parecida en español',
    filmCtaLabel: 'Abrir esta historia en español →',
    hooksTitle: 'Empieza con una historia lista en español',
    hooksSub: 'Haz clic en cualquier premisa para abrir el estudio con narración en español.',
    hooks: [
      'La puerta sellada de hierro en un templo antiguo que nadie ha abierto en ochocientos años.',
      'El barco mercante que apareció navegando intacto en el Atlántico sin nadie a bordo.',
      'La estación de tren abandonada en los Pirineos donde todavía se oyen anuncios viejos.',
    ],
    faqTitle: 'Preguntas frecuentes — Videos de historias con IA',
    faqs: [
      { q: '¿La voz y los subtítulos salen en español?', a: 'Sí. Desde esta página el estudio abre con español preseleccionado para la narración y los subtítulos incrustados.' },
      { q: '¿Puedo probar un video antes de pagar un plan?', a: '', dynamic: 'trial' },
      { q: '¿Qué motores de video con IA ofrece Kineo?', a: '', dynamic: 'engines' },
      { q: '¿Puedo usar los videos comercialmente?', a: 'Los planes de pago desbloquean descargas MP4 sin marca de agua con uso comercial permitido según los Términos (/terms); la monetización depende de las normas de cada plataforma.' },
    ],
    pricingBannerPrefix: 'Exporta tus historias en español sin marca de agua: planes desde ',
    pricingBannerSuffix: ' — revisa las opciones mensuales y anuales.',
    pricingLinkLabel: 'Ver planes y precios actuales →',
  },
}

export function loteCompradorFinal6Page(id: LoteCompradorFinal6Id): LoteCompradorFinal6Page {
  return LOTE_COMPRADOR_FINAL6_0712_PAGES[id]
}

/** Link enxuto para /create/film sem utm_content redundante (ROBOS-APURADO-0612). */
export function loteCompradorFinal6IdeaHref(id: LoteCompradorFinal6Id, prompt: string): string {
  const page = LOTE_COMPRADOR_FINAL6_0712_PAGES[id]
  const q = new URLSearchParams({
    prompt,
    language: page.lang,
    intent_campaign: `seo_comprador0712_${page.id}`,
    utm_source: 'seo',
    utm_medium: 'organic',
  })
  return `/create/film?${q.toString()}`
}

/** Caminhos para app/sitemap.ts — retorna [] quando todas as 6 chaves estão desligadas (= main byte a byte). */
export function loteCompradorFinal6SitemapPaths(
  flags: Readonly<Record<LoteCompradorFinal6Id, boolean>> = LOTE_COMPRADOR_FINAL6_0712_FLAGS,
): string[] {
  return LOTE_COMPRADOR_FINAL6_0712_IDS
    .filter((id) => loteCompradorFinal6Ligada(id, flags))
    .map((id) => LOTE_COMPRADOR_FINAL6_0712_PAGES[id].path)
}

/** Linhas para /llms.txt — retorna '' quando todas as 6 chaves estão desligadas (= main byte a byte). */
export function loteCompradorFinal6LlmsLines(
  base: string,
  flags: Readonly<Record<LoteCompradorFinal6Id, boolean>> = LOTE_COMPRADOR_FINAL6_0712_FLAGS,
): string {
  const active = LOTE_COMPRADOR_FINAL6_0712_IDS.filter((id) => loteCompradorFinal6Ligada(id, flags))
  if (active.length === 0) return ''
  return active
    .map((id) => {
      const p = LOTE_COMPRADOR_FINAL6_0712_PAGES[id]
      return `- [${p.llmsLabel}](${base}${p.path}): ${p.llmsSummary}`
    })
    .join('\n')
}
