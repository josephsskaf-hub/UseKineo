import { LOTE_COMPRADOR_0612_PAGES, loteComprador0612SitemapPaths } from '@/lib/seo/loteComprador0612'
import { loteCompradorDeFrEs6SitemapPaths } from '@/lib/seo/loteCompradorDeFrEs60712'
import { loteCompradorFinal6SitemapPaths } from '@/lib/seo/loteCompradorFinal60712'
import { loteCompradorTrio2SitemapPaths } from '@/lib/seo/loteCompradorTrio20612'

const related: Partial<Record<string, { heading: string; links: ReadonlyArray<readonly [href: string, label: string]> }>> = {
  "/ai-short-film-generator": {
    heading: "Turn a script into a vertical short film",
    links: [
      [LOTE_COMPRADOR_0612_PAGES.script_to_vertical_short_film.path, "Script to vertical short film (English)"],
      [LOTE_COMPRADOR_0612_PAGES.de_ki_kurzfilm_aus_skript.path, "KI-Kurzfilm aus Skript (Deutsch)"],
      [LOTE_COMPRADOR_0612_PAGES.fr_generateur_court_metrage_ia_script.path, "Court-métrage depuis un script (français)"],
      ["/es/generador-cortometrajes-ia-guion", "Cortometraje a partir de un guion (español)"],
    ],
  },
  "/text-to-video-shorts": {
    heading: "Make a narrated explainer Short",
    links: [
      ["/ai-explainer-shorts-generator", "AI explainer Shorts (English)"],
      ["/de/ki-erklaervideo-shorts-erstellen", "KI-Erklärvideo-Shorts (Deutsch)"],
      ["/fr/generateur-video-explicative-ia-shorts", "Vidéos explicatives IA (français)"],
    ],
  },
  "/ai-video-generator/for/instagram-reels": {
    heading: "Create faceless Instagram Reels",
    links: [
      ["/ai-faceless-reels-generator", "Faceless Instagram Reels (English)"],
      ["/de/ki-instagram-reels-ohne-gesicht", "Instagram Reels ohne Gesicht (Deutsch)"],
      ["/fr/generateur-reels-instagram-ia-faceless", "Reels Instagram faceless (français)"],
      ["/es/generador-reels-instagram-ia-faceless", "Reels de Instagram sin mostrar tu cara (español)"],
    ],
  },
  "/ai-video-generator/for/youtube-shorts": {
    heading: "Make YouTube Shorts in your language",
    links: [
      ["/de/ki-youtube-shorts-ohne-kamera", "YouTube Shorts ohne Kamera (Deutsch)"],
      ["/fr/generateur-youtube-shorts-ia-voix-francaise", "YouTube Shorts avec voix française (français)"],
      ["/es/generador-youtube-shorts-ia-sin-camara", "Shorts de YouTube sin cámara (español)"],
    ],
  },
  "/ai-video-generator/for/story-videos": {
    heading: "Make narrated story videos in your language",
    links: [
      ["/de/ki-story-videos-erstellen", "KI-Story-Videos (Deutsch)"],
      ["/fr/video-histoire-ia-faceless", "Histoires vidéo IA sans caméra (français)"],
      ["/es/generador-videos-historia-ia", "Vídeos de historias con IA (español)"],
    ],
  },
  "/ai-video-generator/for/documentary-shorts": {
    heading: "Create a narrated documentary Short",
    links: [
      ["/ai-narrated-documentary-shorts", "AI narrated documentary Shorts (English)"],
    ],
  },
}

const publicPaths = new Set([
  ...loteComprador0612SitemapPaths(),
  ...loteCompradorTrio2SitemapPaths(),
  ...loteCompradorDeFrEs6SitemapPaths(),
  ...loteCompradorFinal6SitemapPaths(),
])

export function getBuyerRelatedLinks(origin: string) {
  const section = Object.hasOwn(related, origin) ? related[origin] : undefined
  if (!section) return null

  const links = section.links.filter(([href]) => publicPaths.has(href))
  return links.length ? { heading: section.heading, links } : null
}

export function buyerRelatedDestination(origin: string | null, destination: unknown) {
  if (origin === null || typeof destination !== 'string') return null
  return getBuyerRelatedLinks(origin)?.links.some(([href]) => href === destination) ? destination : null
}
