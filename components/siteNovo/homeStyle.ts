export const EDITION_HOME_CSS = `
html .klp.edition-home{--bg:var(--sp-base);--text:var(--sp-text);--muted:var(--sp-muted);--card:var(--sp-paper);--card2:var(--sp-base);--border:var(--sp-rule);--line:var(--sp-rule);--accent:var(--sp-action);--indigo:var(--sp-action);--on-accent:var(--sp-action-ink);background:var(--sp-base)!important;color:var(--sp-text)!important}
html .klp.edition-home>nav{background:var(--sp-base)!important;border-color:var(--sp-rule)!important;color:var(--sp-text)!important;box-shadow:none}
html .klp.edition-home>nav .nav-in{min-height:54px}
html .klp.edition-home>nav a:not(.btn){color:var(--sp-text)!important}
html .klp.edition-home>nav .mk{color:var(--sp-action)!important}
html .klp.edition-home>nav .nav-in .logo{display:inline-flex!important;align-items:center!important;gap:7px!important;letter-spacing:-.03em!important}
html .klp.edition-home>nav .nav-in .logo .mk{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:24px!important;height:28px!important;font-size:24px!important;line-height:1!important;color:var(--sp-action)!important}
html .klp.edition-home>nav .btn,html .klp.edition-home>nav .nav-cta{background:var(--sp-action)!important;color:var(--sp-action-ink)!important;border-radius:4px!important}
html .klp.edition-home .edition-opening{position:relative;isolation:isolate;display:grid;grid-template-rows:auto 1fr auto;min-height:calc(100svh - 65px);overflow:hidden;background:var(--film-base);color:var(--set-night-text);padding:0}
html .edition-home .edition-screen,html .edition-home .edition-screen-shade{position:absolute;z-index:-1;inset:0;width:100%;height:100%}
html .edition-home .edition-screen{object-fit:cover;object-position:50% 62%}
html .edition-home .edition-screen-shade{background:linear-gradient(90deg,color-mix(in srgb, var(--film-base) 79%, transparent),transparent 85%),linear-gradient(0deg,color-mix(in srgb, var(--film-base) 86%, transparent),transparent 66%)}
html .edition-home .edition-play-row{display:flex;justify-content:flex-end;padding:16px clamp(16px,4vw,76px)}
html .edition-home .edition-play-row :is(button,a){min-height:44px;padding:8px 13px;font:700 13px/1.2 Manrope,Arial,sans-serif;border-radius:4px;border:1px solid var(--set-night-rule);background:var(--film-base);color:var(--set-night-text);cursor:pointer}
html .edition-home .edition-foreground{width:100%;max-width:1590px;margin:auto auto 0;padding:32px clamp(16px,4vw,76px) clamp(32px,6vh,72px);display:grid;grid-template-columns:1.25fr 1fr;column-gap:clamp(44px,6vw,112px);row-gap:28px;align-items:end}
html .edition-home .edition-title-block{grid-column:1;grid-row:1}
html .edition-home .edition-credit,html .edition-home .edition-prompt figcaption{color:var(--set-night-action);background:var(--film-base);width:fit-content;margin:0 0 8px;padding:4px 7px;font:800 11px/1.25 Manrope,Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase}
html .edition-home .edition-opening h1{font:400 clamp(64px,5.7vw,110px)/.93 Georgia,serif;letter-spacing:-.058em;margin:0;color:var(--set-night-text);text-wrap:balance}
html .edition-home .edition-opening h1 span{display:block}
html .edition-home .edition-prompt{grid-column:1;grid-row:2;margin:0;max-width:51ch;padding-left:14px;border-left:1px solid var(--set-night-action)}
html .edition-home .edition-prompt blockquote{font:500 16px/1.5 Manrope,Arial,sans-serif;background:var(--film-base);color:var(--set-night-text);padding:4px 7px;margin:0}
html .edition-home .edition-composer{grid-column:2;grid-row:1 / 3;background:var(--sp-paper);color:var(--sp-text);border:1px solid var(--sp-rule);border-radius:5px;padding:18px}
html .edition-home .edition-composer form{display:grid;gap:10px;margin:0}
html .edition-home .edition-field-label{display:flex;justify-content:space-between;align-items:center}
html .edition-home .edition-field-label label{font-size:14px;font-weight:800}
html .edition-home .edition-field-label button{min-height:44px;margin-block:-5px;padding:0;background:transparent;border:0;text-decoration:underline;text-underline-offset:3px;font:700 12px Manrope,Arial,sans-serif;color:var(--sp-muted)}
html .edition-home .edition-composer textarea{width:100%;resize:vertical;min-height:68px;color:var(--sp-text);background:var(--sp-base);border:1px solid var(--sp-rule);padding:10px;border-radius:3px;font:500 16px/1.4 Manrope,Arial,sans-serif}
html .edition-home .edition-composer textarea::placeholder{color:var(--sp-muted)}
html .edition-home .edition-open-editor{border:0;border-radius:3px;min-height:44px;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:var(--sp-action);color:var(--sp-action-ink);font:800 14px Manrope,Arial,sans-serif}
html .edition-home .edition-opening :focus-visible{outline:2px solid currentcolor;outline-offset:3px}
html .edition-home .edition-extra{background:var(--sp-base);color:var(--sp-muted);padding:6px clamp(16px,4vw,76px)}
html .edition-home .edition-extra summary{min-height:44px;align-content:center;cursor:pointer;color:var(--sp-text)}
html .edition-home .edition-extra button{color:var(--sp-text);background:var(--sp-paper);border:1px solid var(--sp-rule);border-radius:3px;padding:8px 12px;min-height:44px}
html .edition-home .hfc{--blue:var(--sp-action);--blue-soft:transparent;--home-action:var(--sp-action);color:var(--sp-text);background:var(--sp-base)}
html .edition-home .hfc .hfc-hero{background:var(--sp-paper)!important;border-color:var(--sp-rule)!important;border-radius:7px!important}
html .edition-home .hfc .hfc-door,html .edition-home .hfc .hfc-poster{background:var(--film-base)!important;border-radius:5px!important}
html .edition-home .hfc .hfc-door::before{background:linear-gradient(0deg,var(--film-base) 2%,color-mix(in srgb,var(--film-base) 72%,transparent) 34%,transparent 85%)!important}
html .edition-home .hfc .hfc-action{background:var(--sp-action)!important;border-color:var(--sp-action)!important;color:var(--sp-action-ink)!important;border-radius:5px!important}
html .edition-home .hfc .hfc-card,html .edition-home .hfc .hfc-demos article{background:var(--sp-paper)!important;border-color:var(--sp-rule)!important;border-radius:7px!important}
html .edition-home .hfc h2,html .edition-home .wrap h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.04em;color:var(--sp-text)}
@media(max-width:759px){
 html .klp.edition-home .edition-opening{min-height:calc(100svh - 58px)}
 html .edition-home .edition-screen{object-position:50% 58%}
 html .edition-home .edition-screen-shade{background:linear-gradient(180deg,color-mix(in srgb, var(--film-base) 47%, transparent),transparent 32%,color-mix(in srgb, var(--film-base) 50%, transparent) 57%,color-mix(in srgb, var(--film-base) 93%, transparent) 90%)}
 html .edition-home .edition-play-row{padding:10px 16px}
 html .edition-home .edition-foreground{display:flex;flex-direction:column;align-items:stretch;gap:15px;padding:64px 16px 16px}
 html .edition-home .edition-opening h1{font-size:clamp(39px,11.8vw,70px)}
 html .edition-home .edition-credit,html .edition-home .edition-prompt figcaption{font-size:9px;margin-bottom:4px;padding:3px 5px}
 html .edition-home .edition-prompt{padding-left:10px}
 html .edition-home .edition-prompt blockquote{font-size:13px}
 html .edition-home .edition-composer{padding:12px}
 html .edition-home .edition-composer form{gap:7px}
 html .edition-home .edition-composer textarea{min-height:51px;field-sizing:content;max-height:112px}
}

@media(min-width:760px){
 html .edition-home .edition-foreground{max-width:1536px;grid-template-columns:minmax(0,1.4fr) minmax(245px,.78fr);gap:28px;padding:clamp(24px,4.5vh,56px) 48px 34px}
 html .edition-home .edition-opening h1{font-size:clamp(56px,6.9vw,119px);letter-spacing:-.07em;line-height:.92;text-wrap:initial;max-width:none}
 html .edition-home .edition-screen{object-position:51% center}
 html .edition-home .edition-screen-shade{background:linear-gradient(180deg,color-mix(in srgb, var(--film-base) 75%, transparent),transparent 25%,transparent 48%,color-mix(in srgb, var(--film-base) 78%, transparent) 79%,var(--film-base)),linear-gradient(90deg,color-mix(in srgb, var(--film-base) 85%, transparent),color-mix(in srgb, var(--film-base) 24%, transparent) 46%,transparent 66%)}
 html .edition-home .edition-prompt{grid-column:2;grid-row:2;align-self:center}
 html .edition-home .edition-composer{grid-column:1;grid-row:2;padding:15px}
 html .edition-home .edition-composer form{grid-template-columns:minmax(0,1fr) auto;gap:8px 10px}
 html .edition-home .edition-composer .edition-field-label,html .edition-home .edition-composer [role=alert]{grid-column:1 / -1}
 html .edition-home .edition-composer textarea{min-height:50px}
 html .edition-home .edition-open-editor{padding-inline:17px;gap:18px}
}
html .klp.edition-home .knb{background:var(--sp-paper)!important;border-color:var(--sp-rule)!important;color:var(--sp-text)!important}
html .klp.edition-home .knb :is(.knb-hi,.knb-hi-h,.knb-x){color:var(--sp-action)!important}
html .klp.edition-home .knb .knb-cta{border-radius:3px;background:var(--sp-action)!important;color:var(--sp-action-ink)!important}
html .klp.edition-home .nav-right .btn{box-shadow:none!important}

html .klp.edition-home .edition-opening::after {
  content:""; position:absolute; inset:10px clamp(9px,1vw,20px); pointer-events:none;
  border:1px solid color-mix(in srgb,var(--set-night-text) 28%,transparent);
}
html .edition-home .edition-play-row,html .edition-home .edition-foreground { position:relative; z-index:1 }
html .edition-home .edition-credit,html .edition-home .edition-prompt figcaption {
  letter-spacing:.12em; background:color-mix(in srgb,var(--film-base) 94%,transparent);
}
html .edition-home .edition-prompt blockquote { background:color-mix(in srgb,var(--film-base) 94%,transparent) }
@media(min-width:760px) {
  html .edition-home .edition-foreground { column-gap:clamp(36px,4vw,72px); padding-bottom:clamp(24px,3vh,36px) }
  html .edition-home .edition-opening h1 { font-kerning:normal; letter-spacing:-.06em; line-height:.96 }
  html .edition-home .edition-play-row { padding-top:22px }
}
@media(max-width:759px) {
  html .klp.edition-home .edition-opening::after { inset:6px; border-color:color-mix(in srgb,var(--set-night-text) 22%,transparent) }
  html .edition-home .edition-foreground { gap:17px }
}

html .klp.edition-home .knb { background:var(--sp-paper)!important; color:var(--sp-muted)!important; border-color:var(--sp-rule)!important; }
html .klp.edition-home .knb :is(.knb-hi,.knb-hi-h,.knb-hi-k,.knb-text,.knb-x) { color:var(--sp-muted)!important; text-shadow:none!important; }
html .klp.edition-home .knb .knb-cta,html .klp.edition-home > nav .nav-right .btn,html .klp.edition-home > nav .nav-cta { background:var(--sp-paper)!important; color:var(--sp-text)!important; box-shadow:inset 0 0 0 1px var(--sp-rule)!important; border-color:transparent!important; }
@media(min-width:760px){
  html .klp.edition-home .edition-opening { width:min(100%,1400px); max-width:1400px; margin:clamp(10px,1.2vw,20px) auto 0; min-height:clamp(560px,55.857vw,782px); height:auto; }
  html .edition-home .edition-screen { object-fit:scale-down; object-position:center; }
  html .edition-home .edition-foreground { padding-inline:clamp(34px,3.6vw,56px); padding-bottom:clamp(40px,4.8vh,56px); }
  html .edition-home .edition-title-block { grid-column: 1 / -1; }
}
@media(max-width:759px){
  html .edition-home .edition-screen { top:0; width:100%; height:clamp(244px,39svh,372px); object-fit:cover; object-position:60% center; }
  html .edition-home .edition-screen-shade { background:linear-gradient(180deg,transparent 29%,var(--film-base) 48%); }
}
/* KINEO-SITE-NOVO-SEM-AZUL-0812 [dono 08/12 15:08, print da home: "tá azul ainda"] — o azul da casa velha (--blue, rgba(41,151,255)) vira o âmbar do Luz de set */
html .klp.edition-home{--blue:var(--sp-action)}
html .klp.edition-home .sec-eyebrow,html .klp.edition-home .link{color:var(--sp-action)!important}
html .klp.edition-home .cmp thead th.us,html .klp.edition-home .cmp td.us{background:color-mix(in srgb,var(--sp-action) 10%,transparent)!important;box-shadow:inset 1px 0 0 color-mix(in srgb,var(--sp-action) 28%,transparent),inset -1px 0 0 color-mix(in srgb,var(--sp-action) 28%,transparent)!important}
html .klp.edition-home .cmp td.us::before{color:var(--sp-action)!important}
@media(max-width:759px){html .klp.edition-home .cmp td.us{box-shadow:inset 2px 0 0 var(--sp-action)!important}}
/* KINEO-SITE-NOVO-SEM-MARINHO-0812 [dono 08/12 15:50, print dos 3 passos e da tabela: "algumas partes ainda nao estao da nossa paleta"]
   html[data-theme="dark"] .klp (mesma força, vem depois) repunha o cartão #10141B, a linha #1F2530 e o --blue #8DB4FF.
   Classe repetida = seletor mais forte que o tema antigo; os rgba(41,151,255) fixos dos passos viram âmbar. */
html .klp.edition-home.edition-home{--s0:var(--sp-base);--card:var(--sp-paper);--card2:var(--sp-base);--s3:var(--sp-paper);--line:color-mix(in srgb,var(--sp-rule) 55%,transparent);--line2:var(--sp-rule);--muted:var(--sp-muted);--muted2:var(--sp-muted);--txt:var(--sp-text);--txt2:var(--sp-text);--blue:var(--sp-action);--blue-soft:color-mix(in srgb,var(--sp-action) 14%,transparent)}
html .klp.edition-home .step::before{color:color-mix(in srgb,var(--sp-text) 5%,transparent)!important}
html .klp.edition-home .step:hover{border-color:color-mix(in srgb,var(--sp-action) 40%,transparent)!important}
html .klp.edition-home .step .n{color:var(--sp-action)!important;background:color-mix(in srgb,var(--sp-action) 11%,transparent)!important;border-color:color-mix(in srgb,var(--sp-action) 30%,transparent)!important}
html .klp.edition-home .sv2 i{background:linear-gradient(90deg,color-mix(in srgb,var(--sp-action) 45%,transparent),color-mix(in srgb,var(--sp-text) 10%,transparent))!important}
html .klp.edition-home .sv3 b{background:var(--sp-action)!important;color:var(--sp-action-ink)!important}
html .klp.edition-home .tile.hot{background:linear-gradient(135deg,color-mix(in srgb,var(--sp-action) 22%,var(--sp-paper)) 0%,var(--sp-paper) 100%)!important;border-color:color-mix(in srgb,var(--sp-action) 45%,transparent)!important}
html .klp.edition-home .tile{--blue:var(--sp-action)}
html .klp.edition-home .bento .promo{border-color:color-mix(in srgb,var(--sp-action) 30%,transparent)!important;background:radial-gradient(120% 90% at 15% 10%,color-mix(in srgb,var(--sp-action) 22%,transparent),transparent 55%),linear-gradient(160deg,var(--sp-paper) 0%,var(--sp-base) 100%)!important}
html .klp.edition-home .hfc-play{background:color-mix(in srgb,var(--sp-base) 85%,transparent)!important}
html .klp.edition-home .ck{background:color-mix(in srgb,var(--sp-action) 13%,transparent)!important;color:var(--sp-action)!important}
html .klp.edition-home .plan.pop .btn-w,html .klp.edition-home .plan .pt{background:var(--sp-action)!important;color:var(--sp-action-ink)!important;border-color:var(--sp-action)!important}
html .klp.edition-home .plan.pop{border-color:var(--sp-action)!important}
html .klp.edition-home .plan:not(.pop) .btn-w{background:transparent!important;color:var(--sp-action)!important;border:1px solid var(--sp-action)!important;box-shadow:none!important}
@media(max-width:759px){html .klp.edition-home .cmp td.us{background:color-mix(in srgb,var(--sp-action) 10%,transparent)!important}html .klp.edition-home .cmp tbody tr:hover td.us{background:color-mix(in srgb,var(--sp-action) 10%,transparent)!important}}
`
