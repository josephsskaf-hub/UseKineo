export const EDITION_EPISODE_CSS = `.edition-payment {
  box-sizing: border-box; width: min(820px, calc(100% - 48px)); max-width: none;
  max-height: calc(100dvh - 48px); margin: auto; padding: 0; overflow: auto; overscroll-behavior: contain;
  border: 1px solid var(--sp-rule); border-radius: 18px; background: var(--sp-base); color: var(--sp-text);
  font: 15px/1.48 var(--font-manrope), Arial, sans-serif; text-align: left; box-shadow: 0 22px 95px #0005;
}
.edition-payment::backdrop { background: color-mix(in srgb, var(--film-base) 76%, transparent); backdrop-filter: blur(6px); }
.edition-payment * { box-sizing: border-box; }
.edition-payment h2, .edition-payment h3, .edition-payment p { margin: 0; }
.edition-payment button, .edition-payment summary, .edition-payment a { font: inherit; cursor: pointer; }
.edition-payment :focus-visible { outline: 3px solid var(--sp-action); outline-offset: 3px; }
.edition-payment small { display: block; font: 650 12px/1.45 system-ui, sans-serif; letter-spacing: .035em; color: var(--sp-muted); }
.sp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 29px 32px 20px; }
.sp-head h2 { font: 500 clamp(32px, 4vw, 46px)/1.02 Georgia, serif; letter-spacing: -.045em; }
.sp-head p, .sp-plan p { color: var(--sp-muted); }
.sp-head p { margin-top: 9px; }
.sp-close { width: 42px; height: 42px; flex-shrink: 0; border: 1px solid var(--sp-rule); border-radius: 50%; background: transparent; color: var(--sp-text); font-size: 24px !important; }
.sp-story { display: grid; grid-template-columns: 1fr 1.08fr; align-items: stretch; gap: 24px; padding: 0 32px 22px; }
.sp-film, .sp-script { min-width: 0; }
.sp-still, .sp-player { position: relative; display: block; width: 100%; aspect-ratio: 16/8.5; overflow: hidden; border: 0; border-radius: 9px; padding: 0; background: var(--film-base); }
.sp-still img, .sp-still video { width: 100%; height: 100%; object-fit: cover; object-position: 50% 42%; }
.sp-player { object-fit: contain; }
.sp-play { position: absolute; inset: auto auto 9px 9px; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; color: var(--film-base); background: var(--set-day-paper); font-size: 12px; }
.sp-film small { margin: 8px 0 2px; }
.sp-film h3 { font: 500 21px/1.14 Georgia, serif; overflow-wrap: anywhere; }
.sp-script { padding: 15px 0 0 21px; border-left: 2px solid var(--sp-action); }
.sp-script h3 { margin: 7px 0 8px; font: 500 28px/1.06 Georgia, serif; letter-spacing: -.025em; overflow-wrap: anywhere; }
.sp-script p { color: var(--sp-muted); max-height: 8.5em; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.sp-plan { border-top: 1px solid var(--sp-rule); background: var(--sp-paper); padding: 20px 32px 12px; }
.sp-price, .sp-exits { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.sp-price strong { display: block; font-size: 19px; letter-spacing: -.035em; }
.sp-due { text-align: right; }
.sp-plan p, .sp-plan details { font-size: 13px; margin-top: 7px; line-height: 1.45; }
.sp-plan summary { color: var(--sp-muted); width: fit-content; text-decoration: underline; text-underline-offset: 3px; }
.sp-plan .sp-promo { color: var(--sp-action); font-weight: 650; font-variant-numeric: tabular-nums; }
.sp-pay { display: flex; justify-content: center; align-items: center; gap: 10px; width: 100%; min-height: 48px; margin-top: 15px; border: none; border-radius: 8px; color: var(--sp-action-ink); background: var(--sp-action); font-weight: 700 !important; text-decoration: none; }
.sp-pay:disabled { opacity: .7; cursor: wait; }
.sp-exits > * { display: inline-flex; align-items: center; min-height: 44px; background: none; color: var(--sp-muted); border: 0; padding: 0; font-size: 13px !important; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 620px) {
  .edition-palette.edition-wall-backdrop { align-content: start!important; padding-top: 12px!important; }
  .edition-payment { width: calc(100% - 20px); max-height: calc(100dvh - 20px); margin: 0 auto!important; border-radius: 14px; }
  .sp-head { padding: 18px 18px 14px; }
  .sp-head p { font-size: 14px; }
  .sp-story { grid-template-columns: 1fr; gap: 14px; padding: 0 18px 16px; }
  .sp-film { display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: 12px; }
  .sp-still { aspect-ratio: 1.45; }
  .sp-player { grid-column: 1/-1; aspect-ratio: 16/9; }
  .sp-film small { margin: 0 0 3px; }
  .sp-film h3 { font-size: 19px; }
  .sp-script { padding: 2px 0 2px 12px; }
  .sp-script h3 { margin: 4px 0; font-size: 23px; }
  .sp-script p { max-height: 6.3em; font-size: 14px; }
  .sp-plan { padding: 14px 18px 6px; }
  .sp-price strong { font-size: 17px; }
}`
