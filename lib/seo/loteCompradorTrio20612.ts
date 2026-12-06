// KINEO-LOTE-COMPRADOR-TRIO2-0612 — 2º trio do lote de 12 páginas para país comprador (en, de, es), cada uma atrás de chave própria.
//
// REGRA DO DONO (14/11) + MISSÃO 10X (06/12): página nova só vai ao público depois que o fundador escolhe pelas fotos em
// 1920 e 390, claro e escuro. Todas as 3 chaves nascem desligadas (`false`): em produção devolvem 404 (notFound), noindex,
// fora do sitemap e fora do /llms.txt (= origin/main byte a byte). Em desenvolvimento abrem para captura de fotos e revisão.
//
// MÓDULO PURO (zero import de React ou runtime pesado): app/sitemap.ts e app/llms.txt/route.ts importam daqui diretamente.
// NENHUM preço, número de crédito ou nome de motor digitado à mão aqui — o componente deriva de lib/marketingPrice.ts,
// lib/freeTierOffer.ts, lib/freeFilmPolicy.ts, lib/growth/vsRivaisAnswers.ts e lib/textLanguage.ts.

export const LOTE_COMPRADOR_TRIO2_0612_MARK = 'KINEO-LOTE-COMPRADOR-TRIO2-0612'
export const LOTE_COMPRADOR_TRIO2_0612_DATE = '2026-12-06'

export type LoteCompradorTrio2Id =
  | 'ai_narrated_documentary_shorts'
  | 'de_ki_story_videos_erstellen'
  | 'es_generador_cortometrajes_ia_guion'

export type LoteCompradorTrio2Lang = 'en' | 'de' | 'es'

/** Chave independente por página (default = todas false → produção idêntica à main byte a byte). */
export const LOTE_COMPRADOR_TRIO2_0612_FLAGS: Readonly<Record<LoteCompradorTrio2Id, boolean>> = {
  ai_narrated_documentary_shorts: false,
  de_ki_story_videos_erstellen: false,
  es_generador_cortometrajes_ia_guion: false,
}

export const LOTE_COMPRADOR_TRIO2_0612_IDS: readonly LoteCompradorTrio2Id[] = [
  'ai_narrated_documentary_shorts',
  'de_ki_story_videos_erstellen',
  'es_generador_cortometrajes_ia_guion',
]

export function loteCompradorTrio2Ligada(
  id: LoteCompradorTrio2Id,
  flags: Readonly<Record<LoteCompradorTrio2Id, boolean>> = LOTE_COMPRADOR_TRIO2_0612_FLAGS,
): boolean {
  return Boolean(flags[id])
}

/** Em produção abre só com a própria chave ligada; em desenvolvimento abre para revisão e fotos 1920/390. */
export function loteCompradorTrio2Aberto(
  id: LoteCompradorTrio2Id,
  flags: Readonly<Record<LoteCompradorTrio2Id, boolean>> = LOTE_COMPRADOR_TRIO2_0612_FLAGS,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return loteCompradorTrio2Ligada(id, flags) || nodeEnv !== 'production'
}

/** Robots: noindex/nofollow enquanto a própria chave estiver desligada. */
export function loteCompradorTrio2Robots(
  id: LoteCompradorTrio2Id,
  flags: Readonly<Record<LoteCompradorTrio2Id, boolean>> = LOTE_COMPRADOR_TRIO2_0612_FLAGS,
): { index: boolean; follow: boolean } | undefined {
  return loteCompradorTrio2Ligada(id, flags) ? undefined : { index: false, follow: false }
}

export interface LoteCompradorTrio2Row {
  readonly stage: string
  readonly singleClip: string
  readonly kineo: string
  readonly dynamic?: 'engines' | 'trial_and_plans'
}

export interface LoteCompradorTrio2Step {
  readonly n: string
  readonly title: string
  readonly body: string
}

export interface LoteCompradorTrio2Faq {
  readonly q: string
  readonly a: string
  readonly dynamic?: 'trial' | 'engines'
}

export interface LoteCompradorTrio2Page {
  readonly id: LoteCompradorTrio2Id
  readonly lang: LoteCompradorTrio2Lang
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
  readonly tableRows: readonly LoteCompradorTrio2Row[]
  readonly stepsTitle: string
  readonly steps: readonly [LoteCompradorTrio2Step, LoteCompradorTrio2Step, LoteCompradorTrio2Step]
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
  readonly faqs: readonly [LoteCompradorTrio2Faq, LoteCompradorTrio2Faq, LoteCompradorTrio2Faq, LoteCompradorTrio2Faq]
  readonly pricingBannerPrefix: string
  readonly pricingBannerSuffix: string
  readonly pricingLinkLabel: string
}

export const LOTE_COMPRADOR_TRIO2_0612_PAGES: Readonly<Record<LoteCompradorTrio2Id, LoteCompradorTrio2Page>> = {
  ai_narrated_documentary_shorts: {
    id: 'ai_narrated_documentary_shorts',
    lang: 'en',
    path: '/ai-narrated-documentary-shorts',
    title: 'AI Narrated Documentary Shorts Generator (9:16)',
    description:
      'Turn researched facts or a documentary script into a finished 9:16 narrated Short with matched AI scenes, burned-in captions, and music in one MP4.',
    llmsLabel: 'AI Narrated Documentary Shorts Generator (9:16)',
    llmsSummary:
      'Turn researched facts or a documentary script into a finished 9:16 vertical mini-documentary with narration, generated scenes, burned-in captions, and music in one MP4.',
    eyebrow: '9:16 Documentary Shorts',
    h1: 'AI Narrated Documentary Shorts Generator',
    lead:
      'Create vertical 9:16 narrated mini-documentaries for YouTube Shorts, Reels, and TikTok without filming or hunting for stock clips. Paste your researched facts or type a real-world mystery, and Kineo builds matched documentary scenes, adds calm narrator voiceover, burns in readable captions, and delivers a single MP4.',
    navCtaLabel: 'Open Film Studio',
    ctaLabel: 'Open documentary in editor →',
    heroPricingLabel: 'See plans & pricing →',
    ctaHelperPrefix: 'Opens the Kineo editor with a sample premise (“',
    ctaHelperSuffix: '”). Nothing renders or charges until you confirm.',
    tableTitle: 'Stock-clip editors vs. Kineo documentary Shorts workflow',
    tableSub: 'Built for faceless history, science, expedition, and real-world mystery channels that publish on a schedule.',
    tableCols: ['Stage', 'Manual stock-clip editors', 'Kineo documentary workflow'],
    tableRows: [
      {
        stage: 'Starting input',
        singleClip: 'Search stock libraries clip by clip after writing',
        kineo: 'Paste your researched documentary script or enter one real-world topic',
      },
      {
        stage: 'Visual scenes',
        singleClip: 'Recycled stock footage that rarely matches historical details',
        kineo: 'Original 9:16 scenes generated to match each beat of your narration',
      },
      {
        stage: 'Voice & captions',
        singleClip: 'Separate voice tool, subtitle tool, and manual timing',
        kineo: 'Synced narrator voiceover, burned-in captions, and subtle score in one pass',
      },
      {
        stage: 'Video engines',
        singleClip: 'Locked into one stock or template pipeline',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Test & clean export',
        singleClip: 'Varies by plan',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'Three steps from researched notes to finished Short',
    steps: [
      {
        n: '1',
        title: 'Paste your researched script or topic',
        body: 'Verify names, dates, and locations in your script, then paste it into Kineo or start from a one-sentence documentary premise.',
      },
      {
        n: '2',
        title: 'Choose narrator voice and visual style',
        body: 'Pick narration language, photoreal or stylized look, and duration — no manual timeline cuts required.',
      },
      {
        n: '3',
        title: 'Review scenes and export your 9:16 MP4',
        body: 'Inspect the generated film and download one finished vertical MP4 ready for Shorts, Reels, and TikTok.',
      },
    ],
    filmId: '83db8b63-b654-491e-a0aa-86ce1bc1f3d7',
    filmSectionTitle: 'Real documentary Short made in Kineo',
    filmSectionSub: 'Rendered in the Kineo pipeline from a single premise — vertical 9:16 scenes, narration, captions, and sound.',
    filmPromptLabel: 'Sample documentary premise to test',
    filmCtaLabel: 'Load this premise in editor →',
    hooksTitle: 'Three documentary premises ready to test',
    hooksSub: 'Each link opens the Kineo editor with the premise pre-filled in English. Edit any fact before rendering.',
    hooks: [
      'In July 1958, a landslide in Lituya Bay, Alaska triggered a wave that stripped trees 524 meters up the mountainside.',
      'In 1914, Ernest Shackleton’s ship Endurance was trapped in Antarctic pack ice — and every crew member still made it home.',
      'How the 1815 eruption of Mount Tambora cooled global summers and turned 1816 into the Year Without a Summer.',
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'Can I paste my own fact-checked documentary script?',
        a: 'Yes. Paste your verified script into the Kineo editor and choose exact narration mode so Kineo keeps your wording while generating matched visual scenes and captions. Authors remain responsible for checking historical facts.',
      },
      {
        q: 'Can I test a documentary Short before subscribing?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Which AI video engines does Kineo run?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Can I publish finished Kineo documentaries commercially on YouTube Shorts?',
        a: 'Yes. Paid Kineo plans allow commercial use of finished exports under our Terms of Service. Channel monetization and AI disclosure rules are set by YouTube, TikTok, and Instagram.',
      },
    ],
    pricingBannerPrefix: 'Paid plans start at ',
    pricingBannerSuffix: ' and export clean 9:16 MP4 files with no watermark.',
    pricingLinkLabel: 'View current plans & pricing →',
  },

  de_ki_story_videos_erstellen: {
    id: 'de_ki_story_videos_erstellen',
    lang: 'de',
    path: '/de/ki-story-videos-erstellen',
    title: 'KI-Story-Videos erstellen mit deutscher Stimme & Untertiteln',
    description:
      'Erstelle erzählte 9:16-KI-Story-Videos auf Deutsch mit Stimme, generierten Szenen, eingebrannten Untertiteln und Musik in einem fertigen MP4.',
    llmsLabel: 'KI-Story-Videos erstellen (Deutsch, 9:16)',
    llmsSummary:
      'German 9:16 AI story video workflow: turn a short story or pasted German script into a finished vertical MP4 with German voiceover, generated scenes, burned-in captions, and music.',
    eyebrow: 'KI-Story-Videos · Deutsch 9:16',
    h1: 'KI-Story-Videos mit deutscher Stimme erstellen',
    lead:
      'Erstelle erzählte 9:16-Story-Videos auf Deutsch aus einer kurzen Geschichte oder einem fertigen Text — inklusive deutscher KI-Stimme, generierten Szenen, eingebrannten Untertiteln und Musik in einem Durchgang. Ideal für Faceless-Kanäle auf YouTube Shorts, Reels und TikTok.',
    navCtaLabel: 'Filmstudio öffnen',
    ctaLabel: 'Story im Editor öffnen →',
    heroPricingLabel: 'Pläne & Preise ansehen →',
    ctaHelperPrefix: 'Öffnet den Kineo-Editor auf Deutsch mit einer Beispiel-Story („',
    ctaHelperSuffix: '“). Es wird erst gerendert, wenn du bestätigst.',
    tableTitle: 'Einzelclip-Tools vs. Kineo-Story-Workflow auf Deutsch',
    tableSub: 'Vom eigenen Story-Text bis zum fertigen 9:16-MP4 ohne manuelles Zusammensetzen einzelner Clips.',
    tableCols: ['Schritt', 'Einzelclip-Generatoren', 'Kineo KI-Story-Studio'],
    tableRows: [
      {
        stage: 'Ausgangspunkt',
        singleClip: 'Jede einzelne Szene separat prompten und schneiden',
        kineo: 'Kurze Story-Idee eingeben oder eigenes deutsches Skript einfügen',
      },
      {
        stage: 'Format & Ergebnis',
        singleClip: 'Stumme Kurzclips ohne durchgehenden Erzählbogen',
        kineo: 'Fertiges vertikales 9:16-MP4 für Shorts, Reels und TikTok',
      },
      {
        stage: 'Stimme & Untertitel',
        singleClip: 'Zusätzliche Tools für deutsche Stimme und Untertitel',
        kineo: 'Deutsche KI-Stimme, eingebrannte Untertitel und Musik in einem Schritt',
      },
      {
        stage: 'Videomotoren',
        singleClip: 'Ein festes Modell oder Stock-Material',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Test & Tarife',
        singleClip: 'Unterschiedlich je Anbieter',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'In drei Schritten zum fertigen deutschen Story-Video',
    steps: [
      {
        n: '1',
        title: 'Story-Idee oder deutsches Skript einfügen',
        body: 'Füge deinen fertigen Erzähltext ein oder starte mit einer kurzen Story-Idee auf Deutsch.',
      },
      {
        n: '2',
        title: 'Stil, Sprache und Länge wählen',
        body: 'Die Sprachausgabe startet auf Deutsch (language=de); Stil und Dauer lassen sich vor dem Render prüfen.',
      },
      {
        n: '3',
        title: 'Szenen prüfen und 9:16-MP4 herunterladen',
        body: 'Lade den fertigen vertikalen Kurzfilm mit synchronisierten Untertiteln als MP4 herunter.',
      },
    ],
    filmId: 'cbd676d0-340a-4728-8a5f-439fd9dd64c5',
    filmSectionTitle: 'Echtes Story-Beispiel aus dem Kineo-Studio',
    filmSectionSub: 'Direkt im Kineo-Workflow gerendert — 9:16-Szenen, Erzählstimme, Untertitel und Sound.',
    filmHonestNote:
      'Hinweis zur Demo: Dieses Beispiel aus unserer Galerie ist auf Englisch vertont. Über die Buttons unten öffnet sich der Editor direkt auf Deutsch (language=de).',
    filmPromptLabel: 'Deutsche Story-Idee zum Testen',
    filmCtaLabel: 'Story auf Deutsch im Editor öffnen →',
    hooksTitle: 'Drei deutsche Story-Ideen zum direkten Ausprobieren',
    hooksSub: 'Jeder Link öffnet den Editor mit vorausgefüllter Idee und deutscher Sprachausgabe (language=de).',
    hooks: [
      'Ein verlassener Leuchtturm in der Nordsee sendet jede Nacht um drei Uhr ein kurzes Lichtsignal — obwohl das Kabel seit Jahren gekappt ist.',
      'Warum eine alte Taschenuhr aus dem Jahr 1924 ihrem neuen Besitzer drei Tage lang genau die falsche Uhrzeit anzeigt.',
      'Eine kurze Geschichte über zwei Nachbarn im verschneiten Alpen-Dorf, die erst bei einem Stromausfall miteinander sprechen.',
    ],
    faqTitle: 'Häufige Fragen',
    faqs: [
      {
        q: 'Erstellt Kineo Story-Videos mit deutscher Stimme und deutschen Untertiteln?',
        a: 'Ja. Wenn du den Editor auf Deutsch (language=de) öffnest oder ein deutsches Skript einfügst, erzeugt Kineo die deutsche Erzählstimme und passende eingebrannte Untertitel direkt mit den Szenen.',
      },
      {
        q: 'Kann ich ein erstes Story-Video vor dem Abo testen?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: 'Welche KI-Videomotoren stehen in Kineo zur Verfügung?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: 'Darf ich fertige Story-Videos kommerziell auf YouTube Shorts, Reels und TikTok veröffentlichen?',
        a: 'Ja, bezahlte Pläne erlauben die kommerzielle Nutzung der fertigen Videos gemäß unseren Nutzungsbedingungen. Monetarisierung und KI-Kennzeichnung richten sich nach der jeweiligen Plattform.',
      },
    ],
    pricingBannerPrefix: 'Bezahlte Pläne starten ab ',
    pricingBannerSuffix: ' und exportieren saubere 9:16-MP4-Dateien ohne Wasserzeichen.',
    pricingLinkLabel: 'Aktuelle Pläne & Preise ansehen →',
  },

  es_generador_cortometrajes_ia_guion: {
    id: 'es_generador_cortometrajes_ia_guion',
    lang: 'es',
    path: '/es/generador-cortometrajes-ia-guion',
    title: 'Generador de cortometrajes IA 9:16 desde un guion',
    description:
      'Convierte tu guion o una idea breve en un cortometraje vertical 9:16 terminado con voz en español, escenas generadas, subtítulos y música en un MP4.',
    llmsLabel: 'Generador de cortometrajes IA 9:16 desde un guion (Español)',
    llmsSummary:
      'Spanish 9:16 script-to-short-film workflow: turn a pasted Spanish script or premise into a finished vertical MP4 with Spanish narration, generated scenes, burned-in captions, and music.',
    eyebrow: 'Guion a Cortometraje 9:16 · Español',
    h1: 'Convierte tu guion en un cortometraje vertical 9:16 con IA',
    lead:
      'La mayoría de las herramientas de video con IA solo entregan clips sueltos y mudos de pocos segundos. Kineo convierte tu guion pegado o una idea breve en un cortometraje vertical 9:16 completo: narración en español, escenas generadas, subtítulos quemados y música, listo en un único archivo MP4.',
    navCtaLabel: 'Abrir estudio',
    ctaLabel: 'Abrir guion en el editor →',
    heroPricingLabel: 'Ver planes y precios →',
    ctaHelperPrefix: 'Abre el editor de Kineo en español con una idea de ejemplo («',
    ctaHelperSuffix: '»). No se renderiza ni se cobra nada hasta que confirmes.',
    tableTitle: 'Generadores de clips sueltos vs. flujo de cortometraje de Kineo',
    tableSub: 'Pensado para creadores de YouTube Shorts, Reels y TikTok que quieren una pieza narrada completa sin editar línea de tiempo.',
    tableCols: ['Paso', 'Herramientas de clips sueltos', 'Estudio de cortometrajes Kineo'],
    tableRows: [
      {
        stage: 'Punto de partida',
        singleClip: 'Un prompt visual distinto para cada clip de 5 a 10 s',
        kineo: 'Pega tu guion completo en español o escribe una premisa breve',
      },
      {
        stage: 'Formato y entrega',
        singleClip: 'Clips mudos para montar a mano en otro editor',
        kineo: 'Archivo MP4 vertical 9:16 terminado para Shorts, Reels y TikTok',
      },
      {
        stage: 'Voz y subtítulos',
        singleClip: 'App de locución aparte y subtitulado manual',
        kineo: 'Narración en español sincronizada, subtítulos quemados y música en un paso',
      },
      {
        stage: 'Motores de video',
        singleClip: 'Un único modelo o clips de archivo repetidos',
        kineo: '',
        dynamic: 'engines',
      },
      {
        stage: 'Prueba y planes',
        singleClip: 'Varía según la plataforma',
        kineo: '',
        dynamic: 'trial_and_plans',
      },
    ],
    stepsTitle: 'Tres pasos del guion al cortometraje MP4',
    steps: [
      {
        n: '1',
        title: 'Pega tu guion o escribe una premisa',
        body: 'Usa tu propio guion hablado en español o arranca con una frase y deja que Kineo estructure las escenas.',
      },
      {
        n: '2',
        title: 'Elige voz en español, estilo y duración',
        body: 'El editor abre en español (language=es) y te permite elegir estética y ritmo antes de generar.',
      },
      {
        n: '3',
        title: 'Revisa y descarga tu MP4 vertical 9:16',
        body: 'Descarga el cortometraje completo con escenas, voz, música y subtítulos sincronizados en un solo archivo.',
      },
    ],
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
    filmSectionTitle: 'Ejemplo real generado en Kineo',
    filmSectionSub: 'Renderizado directamente en Kineo — escenas verticales 9:16, narración, subtítulos y sonido.',
    filmHonestNote:
      'Nota sobre la muestra: este ejemplo de la galería está narrado en inglés. Los botones de esta página abren el editor directamente en español (language=es).',
    filmPromptLabel: 'Idea en español lista para probar',
    filmCtaLabel: 'Probar esta idea en español →',
    hooksTitle: 'Tres ideas de guion en español listas para el editor',
    hooksSub: 'Cada enlace abre el editor con el texto precargado y el idioma configurado en español (language=es).',
    hooks: [
      'En 1900, tres fareros desaparecieron sin dejar rastro en las islas Flannan y la mesa seguía servida para la cena.',
      'Por qué una ciudad medieval bajo tierra en Capadocia podía albergar a miles de personas durante meses sin salir a la superficie.',
      'Un relojero descubre una carta escondida detrás de la esfera de un reloj de bolsillo que llevaba cien años detenido.',
    ],
    faqTitle: 'Preguntas frecuentes',
    faqs: [
      {
        q: '¿Kineo respeta mi propio guion en español?',
        a: 'Sí. Puedes pegar tu guion terminado en el editor de Kineo y activar el modo de narración literal para conservar tus palabras exactas mientras se generan las escenas y los subtítulos en español.',
      },
      {
        q: '¿Puedo probar un primer cortometraje antes de suscribirme?',
        a: '',
        dynamic: 'trial',
      },
      {
        q: '¿Qué motores de video con IA utiliza Kineo?',
        a: '',
        dynamic: 'engines',
      },
      {
        q: '¿Puedo publicar el MP4 terminado comercialmente en YouTube Shorts, Reels y TikTok?',
        a: 'Sí. Los planes de pago permiten el uso comercial de los videos exportados según nuestros Términos de Servicio. La monetización y las etiquetas de IA dependen de las normas de cada plataforma.',
      },
    ],
    pricingBannerPrefix: 'Los planes de pago empiezan desde ',
    pricingBannerSuffix: ' y exportan MP4 verticales 9:16 limpios sin marca de agua.',
    pricingLinkLabel: 'Ver planes y precios actuales →',
  },
}

export function loteCompradorTrio2Page(id: LoteCompradorTrio2Id): LoteCompradorTrio2Page {
  return LOTE_COMPRADOR_TRIO2_0612_PAGES[id]
}

/**
 * Destino canônico enxuto (lição de ROBOS-APURADO-0612): sem multiplicar variações redundantes de utm_content.
 * Nada renderiza sozinho.
 */
export function loteCompradorTrio2IdeaHref(id: LoteCompradorTrio2Id, idea: string): string {
  const page = LOTE_COMPRADOR_TRIO2_0612_PAGES[id]
  const q = new URLSearchParams({
    prompt: idea.trim().slice(0, 4000),
    language: page.lang,
    intent_campaign: `seo_comprador0612_${id}`,
  })
  return `/create/film?${q.toString()}`
}

/** Apenas as rotas com chave ligada entram no sitemap (todas false → [] = main byte a byte). */
export function loteCompradorTrio2SitemapPaths(
  flags: Readonly<Record<LoteCompradorTrio2Id, boolean>> = LOTE_COMPRADOR_TRIO2_0612_FLAGS,
): string[] {
  return LOTE_COMPRADOR_TRIO2_0612_IDS.filter((id) => loteCompradorTrio2Ligada(id, flags)).map(
    (id) => LOTE_COMPRADOR_TRIO2_0612_PAGES[id].path,
  )
}

/** Apenas as rotas com chave ligada entram no /llms.txt (todas false → '' = main byte a byte). */
export function loteCompradorTrio2LlmsLines(
  base: string,
  flags: Readonly<Record<LoteCompradorTrio2Id, boolean>> = LOTE_COMPRADOR_TRIO2_0612_FLAGS,
): string {
  const enabled = LOTE_COMPRADOR_TRIO2_0612_IDS.filter((id) => loteCompradorTrio2Ligada(id, flags))
  if (enabled.length === 0) return ''
  return enabled
    .map((id) => {
      const p = LOTE_COMPRADOR_TRIO2_0612_PAGES[id]
      return `- [${p.llmsLabel}](${base}${p.path}): ${p.llmsSummary}`
    })
    .join('\n')
}
