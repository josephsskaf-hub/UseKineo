// KINEO-SITE-NOVO-0812 — "Luz de set" styling for Auth (Login/Signup/Modal) & Account.
// Strictly scoped behind SITE_NOVO_SALVIA_0712; zero CSS emitted when the flag is false.

export const AUTH_EDITION_CSS = `
.edition-palette.edition-auth {
  --bg: var(--sp-base);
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
  --danger: #b91c1c;
  color: var(--sp-text);
}
html[data-theme="dark"] .edition-palette.edition-auth {
  --danger: #fca5a5;
}
.edition-palette.edition-auth-backdrop {
  background: var(--sp-base)!important;
}
.edition-palette.edition-auth-backdrop > [aria-hidden="true"] > div:last-child {
  background: color-mix(in srgb, var(--sp-base) 54%, transparent)!important;
}
.edition-palette.edition-auth {
  border-radius: 7px!important;
  border-color: var(--sp-rule)!important;
  box-shadow: none!important;
  background: var(--sp-paper)!important;
}
.edition-palette.edition-auth h1 {
  font-family: Georgia, serif;
  font-weight: 500;
  letter-spacing: -0.04em;
  color: var(--sp-text)!important;
}
.edition-palette.edition-auth button[type="submit"] {
  border-radius: 5px!important;
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  box-shadow: none!important;
}
.edition-palette.edition-auth :is(input, button, a, [data-auth-fechar]):focus-visible {
  outline: 2px solid var(--sp-action);
  outline-offset: 2px;
}
.edition-palette.edition-auth [data-auth-fechar] {
  border-radius: 5px!important;
  background: var(--sp-base)!important;
  border-color: var(--sp-rule)!important;
  color: var(--sp-text)!important;
}
.edition-palette.edition-auth section[aria-labelledby] {
  background: color-mix(in srgb, var(--sp-action) 10%, var(--sp-base))!important;
  border: 1px solid var(--sp-action)!important;
  border-radius: 7px!important;
  box-shadow: none!important;
}
.edition-palette.edition-auth section[aria-labelledby] h2 {
  color: var(--sp-text)!important;
}
.edition-palette.edition-auth section[aria-labelledby] p {
  color: var(--sp-muted)!important;
}
.edition-palette.edition-auth section[aria-labelledby] > div:first-child,
.edition-palette.edition-auth section[aria-labelledby] [style*="#7cc0ff"],
.edition-palette.edition-auth section[aria-labelledby] [style*="#a7ccff"] {
  color: var(--sp-action)!important;
}
`

// O desenho da tela Account mora em components/conta/conta.css. Aqui ficam só a barra de cima e a janela de entrar.
export const ACCOUNT_EDITION_CSS = `
html:has(.edition-account) .edition-palette {
  --set-night-base: #050607;
  --set-night-paper: #0d0f11;
  --set-night-rule: #24282c;
}
html:has(.edition-account) body::before {
  display: none!important;
}
html:has(.edition-auth) .kineo-auth-modal {
  background: color-mix(in srgb, var(--sp-base) 54%, transparent)!important;
}
html:has(.edition-auth) .kineo-auth-modal > [role="dialog"] {
  border-radius: 7px!important;
  border-color: var(--sp-rule)!important;
  background: var(--sp-paper)!important;
  box-shadow: 0 22px 70px #0006!important;
}
`
