// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos os lugares, todos os menus e etc."]
// UM interruptor para os dois produtos. false = some de menus, abas, rodapé, home, galerias e avisos; true = volta tudo como era.
// Esconder NÃO é apagar: as URLs (/clips, /create/clip, /recreate, /recreate/<modelo>…) seguem respondendo, quem tem link ou fez
// vídeo não quebra, os vídeos seguem em My videos e as páginas citadas pelo ChatGPT seguem no ar (só sai o link de navegação).
// MÓDULO PURO: sem React, sem rede, sem e-mail.
export const CLIP_VISIVEL = false
export const RECREATE_VISIVEL = false
// KINEO-ESCONDE-ADS-3011 [dono 30/11 15:30, foto do menu Film · Cartoon · Ads · Image: "ads ta aqui ainda, ta errado"] — o MESMO interruptor
// para o produto de anúncio (AI Product Ads e AI UGC Ads: /create/ads, /ads, /ads/new, /ads/v2…). false = sai de menus, abas, rodapé, home,
// Made with Kineo e avisos; as URLs seguem respondendo, pedidos e vídeos de anúncio já feitos seguem em My videos, e as páginas de conteúdo
// citadas pelo ChatGPT (/ads/for/<segmento>, /ai-ugc-ads, /business…) seguem no ar com o texto intacto — só sai o link de navegação até elas.
export const ADS_VISIVEL = false
// Dono 23/12 12:43: "A imagem a gente pode tirar". false = a aba Image sai do menu; /create/image segue respondendo e a Library segue mostrando as imagens.
export const IMAGEM_VISIVEL = false

const caminho = (href: string): string => {
  const semOrigem = href.replace(/^https?:\/\/[^/]+/i, '')
  return (semOrigem.split(/[?#]/)[0] || '/').toLowerCase()
}
const em = (p: string, raiz: string): boolean => p === raiz || p.startsWith(raiz + '/')

/** Visitante: o link passa pelo cadastro e volta (/signup?redirect=/recreate/x). Vale o destino final, não a porta. */
const destinos = (href: string): string[] => {
  const out = [caminho(href)]
  const q = href.split('#')[0].split('?')[1]
  if (q) for (const k of ['redirect', 'next', 'returnTo', 'return_to']) { const v = new URLSearchParams(q).get(k); if (v && v.startsWith('/')) out.push(caminho(v)) }
  return out
}

/** O link leva ao produto Clip? (/clips, /create/clip, as páginas de efeito /effects/…) — páginas de SEO sobre "clipping" não contam. */
export function hrefDoClip(href: string): boolean {
  return destinos(href).some(p => em(p, '/clips') || em(p, '/create/clip') || em(p, '/clip') || em(p, '/effects'))
}

/** O link leva ao produto Recreate? (/recreate, /recreate/<modelo>, /recreate-preview, /recreate-flow-preview…) */
export function hrefDoRecreate(href: string): boolean {
  return destinos(href).some(p => p === '/recreate' || p.startsWith('/recreate/') || p.startsWith('/recreate-'))
}

/** O link leva ao produto de anúncio? (/create/ads, /ads e tudo embaixo, a pilar UGC /ai-ugc-ads e a versão em português) —
 *  /business (plano Business, destino das agências) e /business-video-ads não contam: são páginas de plano e de conteúdo. */
export function hrefDoAds(href: string): boolean {
  return destinos(href).some(p => em(p, '/create/ads') || em(p, '/ads') || em(p, '/ai-ugc-ads') || em(p, '/anuncios-ugc-com-ia'))
}

/** Um link de navegação pode aparecer? false só quando ele leva a um produto escondido. */
export function linkVisivel(href: string | null | undefined): boolean {
  if (!href) return true
  if (!CLIP_VISIVEL && hrefDoClip(href)) return false
  if (!RECREATE_VISIVEL && hrefDoRecreate(href)) return false
  if (!ADS_VISIVEL && hrefDoAds(href)) return false // KINEO-ESCONDE-ADS-3011
  return true
}
