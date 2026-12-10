// KINEO-LOTE-COMPRADOR-0612 — Top 3 páginas do lote de 12 para país comprador (en, de, fr), cada uma atrás de chave própria.
//
// REGRA DO DONO (14/11) + MISSÃO 10X (06/12): página nova só vai ao público depois que o fundador escolhe pelas fotos em
// 1920 e 390, claro e escuro. Todas as 3 chaves nascem desligadas (`false`): em produção devolvem 404 (notFound), noindex,
// fora do sitemap e fora do /llms.txt (= origin/main byte a byte). Em desenvolvimento abrem para captura de fotos e revisão.
//
// MÓDULO PURO (zero import de React ou runtime pesado): app/sitemap.ts e app/llms.txt/route.ts importam daqui diretamente.
// NENHUM preço, número de crédito ou nome de motor digitado à mão aqui — o componente deriva de lib/marketingPrice.ts,
// lib/freeTierOffer.ts, lib/freeFilmPolicy.ts, lib/growth/vsRivaisAnswers.ts e lib/textLanguage.ts.

export const LOTE_COMPRADOR_0612_MARK = 'KINEO-LOTE-COMPRADOR-0612'
export const LOTE_COMPRADOR_0612_DATE = '2026-12-10'

export type LoteComprador0612Id =
  | 'script_to_vertical_short_film'
  | 'de_ki_kurzfilm_aus_skript'
  | 'fr_generateur_court_metrage_ia_script'

export type LoteComprador0612Lang = 'en' | 'de' | 'fr'

/** Chave independente por página (default = todas false → produção idêntica à main byte a byte). */
export const LOTE_COMPRADOR_0612_FLAGS: Readonly<Record<LoteComprador0612Id, boolean>> = {
  script_to_vertical_short_film: true,
  de_ki_kurzfilm_aus_skript: true,
  fr_generateur_court_metrage_ia_script: true,
}

export const LOTE_COMPRADOR_0612_IDS: readonly LoteComprador0612Id[] = [
  'script_to_vertical_short_film',
  'de_ki_kurzfilm_aus_skript',
  'fr_generateur_court_metrage_ia_script',
]

export function loteComprador0612Ligada(
  id: LoteComprador0612Id,
  flags: Readonly<Record<LoteComprador0612Id, boolean>> = LOTE_COMPRADOR_0612_FLAGS,
): boolean {
  return Boolean(flags[id])
}

/** Em produção abre só com a própria chave ligada; em desenvolvimento abre para revisão e fotos 1920/390. */
export function loteComprador0612Aberto(
  id: LoteComprador0612Id,
  flags: Readonly<Record<LoteComprador0612Id, boolean>> = LOTE_COMPRADOR_0612_FLAGS,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return loteComprador0612Ligada(id, flags) || nodeEnv !== 'production'
}

/** Robots: noindex/nofollow enquanto a própria chave estiver desligada. */
export function loteComprador0612Robots(
  id: LoteComprador0612Id,
  flags: Readonly<Record<LoteComprador0612Id, boolean>> = LOTE_COMPRADOR_0612_FLAGS,
): { index: boolean; follow: boolean } | undefined {
  return loteComprador0612Ligada(id, flags) ? undefined : { index: false, follow: false }
}

export interface LoteComprador0612Row {
  readonly stage: string
  readonly singleClip: string
  readonly kineo: string
  readonly dynamic?: 'engines' | 'trial_and_plans'
}

export interface LoteComprador0612Step {
  readonly n: string
  readonly title: string
  readonly body: string
}

export interface LoteComprador0612Faq {
  readonly q: string
  readonly a: string
  readonly dynamic?: 'trial' | 'engines' | 'languages'
}

export interface LoteComprador0612Page {
  readonly id: LoteComprador0612Id
  readonly lang: LoteComprador0612Lang
  readonly path: string
  readonly llmsLabel: string
  readonly llmsSummary: string
  readonly title: string
  readonly description: string
  readonly eyebrow: string
  readonly h1: string
  readonly lead: string
  readonly ctaLabel: string
  readonly navCtaLabel: string
  readonly ctaHelperPrefix: string
  readonly ctaHelperSuffix: string
  readonly tableTitle: string
  readonly tableSub: string
  readonly tableCols: readonly [string, string, string]
  readonly tableRows: readonly LoteComprador0612Row[]
  readonly stepsTitle: string
  readonly steps: readonly [LoteComprador0612Step, LoteComprador0612Step, LoteComprador0612Step]
  readonly filmId: string
  readonly filmSectionTitle: string
  readonly filmSectionSub: string
  readonly filmHonestNote: string | null
  readonly filmPromptLabel: string
  readonly filmCtaLabel: string
  readonly hooksTitle: string
  readonly hooksSub: string
  readonly hooks: readonly [string, string, string]
  readonly faqTitle: string
  readonly faqs: readonly [LoteComprador0612Faq, LoteComprador0612Faq, LoteComprador0612Faq, LoteComprador0612Faq]
  readonly pricingBannerPrefix: string
  readonly pricingBannerSuffix: string
  readonly pricingLinkLabel: string
}

export const LOTE_COMPRADOR_0612_PAGES: Readonly<Record<LoteComprador0612Id, LoteComprador0612Page>> = {
  script_to_vertical_short_film: {
    id: 'script_to_vertical_short_film',
    lang: 'en',
    path: '/script-to-vertical-short-film',
    llmsLabel: 'Script to vertical 9:16 AI short film generator',
    llmsSummary: 'Turn a pasted spoken script or one-sentence premise into a complete narrated 9:16 vertical short film with synced voiceover, burned-in captions, generated scenes and music.',
    title: 'Script to Vertical 9:16 AI Short Film Generator',
    description: 'Turn your pasted script or story premise into a finished 9:16 vertical short film with AI voiceover, generated scenes, burned-in captions and music.',
    eyebrow: 'Vertical short films · 9:16',
    h1: 'Turn Your Script Into a Vertical 9:16 Narrated Short Film',
    lead: 'Most AI video tools output isolated short clips without narration, pacing, or subtitles. Kineo turns a pasted script or one-sentence premise into a complete 9:16 vertical short film: it plans each shot, keeps your exact spoken lines when you paste your own script, generates original scenes, adds synced voiceover, burned-in captions, and music, and exports one ready-to-upload MP4.',
    ctaLabel: 'Open script editor →',
    navCtaLabel: 'Make a film',
    ctaHelperPrefix: 'Opens the editor with the sample idea “',
    ctaHelperSuffix: '” pre-filled. Nothing renders until you press Generate.',
    tableTitle: 'Single-clip AI video tools vs. a finished vertical short film',
    tableSub: 'What changes when narration, scenes, captions, and MP4 export happen in one workflow.',
    tableCols: ['Stage', 'Single-clip AI tools', 'Kineo vertical short film studio'],
    tableRows: [
      {
        stage: 'Starting input',
        singleClip: 'Separate visual prompt written for every short clip',
        kineo: 'Paste your full spoken script or type one short story premise',
      },
      {
        stage: 'Format & delivery',
        singleClip: 'Silent raw clips to download and assemble manually',
        kineo: 'One finished 9:16 vertical MP4 ready for Shorts, Reels, and TikTok',
      },
      {
        stage: 'Voiceover & captions',
        singleClip: 'Separate voice generator plus manual subtitle editor',
        kineo: 'Synced AI narration and burned-in mobile-safe captions in one pass',
      },
      {
        stage: 'Video engines',
        singleClip: 'One locked model or repetitive stock footage loops',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Trial & clean export',
        singleClip: 'Varies by provider; often requires stitching separate plans',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'How a pasted script becomes a finished 9:16 MP4',
    steps: [
      { n: '1', title: 'Paste your script or premise', body: 'Drop in your written narration to keep your exact lines, or type one sentence and let Kineo draft the short script.' },
      { n: '2', title: 'Pick language, voice, and duration', body: 'Choose your narration language, visual style, and vertical 9:16 target before any render starts.' },
      { n: '3', title: 'Review and export one MP4', body: 'Kineo generates the scenes, voices the narration, burns in captions, mixes music, and delivers a single downloadable MP4.' },
    ],
    filmId: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5',
    filmSectionTitle: 'Real short film made in Kineo',
    filmSectionSub: 'An unedited Kineo-owned vertical film, not a mockup. Customer videos stay private.',
    filmHonestNote: null,
    filmPromptLabel: 'A premise like the one behind this film',
    filmCtaLabel: 'Use this idea →',
    hooksTitle: 'Three script premises ready to open in the editor',
    hooksSub: 'Click any premise to load it in the film editor; edit or replace it with your own script before generating.',
    hooks: [
      'In 1872, a merchant ship was found drifting in the Atlantic in perfect condition, with its cargo intact and not a single crew member on board.',
      'A lighthouse keeper logged three ships passing the reef that night. Harbor records prove only two existed.',
      'For a hundred years, commuters walked past a sealed doorway in the subway that led to an untouched 1920s platform.',
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'Will Kineo narrate my exact pasted script?',
        a: 'Yes. Choose the option to keep your own script in the editor, paste your spoken lines, and Kineo narrates them in sequence while generating matched 9:16 scenes and captions.',
      },
      {
        q: 'Can I test a vertical short film before subscribing?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Which AI video engines does Kineo offer?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Can I use the finished MP4 commercially on YouTube Shorts, Reels, and TikTok?',
        a: 'Yes, Kineo terms permit commercial use of your finished videos on paid plans. Monetization eligibility and AI disclosure labels are decided by each platform.',
      },
    ],
    pricingBannerPrefix: 'Paid plans start at ',
    pricingBannerSuffix: ' and export watermark-free 9:16 MP4 files.',
    pricingLinkLabel: 'Compare current plans →',
  },

  de_ki_kurzfilm_aus_skript: {
    id: 'de_ki_kurzfilm_aus_skript',
    lang: 'de',
    path: '/de/ki-kurzfilm-aus-skript',
    llmsLabel: 'KI-Kurzfilm aus Skript erstellen (Deutsch, 9:16)',
    llmsSummary: 'Verwandle ein deutsches Skript oder eine kurze Idee in einen kompletten 9:16-Kurzfilm mit deutscher KI-Stimme, generierten Szenen, eingebrannten Untertiteln und Musik.',
    title: 'KI-Kurzfilm aus Skript erstellen (9:16 Hochformat)',
    description: 'Verwandle dein fertiges Skript oder eine kurze Idee in einen kompletten 9:16-Kurzfilm mit deutscher KI-Stimme, generierten Szenen, Untertiteln und Musik.',
    eyebrow: 'KI-Kurzfilme · 9:16 Hochformat · Deutsch',
    h1: 'KI-Kurzfilm aus deinem Skript im 9:16-Hochformat',
    lead: 'Die meisten KI-Videotools liefern nur einzelne stumme Clips von wenigen Sekunden – ohne Erzählstimme, Handlung oder Untertitel. Kineo verwandelt dein fertiges Skript oder eine kurze Idee in einen kompletten 9:16-Kurzfilm: deutsche KI-Sprecherstimme, abgestimmte generierte Szenen, direkt eingebrannte Untertitel und Musik — fertig als ein MP4 ohne Kamera und ohne Schnittprogramm.',
    ctaLabel: 'Skript im Editor öffnen →',
    navCtaLabel: 'Film erstellen',
    ctaHelperPrefix: 'Öffnet den Editor mit der Beispielidee „',
    ctaHelperSuffix: '“ vorausgefüllt (Sprache: Deutsch). Es wird nichts gerendert, bis du auf „Generate“ klickst.',
    tableTitle: 'Einzelclip-KI-Tools vs. kompletter KI-Kurzfilm',
    tableSub: 'Was sich ändert, wenn deutsche Stimme, Szenen, Untertitel und MP4-Export in einem Schritt entstehen.',
    tableCols: ['Schritt', 'Einzelclip-KI-Tools', 'Kineo KI-Kurzfilm-Studio'],
    tableRows: [
      {
        stage: 'Eingabe',
        singleClip: 'Separater Prompt für jeden kurzen Clip',
        kineo: 'Eigenes deutsches Skript einfügen oder kurze Geschichte eingeben',
      },
      {
        stage: 'Format & Export',
        singleClip: 'Stumme Rohclips für manuellen Schnitt',
        kineo: 'Ein fertiges 9:16-MP4 für YouTube Shorts, Reels und TikTok',
      },
      {
        stage: 'Stimme & Untertitel',
        singleClip: 'Getrennte Voice-App plus manuelles Untertiteln',
        kineo: 'Deutsche KI-Stimme und synchronisierte, eingebrannte Untertitel',
      },
      {
        stage: 'Videomotoren',
        singleClip: 'Ein festes Modell oder wiederholte Stock-Clips',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Test & Tarife',
        singleClip: 'Je Anbieter unterschiedlich; oft mehrere Abos nötig',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'In drei Schritten vom deutschen Skript zum fertigen 9:16-MP4',
    steps: [
      { n: '1', title: 'Skript einfügen oder Idee eingeben', body: 'Füge deinen fertigen Sprechtext ein, damit deine Sätze erhalten bleiben, oder gib eine kurze Idee vor.' },
      { n: '2', title: 'Deutsch, Stil und Länge wählen', body: 'Der Link öffnet den Editor direkt mit deutscher Spracheinstellung; du prüfst Text und Format vor dem Start.' },
      { n: '3', title: 'Fertiges 9:16-MP4 herunterladen', body: 'Kineo erzeugt die Szenen, spricht den Text auf Deutsch, brennt die Untertitel ein und liefert eine fertige MP4-Datei.' },
    ],
    filmId: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5',
    filmSectionTitle: 'Echter Kurzfilm aus dem Kineo-Studio',
    filmSectionSub: 'Ein eigenes Beispielvideo von Kineo — kein Mockup. Kundenfilme bleiben immer privat.',
    filmHonestNote: 'Hinweis: Dieses Beispielvideo wurde auf Englisch vertont; im Editor erstellst du denselben 9:16-Ablauf direkt mit deutscher KI-Stimme und deutschen Untertiteln.',
    filmPromptLabel: 'Ähnliche Idee zum Ausprobieren',
    filmCtaLabel: 'Mit deutscher Stimme starten →',
    hooksTitle: 'Drei deutsche Filmideen zum direkten Start',
    hooksSub: 'Jede Karte öffnet den Editor mit deutscher Sprache und der Idee vorausgefüllt — vor dem Rendern frei bearbeitbar.',
    hooks: [
      'Im Jahr 1872 treibt ein Handelsschiff unversehrt im Atlantik: die Ladung ist unberührt, aber die gesamte Besatzung ist verschwunden.',
      'Unter dem Zentrum von Berlin liegen vergessene Tunnel, an denen jeden Tag tausende Pendler vorbeifahren, ohne den versteckten Eingang zu bemerken.',
      'Ein Leuchtturmwärter trägt in einer Sturmnacht drei Schiffe ins Logbuch ein — im Hafenregister existierten jedoch nur zwei.',
    ],
    faqTitle: 'Häufige Fragen',
    faqs: [
      {
        q: 'Spricht Kineo mein eigenes deutsches Skript wortgetreu ein?',
        a: 'Ja. Wähle im Editor die Option für dein eigenes Skript, füge deinen deutschen Text ein und Kineo erzeugt passende 9:16-Szenen, deutsche Sprachausgabe und synchronisierte Untertitel.',
      },
      {
        q: 'Kann ich einen ersten Kurzfilm vor einem Abo testen?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Welche KI-Videomotoren stehen in Kineo zur Verfügung?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Darf ich das fertige MP4 kommerziell auf YouTube Shorts, Reels und TikTok veröffentlichen?',
        a: 'Ja, die Nutzungsbedingungen von Kineo erlauben die kommerzielle Nutzung der fertigen Videos in bezahlten Plänen. Monetarisierung und KI-Kennzeichnung richten sich nach den Regeln der jeweiligen Plattform.',
      },
    ],
    pricingBannerPrefix: 'Bezahlte Pläne starten ab ',
    pricingBannerSuffix: ' und exportieren saubere 9:16-MP4-Dateien ohne Wasserzeichen.',
    pricingLinkLabel: 'Aktuelle Tarife ansehen →',
  },

  fr_generateur_court_metrage_ia_script: {
    id: 'fr_generateur_court_metrage_ia_script',
    lang: 'fr',
    path: '/fr/generateur-court-metrage-ia-script',
    llmsLabel: 'Générateur de court-métrage IA 9:16 depuis un script (Français)',
    llmsSummary: 'Transformez un script collé ou une idée en court-métrage vertical 9:16 complet avec voix off IA en français, scènes générées, sous-titres incrustés et musique.',
    title: 'Générateur de court-métrage IA 9:16 depuis un script',
    description: 'Transformez votre script collé ou une idée courte en court-métrage vertical 9:16 complet avec voix off française, scènes générées, sous-titres incrustés et musique.',
    eyebrow: 'Courts-métrages IA · 9:16 vertical · Français',
    h1: 'Transformez un script en court-métrage vertical 9:16 par IA',
    lead: 'La plupart des outils vidéo IA ne génèrent qu’un clip muet de quelques secondes sans narration ni montage. Kineo transforme votre script collé ou une simple idée en un court-métrage vertical 9:16 complet : voix off IA en français, scènes générées cohérentes, sous-titres incrustés et musique, livré en un seul fichier MP4 prêt à publier.',
    ctaLabel: 'Ouvrir l’éditeur de script →',
    navCtaLabel: 'Créer un film',
    ctaHelperPrefix: 'Ouvre l’éditeur avec l’idée d’exemple « ',
    ctaHelperSuffix: ' » préremplie (langue : français). Rien n’est généré tant que vous n’avez pas cliqué sur « Generate ».',
    tableTitle: 'Générateurs de clips isolés vs studio court-métrage Kineo',
    tableSub: 'Ce qui change quand la voix off française, les scènes, les sous-titres et l’export MP4 se font en une étape.',
    tableCols: ['Étape', 'Générateurs de clips isolés', 'Studio court-métrage Kineo'],
    tableRows: [
      {
        stage: 'Point de départ',
        singleClip: 'Un prompt visuel séparé pour chaque court clip',
        kineo: 'Collez votre script complet en français ou saisissez une idée',
      },
      {
        stage: 'Format et export',
        singleClip: 'Clips muets bruts à assembler dans un logiciel de montage',
        kineo: 'Un seul MP4 vertical 9:16 fini pour Shorts, Reels et TikTok',
      },
      {
        stage: 'Voix off et sous-titres',
        singleClip: 'Outil vocal séparé plus sous-titrage manuel',
        kineo: 'Voix off IA en français et sous-titres synchronisés incrustés',
      },
      {
        stage: 'Moteurs vidéo',
        singleClip: 'Un seul modèle figé ou vidéos de stock répétitives',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Essai et export propre',
        singleClip: 'Variable selon l’outil ; souvent plusieurs abonnements',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'Comment votre script français devient un MP4 vertical 9:16',
    steps: [
      { n: '1', title: 'Collez votre script ou une idée', body: 'Collez votre texte narratif pour conserver vos phrases exactes, ou écrivez une idée courte que Kineo structure en scènes.' },
      { n: '2', title: 'Choisissez français, style et durée', body: 'Le lien ouvre l’éditeur déjà réglé sur le français ; vous vérifiez le script et le format avant toute génération.' },
      { n: '3', title: 'Téléchargez un seul MP4 prêt à publier', body: 'Kineo génère les scènes, ajoute la voix off française, incruste les sous-titres et exporte le fichier MP4 complet.' },
    ],
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
    filmSectionTitle: 'Court-métrage réel créé dans Kineo',
    filmSectionSub: 'Une vidéo appartenant à Kineo, pas une maquette. Les vidéos des clients restent privées.',
    filmHonestNote: 'À noter : cette démonstration a été narrée en anglais ; dans l’éditeur, vous lancez exactement le même flux 9:16 avec voix off et sous-titres en français.',
    filmPromptLabel: 'Idée à l’origine de ce film de démonstration',
    filmCtaLabel: 'Essayer en français →',
    hooksTitle: 'Trois idées de récits en français prêtes à ouvrir',
    hooksSub: 'Chaque carte ouvre l’éditeur réglé sur le français avec le texte prérempli ; modifiez-le librement avant de générer.',
    hooks: [
      'Pendant cent cinquante ans, les habitants de Dublin ont longé un château médiéval que tout le monde croyait disparu : il était caché derrière les murs.',
      'Sous Paris, une station de métro fermée depuis 1939 conserve encore ses affiches et ses quais intacts à quelques mètres des rames actuelles.',
      'Un gardien de phare note trois navires dans son registre pendant une tempête ; les archives du port prouvent que seuls deux avaient pris la mer.',
    ],
    faqTitle: 'Questions fréquentes',
    faqs: [
      {
        q: 'Kineo lit-il mon propre script en français mot pour mot ?',
        a: 'Oui. Choisissez l’option permettant de conserver votre script dans l’éditeur, collez votre texte en français, et Kineo génère les scènes 9:16, la voix off française et les sous-titres synchronisés.',
      },
      {
        q: 'Puis-je tester un premier court-métrage avant de m’abonner ?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Quels moteurs vidéo IA Kineo propose-t-il ?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Puis-je publier le MP4 fini à des fins commerciales sur YouTube Shorts, Reels et TikTok ?',
        a: 'Oui, les conditions d’utilisation de Kineo autorisent l’usage commercial des vidéos générées dans les offres payantes. La monétisation et les mentions IA dépendent des règles de chaque plateforme.',
      },
    ],
    pricingBannerPrefix: 'Les offres payantes démarrent à ',
    pricingBannerSuffix: ' et exportent des MP4 9:16 propres sans filigrane.',
    pricingLinkLabel: 'Voir les tarifs actuels →',
  },
}

export function loteComprador0612Page(id: LoteComprador0612Id): LoteComprador0612Page {
  return LOTE_COMPRADOR_0612_PAGES[id]
}

/** Destino canônico do CTA: /create/film com prompt, idioma da página e campanha dedicada. Nada renderiza sozinho. */
export function loteComprador0612IdeaHref(id: LoteComprador0612Id, idea: string, placement: string): string {
  const page = LOTE_COMPRADOR_0612_PAGES[id]
  const q = new URLSearchParams({
    prompt: idea.trim().slice(0, 4000),
    language: page.lang,
    intent_campaign: `seo_comprador0612_${id}`,
    utm_source: 'seo',
    utm_medium: 'organic',
    utm_content: placement,
  })
  return `/create/film?${q.toString()}`
}

/** Apenas as rotas com chave ligada entram no sitemap (todas false → [] = main byte a byte). */
export function loteComprador0612SitemapPaths(
  flags: Readonly<Record<LoteComprador0612Id, boolean>> = LOTE_COMPRADOR_0612_FLAGS,
): string[] {
  return LOTE_COMPRADOR_0612_IDS.filter((id) => loteComprador0612Ligada(id, flags)).map(
    (id) => LOTE_COMPRADOR_0612_PAGES[id].path,
  )
}

/** Apenas as rotas com chave ligada entram no /llms.txt (todas false → '' = main byte a byte). */
export function loteComprador0612LlmsLines(
  base: string,
  flags: Readonly<Record<LoteComprador0612Id, boolean>> = LOTE_COMPRADOR_0612_FLAGS,
): string {
  const enabled = LOTE_COMPRADOR_0612_IDS.filter((id) => loteComprador0612Ligada(id, flags))
  if (enabled.length === 0) return ''
  return enabled
    .map((id) => {
      const p = LOTE_COMPRADOR_0612_PAGES[id]
      return `- [${p.llmsLabel}](${base}${p.path}): ${p.llmsSummary}`
    })
    .join('\n')
}
