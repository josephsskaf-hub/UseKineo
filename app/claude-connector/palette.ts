// KINEO-MCP-PAGINA-2026-09-30 — paleta ÚNICA da /claude-connector (página MCP no molde Buzzy/Higgsfield).
// (Era escura como as dos concorrentes até 20/10.) Nenhuma cor digitada solta nos componentes — page.tsx, ConnectPanel.tsx,
// PresetFilter.tsx e ClientGlyphs.tsx leem daqui. Mexeu num tom, mexe só aqui.
// KINEO-MCP-STUDIO-AJUSTE-2010 — CLARA, nos tokens da home de hoje (app/kineoLandingTheme.ts, .klp: --bg #F7F7F5, --card #FFF,
// --line #E4E4E0, --txt #0E1116, --muted #5A5F67, --home-action #0A5CFF, --home-wash #EEF3FF). Fundador 20/10: a página
// escura, de vídeos velhos, estava "muito feia". Mesma fonte da home (var(--font-sans) = Manrope, app/layout.tsx).
// Cada cor aceita uma troca por variável: a página escura define as --mcp-* no próprio CSS; as outras páginas seguem com a cor daqui.
export const MCP_PALETTE = {
  bg: 'var(--mcp-bg, #F7F7F5)',
  surface: 'var(--mcp-surface, #FFFFFF)',
  card: 'var(--mcp-card, #FFFFFF)',
  cardHi: 'var(--mcp-card-hi, #F1F1EE)',
  line: 'var(--mcp-line, #E4E4E0)',
  lineSoft: 'var(--mcp-line-soft, #EBEBE7)',
  code: 'var(--mcp-code, #F1F1EE)',
  text: 'var(--mcp-text, #0E1116)',
  body: 'var(--mcp-body, #2A2F37)',
  muted: 'var(--mcp-muted, #5A5F67)',
  accent: 'var(--mcp-accent, #0A5CFF)',
  accentSoft: 'var(--mcp-accent-soft, #E8EFFF)',
  accentLine: 'var(--mcp-accent-line, rgba(10,92,255,0.35))',
  onAccent: 'var(--mcp-on-accent, #ffffff)',
  ok: 'var(--mcp-ok, #0F7B4F)',
  okLine: 'var(--mcp-ok-line, rgba(15,123,79,0.35))',
  okSoft: 'var(--mcp-ok-soft, #E6F4EC)',
  warn: 'var(--mcp-warn, #A35A00)',
  overlay: 'var(--mcp-overlay, rgba(10,12,18,0.52))',
  onOverlay: 'var(--mcp-on-overlay, #ffffff)',
  shadow: 'var(--mcp-shadow, 0 1px 2px rgba(14,17,22,0.03), 0 8px 24px -12px rgba(14,17,22,0.08))',
  shadowHi: 'var(--mcp-shadow-hi, 0 1px 2px rgba(10,14,22,0.06), 0 22px 44px -26px rgba(10,14,22,0.45))',
  heroGlow: 'var(--mcp-hero-glow, radial-gradient(ellipse 1100px 650px at 0 0, #EEF3FF, rgba(238,243,255,0) 72%))',
  placeholder: 'var(--mcp-placeholder, linear-gradient(135deg, #EEF3FF, #DCE6FF 55%, #B9CCFF))',
  // Glifos dos clientes (desenho próprio, sem arquivo de logo de terceiros).
  glyphClaude: 'var(--mcp-glyph-claude, #D97757)',
  glyphChatgpt: 'var(--mcp-glyph-chatgpt, #0E1116)',
  glyphCursor: 'var(--mcp-glyph-cursor, #0E1116)',
  glyphCode: 'var(--mcp-glyph-code, #0F7B4F)',
  glyphOther: 'var(--mcp-glyph-other, #0A5CFF)',
} as const

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace'
