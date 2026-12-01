// KINEO-SEO-LOTE-0112 — as 10 páginas de nicho em inglês do doc 14E do diretor Gemini (#1 a #10, "lote 1"). PRÉVIA ESCONDIDA: o
// interruptor é o mesmo das comparações (lib/seo/seoLote0112.ts SEO_LOTE_0112_PUBLICO).
//
// O QUE VEM DE ONDE:
//   · URL e título SEO: os do 14E (todas as 10 URLs conferidas: nenhuma existe em app/).
//   · O FILME: um filme REAL da casa, com a ideia que o fez (lib/seo/houseFilmIdeas.ts — vitrine do fundador, posse confirmada),
//     mostrado pelo componente que já existia (components/NicheHouseFilm.tsx). Nenhum render novo, custo zero. O 14E sugeria
//     Pompeia, Tunguska, "dragãozinho" e "astronauta em Marte": desses, só Pompeia e Tunguska existem na vitrine, e NENHUM tem a
//     ideia original registrada (o card exige a ideia real), então entram os filmes com ideia registrada mais próximos de cada
//     nicho. Onde o assunto não bate (Bíblia, estoicismo, psicologia, hora de dormir, mitologia), o card DIZ que é o mais próximo
//     (`honestNote`), como as páginas do lote 1 de 12/10 já faziam.
//   · Os 3 GANCHOS de cada página: ideias para o visitante levar ao /create/film. Os do 14E que afirmavam fato sem fonte saíram
//     ("Pompeia não tinha palavra para vulcão", "uma decisão de US$ 100 em 1997 mudou o varejo"); ficção vai como ficção, e fato
//     histórico só o consagrado (datas e nomes conferíveis em qualquer enciclopédia).
//   · Preço, motores, idiomas e o filme grátis: das fontes únicas, na montagem (components/NichoLote0112Page.tsx), nunca aqui.
// MÓDULO PURO (sem import): o sitemap lê daqui.

export type NichoLote0112Slug =
  | 'ai-history-shorts-generator' | 'ai-horror-story-video-generator' | 'ai-bible-story-video-generator' | 'ai-true-crime-shorts-generator'
  | 'ai-stoicism-video-generator' | 'ai-psychology-facts-video-generator' | 'ai-space-documentary-generator' | 'ai-finance-shorts-generator'
  | 'ai-bedtime-story-video-generator' | 'ai-mythology-shorts-generator'

export type NichoLote0112 = {
  slug: NichoLote0112Slug
  /** Nº no doc 14E. */
  n: number
  /** Título SEO do 14E (≤ 60 caracteres). */
  title: string
  h1: string
  description: string
  /** O nome curto do nicho ("history", "horror story"…). */
  label: string
  intro: string
  /** Id do filme da casa (precisa resolver em houseFilms()). */
  filmId: string
  kind: string
  honestNote: string | null
  hooks: readonly [string, string, string]
  /** A pergunta própria do nicho (as outras 3 da FAQ são comuns e vêm das fontes únicas). */
  faq: { q: string; a: string }
}

export const NICHOS_LOTE_0112: readonly NichoLote0112[] = [
  {
    slug: 'ai-history-shorts-generator', n: 1, label: 'history',
    title: 'AI History Shorts Generator (60s Narrated Videos)',
    h1: 'AI History Shorts Generator',
    description: 'Turn one moment in history into a narrated vertical Short with generated scenes, voice, captions and music. See a real Kineo history film first.',
    intro: 'Type a moment in history, a person or a date. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music, then hands you the MP4.',
    filmId: '83db8b63-b654-491e-a0aa-86ce1bc1f3d7', kind: 'a real history Short', honestNote: null,
    hooks: [
      'Pompeii, 79 AD: the last ordinary morning before Vesuvius buried the city.',
      'The Great Wall of China is not one wall: it is many walls built and rebuilt over centuries.',
      'Christmas 1914: soldiers on the Western Front stopped shooting and met in no man’s land.',
    ],
    faq: { q: 'Are the historical facts checked?', a: 'Kineo writes from your idea, so check names, dates and claims before you publish. If you already have a researched script, paste it and Kineo narrates it word for word.' },
  },
  {
    slug: 'ai-horror-story-video-generator', n: 2, label: 'horror story',
    title: 'AI Horror Story Video Generator for Faceless Shorts',
    h1: 'AI Horror Story Video Generator',
    description: 'Turn a scary story idea into a narrated faceless Short with generated scenes, voice, captions and music. See a real Kineo ghost-ship film first.',
    intro: 'Type the premise of a scary story. Kineo writes it as a narrated Short, generates every scene, voices it, burns in captions and adds music.',
    filmId: 'fbc5d391-316f-4757-aa54-0565f698cb9f', kind: 'a ghost-ship story',
    honestNote: 'Kineo has no horror film of its own yet; this ghost-ship story is the closest real one.',
    hooks: [
      'The lighthouse keeper logged three ships that night. Only two ever existed.',
      'Every night at 3:07 the baby monitor picks up a voice humming a song nobody in the house knows.',
      'A hiker finds a cabin with fresh footprints leading in, and none leading out.',
    ],
    faq: { q: 'Are horror Shorts allowed on YouTube and TikTok?', a: 'Fictional horror is common on both, within their rules on graphic content. Keep it suggestive rather than gory, and label AI-generated content where the platform asks for it.' },
  },
  {
    slug: 'ai-bible-story-video-generator', n: 3, label: 'Bible story',
    title: 'AI Bible Story Video Generator (3D & Cinematic)',
    h1: 'AI Bible Story Video Generator',
    description: 'Turn a Bible story into a narrated vertical Short with generated cinematic scenes, voice, captions and music, in any of the narration languages.',
    intro: 'Type the story or paste the passage you want told. Kineo narrates it, generates cinematic scenes, burns in captions and adds music.',
    filmId: '07208070-f6cc-40e1-8c82-4fb0fe53b583', kind: 'a sacred-site mystery',
    honestNote: 'Kineo has no Bible-story film of its own yet; this temple mystery is the closest real one and shows the narrated format.',
    hooks: [
      'David chose five smooth stones from the brook before he faced Goliath.',
      'Noah’s ark: the flood, the dove and the olive leaf that meant the water was going down.',
      'Jonah tried to sail away from his calling and ended up inside a great fish.',
    ],
    faq: { q: 'Can I use the exact words of a passage?', a: 'Yes. Paste the passage as your narration and choose the finished-script path; Kineo narrates it word for word and generates the scenes around it.' },
  },
  {
    slug: 'ai-true-crime-shorts-generator', n: 4, label: 'true crime',
    title: 'AI True Crime Shorts Generator (Narrated Cases)',
    h1: 'AI True Crime Shorts Generator',
    description: 'Turn a real case into a narrated true-crime Short with generated scenes, voice, captions and music. See a real Kineo true-crime film first.',
    intro: 'Type the case you want to tell. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music.',
    filmId: '16742e11-a2fc-4e0a-a49a-2862e0ee36b0', kind: 'a real true-crime Short', honestNote: null,
    hooks: [
      'In 1872 the Mary Celeste was found adrift in the Atlantic, intact, with no one aboard.',
      'In 1911 the Mona Lisa vanished from the Louvre, and for two years nobody knew where it was.',
      'The man who hijacked a plane in 1971, jumped with the ransom and was never identified.',
    ],
    faq: { q: 'Can I make true-crime Shorts about real people?', a: 'Stick to documented facts, avoid naming private individuals who were never charged, and check every claim before you publish. Generated scenes are illustrations, not footage of the real events.' },
  },
  {
    slug: 'ai-stoicism-video-generator', n: 5, label: 'Stoicism',
    title: 'AI Stoicism & Philosophy Video Generator (9:16)',
    h1: 'AI Stoicism & Philosophy Video Generator',
    description: 'Turn a Stoic idea into a narrated 9:16 Short with generated scenes, voice, captions and music, ready for YouTube Shorts, TikTok and Reels.',
    intro: 'Type an idea, a quote or a philosopher. Kineo writes a short narrated lesson, generates every scene, voices it, burns in captions and adds music.',
    filmId: '90bd8367-60c6-4811-8fdd-3a5b0200eec6', kind: 'a real history Short',
    honestNote: 'Kineo has no philosophy film of its own yet; this narrated history film is the closest real one and shows the format.',
    hooks: [
      'Marcus Aurelius ruled Rome and wrote private notes to himself about staying calm.',
      'Epictetus was born enslaved and became one of the most quoted Stoic teachers.',
      'Seneca on time: we are not given a short life, we make it short.',
    ],
    faq: { q: 'Can I quote philosophers in the narration?', a: 'Yes. Paste the quote inside your script and Kineo narrates it as written. Check the wording against a trusted translation; many popular Stoic quotes online are paraphrases.' },
  },
  {
    slug: 'ai-psychology-facts-video-generator', n: 6, label: 'psychology facts',
    title: 'AI Psychology Facts Video Generator (Shorts)',
    h1: 'AI Psychology Facts Video Generator',
    description: 'Turn a psychology idea into a narrated Short with generated scenes, voice, captions and music. Check every claim before you publish.',
    intro: 'Type the effect or idea you want to explain. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music.',
    filmId: '1901f2bb-2b87-4e78-acb9-e850505b1cbf', kind: 'a real puzzle mystery',
    honestNote: 'Kineo has no psychology film of its own yet; this internet-puzzle mystery is the closest real one and shows the format.',
    hooks: [
      'The spotlight effect: why you think people notice your mistakes far more than they do.',
      'The Zeigarnik effect: why unfinished tasks keep popping back into your head.',
      'People judge a face in a fraction of a second, long before they hear a word.',
    ],
    faq: { q: 'Are psychology facts videos accurate?', a: 'Only as accurate as the script. Many viral “psychology facts” are exaggerated, so name the effect, keep the claim modest and check it against a reliable source before you publish.' },
  },
  {
    slug: 'ai-space-documentary-generator', n: 7, label: 'space documentary',
    title: 'AI Space Documentary Shorts Generator (15–90s)',
    h1: 'AI Space Documentary Shorts Generator',
    description: 'Turn a space fact or discovery into a narrated documentary-style Short with generated scenes, voice, captions and music. See a real Kineo space film first.',
    intro: 'Type a planet, a mission or a discovery. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music.',
    filmId: 'fe055601-0668-4d33-be49-82c1cb033779', kind: 'a real space Short', honestNote: null,
    hooks: [
      'On Venus, one day lasts longer than one year.',
      'Olympus Mons on Mars is about two and a half times as tall as Mount Everest.',
      'There is no wind on the Moon, so the Apollo footprints are still there.',
    ],
    faq: { q: 'How long can a space Short be?', a: 'Pick the length in the editor before you generate; longer films use more credits. The free first film is 15 seconds.' },
  },
  {
    slug: 'ai-finance-shorts-generator', n: 8, label: 'finance and business',
    title: 'AI Finance & Business Story Shorts Generator',
    h1: 'AI Finance & Business Story Shorts Generator',
    description: 'Turn a money lesson or business story into a narrated Short with generated scenes, voice, captions and music. See a real Kineo money film first.',
    intro: 'Type the lesson, the company or the story. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music.',
    filmId: '94d551a3-fe7a-4903-8c2b-f252bed39c4c', kind: 'a real money story', honestNote: null,
    hooks: [
      'Tulip mania: how a flower became one of history’s most famous bubbles in the 1630s.',
      'Compound interest explained with one grain of rice doubled on every square of a chessboard.',
      'Three habits that separate saving from investing, explained in sixty seconds.',
    ],
    faq: { q: 'Is a finance Short financial advice?', a: 'It should not be. Keep finance Shorts educational, avoid promising returns, add a short disclaimer and check every figure before you publish.' },
  },
  {
    slug: 'ai-bedtime-story-video-generator', n: 9, label: 'bedtime story',
    title: 'AI Bedtime Story Video Generator (3D Cartoons)',
    h1: 'AI Bedtime Story Video Generator',
    description: 'Turn a gentle bedtime idea into a narrated vertical story with generated scenes, a calm voice, captions and music.',
    intro: 'Type a gentle story idea. Kineo writes a short narrated story, generates every scene, voices it, burns in captions and adds soft music.',
    filmId: 'c53789d3-a1af-46a7-a2c6-7114204316de', kind: 'a calm nature Short',
    honestNote: 'Kineo has no bedtime film among its house films yet; this calm nature film is the closest real one and shows the narrated format.',
    hooks: [
      'The little dragon who was afraid of his own spark.',
      'A snowman who hides from the sun until he learns that spring is a friend.',
      'A sleepy owl who helps the stars find their way home.',
    ],
    faq: { q: 'Is this the same as Kineo’s cartoon maker?', a: 'No. This page makes narrated films with generated scenes. For 3D cartoon stories with the same fixed character in every scene, Kineo has a separate Cartoon creator.' },
  },
  {
    slug: 'ai-mythology-shorts-generator', n: 10, label: 'mythology',
    title: 'AI Mythology Shorts Generator (Greek & Norse)',
    h1: 'AI Mythology Shorts Generator',
    description: 'Turn a Greek or Norse myth into a narrated Short with generated scenes, voice, captions and music, ready for YouTube Shorts, TikTok and Reels.',
    intro: 'Type the myth, the god or the hero. Kineo writes the narration, generates every scene, voices it, burns in captions and adds music.',
    filmId: '692a6e98-6ed5-4c8d-8fa5-89ab21fbbcff', kind: 'a real place that looks like a myth',
    honestNote: 'Kineo has no mythology film of its own yet; this real lake that seems to turn animals to stone is the closest one and shows the format.',
    hooks: [
      'Daedalus warned Icarus not to fly too close to the sun, and not too close to the sea.',
      'Why Thor’s hammer Mjölnir has a short handle: a fly bit the smith while he forged it.',
      'Pandora’s jar: the oldest version of the myth has a jar, not a box.',
    ],
    faq: { q: 'Can I tell a myth in my own words?', a: 'Yes. Type the myth as an idea and let Kineo write it, or paste your own retelling and Kineo narrates it word for word.' },
  },
]

export const NICHOS_LOTE_0112_PATHS: readonly string[] = NICHOS_LOTE_0112.map((n) => `/${n.slug}`)
export function nichoLote0112(slug: NichoLote0112Slug): NichoLote0112 {
  const n = NICHOS_LOTE_0112.find((x) => x.slug === slug)
  if (!n) throw new Error(`[nichosLote0112] slug desconhecido: ${slug}`)
  return n
}
