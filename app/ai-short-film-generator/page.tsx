// KINEO-PAGINAS-LOTE1-2026-10-12 — página do lote 1 (textos em lib/seo/paginasLote1.ts, molde em components/Lote1Landing.tsx).
import BuyerRelatedLinks from '@/components/seo/BuyerRelatedLinks'
import Lote1Landing, { lote1LandingMetadata } from '@/components/Lote1Landing'
import { LOTE1_LANDINGS } from '@/lib/seo/paginasLote1'
import { AberturaDoFilme } from '@/components/seo/AberturasDeBusca'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { CENAS_ZERO } from '@/lib/home/homeZeroCenas'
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
    `}</style>
    <div data-kineo="arrival-fold">
      <AberturaDoFilme campaign={landing.campaign} example={landing.examples[0]} scriptExample="At dawn, a fisherman saw a light where no boat should be." scriptShortcut regionalOffer tela={{
        tituloId: 'short-film-title', abre: 'capitao', lista: scenes,
        topo: <>
          <h1 id="short-film-title">{landing.badge}</h1>
          <p className="cena-lead">A story or script in, a narrated vertical film out.</p>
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
