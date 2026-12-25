// KINEO-SITE-NOVO-0812 — "Luz de set" styling for DashboardShell (Sidebar + TopBar + MobileNav), Library & History.
// Strictly scoped behind SITE_NOVO_SALVIA_0712; zero CSS emitted when the flag is false.

export const SHELL_EDITION_CSS = `
html:has(.edition-shell), html:has(.edition-shell) body {
  background: var(--set-day-base)!important;
  color: var(--set-day-text)!important;
}
html[data-theme="dark"]:has(.edition-shell), html[data-theme="dark"]:has(.edition-shell) body {
  background: var(--set-night-base)!important;
  color: var(--set-night-text)!important;
}
.edition-palette.edition-shell {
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
  background: var(--sp-base)!important;
  color: var(--sp-text);
}
.edition-palette.edition-shell :is(.kineo-gaveta, .kineo-topbar, .kineo-mobile-nav) {
  --sidebar-bg: var(--sp-base);
  --header-bg: var(--sp-base);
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
  color: var(--sp-text);
}
.edition-palette.edition-shell aside.kineo-gaveta {
  background: var(--sp-base)!important;
  border-right-color: var(--sp-rule)!important;
}
body:has(.edition-palette)::before {
  display: none!important;
}
.edition-palette.edition-shell aside.kineo-gaveta [style*="#2997ff"] {
  color: var(--sp-action)!important;
}
.edition-palette.edition-shell aside.kineo-gaveta button:is([style*="background:#2997ff"],[style*="background: #2997ff"],[style*="background: rgb(41, 151, 255)"]),
.edition-palette.edition-shell aside.kineo-gaveta a[href="/pricing"][style*="linear-gradient"],
.edition-palette.edition-shell aside.kineo-gaveta a[style*="linear-gradient(135deg, #2997ff"] {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-shell :is(aside.kineo-gaveta, nav.kineo-mobile-nav) :focus-visible {
  outline: 2px solid var(--sp-action);
  outline-offset: 2px;
}
.edition-palette.edition-shell [role="status"][style*="22, 22, 24"],
.edition-palette.edition-shell [role="status"][style*="#161618"] {
  background: var(--sp-paper)!important;
  border-color: var(--sp-rule)!important;
  border-radius: 7px!important;
}
.edition-palette.edition-shell [role="status"] a[href="/referral"] {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  border-radius: 5px!important;
}
`

export const LIBRARY_EDITION_CSS = `
.edition-palette.edition-library {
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
  --stu-bg: var(--sp-base);
  --stu-card: var(--sp-paper);
  --stu-line: var(--sp-rule);
  --stu-text: var(--sp-text);
  --stu-muted: var(--sp-muted);
  --stu-accent: var(--sp-action);
  color: var(--sp-text);
}
.edition-palette.edition-library h1 {
  font-family: Georgia, serif;
  font-weight: 500;
  letter-spacing: -0.04em;
  color: var(--sp-text)!important;
}
.edition-palette.edition-library input[type="search"] {
  background: var(--sp-paper)!important;
  border: 1px solid var(--sp-rule)!important;
  color: var(--sp-text)!important;
  border-radius: 5px!important;
}
.edition-palette.edition-library input[type="search"]::placeholder {
  color: var(--sp-muted);
}
.edition-palette.edition-library :is(.card, .library-organized-card) {
  background: var(--sp-paper)!important;
  border-color: var(--sp-rule)!important;
  border-radius: 7px!important;
  box-shadow: none!important;
}
.edition-palette.edition-library .pill {
  border-radius: 5px;
  border-color: var(--sp-rule);
}
.edition-palette.edition-library .pill.on {
  background: var(--sp-action)!important;
  border-color: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
}
.edition-palette.edition-library [style*="#d4ddec"],
.edition-palette.edition-library [style*="212, 221, 236"] {
  color: var(--sp-text)!important;
}
.edition-palette.edition-library [style*="#7cc0ff"],
.edition-palette.edition-library [style*="124, 192, 255"] {
  background: color-mix(in srgb, var(--sp-action) 14%, var(--sp-base))!important;
  border-color: var(--sp-action)!important;
  color: var(--sp-text)!important;
}
.edition-palette.edition-library a[style*="#2997ff" i],
.edition-palette.edition-library button[style*="#2997ff" i],
.edition-palette.edition-library a[style*="41, 151, 255"][style*="background"],
.edition-palette.edition-library button[style*="41, 151, 255"][style*="background"],
.edition-palette.edition-library a[style*="41,151,255"][style*="background"],
.edition-palette.edition-library button[style*="41,151,255"][style*="background"] {
  background: var(--sp-action)!important;
  color: var(--sp-action-ink)!important;
  box-shadow: none!important;
  border-radius: 5px!important;
}
.edition-palette.edition-library :is(span, a, div, p)[style*="#2997ff" i]:not([style*="background"]),
.edition-palette.edition-library :is(span, a, div, p)[style*="#5cb3ff" i]:not([style*="background"]),
.edition-palette.edition-library :is(span, a, div, p)[style*="rgb(41, 151, 255)"]:not([style*="background"]),
.edition-palette.edition-library :is(span, a, div, p)[style*="rgb(92, 179, 255)"]:not([style*="background"]) {
  color: var(--sp-action)!important;
}
.edition-palette.edition-library :is(span, div)[style*="41, 151, 255"],
.edition-palette.edition-library :is(span, div)[style*="41,151,255"] {
  background: color-mix(in srgb, var(--sp-action) 14%, var(--sp-base))!important;
  border-color: color-mix(in srgb, var(--sp-action) 45%, var(--sp-rule))!important;
  color: var(--sp-action)!important;
  box-shadow: none!important;
}
.edition-palette.edition-library button[style*="92, 179, 255"],
.edition-palette.edition-library button[style*="92,179,255"],
.edition-palette.edition-library button[style*="#5cb3ff" i] {
  border-color: var(--sp-rule)!important;
  box-shadow: none!important;
}
.edition-palette.edition-library button[style*="92, 179, 255"] span[style*="92, 179, 255"],
.edition-palette.edition-library button[style*="92,179,255"] span[style*="92,179,255"],
.edition-palette.edition-library button[style*="#5cb3ff" i] span[style*="#5cb3ff" i] {
  color: var(--sp-action)!important;
}
.edition-palette.edition-library .delivery-title small {
  color: var(--sp-action)!important;
}
@media (max-width: 640px) {
  .edition-palette.edition-library .library-video-gallery .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr))!important;
    gap: 10px!important;
  }
}
html[data-theme="light"] .edition-palette.edition-library [role="alert"] [style*="#fbbf24"] {
  color: #92400e!important;
}
`
