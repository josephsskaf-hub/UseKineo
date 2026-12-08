// KINEO-SITE-NOVO-0812 — CSS "Luz de set" (somente apresentação) para páginas públicas citadas pelo ChatGPT/SEO.
// Altera apenas cores, bordas, fundos e tipografia editorial sem modificar textos citados, tabelas, JSON-LD ou caminhos de conversão.

export const SEO_LUZ_TOKENS_CSS = `
:is(html:has(.kpl), html:has(.publish-page), html:has(.kug), .kpl, .publish-page, .kug, footer.kineo-footer) {
  --set-night-base: #121416;
  --set-night-paper: #1b1e21;
  --set-night-text: #f2f0eb;
  --set-night-muted: #aeb3b8;
  --set-night-rule: #596068;
  --set-night-action: #f0a44a;
  --set-night-ink: #1c1205;
  --set-day-base: #eef0f1;
  --set-day-paper: #fbfbfa;
  --set-day-text: #16191c;
  --set-day-muted: #4f565d;
  --set-day-rule: #8b929a;
  --set-day-action: #9a5207;
  --set-day-ink: #fffaf2;
  --sp-base: var(--set-night-base);
  --sp-paper: var(--set-night-paper);
  --sp-text: var(--set-night-text);
  --sp-muted: var(--set-night-muted);
  --sp-rule: var(--set-night-rule);
  --sp-action: var(--set-night-action);
  --sp-action-ink: var(--set-night-ink);
  --bg: var(--sp-base);
  --card: var(--sp-paper);
  --card2: var(--sp-base);
  --text: var(--sp-text);
  --text2: var(--sp-muted);
  --muted: var(--sp-muted);
  --muted2: var(--sp-muted);
  --border: var(--sp-rule);
  --border2: var(--sp-rule);
  --line: var(--sp-rule);
  --accent: var(--sp-action);
  --indigo: var(--sp-action);
  --on-accent: var(--sp-action-ink);
  --accent-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  color-scheme: dark;
}
html[data-theme="light"]:is(:has(.kpl), :has(.publish-page), :has(.kug)),
html[data-theme="light"] :is(.kpl, .publish-page, .kug, footer.kineo-footer) {
  --sp-base: var(--set-day-base);
  --sp-paper: var(--set-day-paper);
  --sp-text: var(--set-day-text);
  --sp-muted: var(--set-day-muted);
  --sp-rule: var(--set-day-rule);
  --sp-action: var(--set-day-action);
  --sp-action-ink: var(--set-day-ink);
  color-scheme: light;
}
`

export const SEO_LUZ_FOOTER_CSS = `
${SEO_LUZ_TOKENS_CSS}
html footer.kineo-footer {
  background: var(--sp-base) !important;
  color: var(--sp-muted) !important;
  border-top: 1px solid var(--sp-rule) !important;
  font-family: Manrope, var(--font-sans), Arial, sans-serif;
}
html footer.kineo-footer .kineo-bolt,
html footer.kineo-footer a:hover {
  color: var(--sp-action) !important;
}
html footer.kineo-footer a[style*="--text"] {
  color: var(--sp-text) !important;
}
html footer.kineo-footer a:focus-visible,
html footer.kineo-footer button:focus-visible {
  outline: 2px solid var(--sp-action) !important;
  outline-offset: 3px;
}
`

export const SEO_LUZ_STYLE_CSS = `
${SEO_LUZ_TOKENS_CSS}
body:has(.kpl)::before,
body:has(.publish-page)::before,
body:has(.kug)::before {
  display: none !important;
}
body:has(.kpl),
body:has(.publish-page),
body:has(.kug) {
  background: var(--sp-base) !important;
  color: var(--sp-text) !important;
  font-family: Manrope, var(--font-sans), Arial, sans-serif;
}
html .kpl {
  --kpl-bg: var(--sp-base);
  --kpl-card: var(--sp-paper);
  --kpl-line: var(--sp-rule);
  --kpl-line-2: var(--sp-rule);
  --kpl-text: var(--sp-text);
  --kpl-body: var(--sp-text);
  --kpl-muted: var(--sp-muted);
  --kpl-accent: var(--sp-action);
  --kpl-accent-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper));
  --kpl-accent-line: color-mix(in srgb, var(--sp-action) 42%, var(--sp-rule));
  --kpl-on-accent: var(--sp-action-ink);
  --kpl-zebra: color-mix(in srgb, var(--sp-text) 3%, transparent);
  --kpl-hair: color-mix(in srgb, var(--sp-text) 10%, transparent);
  --kpl-ok: #5FD4A4;
  --kpl-ok-soft: color-mix(in srgb, #5FD4A4 12%, var(--sp-paper));
  --kpl-ok-line: color-mix(in srgb, #5FD4A4 40%, var(--sp-rule));
  --cfh-bg: var(--sp-base);
  background: var(--sp-base) !important;
  color: var(--sp-text) !important;
  font-family: Manrope, var(--font-sans), Arial, sans-serif !important;
}
html .kpl-topo3-0712 {
  --tp-bg: var(--sp-base) !important;
  background: var(--sp-base) !important;
  color: var(--sp-text) !important;
}
html[data-theme="dark"] .kpl-topo3-0712 {
  --tp-bg: var(--sp-base) !important;
  --kpl-bg: var(--sp-base) !important;
  --kpl-card: var(--sp-paper) !important;
  --kpl-text: var(--sp-text) !important;
  --kpl-body: var(--sp-text) !important;
  --kpl-muted: var(--sp-muted) !important;
  --kpl-line: var(--sp-rule) !important;
  --kpl-line-2: var(--sp-rule) !important;
  --kpl-accent: var(--sp-action) !important;
  --kpl-accent-soft: color-mix(in srgb, var(--sp-action) 12%, var(--sp-paper)) !important;
  --kpl-accent-line: color-mix(in srgb, var(--sp-action) 42%, var(--sp-rule)) !important;
  --kpl-on-accent: var(--sp-action-ink) !important;
  --kpl-zebra: color-mix(in srgb, var(--sp-text) 4%, transparent) !important;
}
html :is(.kpl, .publish-page, .kug) a:focus-visible,
html :is(.kpl, .publish-page, .kug) button:focus-visible {
  outline: 2px solid var(--sp-action) !important;
  outline-offset: 3px;
}
html :is(.kpl, .kug) .kpn {
  background: var(--sp-base) !important;
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
  box-shadow: none !important;
}
html :is(.kpl, .kug) .kpn-in {
  max-width: 1424px;
  height: 72px;
  margin: auto;
  padding-inline: clamp(16px, 4vw, 64px);
}
html :is(.kpl, .kug) .kpn .kpn-logo {
  gap: 7px !important;
  letter-spacing: -.03em !important;
  color: var(--sp-text) !important;
}
html :is(.kpl, .kug) .kpn .mk,
html :is(.kpl, .kug) .kpn .kpn-logo svg,
html :is(.kpl, .kug) .kpn .kineo-bolt {
  width: 24px !important;
  height: 28px !important;
  color: var(--sp-action) !important;
}
html :is(.kpl, .kug) .kpn a:not(.kpn-cta) {
  color: var(--sp-text) !important;
}
html :is(.kpl, .kug) .kpn a:not(.kpn-cta):hover {
  color: var(--sp-action) !important;
}
html :is(.kpl, .kug) .kpn-links a.kpn-primary::after {
  background: var(--sp-action) !important;
}
html :is(.kpl, .kug) .kpn .kpn-cta {
  background: var(--sp-action) !important;
  color: var(--sp-action-ink) !important;
  border: 1px solid var(--sp-action) !important;
  border-radius: 4px !important;
  box-shadow: none !important;
}
html :is(.kpl, .kug) .kpn .kpn-menu {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
}
html :is(.kpl, .kug) .kpn .kpn-menu a {
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
}
html :is(.kpl, .kug) .kpn .kpn-bars i {
  background: var(--sp-text) !important;
}
html :is(.kpl, .kug) .kpn-right .kineo-interface-language {
  color: var(--sp-text) !important;
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 4px !important;
}
@media (max-width: 760px) {
  html :is(.kpl, .kug) .kpn-in {
    height: 57px !important;
    padding: 0 16px 0 60px !important;
  }
}
html :is(.kpl, .publish-page, .kug) :is(h1, h2) {
  font-family: Georgia, "Times New Roman", serif !important;
  font-weight: 400 !important;
  letter-spacing: -0.035em;
  color: var(--sp-text) !important;
}
html :is(.kpl, .publish-page, .kug) :is(h3, strong) {
  color: var(--sp-text) !important;
}
.kpl span[style*="#E8EFFF" i],
.kpl span[style*="232, 239, 255"],
.kpl span[style*="10, 92, 255"],
.kpl span[style*="10,92,255"],
.kpl span[style*="41,151,255"],
.kpl span[style*="41, 151, 255"] {
  background: color-mix(in srgb, var(--sp-action) 14%, var(--sp-paper)) !important;
  border-color: color-mix(in srgb, var(--sp-action) 42%, var(--sp-rule)) !important;
  color: var(--sp-action) !important;
  border-radius: 4px !important;
}
.kpl [data-chatgpt-cita-0712],
.kpl section[style*="10, 92, 255"],
.kpl section[style*="10,92,255"] {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 6px !important;
}
.kpl [style*="background:#FFFFFF"],
.kpl [style*="background: #FFFFFF"],
.kpl [style*="background:#fff"],
.kpl [style*="background: #fff"],
.kpl [style*="background: rgb(255, 255, 255)"] {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 5px !important;
  color: var(--sp-text) !important;
}
.kpl [style*="radial-gradient"] {
  background: var(--sp-paper) !important;
  border-color: var(--sp-action) !important;
  border-radius: 5px !important;
}
.kpl p[style*="#5A5F67"],
.kpl p[style*="#2A2F37"],
.kpl p[style*="#86868b"],
.kpl p[style*="#4D535C"] {
  color: var(--sp-muted) !important;
}
.kpl div[style*="#0E1116"],
.kpl span[style*="#0E1116"],
.kpl a[style*="#0E1116"] {
  color: var(--sp-text) !important;
}
.kpl a[style*="color:#0A5CFF"],
.kpl a[style*="color: #0A5CFF"],
.kpl a[style*="color:#2997ff"],
.kpl a[style*="color: #2997ff"],
.kpl div[style*="#0A5CFF"],
.kpl p[style*="#0A5CFF"],
.kpl div[style*="#2997ff"],
.kpl p[style*="#2997ff"] {
  color: var(--sp-action) !important;
}
.kpl [style*="background:#0A5CFF"],
.kpl [style*="background: #0A5CFF"],
.kpl [style*="background:#2997ff"],
.kpl [style*="background: #2997ff"] {
  background: var(--sp-action) !important;
  color: var(--sp-action-ink) !important;
  border-radius: 4px !important;
}
.kpl [style*="border: 1px solid #D2D2CD"],
.kpl [style*="border:1px solid #D2D2CD"],
.kpl [style*="border: 1px solid #48484a"],
.kpl [style*="border:1px solid #48484a"] {
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
  background: var(--sp-paper) !important;
  border-radius: 4px !important;
}
.kpl [data-variant="text_to_video_intent_v1"] > div,
.kpl [data-variant="text_to_video_intent_v1"] [id],
.kpl [data-variant="text_to_video_intent_v1"] button[aria-pressed],
.kpl [data-kineo="chatgpt-cita-0712"],
.kpl [data-kineo="buy-creator-cta"] a,
.kpl form button[type="submit"],
.kpl .k3c-cta,
.kpl .tp0712-card,
.kpl .tp0712-offer-row,
.kpl .tp0712-btn-sec,
.kpl .tp0712-engine {
  border-radius: 4px !important;
}
.kpl .tp0712-card {
  box-shadow: none !important;
}
.kpl .bq21 {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 5px !important;
  color: var(--sp-text) !important;
}
.kpl .bq21-lead {
  border-left-color: var(--sp-action) !important;
}
.kpl .bq21 th,
.kpl .bq21 td {
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
}
.kpl .bq21 th {
  background: var(--sp-base) !important;
}
.kpl .bq21 a,
.kpl .buyer2011 a,
.kpl .kc2310 a {
  color: var(--sp-action) !important;
}
.kpl .buyer2011 {
  --b-bg: var(--sp-paper);
  --b-text: var(--sp-text);
  --b-muted: var(--sp-muted);
  --b-line: var(--sp-rule);
  --b-head: var(--sp-base);
}
.kpl .buyer2011-lead {
  border-left-color: var(--sp-action) !important;
  background: var(--sp-paper) !important;
  color: var(--sp-text) !important;
}
.kpl .buyer2011-decision {
  border-radius: 5px !important;
}
.kpl .kc2310 {
  color: var(--sp-text) !important;
}
.kpl .kc2310 table,
.kpl .kc2310 .kc2310-faq div {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 5px !important;
  color: var(--sp-text) !important;
}
.kpl .kc2310 th,
.kpl .kc2310 td,
.kpl .kc2310 tr {
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
}
.kpl .kc2310 th {
  background: var(--sp-base) !important;
}
.kpl .kc2310 p,
.kpl .kc2310 caption {
  color: var(--sp-muted) !important;
}
@media (max-width: 600px) {
  .kpl .kc2310 tr {
    border-color: var(--sp-rule) !important;
    border-radius: 5px !important;
  }
  .kpl .kc2310 td {
    border-color: var(--sp-rule) !important;
  }
  .kpl .kc2310 td::before {
    color: var(--sp-muted) !important;
  }
  .kpl .kc2310 td:first-child {
    background: var(--sp-base) !important;
  }
}
html .klp.kpl-cards {
  --bg: var(--sp-base) !important;
  --card: var(--sp-paper) !important;
  --line: var(--sp-rule) !important;
  --txt: var(--sp-text) !important;
  --muted: var(--sp-muted) !important;
  --home-action: var(--sp-action) !important;
  --home-on-action: var(--sp-action-ink) !important;
  background: transparent !important;
  color: var(--sp-text) !important;
}
.publish-page {
  background: var(--sp-base) !important;
  color: var(--sp-text) !important;
  font-family: Manrope, var(--font-sans), Arial, sans-serif !important;
}
.publish-logo,
.publish-eyebrow,
.publish-all:hover {
  color: var(--sp-action) !important;
}
.publish-hero > p:not(.publish-eyebrow),
.publish-faq p,
.publish-privacy {
  color: var(--sp-muted) !important;
}
.publish-form,
.publish-results,
.publish-output-card,
.publish-title-list button {
  background: var(--sp-paper) !important;
  border-color: var(--sp-rule) !important;
  border-radius: 5px !important;
  color: var(--sp-text) !important;
  box-shadow: none !important;
}
.publish-form textarea,
.publish-form input,
.publish-form select,
.publish-output-card textarea {
  background: var(--sp-base) !important;
  border-color: var(--sp-rule) !important;
  color: var(--sp-text) !important;
  border-radius: 4px !important;
}
.publish-form > button[type="submit"],
.publish-create-cta {
  background: var(--sp-action) !important;
  color: var(--sp-action-ink) !important;
  border-radius: 4px !important;
}
.publish-next {
  border-color: var(--sp-action) !important;
  background: color-mix(in srgb, var(--sp-action) 10%, var(--sp-paper)) !important;
  border-radius: 5px !important;
}
.publish-faq article {
  border-top-color: var(--sp-rule) !important;
}
.kug {
  background: var(--sp-base) !important;
  color: var(--sp-text) !important;
  font-family: Manrope, var(--font-sans), Arial, sans-serif !important;
}
.kug-cta {
  background: var(--sp-action) !important;
  color: var(--sp-action-ink) !important;
  border-radius: 4px !important;
}
.kug .kk-offer-table,
.kug .kk-offer-table th,
.kug .kk-offer-table td {
  border-color: var(--sp-rule) !important;
  border-radius: 4px;
}
`
