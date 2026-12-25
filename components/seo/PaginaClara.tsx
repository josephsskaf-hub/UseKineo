// A moldura das páginas de busca: a barra da home, o desenho da home (components/seo/cenaStyle.ts) por cima do CSS de cada
// página, os cartões de produto da home e a vitrine.
//
// Componente de SERVIDOR: as páginas são estáticas, então o topo sai na versão de visitante, igual para quem quer que peça.
// Medição dos cartões: o clique segue o contrato fechado da home (home_card_clicked, surface 'home'); quem quiser separar
// estas páginas lê events.path (trackEvent grava o pathname de cada clique).
import HomeThreeCards from '@/components/home/HomeThreeCards'
import { HOME_4TH_CARD_LIVE } from '@/lib/ui/homeKidsCard'
import { KINEO_LANDING_THEME_CSS } from '@/app/kineoLandingTheme'
import ShowcaseGrid from '@/app/claude-connector/ShowcaseGrid'
import { PAGINA_CLARA_CSS, VITRINE_LINHA, VITRINE_TITULO } from '@/lib/seo/paginasIaClaras2110'
import { isSiteNovoPublicSeoActive } from '@/lib/siteNovoSeo'
import { SEO_LUZ_STYLE_CSS } from '@/components/siteNovo/seoLuzStyle'
import { CENA_STYLE_CSS } from '@/components/seo/cenaStyle'
import MenuDaCena from '@/components/seo/MenuDaCena'
import TopoDaConta from '@/components/seo/TopoDaConta'
import TopoZero from '@/components/homeZero/TopoZero'

/** O tema claro da home (para a faixa dos cards) + a camada desta entrega, sem os comentários (como a home faz). */
const CSS = KINEO_LANDING_THEME_CSS.replace(/\/\*[\s\S]*?\*\//g, '') + '\n' + PAGINA_CLARA_CSS

/** A barra da home (components/homeZero/TopoZero), versão visitante, e o desenho da home para a página inteira.
 *  Vai como PRIMEIRO filho do <main className="kpl"> de cada página. `conta`: a tela também se abre de dentro da conta, e a barra diz quem entrou. */
export function PaginaClaraTopo({ primaryAction, conta = false }: { primaryAction?: { href: string; label: string }; conta?: boolean } = {}) {
  const css = isSiteNovoPublicSeoActive() ? CSS + '\n' + SEO_LUZ_STYLE_CSS + CENA_STYLE_CSS : CSS
  return (
    <div className="kpl-topo klp edition-home vit" data-pagina-clara="topo">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <MenuDaCena />
      {conta
        ? <TopoDaConta cadastro="/signup?utm_source=nav" cadastroCelular="/signup?utm_source=nav-mobile" />
        : <TopoZero signedIn={false} cadastro="/signup?utm_source=nav" cadastroCelular="/signup?utm_source=nav-mobile" acao={primaryAction} />}
    </div>
  )
}

/** Os 4 cards de produto da home (Filme · Product Ads · UGC · AI Cartoon Videos), o mesmo componente, o mesmo destino.
 *  Vai logo abaixo do título da página; ocupa a largura da tela como na home. */
export function PaginaClaraCards() {
  return (
    <div className="klp kpl-cards" data-pagina-clara="cards">
      <HomeThreeCards entradaNova signedIn={false} kidsCard={HOME_4TH_CARD_LIVE} />
    </div>
  )
}

/** A vitrine ATUAL (os 9 vídeos que a /claude-connector já mostra: 3 UGC, 3 anúncios de produto, 3 filmes — clipes que a home
 *  já serve). Entra no lugar de toda galeria velha destas páginas; nenhum render novo, nenhuma curadoria nova. */
export function PaginaClaraVitrine({ id, eyebrow, titulo = VITRINE_TITULO, linha = VITRINE_LINHA, nota, align = 'center', hideEngineBadges = false }: { id?: string; eyebrow?: string; titulo?: string; linha?: string; nota?: string; align?: 'center' | 'left'; hideEngineBadges?: boolean }) {
  return (
    <section id={id} aria-label={titulo} data-pagina-clara="vitrine" style={{ marginTop: 44, textAlign: align }}>
      {eyebrow ? <p style={{ margin: '0 0 6px', color: 'var(--kpl-accent)', fontSize: 12, fontWeight: 750, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{eyebrow}</p> : null}
      <h2 style={{ fontSize: 'clamp(1.3rem, 3.4vw, 1.75rem)', fontWeight: 650, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '0 0 6px', color: 'var(--kpl-text)' }}>{titulo}</h2>
      <p style={{ color: 'var(--kpl-muted)', fontSize: '0.95rem', lineHeight: 1.6, margin: align === 'center' ? '0 auto 20px' : '0 0 20px', maxWidth: 640 }}>{linha}</p>
      <div style={{ textAlign: 'left' }}><ShowcaseGrid hideEngineBadges={hideEngineBadges} /></div>
      {nota ? <p style={{ color: 'var(--kpl-muted)', fontSize: '0.82rem', lineHeight: 1.6, margin: '14px 0 0' }}>{nota}</p> : null}
    </section>
  )
}
