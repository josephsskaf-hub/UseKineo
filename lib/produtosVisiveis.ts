// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos os lugares, todos os menus e etc."]
// UM interruptor para os dois produtos. false = some de menus, abas, rodapé, home, galerias e avisos; true = volta tudo como era.
// Esconder NÃO é apagar: as URLs (/clips, /create/clip, /recreate, /recreate/<modelo>…) seguem respondendo, quem tem link ou fez
// vídeo não quebra, os vídeos seguem em My videos e as páginas citadas pelo ChatGPT seguem no ar (só sai o link de navegação).
// MÓDULO PURO: sem React, sem rede, sem e-mail.
export const CLIP_VISIVEL = false
export const RECREATE_VISIVEL = false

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

/** Um link de navegação pode aparecer? false só quando ele leva a um produto escondido. */
export function linkVisivel(href: string | null | undefined): boolean {
  if (!href) return true
  if (!CLIP_VISIVEL && hrefDoClip(href)) return false
  if (!RECREATE_VISIVEL && hrefDoRecreate(href)) return false
  return true
}
