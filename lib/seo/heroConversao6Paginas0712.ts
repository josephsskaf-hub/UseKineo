// KINEO-HERO-CONVERSAO-6-PAGINAS-0712 — implementação da auditoria T4 (1ª tela 20x focada em conversão
// nas 6 páginas de país comprador no ar), atrás de 6 chaves independentes desligadas por padrão.
//
// REGRA DO DONO (AGENTS.md §8 + TRES-FAIXAS-0612):
//   - Todas as 6 chaves nascem `false` → produção idêntica à origin/main byte a byte.
//   - Quando ligadas (após escolha visual do dono pelas fotos antes/depois 1920/390 claro/escuro):
//     sobe a caixa de entrada + CTA único + atalho /pricing secundário + micro-nota honesta com cláusula de país
//     para o topo imediato da 1ª tela, movendo blocos editoriais/tabelas/cards para logo abaixo da dobra
//     SEM apagar nenhuma frase ou tabela citável do HTML.
//   - Zero preço literal, zero "Fast videos", zero "works with Claude", zero lista fixa de países.

export const HERO_CONVERSAO_0712_MARK = 'KINEO-HERO-CONVERSAO-6-PAGINAS-0712'

export type HeroConversaoPageId =
  | 'text_to_video_shorts'
  | 'free_shorts_lang'
  | 'generador_es'
  | 'gerador_pt'
  | 'faceless_video_generator'
  | 'chatgpt_to_youtube_shorts'

/** Chave independente por página (default = todas false → produção idêntica à main byte a byte). */
export const HERO_CONVERSAO_6_PAGINAS_0712_FLAGS: Readonly<Record<HeroConversaoPageId, boolean>> = {
  text_to_video_shorts: true,
  free_shorts_lang: false,
  generador_es: false,
  gerador_pt: true,
  faceless_video_generator: false,
  chatgpt_to_youtube_shorts: false,
}

export const HERO_CONVERSAO_PAGE_IDS: readonly HeroConversaoPageId[] = [
  'text_to_video_shorts',
  'free_shorts_lang',
  'generador_es',
  'gerador_pt',
  'faceless_video_generator',
  'chatgpt_to_youtube_shorts',
]

/**
 * Em produção respeita estritamente a chave da página (false = main byte a byte).
 * Fora de produção permite preview controlado via KINEO_HERO_CONVERSAO_PREVIEW=1 para fotos antes/depois.
 */
export function heroConversaoAtiva(
  id: HeroConversaoPageId,
  flags: Readonly<Record<HeroConversaoPageId, boolean>> = HERO_CONVERSAO_6_PAGINAS_0712_FLAGS,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (flags[id]) return true
  if (env.NODE_ENV !== 'production' && env.KINEO_HERO_CONVERSAO_PREVIEW === '1') return true
  return false
}

export const IDEA_FIRST_CSS = `
  .kpl[data-idea-first] .kpc-caixa{display:none!important}
  .kpl[data-idea-first] a[data-kineo="hero-pricing-shortcut"]{background:none!important;border:0!important;padding:0!important;min-height:0!important;font-size:14px!important;color:var(--kpl-accent)!important}
  @media(max-width:640px){
    .kpl[data-idea-first] h1{font-size:26px!important;margin-top:10px!important}
    .kpl[data-idea-first] [data-kineo="chatgpt-cita-0712"]{font-size:14px!important;line-height:1.4!important;padding:10px 12px!important}
    .kpl[data-idea-first] [data-kineo="chatgpt-cita-0712"] p{font-size:14px!important;line-height:1.4!important}
    .kpl[data-idea-first] section[aria-labelledby$="-mode-heading"]{margin-top:12px!important}
    .kpl[data-idea-first] [role="group"][aria-labelledby$="-mode-heading"]{grid-template-columns:1fr 1fr!important}
    .kpl[data-idea-first] section[aria-labelledby$="-mode-heading"]>div{padding:10px!important}
    .kpl[data-idea-first] section[aria-labelledby$="-mode-heading"] button[aria-pressed]{padding:8px!important}
    .kpl[data-idea-first] section[aria-labelledby$="-mode-heading"] button[aria-pressed] span{line-height:1.25!important;font-size:12px!important}
    .kpl[data-idea-first] section[aria-labelledby$="-mode-heading"] textarea[name="prompt"]{height:72px!important}
    .kpl[data-idea-first] textarea[name="prompt"]{min-height:72px!important;height:80px;padding:9px 12px!important}
  }`
