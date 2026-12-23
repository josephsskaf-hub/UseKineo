// KINEO-MCP-PAGINA-2026-09-30 — paleta ÚNICA da /claude-connector (página MCP no molde Buzzy/Higgsfield).
// Nenhuma cor digitada solta nos componentes — page.tsx, ConnectPanel.tsx,
// PresetFilter.tsx e ClientGlyphs.tsx leem daqui. Mexeu num tom, mexe só aqui.
// Escura, no preto e laranja da home (dono, 23/12: o site tem uma aparência só). Mesma fonte da home (var(--font-sans)).
// Cada cor aceita uma troca por variável: a página escura define as --mcp-* no próprio CSS; as outras páginas seguem com a cor daqui.
export const MCP_PALETTE = {
  bg: 'var(--mcp-bg, #050607)',
  surface: 'var(--mcp-surface, #101317)',
  card: 'var(--mcp-card, #101317)',
  cardHi: 'var(--mcp-card-hi, #191D22)',
  line: 'var(--mcp-line, #2B3036)',
  lineSoft: 'var(--mcp-line-soft, #1F2429)',
  code: 'var(--mcp-code, #14181C)',
  text: 'var(--mcp-text, #F4F1EB)',
  body: 'var(--mcp-body, #D3CFC7)',
  muted: 'var(--mcp-muted, #A9A79F)',
  accent: 'var(--mcp-accent, #FFB07A)',
  accentSoft: 'var(--mcp-accent-soft, #2A1D14)',
  accentLine: 'var(--mcp-accent-line, rgba(255,176,122,0.42))',
  onAccent: 'var(--mcp-on-accent, #1A0F06)',
  ok: 'var(--mcp-ok, #5FD4A4)',
  okLine: 'var(--mcp-ok-line, rgba(95,212,164,0.35))',
  okSoft: 'var(--mcp-ok-soft, #12241C)',
  warn: 'var(--mcp-warn, #F3B66A)',
  overlay: 'var(--mcp-overlay, rgba(10,12,18,0.52))',
  onOverlay: 'var(--mcp-on-overlay, #ffffff)',
  shadow: 'var(--mcp-shadow, none)',
  shadowHi: 'var(--mcp-shadow-hi, 0 22px 44px -26px rgba(0,0,0,0.8))',
  heroGlow: 'var(--mcp-hero-glow, radial-gradient(ellipse 1100px 650px at 50% 0, rgba(255,176,122,0.10), rgba(255,176,122,0) 72%))',
  placeholder: 'var(--mcp-placeholder, linear-gradient(135deg, #14181C, #1D2228 55%, #2A1D14))',
  // Glifos dos clientes (desenho próprio, sem arquivo de logo de terceiros).
  glyphClaude: 'var(--mcp-glyph-claude, #D97757)',
  glyphChatgpt: 'var(--mcp-glyph-chatgpt, #F4F1EB)',
  glyphCursor: 'var(--mcp-glyph-cursor, #F4F1EB)',
  glyphCode: 'var(--mcp-glyph-code, #5FD4A4)',
  glyphOther: 'var(--mcp-glyph-other, #FFB07A)',
} as const

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace'
