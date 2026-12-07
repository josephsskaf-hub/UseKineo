export const SALVIA_HOME_CSS = `
html .klp.sage-home{--bg:var(--sp-base);--text:var(--sp-text);--muted:var(--sp-muted);--card:var(--sp-paper);--card2:var(--sp-base);--border:var(--sp-rule);--line:var(--sp-rule);--accent:var(--sp-action);--indigo:var(--sp-action);--on-accent:var(--sp-action-ink);background:var(--sp-base)!important;color:var(--sp-text)!important}
html .klp.sage-home>nav{background:var(--sp-base)!important;border-color:var(--sp-rule)!important;color:var(--sp-text)!important;box-shadow:none}
html .klp.sage-home>nav .nav-in{min-height:54px}
html .klp.sage-home>nav a:not(.btn){color:var(--sp-text)!important}
html .klp.sage-home>nav .mk{color:var(--sp-action)!important}
html .klp.sage-home>nav .btn,html .klp.sage-home>nav .nav-cta{background:var(--sp-action)!important;color:var(--sp-action-ink)!important;border-radius:4px!important}
html .klp.sage-home .sage-opening{position:relative;isolation:isolate;display:grid;grid-template-rows:auto 1fr auto;min-height:calc(100svh - 65px);overflow:hidden;background:var(--film-base);color:var(--pearl);padding:0}
html .sage-home .sage-screen,html .sage-home .sage-screen-shade{position:absolute;z-index:-1;inset:0;width:100%;height:100%}
html .sage-home .sage-screen{object-fit:cover;object-position:50% 62%}
html .sage-home .sage-screen-shade{background:linear-gradient(90deg,#081211ca,transparent 85%),linear-gradient(0deg,#081211db,transparent 66%)}
html .sage-home .sage-play-row{display:flex;justify-content:flex-end;padding:16px clamp(16px,4vw,76px)}
html .sage-home .sage-play-row :is(button,a){min-height:44px;padding:8px 13px;font:700 13px/1.2 Manrope,Arial,sans-serif;border-radius:4px;border:1px solid var(--night-line);background:var(--film-base);color:var(--pearl);cursor:pointer}
html .sage-home .sage-foreground{width:100%;max-width:1590px;margin:auto auto 0;padding:32px clamp(16px,4vw,76px) clamp(32px,6vh,72px);display:grid;grid-template-columns:1.25fr 1fr;column-gap:clamp(44px,6vw,112px);row-gap:28px;align-items:end}
html .sage-home .sage-title-block{grid-column:1;grid-row:1}
html .sage-home .sage-credit,html .sage-home .sage-prompt figcaption{color:var(--sage-leaf);background:var(--film-base);width:fit-content;margin:0 0 8px;padding:4px 7px;font:800 11px/1.25 Manrope,Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase}
html .sage-home .sage-opening h1{font:400 clamp(64px,5.7vw,110px)/.93 Georgia,serif;letter-spacing:-.058em;margin:0;color:var(--pearl);text-wrap:balance}
html .sage-home .sage-opening h1 span{display:block}
html .sage-home .sage-prompt{grid-column:1;grid-row:2;margin:0;max-width:51ch;padding-left:14px;border-left:1px solid var(--sage-leaf)}
html .sage-home .sage-prompt blockquote{font:500 16px/1.5 Manrope,Arial,sans-serif;background:var(--film-base);color:var(--pearl);padding:4px 7px;margin:0}
html .sage-home .sage-composer{grid-column:2;grid-row:1 / 3;background:var(--sp-paper);color:var(--sp-text);border:1px solid var(--sp-rule);border-radius:5px;padding:18px}
html .sage-home .sage-composer form{display:grid;gap:10px;margin:0}
html .sage-home .sage-field-label{display:flex;justify-content:space-between;align-items:center}
html .sage-home .sage-field-label label{font-size:14px;font-weight:800}
html .sage-home .sage-field-label button{min-height:44px;margin-block:-5px;padding:0;background:transparent;border:0;text-decoration:underline;text-underline-offset:3px;font:700 12px Manrope,Arial,sans-serif;color:var(--sp-muted)}
html .sage-home .sage-composer textarea{width:100%;resize:vertical;min-height:68px;color:var(--sp-text);background:var(--sp-base);border:1px solid var(--sp-rule);padding:10px;border-radius:3px;font:500 16px/1.4 Manrope,Arial,sans-serif}
html .sage-home .sage-composer textarea::placeholder{color:var(--sp-muted)}
html .sage-home .sage-open-editor{border:0;border-radius:3px;min-height:44px;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:var(--sp-action);color:var(--sp-action-ink);font:800 14px Manrope,Arial,sans-serif}
html .sage-home .sage-opening :focus-visible{outline:2px solid currentcolor;outline-offset:3px}
html .sage-home .sage-extra{background:var(--sp-base);color:var(--sp-muted);padding:6px clamp(16px,4vw,76px)}
html .sage-home .sage-extra summary{min-height:44px;align-content:center;cursor:pointer;color:var(--sp-text)}
html .sage-home .sage-extra button{color:var(--sp-text);background:var(--sp-paper);border:1px solid var(--sp-rule);border-radius:3px;padding:8px 12px;min-height:44px}
html .sage-home .hfc{color:var(--sp-text);background:var(--sp-base)}
html .sage-home .hfc h2,html .sage-home .wrap h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.04em;color:var(--sp-text)}
@media(max-width:759px){
 html .klp.sage-home .sage-opening{min-height:calc(100svh - 58px)}
 html .sage-home .sage-screen{object-position:50% 58%}
 html .sage-home .sage-screen-shade{background:linear-gradient(180deg,#07110f77,transparent 32%,#07110f80 57%,#07110fee 90%)}
 html .sage-home .sage-play-row{padding:10px 16px}
 html .sage-home .sage-foreground{display:flex;flex-direction:column;align-items:stretch;gap:15px;padding:64px 16px 16px}
 html .sage-home .sage-opening h1{font-size:clamp(39px,11.8vw,70px)}
 html .sage-home .sage-credit,html .sage-home .sage-prompt figcaption{font-size:9px;margin-bottom:4px;padding:3px 5px}
 html .sage-home .sage-prompt{padding-left:10px}
 html .sage-home .sage-prompt blockquote{font-size:13px}
 html .sage-home .sage-composer{padding:12px}
 html .sage-home .sage-composer form{gap:7px}
 html .sage-home .sage-composer textarea{min-height:51px}
}

@media(min-width:760px){
 html .sage-home .sage-foreground{max-width:1536px;grid-template-columns:minmax(0,1.4fr) minmax(245px,.78fr);gap:28px;padding:160px 48px 34px}
 html .sage-home .sage-opening h1{font-size:clamp(56px,6.9vw,119px);letter-spacing:-.07em;line-height:.92;text-wrap:initial;max-width:none}
 html .sage-home .sage-screen{object-position:51% center}
 html .sage-home .sage-screen-shade{background:linear-gradient(180deg,#050b0cbf,transparent 25%,transparent 48%,#050c0cc7 79%,#091313),linear-gradient(90deg,#050c0cd9,#050c0c3d 46%,transparent 66%)}
 html .sage-home .sage-prompt{grid-column:2;grid-row:2;align-self:center}
 html .sage-home .sage-composer{grid-column:1;grid-row:2;padding:15px}
 html .sage-home .sage-composer form{grid-template-columns:minmax(0,1fr) auto;gap:8px 10px}
 html .sage-home .sage-composer .sage-field-label,html .sage-home .sage-composer [role=alert]{grid-column:1 / -1}
 html .sage-home .sage-composer textarea{min-height:50px}
 html .sage-home .sage-open-editor{padding-inline:17px;gap:18px}
}
html .klp.sage-home .knb{background:var(--sp-paper)!important;border-color:var(--sp-rule)!important;color:var(--sp-text)!important}
html .klp.sage-home .knb :is(.knb-hi,.knb-hi-h,.knb-x){color:var(--sp-action)!important}
html .klp.sage-home .knb .knb-cta{border-radius:3px;background:var(--sp-action)!important;color:var(--sp-action-ink)!important}
html .klp.sage-home .nav-right .btn{box-shadow:none!important}

`
