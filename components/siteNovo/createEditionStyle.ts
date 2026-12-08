// KINEO-SITE-NOVO-0812 — "Luz de set" visual tokens and editorial framing for Create flows (Film, Cartoon, Ads, Clip, Recreate)
// Activated strictly behind SITE_NOVO_SALVIA_0712; zero CSS emitted when the flag is false.

export const CREATE_EDITION_CSS = `
:is(.recreate, [data-dashboard-moldura="nova"], .ksx).edition-palette.site-film-edition {
  --bg: var(--sp-base);
  --sidebar-bg: var(--sp-base);
  --card: var(--sp-paper);
  --card2: var(--sp-base);
  --text: var(--sp-text);
  --text2: var(--sp-muted);
  --muted: var(--sp-muted);
  --muted2: var(--sp-muted);
  --border: var(--sp-rule);
  --border2: var(--sp-rule);
  --accent: var(--sp-action);
  --indigo: var(--sp-action);
  --on-accent: var(--sp-action-ink);
  --accent-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  --rc-bg: var(--sp-base);
  --rc-panel: var(--sp-base);
  --rc-card: var(--sp-paper);
  --rc-input: var(--sp-base);
  --rc-border: var(--sp-rule);
  --rc-line: var(--sp-rule);
  --rc-muted: var(--sp-muted);
  --rc-text: var(--sp-text);
  --rc-body: var(--sp-muted);
  --rc-accent: var(--sp-action);
  --rc-primary: var(--sp-action);
  --rc-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  --rc-on-primary: var(--sp-action-ink);
  --sh-cta: none;
  background: var(--sp-base);
  color: var(--sp-text);
}
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .rc-nav.ct-nav {
  --card: var(--sp-paper);
  --card2: var(--sp-base);
  --text: var(--sp-text);
  --text2: var(--sp-muted);
  --muted: var(--sp-muted);
  --muted2: var(--sp-muted);
  --accent: var(--sp-action);
  --on-accent: var(--sp-action-ink);
  --accent-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  --border: var(--sp-rule);
  --border2: var(--sp-rule);
  --rc-card: var(--sp-paper);
  --rc-panel: var(--sp-base);
  --rc-input: var(--sp-base);
  --rc-border: var(--sp-rule);
  --rc-line: var(--sp-rule);
  --rc-muted: var(--sp-muted);
  --rc-text: var(--sp-text);
  --rc-body: var(--sp-muted);
  --rc-accent: var(--sp-action);
  --rc-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  color: var(--sp-text);
  background: var(--sp-base);
  border-bottom: 1px solid var(--sp-rule);
}
body:has(.edition-palette)::before {
  display: none!important;
}
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-tabs {
  border-bottom-color: var(--sp-rule);
}
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition :is(.cx-titulo, .rc-panel h1, .rc-library-only h1),
.ksx.edition-palette.site-film-edition h1 {
  font-family: Georgia, serif;
  font-weight: 500;
  letter-spacing: -0.04em;
  color: var(--sp-text);
}
.recreate.edition-palette.site-film-edition .cx-caixa {
  border-color: var(--sp-rule);
  border-radius: 7px;
  background: var(--sp-paper);
  box-shadow: none;
}
.recreate.edition-palette.site-film-edition .cx-caixa:focus-within {
  border-color: var(--sp-action);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-action) 28%, transparent);
}
.recreate.edition-palette.site-film-edition :is(.cx-gerar, .rc-generate, .ksx-go) {
  border-radius: 5px;
  background: var(--sp-action);
  border-color: var(--sp-action);
  color: var(--sp-action-ink);
  box-shadow: none;
}
.recreate.edition-palette.site-film-edition :is(.cx-gerar, .rc-generate):disabled {
  background: var(--sp-base);
  border-color: var(--sp-rule);
  color: var(--sp-muted);
}
.recreate.edition-palette.site-film-edition :is(.cx-chip, .cx-foto, .cx-exemplo, .cx-menu, .cx-google-botao, .rc-step, .rc-card, .cx-palco-video) {
  border-radius: 5px;
  box-shadow: none;
}
.recreate.edition-palette.site-film-edition .cx-aviso,
.recreate.edition-palette.site-film-edition .ct-alert,
.recreate.edition-palette.site-film-edition .cx-google-erro {
  color: #b91c1c;
}
html[data-theme="dark"] .recreate.edition-palette.site-film-edition :is(.cx-aviso, .ct-alert, .cx-google-erro) {
  color: #fca5a5;
}
.recreate.edition-palette.site-film-edition .rc-stage {
  border-radius: 6px;
  border-color: var(--sp-rule);
  background: var(--film-base);
}
.recreate.edition-palette.site-film-edition :focus-visible,
.ksx.edition-palette.site-film-edition :focus-visible {
  outline: 2px solid var(--sp-action);
  outline-offset: 2px;
}
.ksx.edition-palette.site-film-edition .ksx-box,
.ksx.edition-palette.site-film-edition .ksx-sheet {
  border-radius: 7px;
  border-color: var(--sp-rule);
  background: var(--sp-paper);
}
.ksx.edition-palette.site-film-edition :is(.ksx-go, .ksx-done) {
  border-radius: 5px;
  background: var(--sp-action);
  color: var(--sp-action-ink);
}
[data-dashboard-moldura="nova"].edition-palette.site-film-edition .ct-nav .site-settings-trigger {
  background: var(--sp-paper);
  border: 1px solid var(--sp-rule);
  color: var(--sp-text);
  box-shadow: none;
}
@media (max-width: 480px) {
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .rc-nav.ct-nav {
    gap: 6px 8px;
    padding: 8px 12px 6px;
  }
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .rc-nav.ct-nav .rc-brand {
    font-size: 20px;
    gap: 4px;
    flex-shrink: 0;
  }
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .rc-nav.ct-nav .rc-brand svg {
    width: 22px;
    height: 22px;
  }
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .rc-nav.ct-nav > div {
    gap: 8px!important;
    flex-wrap: nowrap;
  }
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .ct-nav-account {
    gap: 8px;
  }
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .ct-nav-account > span,
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .ct-nav-link,
  :is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-credit-menu summary {
    font-size: 11.5px;
    white-space: nowrap;
  }
}
main:has([data-dashboard-moldura="nova"].edition-palette.site-film-edition),
[data-dashboard-moldura="nova"].edition-palette.site-film-edition {
  --stage-a: transparent;
  --stage-b: transparent;
  background: var(--sp-base)!important;
}
[data-dashboard-moldura="nova"].edition-palette.site-film-edition :is(.composer-proposal::before, .studio-engine-hero::before, .studio-engine-hero::after) {
  display: none!important;
}
@media (max-width: 560px) {
  .recreate.edition-palette.site-film-edition .cx-chips {
    flex-wrap: wrap;
    overflow-x: visible;
  }
  .recreate.edition-palette.site-film-edition .cx-chip {
    height: 34px;
    padding: 0 10px;
    font-size: 12.5px;
  }
}
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .rc-brand {
  gap: 7px!important;
  letter-spacing: -0.03em!important;
}
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .rc-brand .mk,
:is(.recreate, [data-dashboard-moldura="nova"]).edition-palette.site-film-edition .ct-nav .rc-brand svg {
  width: 24px!important;
  height: 28px!important;
  font-size: 24px!important;
  color: var(--sp-action)!important;
}
`
