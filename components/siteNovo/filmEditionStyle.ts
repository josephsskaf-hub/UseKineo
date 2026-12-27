export const FILM_EDITION_CSS = `
.edition-palette.site-film-edition {
  --bg: var(--sp-base); --card: var(--sp-paper); --card2: var(--sp-base);
  --text: var(--sp-text); --text2: var(--sp-muted); --muted: var(--sp-muted); --muted2: var(--sp-muted);
  --border: var(--sp-rule); --border2: var(--sp-rule); --accent: var(--sp-action);
  --indigo: var(--sp-action); --on-accent: var(--sp-action-ink);
  --accent-soft: color-mix(in srgb, var(--sp-action) 11%, var(--sp-paper));
  background: var(--sp-base); color: var(--sp-text); font-family: var(--font-manrope), Arial, sans-serif;
}
main.site-film-edition .episode-heading, .site-film-edition .episode-story h3,
.site-film-edition .episode-parent h2 {
  font: 500 clamp(28px, 3.1vw, 52px)/1.04 Georgia, serif;
  letter-spacing: -.045em; color: var(--sp-text); margin: 6px 0 12px; overflow-wrap: anywhere;
}
.site-film-edition .edition-kicker {
  font: 700 11px/1.4 var(--font-manrope), Arial, sans-serif; letter-spacing: .09em;
  text-transform: uppercase; color: var(--sp-muted); margin: 0;
}
main.site-film-edition[data-um-quadro] .done-result {
  background: var(--sp-base)!important; box-shadow: none!important; border: 0!important;
  padding: clamp(16px, 2vw, 32px)!important; max-width: 1250px; margin-inline: auto;
}
main.site-film-edition[data-um-quadro] .done-result-heading {
  min-width: 0; align-items: stretch!important; text-align: start;
}
main.site-film-edition[data-um-quadro] .done-result-heading > h2 {
  font: 500 clamp(29px, 3vw, 52px)/1.04 Georgia, serif!important;
  letter-spacing: -.045em; text-align: start; order: 0!important; margin: 0 0 8px!important;
}
main.site-film-edition[data-um-quadro] .done-result-heading > h2 > span {
  font: 650 12px/1.5 var(--font-manrope), Arial, sans-serif; letter-spacing: .02em; color: var(--sp-muted);
}
main.site-film-edition[data-um-quadro] .done-result-heading .done-download-primary,
main.site-film-edition[data-um-quadro] .done-result-heading > [data-same-film-offer] {
  width: 100%; max-width: none; border-radius: 5px!important; margin-inline: 0!important;
}
main.site-film-edition[data-um-quadro] .done-result-heading .done-download-primary {
  background: var(--sp-paper)!important; border: 1px solid var(--sp-rule)!important; color: var(--sp-text)!important;
}
main.site-film-edition[data-um-quadro] .done-result-preview {
  background: var(--film-base)!important; border-radius: 7px; overflow: hidden;
}
main.site-film-edition[data-um-quadro] .done-result-preview .gv-done-frame {
  max-width: 100%; margin: auto!important; height: 100%; max-height: 100%!important;
  border: 0!important; border-radius: 0!important; box-shadow: none!important;
}
.site-film-edition .episode-story {
  order: 4; width: 100%; text-align: start; margin-top: 16px; padding: 17px 0 2px;
  border-top: 1px solid var(--sp-rule);
}
.site-film-edition .episode-story h3 { font-size: clamp(25px, 2vw, 34px); }
.site-film-edition .episode-story p:not(.edition-kicker) { color: var(--sp-muted); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.site-film-edition .episode-story button { background: var(--sp-paper); color: var(--sp-text); border: 1px solid var(--sp-rule); border-radius: 5px; min-height: 44px; padding: 8px 16px; margin-top: 12px; font-weight: 700; }
.site-film-edition :focus-visible { outline: 2px solid var(--sp-action); outline-offset: 3px; }
.site-film-edition .episode-parent {
  display: grid; grid-template-columns: minmax(110px, 30%) 1fr; align-items: center;
  gap: clamp(12px, 2vw, 28px); max-width: 880px; margin: 0 auto 18px; padding: 14px 0; border-bottom: 1px solid var(--sp-rule);
}
.site-film-edition .episode-parent video { width: 100%; max-height: 195px; border-radius: 5px; background: var(--film-base); }
.site-film-edition .episode-parent h2 { font-size: clamp(23px, 3vw, 40px); }
.site-film-edition .episode-parent p { margin: 4px 0; }
main.site-film-edition[data-um-quadro] .done-result-preview:has([data-kineo-frame-ratio="landscape"]) {
  height: auto;
  min-height: 0;
  align-self: start;
}
main.site-film-edition[data-um-quadro] .done-result-preview .gv-done-frame[data-kineo-frame-ratio="landscape"] {
  width: 100%!important;
  height: auto;
  max-height: none!important;
}
@media (min-width: 820px) {
  main.fluxo-filme.site-film-edition.done-workspace[data-um-quadro] { max-width: 1200px!important; }
  main.site-film-edition[data-um-quadro] .done-result {
    display: grid!important; grid-template-columns: minmax(0, 1.4fr) minmax(300px, 1fr);
    align-items: start!important; gap: 16px clamp(28px, 5vw, 72px)!important;
  }
  main.site-film-edition[data-um-quadro] .done-result-preview { grid-column: 1; grid-row: 1 / span 3; height: auto; min-height: 0; align-self: start; }
  main.site-film-edition[data-um-quadro] .done-result-preview .gv-done-frame { width: auto!important; max-width: 100%; height: auto; max-height: clamp(340px, 62svh, 680px)!important; }
  main.site-film-edition .done-result-heading { grid-column: 2; grid-row: 1; }
}
@media (max-width: 819px) {
  main.site-film-edition[data-um-quadro] .done-result { gap: 12px!important; padding: 8px 0 20px!important; }
  main.site-film-edition[data-um-quadro] .done-result-preview { width: 100%; height: clamp(180px, 26svh, 275px); }
  main.site-film-edition[data-um-quadro] .done-result-preview .gv-done-frame { width: auto!important; }
  main.site-film-edition[data-um-quadro] .done-result-heading > h2 { font-size: 30px!important; }
  .site-film-edition .episode-story { margin-top: 10px; padding-top: 12px; }
}
[data-dashboard-moldura]:has(.site-film-edition) { background:var(--sp-base)!important; }
[data-dashboard-moldura]:has(.site-film-edition) .ct-moldura-topo,
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav { --rc-bg:var(--sp-base); --rc-text:var(--sp-text); --rc-muted:var(--sp-muted); --rc-line:var(--sp-rule); --rc-primary:var(--sp-action); color:var(--sp-text)!important; background:var(--sp-base)!important; border-color:var(--sp-rule)!important; box-shadow:none!important; }
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav :is(a,button,summary) { color:var(--sp-text)!important; }
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav .ct-tab-active { color:var(--sp-action)!important; background:color-mix(in srgb,var(--sp-action) 14%,var(--sp-paper))!important; box-shadow:none!important; }
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav .rc-brand .mk,
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav .rc-brand svg,
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav .kineo-bolt { color:var(--sp-action)!important; }
.site-film-edition .ff-cabeca { max-width:1190px; margin:0 auto 8px; }
main.site-film-edition[data-um-quadro] .ff-titulo { font:500 clamp(30px,3.8vw,62px)/1.02 Georgia,serif; letter-spacing:-.045em; }
main.site-film-edition[data-um-quadro] .done-result-heading > h2 { font:650 13px/1.5 var(--font-manrope),Arial,sans-serif!important; letter-spacing:.02em; color:var(--sp-muted)!important; }
.edition-palette.site-film-edition > .stu { background:var(--sp-base)!important; color:var(--sp-text)!important; }
.edition-palette.site-film-edition > .stu .studio-prompt { background:var(--sp-paper)!important; border-color:var(--sp-rule)!important; color:var(--sp-text)!important; }
[data-dashboard-moldura]:has(.site-film-edition) .ct-nav .site-settings-trigger { color:var(--sp-text)!important; background:var(--sp-paper)!important; border:1px solid var(--sp-rule)!important; box-shadow:none!important; }
[data-dashboard-moldura]:has(.site-film-edition > .stu) main:has(.site-film-edition > .stu) { background:var(--sp-base)!important; }
.edition-palette.site-film-edition > .stu { --stage-a:var(--sp-action); --stage-b:var(--sp-muted); --accent-soft:var(--sp-paper); }
.edition-palette.site-film-edition > .stu::before,.edition-palette.site-film-edition > .stu .studio-engine-hero::before { display:none; }
.edition-palette.site-film-edition > .stu > h1,.edition-palette.site-film-edition > .stu > .sub { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
.edition-palette.site-film-edition > .stu .composer-proposal-idea { background:var(--sp-paper)!important; border-color:var(--sp-rule)!important; box-shadow:none!important; }
.edition-palette.site-film-edition > .stu .episode-parent { margin:0 auto 12px; padding:8px 0 16px; }
.edition-palette.site-film-edition > .stu .episode-parent video { height:clamp(96px,18svh,170px); object-fit:contain; }
.edition-palette.site-film-edition > .stu :is(.studio-modes,.mdlbtn,.studio-prompt,.studio-output-details,.card) { background:var(--sp-paper)!important; color:var(--sp-text)!important; border-color:var(--sp-rule)!important; box-shadow:none!important; }
.edition-palette.site-film-edition > .stu .studio-modes :is(button,a) { color:var(--sp-text)!important; }
.edition-palette.site-film-edition > .stu .diretor-kineo {
  color: var(--sp-text); background: var(--sp-paper); border-color: var(--sp-rule);
}
.edition-palette.site-film-edition > .stu .diretor-kineo :is(.dk-context,.dk-version,.dk-suggested,.dk-caption,.dk-optional,textarea,.pill) {
  color: var(--sp-text); background: var(--sp-base); border-color: var(--sp-rule);
}
.edition-palette.site-film-edition > .stu .diretor-kineo :is(.dk-lead,.dk-footnote,.dk-notice,.dk-text,.dk-version-title,.dk-kicker,.dk-consent) { color: var(--sp-muted); }
.edition-palette.site-film-edition > .stu .diretor-kineo .pill.on { background: var(--sp-paper); color: var(--sp-text); border-color: var(--sp-rule); }
.edition-palette.site-film-edition > .stu .diretor-kineo :focus-visible { outline-color: var(--sp-action); }
@media(min-width:901px) {
  .edition-palette.site-film-edition > .stu { max-width: 1340px; margin-inline: auto; }
  .edition-palette.site-film-edition > .stu .composer-proposal-grid { grid-template-columns: minmax(0,1.25fr) minmax(300px,.75fr); }
  .edition-palette.site-film-edition > .stu .episode-parent { max-width: none; grid-template-columns: minmax(175px,320px) 1fr; }
  .edition-palette.site-film-edition > .stu .episode-parent video { height: 165px; }
}
@media(max-width:900px){
  .edition-palette.site-film-edition > .stu .composer-proposal-grid { display:flex!important; flex-direction:column; gap:16px; }
  .edition-palette.site-film-edition > .stu .composer-proposal-idea { order:0; width:100%; }
  .edition-palette.site-film-edition > .stu .composer-proposal-settings { order:1; width:100%; }
  .edition-palette.site-film-edition > .stu .studio-engine-hero { order:2; width:100%; }
  .edition-palette.site-film-edition > .stu .episode-parent video { height:102px; }
}
main.site-film-edition::before { display: none!important; }
.site-film-edition .ff-titulo { font: 500 clamp(26px,3vw,42px)/1.08 Georgia, serif; letter-spacing: -.04em; color: var(--sp-text); }
.site-film-edition .ff-sub { color: var(--sp-muted); }
.site-film-edition .render-workspace-primary,
.site-film-edition .render-workspace-details {
  background: var(--sp-paper)!important; border-color: var(--sp-rule)!important; border-radius: 7px!important; box-shadow: none!important;
}
.site-film-edition .gv-done-frame { box-shadow: none!important; }
.site-film-edition h1 { font-family: Georgia, serif; font-weight: 500; letter-spacing: -.04em; color: var(--sp-text); }
.site-film-edition button[style*="41, 151, 255"],
.site-film-edition button[style*="41,151,255"],
.site-film-edition button[style*="#2997ff" i] {
  background: var(--sp-action)!important; border-color: var(--sp-action)!important;
  color: var(--sp-action-ink)!important; box-shadow: none!important; text-shadow: none!important; border-radius: 5px!important;
}
.site-film-edition div[style*="41, 151, 255"],
.site-film-edition div[style*="41,151,255"],
.site-film-edition div[style*="#2997ff" i] {
  background: var(--sp-paper)!important; border-color: var(--sp-rule)!important; color: var(--sp-text)!important; box-shadow: none!important;
}
.site-film-edition span:not(.kineo-bolt)[style*="41, 151, 255"],
.site-film-edition span:not(.kineo-bolt)[style*="41,151,255"],
.site-film-edition span:not(.kineo-bolt)[style*="92, 179, 255"],
.site-film-edition span:not(.kineo-bolt)[style*="92,179,255"] {
  background: var(--sp-action)!important; color: var(--sp-action-ink)!important; box-shadow: none!important;
}
.site-film-edition :is(p, a, div.text-xs)[style*="41, 151, 255"],
.site-film-edition :is(p, a, div.text-xs)[style*="41,151,255"],
.site-film-edition :is(p, a, div.text-xs)[style*="92, 179, 255"],
.site-film-edition :is(p, a, div.text-xs)[style*="92,179,255"],
.site-film-edition :is(p, a, div.text-xs)[style*="#2997ff" i],
.site-film-edition :is(p, a, div.text-xs)[style*="#5cb3ff" i] {
  color: var(--sp-action)!important;
}
.site-film-edition a[style][style*="background: rgb(41, 151, 255)"] { color: var(--sp-action-ink)!important; }
.site-film-edition .gv-card[style*="34, 197, 94"],
.site-film-edition .gv-card[style*="34,197,94"] {
  background: var(--sp-paper)!important; border-color: var(--sp-action)!important; border-radius: 7px!important;
}
.site-film-edition button[style*="34, 197, 94"],
.site-film-edition button[style*="34,197,94"],
.site-film-edition button[style*="#22c55e" i] {
  background: var(--sp-action)!important; color: var(--sp-action-ink)!important; border-radius: 5px!important;
}
.site-film-edition .gv-card a[style*="41, 151, 255"],
.site-film-edition .gv-card a[style*="41,151,255"],
.site-film-edition .gv-card a[style*="#2997ff" i] {
  background: var(--sp-base)!important; border: 1px solid var(--sp-rule)!important; color: var(--sp-text)!important; border-radius: 5px!important;
}
.site-film-edition a[href="/library"] { color: var(--sp-action)!important; }
html[data-theme="light"] .site-film-edition section:has([role="alert"]) :is(div, [role="alert"]) { color: #9b1c1c!important; }
`
