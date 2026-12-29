// KINEO-TELA-NOVA-1011 — a barra de abas Film · Cartoon · Ads · Recreate (topo do painel). Navegação normal (Link), sem estado global.
// Sem hooks: entra no RecreateClient sem mexer na ordem dos useState dele.
import Link from 'next/link'
import LibraryTab from './LibraryTab'
import { UiLabel } from '@/components/InterfaceLanguage'
import './create.css' // KINEO-ABAS-ESTILO-1011 — a barra também entra na tela do Recreate, que não carrega o CreateShell: sem este import as abas saíam sem estilo ("FilmCartoonAdsRecreate" colado)
import { CREATE_TAB_LINKS, type CreateTab } from '@/lib/create/tabs'
import { ADS_VISIVEL, CLIP_VISIVEL, IMAGEM_VISIVEL, RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011 · KINEO-ESCONDE-ADS-3011

export default function CreateTabs({ currentAds = false, active, showRecreate = true, showClip = false, signedIn = false, libraryActive = false, recreateHref = '/recreate' }: { currentAds?: boolean; active: CreateTab | 'image' | 'recreate' | 'clip' | null /* KINEO-LIBRARY-MOLDURA-NOVA-1211 — null = nenhuma aba marcada (a Library) */; signedIn?: boolean; libraryActive?: boolean; showRecreate?: boolean; /** KINEO-CLIP-NA-MOLDURA-1011 — a aba Clip (interruptor CREATE_CLIP_INPLACE); sem ela, a barra de antes */ showClip?: boolean; recreateHref?: '/recreate' | '/recreate-flow-preview' }) {
  const links = CREATE_TAB_LINKS.filter(t => ((showRecreate && RECREATE_VISIVEL) || t.id !== 'recreate') && ((showClip && CLIP_VISIVEL) || t.id !== 'clip') && (ADS_VISIVEL || t.id !== 'ads') && (IMAGEM_VISIVEL || t.id !== 'image')) // KINEO-ESCONDE-CLIP-RECREATE-3011 — o interruptor vence o pedido da tela · KINEO-ESCONDE-ADS-3011 — dono 30/11 15:30: a aba Ads sai (a URL /create/ads segue no ar)
  return <nav className="ct-tabs" aria-label="Create">
    {links.map(t => <Link key={t.id} href={t.id === 'recreate' ? recreateHref : t.href} className={t.id === active ? 'ct-tab ct-tab-active' : 'ct-tab'} aria-current={t.id === active ? 'page' : undefined} data-create-tab={t.id}><UiLabel>{t.label}</UiLabel></Link>)}
    {currentAds && !ADS_VISIVEL && active === 'ads' && <span className="ct-tab ct-tab-active" aria-current="page"><UiLabel>Ads</UiLabel></span>}
    {signedIn && <LibraryTab current={libraryActive} />}
  </nav>
}
