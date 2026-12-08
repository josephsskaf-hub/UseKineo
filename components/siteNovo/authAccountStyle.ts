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

export const ACCOUNT_EDITION_CSS = `
html:has(.edition-account), html:has(.edition-account) body {
  background: var(--set-day-base)!important;
  color: var(--set-day-text)!important;
}
html[data-theme="dark"]:has(.edition-account), html[data-theme="dark"]:has(.edition-account) body {
  background: var(--set-night-base)!important;
  color: var(--set-night-text)!important;
}
html:has(.edition-account) body::before {
  display: none!important;
}
.edition-palette.edition-account {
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
  background: var(--sp-base)!important;
  color: var(--sp-text)!important;
  min-height: 100%;
  padding-bottom: 32px;
}
.edition-palette.edition-account .account-heading h1 {
  font-family: Georgia, serif;
  font-weight: 500;
  letter-spacing: -0.04em;
  color: var(--sp-text);
}
.edition-palette.edition-account .account-heading p,
.edition-palette.edition-account .account-heading span {
  color: var(--sp-muted)!important;
}
.edition-palette.edition-account .account-heading button,
.edition-palette.edition-account .appearance-icon {
  background: var(--sp-paper)!important;
  border: 1px solid var(--sp-rule)!important;
  color: var(--sp-text)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-account .account-tab {
  border-radius: 5px;
  border-color: var(--sp-rule);
  background: var(--sp-paper);
  color: var(--sp-muted);
}
.edition-palette.edition-account .account-tab[aria-current="page"] {
  background: var(--accent-soft);
  color: var(--sp-text);
  border-color: var(--sp-action);
}
.edition-palette.edition-account .acc-card {
  border-radius: 7px!important;
  background: var(--sp-paper)!important;
  border-color: var(--sp-rule)!important;
}
.edition-palette.edition-account .acc-card [style*="rgba(255,255,255"],
.edition-palette.edition-account .acc-card [style*="rgba(0,0,0"] {
  background: var(--sp-base)!important;
  border-color: var(--sp-rule)!important;
  color: var(--sp-text)!important;
}
.edition-palette.edition-account .acc-card [style*="#14b8a6"],
.edition-palette.edition-account .acc-card [style*="20,184,166"],
.edition-palette.edition-account .acc-card [style*="20, 184, 166"] {
  background: color-mix(in srgb, var(--sp-action) 14%, var(--sp-base))!important;
  border-color: var(--sp-action)!important;
  color: var(--sp-action)!important;
}
.edition-palette.edition-account [style*="rgba(239,68,68"] {
  background: color-mix(in srgb, #b91c1c 8%, var(--sp-paper))!important;
  border-color: color-mix(in srgb, #b91c1c 35%, var(--sp-rule))!important;
}
.edition-palette.edition-account button.acc-row-btn {
  background: var(--sp-base)!important;
  border: 1px solid var(--sp-rule)!important;
  color: var(--sp-text)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-account a[data-testid="account-change-plan"] {
  background: color-mix(in srgb, var(--sp-action) 12%, var(--sp-base))!important;
  border-color: var(--sp-action)!important;
  color: var(--sp-text)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-account a[href="/pricing"]:not([data-testid="account-change-plan"]) {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-account .avatar-ring {
  border-color: var(--sp-action)!important;
}
.edition-palette.edition-account .w-14.h-14[style*="#2997ff"] {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  border-radius: 7px!important;
}
.edition-palette.edition-account [style*="rgba(41,151,255"] {
  background: color-mix(in srgb, var(--sp-action) 10%, var(--sp-base))!important;
  border-color: var(--sp-rule)!important;
}
.edition-palette.edition-account [style*="color: rgb(41, 151, 255)"],
.edition-palette.edition-account [style*="#2997ff"] {
  color: var(--sp-action);
}
.edition-palette.edition-account [role="status"] {
  background: var(--sp-paper)!important;
  border-color: var(--sp-rule)!important;
  border-radius: 7px!important;
}
.edition-palette.edition-account [role="status"] a[href="/referral"] {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  border-radius: 5px!important;
}
html[data-theme="light"] .edition-palette.edition-account [style*="#fca5a5"],
html[data-theme="light"] .edition-palette.edition-account [role="alert"] {
  color: #9b1c1c!important;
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
