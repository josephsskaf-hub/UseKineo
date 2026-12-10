import type { Metadata } from 'next'
import { LOTE_COMPRADOR_0612_PAGES, loteComprador0612SitemapPaths } from './loteComprador0612'
import { LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES, loteCompradorDeFrEs6SitemapPaths } from './loteCompradorDeFrEs60712'
import { LOTE_COMPRADOR_FINAL6_0712_PAGES, loteCompradorFinal6SitemapPaths } from './loteCompradorFinal60712'
import { LOTE_COMPRADOR_TRIO2_0612_PAGES, loteCompradorTrio2SitemapPaths } from './loteCompradorTrio20612'

const top = LOTE_COMPRADOR_0612_PAGES
const trio = LOTE_COMPRADOR_TRIO2_0612_PAGES
const local = LOTE_COMPRADOR_DE_FR_ES_6_0712_PAGES
const final = LOTE_COMPRADOR_FINAL6_0712_PAGES

// Group equivalent jobs, independently of the release batch.
const translations = [
  [top.script_to_vertical_short_film, top.de_ki_kurzfilm_aus_skript,
    top.fr_generateur_court_metrage_ia_script, trio.es_generador_cortometrajes_ia_guion],
  [final.ai_explainer_shorts_generator, local.de_ki_erklaervideo_shorts_erstellen,
    local.fr_generateur_video_explicative_ia_shorts],
  [final.ai_faceless_reels_generator, local.de_ki_instagram_reels_ohne_gesicht,
    local.fr_generateur_reels_instagram_ia_faceless, local.es_generador_reels_instagram_ia_faceless],
  [final.de_ki_youtube_shorts_ohne_kamera, final.fr_generateur_youtube_shorts_ia_voix_francaise,
    local.es_generador_youtube_shorts_ia_sin_camara],
  [trio.de_ki_story_videos_erstellen, final.fr_video_histoire_ia_faceless,
    final.es_generador_videos_historia_ia],
]

const publicPaths = new Set([
  ...loteComprador0612SitemapPaths(),
  ...loteCompradorTrio2SitemapPaths(),
  ...loteCompradorDeFrEs6SitemapPaths(),
  ...loteCompradorFinal6SitemapPaths(),
])

export function compradorAlternates(path: string, canonical: string): Metadata['alternates'] {
  const peers = translations.find(group => group.some(page => page.path === path))
  const published = peers?.filter(page => publicPaths.has(page.path))
  if (!publicPaths.has(path) || !published || published.length < 2) return { canonical }

  const languages = Object.fromEntries(
    published.map(page => [page.lang, new URL(page.path, canonical).href]),
  )
  return { canonical, languages }
}
