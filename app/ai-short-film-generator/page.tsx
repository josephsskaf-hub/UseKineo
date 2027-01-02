// KINEO-PAGINAS-LOTE1-2026-10-12 — página do lote 1 (textos em lib/seo/paginasLote1.ts, molde em components/Lote1Landing.tsx).
import BuyerRelatedLinks from '@/components/seo/BuyerRelatedLinks'
import Lote1Landing, { lote1LandingMetadata } from '@/components/Lote1Landing'
import { LOTE1_LANDINGS } from '@/lib/seo/paginasLote1'
import { AberturaDoFilme } from '@/components/seo/AberturasDeBusca'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { CENAS_ZERO } from '@/lib/home/homeZeroCenas'
import { STANDARD_DURATIONS } from '@/lib/standardDurations'
import ShortFilmGuide from './ShortFilmGuide'

export const dynamic = 'force-static'
export const metadata = lote1LandingMetadata('ai-short-film-generator')

const landing = LOTE1_LANDINGS['ai-short-film-generator']
const scenes = CENAS_ZERO.filter(scene => scene.tipo === 'cartoon' || ['capitao', 'rancho', 'carro'].includes(scene.nome))

export default function Page() {
  const opening = <>
    <PaginaClaraTopo />
    <style>{`
      @media (max-width: 860px) {
        body:has(.kineo-consent) .klp.edition-home .hz .hz-abre[aria-labelledby=short-film-title] { padding-top: 292px }
      }
      @media (min-width: 380px) and (max-width: 860px) and (max-height: 720px) {
        body:has(.kineo-consent) .klp.edition-home .hz .hz-abre[aria-labelledby=short-film-title] { padding-top: 260px }
        body:has(.kineo-consent) #short-film-title + .cena-lead { font-size: 14px !important; line-height: 1.3 !important; margin-bottom: 10px !important }
      }
    `}</style>
    <div data-kineo="arrival-fold">
      <AberturaDoFilme campaign={landing.campaign} example={landing.examples[0]} scriptExample="At dawn, a fisherman saw a light where no boat should be." scriptShortcut regionalOffer tela={{
        tituloId: 'short-film-title', abre: 'capitao', lista: scenes,
        topo: <>
          <h1 id="short-film-title">{landing.badge}</h1>
          <p className="cena-lead">Give Kineo a story idea or narration script and choose a target length of {Math.min(...STANDARD_DURATIONS)} to {Math.max(...STANDARD_DURATIONS)} seconds to get one vertical MP4 with generated scenes, voiceover, captions and optional music, ready to review without stitching clips together.</p>
        </>,
      }} />
    </div>
  </>
  return (
    <Lote1Landing pageKey="ai-short-film-generator" opening={opening} relatedContent={<BuyerRelatedLinks origin="/ai-short-film-generator" />}>
      <ShortFilmGuide campaign={landing.campaign} />
    </Lote1Landing>
  )
}
