export const SALVIA_PALETTE = `/* The approved film-series palette. Scope it to surfaces that opt in. */
.sage-palette {
  --sage-leaf: #b8d69c; --sage-deep: #325535; --ivory: #fffdf5; --linen: #f5f3e9;
  --day-ink: #1c2923; --sage-muted: #46574a; --sage-line: #889483; --night: #111915;
  --pine: #1c2820; --pearl: #faf7e9; --mist: #c0cbbd; --night-line: #687969;
  --button-ink: #162319; --film-base: #101714;
  --sp-base: var(--night); --sp-paper: var(--pine); --sp-text: var(--pearl); --sp-muted: var(--mist);
  --sp-rule: var(--night-line); --sp-action: var(--sage-leaf); --sp-action-ink: var(--button-ink);
  color-scheme: dark;
}
html[data-theme='light'] .sage-palette {
  --sp-base: var(--linen); --sp-paper: var(--ivory); --sp-text: var(--day-ink); --sp-muted: var(--sage-muted);
  --sp-rule: var(--sage-line); --sp-action: var(--sage-deep); --sp-action-ink: var(--ivory);
  color-scheme: light;
}`
