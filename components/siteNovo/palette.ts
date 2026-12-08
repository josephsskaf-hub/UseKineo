// Luz de set. Values selected from the owner’s Pricing comparison on 7 December.
export const STUDIO_PALETTE = `
.edition-palette, [data-dashboard-moldura]:has(.site-film-edition) {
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
  --film-base: var(--set-night-base);
  --sp-base: var(--set-night-base);
  --sp-paper: var(--set-night-paper);
  --sp-text: var(--set-night-text);
  --sp-muted: var(--set-night-muted);
  --sp-rule: var(--set-night-rule);
  --sp-action: var(--set-night-action);
  --sp-action-ink: var(--set-night-ink);
  --blue: var(--sp-action);
  --blue-soft: color-mix(in srgb, var(--sp-action) 12%, transparent);
  color-scheme: dark;
}
html[data-theme="light"] .edition-palette, html[data-theme="light"] [data-dashboard-moldura]:has(.site-film-edition) {
  --sp-base: var(--set-day-base);
  --sp-paper: var(--set-day-paper);
  --sp-text: var(--set-day-text);
  --sp-muted: var(--set-day-muted);
  --sp-rule: var(--set-day-rule);
  --sp-action: var(--set-day-action);
  --sp-action-ink: var(--set-day-ink);
  color-scheme: light;
}
.edition-palette .kineo-bolt,
[data-dashboard-moldura]:has(.site-film-edition) .kineo-bolt {
  color: var(--sp-action)!important;
}`
