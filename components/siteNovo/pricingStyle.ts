export const EDITION_PRICING_CSS = `html .edition-pricing {
  --bg:var(--sp-base); --card:var(--sp-paper); --card2:var(--sp-base);
  --text:var(--sp-text); --text2:var(--sp-muted); --muted:var(--sp-muted); --muted2:var(--sp-muted);
  --accent:var(--sp-action); --indigo:var(--sp-action); --on-accent:var(--sp-action-ink);
  --accent-soft:var(--sp-paper); --border:var(--sp-rule); --border2:var(--sp-rule);
  color:var(--sp-text)!important; background:var(--sp-base)!important;
  font-family:Manrope,Arial,sans-serif;
}
html .edition-pricing > .pointer-events-none { visibility:hidden }
html .edition-pricing :focus-visible { outline:2px solid var(--sp-action); outline-offset:3px }
html .edition-pricing .kpn { background:var(--sp-base)!important; border-color:var(--sp-rule); color:var(--sp-text)!important; box-shadow:none }
html .edition-pricing .kpn-in { max-width:1424px; height:72px; margin:auto; padding-inline:clamp(16px,4vw,64px) }
html .edition-pricing .kpn .kpn-logo { gap:7px!important; letter-spacing:-.03em!important }
html .edition-pricing .kpn .mk,html .edition-pricing .kpn .kpn-logo svg { width:24px!important; height:28px!important; font-size:24px!important; color:var(--sp-action)!important }
html .edition-pricing .kpn a:not(.kpn-cta),html .edition-pricing .kpn button { color:var(--sp-text)!important }
html .edition-pricing .kpn .kpn-links a[aria-current]::after, html .edition-pricing .kpn .kpn-bars i { background:var(--sp-text)!important }
html .edition-pricing .kpn .kpn-cta { color:var(--sp-text)!important; background:var(--sp-paper)!important; border:1px solid var(--sp-rule); border-radius:4px; box-shadow:none }
html .edition-pricing .kpn button { border-radius:4px; border-color:var(--sp-rule)!important; background:var(--sp-paper)!important }
html .edition-pricing .kpn .kpn-menu { background:var(--sp-paper)!important; border-color:var(--sp-rule)!important }
html .edition-pricing > section { max-width:1424px; padding:clamp(20px,4vw,56px) clamp(16px,4vw,64px) 64px }
html .edition-pricing .pricing-intro { position:relative; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,.94fr); grid-template-rows:auto auto auto; column-gap:6%; align-content:center; text-align:start; min-height:230px; padding-block:16px; margin:0 0 28px }
html .edition-pricing .pricing-intro > * { grid-column:1; }
html .edition-pricing .pricing-intro > div:first-child { margin:0 0 13px; color:var(--sp-muted); font-size:11px; letter-spacing:.15em }
html .edition-pricing .pricing-intro h1,html .edition-pricing h2,html .edition-pricing .pricing-plan-entry-plan h3,html .edition-pricing .pv-name {
  color:var(--sp-text); font-family:Georgia,"Times New Roman",serif!important; font-weight:400!important; letter-spacing:-.045em
}
html .edition-pricing .pricing-intro h1 { margin:0; max-width:14ch; font-size:clamp(44px,4.25vw,78px); line-height:.98; text-wrap:balance; }
html .edition-pricing .pricing-intro h1 ~ div { margin-top:18px; justify-content:flex-start }
html .edition-pricing .pricing-intro h1 ~ div span { text-align:left; }
html .edition-pricing .pricing-intro::after { content:""; grid-column:2; grid-row:1 / 4; min-height:100%; border-radius:5px; background:var(--film-base) url("/posters/site-novo-0712/dinner-still-warm-table.webp") center 60% / cover no-repeat }
/* KINEO-PRICING-SO-PRECOS-0812 — dono 08/12 ~22:4x: "Make your next film or clip" e a foto da mesa não têm nada a ver; "deixar só os preços". Some o rótulo, o título e a foto; a garantia de reembolso fica, em uma linha acima dos planos. */
html .edition-pricing .pricing-intro { display:block; min-height:0; padding-block:0; margin:0 0 18px }
html .edition-pricing .pricing-intro::after { content:none; display:none }
html .edition-pricing .pricing-intro > div:first-child:not(:has([data-testid=pricing-refund-notice])) { display:none }
html .edition-pricing .pricing-intro > h1 { position:absolute; width:1px; height:1px; margin:-1px; padding:0; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; border:0 }
html .edition-pricing .pricing-intro h1 ~ div { margin-top:0 }
html .edition-pricing .kp-aud { justify-content:flex-start; max-width:none; margin:0 0 12px; text-align:left }
html .edition-pricing .kp-aud-box { background:transparent; border:0; border-bottom:1px solid var(--sp-rule); border-radius:0; padding:0; gap:20px; box-shadow:none }
html .edition-pricing .kp-aud-tab { min-height:44px; border:0; border-bottom:3px solid transparent; border-radius:0; color:var(--sp-muted); background:transparent; padding:8px 0; box-shadow:none }
html .edition-pricing .kp-aud-tab[aria-selected=true] { border-color:var(--sp-action); color:var(--sp-text); background:transparent }
html .edition-pricing [data-testid=pricing-individual-panel] > div:has(> div.inline-flex > button.rounded-full) { justify-content:flex-start; margin:0 0 22px }
html .edition-pricing .inline-flex:has(> button.rounded-full) { border-radius:5px; border-color:var(--sp-rule); background:var(--sp-paper); }
html .edition-pricing .inline-flex > button.rounded-full { min-height:40px; border-radius:3px; }
html .edition-pricing .inline-flex > button.rounded-full span { border-radius:2px; color:inherit; background:transparent; border-inline-start:1px solid currentColor; margin-inline-start:2px; padding-inline:7px 1px }
html .edition-pricing .pricing-plan-entry { max-width:none; margin:0 0 12px; padding:0; border:0; border-radius:0; background:transparent }
html .edition-pricing .pricing-plan-entry-heading { border-top:1px solid var(--sp-rule); padding-top:16px; margin-bottom:16px }
html .edition-pricing .pricing-plan-entry-heading h2 { font-size:clamp(29px,2.8vw,46px); line-height:1.1 }
html .edition-pricing .pricing-plan-entry-list { grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px }
html .edition-pricing .pricing-plan-entry-list > li { position:relative; align-items:start; align-content:start; grid-template-columns:1fr; gap:22px; border:1px solid var(--sp-rule); border-radius:5px; padding:22px; background:var(--sp-paper); box-shadow:none }
html .edition-pricing .pricing-plan-entry-list li[data-selected=true] { box-shadow:inset 0 3px 0 var(--sp-action); border-color:var(--sp-action) }
html .edition-pricing .pricing-plan-entry-plan h3 { font-size:32px; line-height:1.1; margin-bottom:4px }
html .edition-pricing .pricing-plan-entry-price { text-align:start }
html .edition-pricing .pricing-plan-entry-price strong { font-family:Georgia,serif; font-size:48px; font-weight:400; letter-spacing:-.05em; line-height:1 }
html .edition-pricing .pricing-plan-entry-price span,html .edition-pricing .pricing-plan-entry-plan span { margin-top:5px; font-size:13px; color:var(--sp-muted) }
html .edition-pricing .pricing-intro ~ div button[class*="bg-[var(--indigo)]"], html .edition-pricing button[class*="rounded-full"][class*="bg-[var(--indigo)]"] { background:var(--sp-paper)!important; color:var(--sp-text)!important; box-shadow:inset 0 0 0 1px var(--sp-rule) }
html .edition-pricing .pricing-plan-entry-choose { border:1px solid var(--sp-rule); border-radius:4px; justify-content:center; background:transparent; color:var(--sp-text); padding:8px 12px }
html .edition-pricing .pricing-plan-entry-choose[data-selected=true] { background:var(--sp-action); color:var(--sp-action-ink); border-color:var(--sp-action) }
html .edition-pricing .pricing-plan-entry-settlement[aria-hidden=true] { display:none }
html .edition-pricing .pv-stage[data-palette] { color-scheme:inherit; background:var(--sp-base); --pv-card-bg:var(--sp-paper); --pv-head-bg:var(--sp-base); --pv-line:var(--sp-rule); --pv-text:var(--sp-text); --pv-muted:var(--sp-muted); --pv-faint:var(--sp-muted); --pv-accent:var(--sp-action); --pv-chip-bg:var(--sp-base); --pv-chip-text:var(--sp-text); --pv-pop-line:var(--sp-action); --pv-pop-bg:var(--sp-paper); --pv-pop-shadow:none; --pv-cta-bg:var(--sp-action); --pv-cta-text:var(--sp-action-ink); --pv-cta-pop-bg:var(--sp-action); --pv-cta-pop-text:var(--sp-action-ink); border-radius:5px; max-width:none; padding:0 }
html .edition-pricing .pv-card,html .edition-pricing .pv-cta { border-radius:4px!important }
html .edition-pricing .pricing-purchase-details { max-width:none; border-bottom:1px solid var(--sp-rule); margin:0 0 18px }
html .edition-pricing .pricing-purchase-details > summary { margin-inline:0; color:var(--sp-text) }
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] {
  background:var(--sp-paper)!important; background-image:none!important;
  border-color:var(--sp-rule)!important; border-radius:7px!important; box-shadow:none!important;
}
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] video {
  border-color:var(--sp-rule)!important; box-shadow:none!important; border-radius:5px!important;
}
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] > div > div > div:first-child {
  color:var(--sp-action)!important;
}
html .edition-pricing #pricing-owned-proof-title {
  color:var(--sp-text)!important;
}
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] p {
  color:var(--sp-muted)!important;
}
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] a[href="#plans"] {
  background:var(--sp-action)!important; color:var(--sp-action-ink)!important;
  border-radius:5px!important; box-shadow:none!important;
}
html .edition-pricing section[aria-labelledby="pricing-owned-proof-title"] a[href="/library"] {
  color:var(--sp-action)!important;
}
@media(max-width:760px) {
 html .edition-pricing .kpn-in { height:57px; padding-inline:16px }
 html .edition-pricing > section { padding-top:20px }
 html .edition-pricing .pricing-intro { grid-template-columns:minmax(0,1fr) 84px; column-gap:10px; min-height:0; padding:0; margin:0 0 12px }
 html .edition-pricing .pricing-intro::after { grid-row:1 / 3; background-position:center 69%; min-height:100px }
 html .edition-pricing .pricing-intro h1 { font-size:clamp(34px,10.5vw,48px); }
 html .edition-pricing .pricing-intro > div:first-child { font-size:10px; margin-bottom:8px }
 html .edition-pricing .pricing-intro h1 ~ div { grid-column:1 / -1; margin-top:12px }
 html .edition-pricing .pricing-intro h1 ~ div > div { align-items:baseline; line-height:1.45 }
 html .edition-pricing .kp-aud { margin-bottom:8px }
 html .edition-pricing [data-testid=pricing-individual-panel] > div:has(> div.inline-flex > button.rounded-full) { margin-bottom:15px }
 html .edition-pricing .pricing-plan-entry-heading { gap:4px; align-items:start; flex-direction:column; padding-top:14px; margin-bottom:12px }
 html .edition-pricing .pricing-plan-entry-list { grid-template-columns:1fr; gap:8px }
 html .edition-pricing .pricing-plan-entry-list > li { grid-template-columns:minmax(0,1fr) auto auto; align-items:center; padding:12px; gap:9px }
 html .edition-pricing .pricing-plan-entry-list li[data-selected=true] { box-shadow:inset 3px 0 0 var(--sp-action) }
 html .edition-pricing .pricing-plan-entry-plan h3 { font-size:22px; margin:0 }
 html .edition-pricing .pricing-plan-entry-price { text-align:end }
 html .edition-pricing .pricing-plan-entry-price strong { font-size:27px }
 html .edition-pricing .pricing-plan-entry-price span,html .edition-pricing .pricing-plan-entry-plan span { font-size:12px; margin-top:3px }
 html .edition-pricing .pricing-intro ~ div button[class*="bg-[var(--indigo)]"], html .edition-pricing button[class*="rounded-full"][class*="bg-[var(--indigo)]"] { background:var(--sp-paper)!important; color:var(--sp-text)!important; box-shadow:inset 0 0 0 1px var(--sp-rule) }
html .edition-pricing .pricing-plan-entry-choose { padding-inline:8px; font-size:13px }
}`
