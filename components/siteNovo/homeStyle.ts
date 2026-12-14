export const EDITION_HOME_CSS = `
html .klp.edition-home{--bg:var(--sp-base);--text:var(--sp-text);--muted:var(--sp-muted);--card:var(--sp-paper);--card2:var(--sp-base);--border:var(--sp-rule);--line:var(--sp-rule);--accent:var(--sp-action);--indigo:var(--sp-action);--on-accent:var(--sp-action-ink);background:var(--sp-base)!important;color:var(--sp-text)!important}
html .klp.edition-home>nav{background:var(--sp-base)!important;border-color:var(--sp-rule)!important;color:var(--sp-text)!important;box-shadow:none}
/* A abertura e a âncora de exemplos descontam a mesma barra, incluindo sua borda. */
html .klp.edition-home{--opening-nav:88px;--opening-chrome:calc(var(--opening-nav) + 1px)}
@media(max-width:1200px){html .klp.edition-home{--opening-nav:78px}}
@media(max-width:560px){html .klp.edition-home{--opening-nav:72px}}
html .klp.edition-home>nav .nav-in{min-height:54px;height:var(--opening-nav)}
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
html .klp.edition-home .plan:not(.pop) .pt{display:inline-flex!important;align-self:flex-start!important;align-items:center;width:auto!important;max-width:100%;border-radius:999px!important;padding:6px 13px!important;margin:0 0 12px!important;font-size:11px!important;letter-spacing:.09em!important;line-height:1.15!important;white-space:nowrap}
html .klp.edition-home .plan:not(.pop) .btn-w{background:transparent!important;color:var(--sp-action)!important;border:1px solid var(--sp-action)!important;box-shadow:none!important}
@media(max-width:759px){html .klp.edition-home .cmp td.us{background:color-mix(in srgb,var(--sp-action) 10%,transparent)!important}html .klp.edition-home .cmp tbody tr:hover td.us{background:color-mix(in srgb,var(--sp-action) 10%,transparent)!important}}
/* KINEO-TOPO-CINEMA-0812 [dono 08/12 16:00, print do topo: "precisa ficar excepcional daqueles sites líderes de mercado" + 16:05
   "deixar mais vídeo, menos texto ... Já executa"] — o filme ocupa a tela inteira (sem moldura dupla, sem caixa dentro da caixa),
   grão de película e vinheta por cima, uma frase só em Instrument Serif (2ª linha em itálico), a barra de ideia em vidro no centro e
   o tocar/pausar vira um ícone redondo. Sai o bloco "Original prompt" (texto demais sobre o vídeo). O selo do motor REAL fica. */
html .klp.edition-home .edition-opening{display:flex!important;flex-direction:column;justify-content:flex-end;width:100%!important;max-width:none!important;margin:0!important;min-height:calc(100svh - 64px)!important;height:auto;border-radius:0}
html .klp.edition-home .edition-opening::after{display:none!important}
html .klp.edition-home .edition-opening::before{content:"";position:absolute;inset:-50%;z-index:0;pointer-events:none;opacity:.11;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");animation:kineo-grao 1.2s steps(6) infinite}
@keyframes kineo-grao{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}100%{transform:translate(0,0)}}
@media(prefers-reduced-motion:reduce){html .klp.edition-home .edition-opening::before{animation:none}}
html .klp.edition-home .edition-screen{top:0;height:100%!important;object-fit:cover!important;object-position:50% 55%!important;filter:saturate(1.08) contrast(1.06)}
html .klp.edition-home .edition-screen-shade{background:radial-gradient(120% 90% at 50% 45%,transparent 45%,color-mix(in srgb,var(--film-base) 70%,transparent) 100%),linear-gradient(180deg,color-mix(in srgb,var(--film-base) 55%,transparent) 0%,transparent 22%,transparent 50%,color-mix(in srgb,var(--film-base) 92%,transparent) 100%)!important}
html .edition-home .edition-detail-layer{position:absolute;inset:0;pointer-events:none;visibility:hidden}
html .edition-home .edition-detail-layer[data-ready]{visibility:visible}
html .edition-home .edition-detail-marker{position:absolute;inset:0 auto auto 0;box-sizing:border-box;border:1px solid var(--set-night-action);border-radius:3px}
html .edition-home .edition-detail-panel{position:absolute;top:15%;right:clamp(24px,4vw,90px);width:clamp(162px,20vw,380px);height:auto;aspect-ratio:4/3;border:1px solid var(--set-night-action);border-radius:10px;box-shadow:0 12px 38px #0007}
@media(max-width:759px){html .edition-home .edition-detail-panel{top:auto;bottom:var(--edition-detail-mobile-bottom,42%);right:16px;width:clamp(80px,27vw,124px);border-radius:7px}}
html .klp.edition-home .edition-foreground{display:flex!important;flex-direction:column;align-items:center!important;text-align:center;width:100%;max-width:980px!important;margin:auto auto 0!important;padding:0 24px 12px!important;gap:20px!important}
html .klp.edition-home .edition-title-block{display:flex;flex-direction:column;align-items:center!important}
html .klp.edition-home .edition-credit{background:color-mix(in srgb,var(--film-base) 45%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--set-night-text) 16%,transparent);border-radius:999px;padding:6px 12px!important;font:600 11px/1 Manrope,Arial,sans-serif!important;letter-spacing:.14em!important;color:color-mix(in srgb,var(--set-night-text) 82%,transparent)!important;margin:0 0 18px!important}
html .klp.edition-home .edition-opening h1{font-family:var(--font-cinema),Georgia,serif!important;font-weight:400!important;font-size:clamp(46px,6.2vw,104px)!important;line-height:.95!important;letter-spacing:-.025em!important;text-wrap:balance;text-shadow:0 2px 40px rgba(0,0,0,.45)}
html .klp.edition-home .edition-opening h1 span{display:block;font-style:italic;color:color-mix(in srgb,var(--set-night-text) 78%,var(--set-night-action))}
html .klp.edition-home .edition-promise{margin:14px 0 0;max-width:680px;font:500 clamp(14px,1.25vw,17px)/1.45 Manrope,Arial,sans-serif;color:color-mix(in srgb,var(--set-night-text) 90%,transparent);text-shadow:0 1px 18px rgba(0,0,0,.72)}
html .klp.edition-home .edition-composer{width:min(720px,100%);background:color-mix(in srgb,var(--film-base) 42%,transparent)!important;-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1px solid color-mix(in srgb,var(--set-night-text) 18%,transparent)!important;border-radius:16px!important;padding:8px!important;box-shadow:0 30px 80px -30px rgba(0,0,0,.8)}
html .klp.edition-home .edition-composer form{display:flex!important;align-items:center;gap:8px!important}
html .klp.edition-home .edition-composer [role=alert]{order:3;flex-basis:100%;margin:0;color:var(--set-night-text);font-size:13px}
html .klp.edition-home .edition-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
html .klp.edition-home .edition-composer textarea{flex:1;min-width:0;min-height:52px!important;max-height:96px;overflow-y:auto;resize:none!important;background:transparent!important;border:0!important;color:var(--set-night-text)!important;font:500 17px/1.4 Manrope,Arial,sans-serif!important;padding:14px 12px!important;text-align:left}
html .klp.edition-home .edition-composer textarea:focus-visible{outline:none}
html .klp.edition-home .edition-composer:focus-within{border-color:color-mix(in srgb,var(--set-night-action) 60%,transparent)!important}
html .klp.edition-home .edition-composer textarea::placeholder{color:color-mix(in srgb,var(--set-night-text) 55%,transparent)!important}
html .klp.edition-home .edition-open-editor{border-radius:11px!important;min-height:52px!important;padding:0 20px!important;gap:12px;white-space:nowrap;font:700 15px Manrope,Arial,sans-serif!important}
html .klp.edition-home .edition-free-note{margin:-6px 0 0;max-width:680px}
html .klp.edition-home .edition-free-note .hfc-ideia-gratis{margin:0;font:600 13px/1.4 Manrope,Arial,sans-serif;color:color-mix(in srgb,var(--set-night-text) 82%,transparent);text-shadow:0 1px 14px rgba(0,0,0,.78)}
html .klp.edition-home .edition-play-row{position:absolute!important;right:clamp(16px,3vw,40px);bottom:clamp(16px,3vh,32px);padding:0!important;z-index:2}
html .klp.edition-home .edition-play-row :is(button,a){display:grid;place-items:center;width:44px;height:44px;min-height:44px!important;padding:0!important;border-radius:999px!important;background:color-mix(in srgb,var(--film-base) 45%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--set-night-text) 22%,transparent)!important;color:var(--set-night-text)!important}
html .klp.edition-home .edition-play-row svg{width:14px;height:14px;fill:currentColor}
html .klp.edition-home .edition-extra{position:relative;z-index:1;background:transparent!important;padding:0 24px clamp(28px,5vh,64px)!important;display:flex;flex-direction:column;align-items:center;text-align:center}
html .klp.edition-home .edition-extra summary{color:color-mix(in srgb,var(--set-night-text) 75%,transparent)!important;font:600 13px Manrope,Arial,sans-serif}
html .klp.edition-home .edition-extra button{background:color-mix(in srgb,var(--film-base) 45%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--set-night-text) 18%,transparent)!important;border-radius:999px!important;color:var(--set-night-text)!important;font:600 13px Manrope,Arial,sans-serif}
@media(max-width:759px){
 html .klp.edition-home .edition-opening{min-height:calc(100svh - 58px)!important}
 html .klp.edition-home .edition-screen{object-position:55% 50%!important}
 html .klp.edition-home .edition-foreground{padding:0 16px 10px!important;gap:14px!important}
 html .klp.edition-home .edition-opening h1{font-size:clamp(38px,11.2vw,60px)!important}
 html .klp.edition-home .edition-promise{margin:10px 0 0;font-size:14px;line-height:1.4}
 html .klp.edition-home .edition-composer form{flex-wrap:wrap}
 html .klp.edition-home .edition-composer textarea{flex-basis:100%;font-size:16px!important;padding:12px 10px!important}
 html .klp.edition-home .edition-open-editor{flex:1;justify-content:center}
 html .klp.edition-home .edition-free-note{margin:-4px 0 0}
 html .klp.edition-home .edition-free-note .hfc-ideia-gratis{font-size:12px}
 html .klp.edition-home .edition-extra{padding:0 16px 22px!important}
 html .klp.edition-home .edition-play-row{top:14px;bottom:auto}
}

/* The ChatGPT entry shares the opening with the film composer. */
html .klp.edition-home .edition-opening{
 min-height:calc(100vh - var(--opening-offset,var(--opening-chrome)))!important;
 min-height:calc(100dvh - var(--opening-offset,var(--opening-chrome)))!important;
 padding-top:70px;
}
html .klp.edition-home .edition-foreground{position:static;gap:12px!important}
html .klp.edition-home .edition-foreground > :not(.edition-plugin-card){position:relative;z-index:1}
html .klp.edition-home .edition-foreground > .edition-composer{z-index:2}
html .klp.edition-home .edition-plugin-card{position:absolute;top:19%;right:clamp(24px,4vw,90px);z-index:3;width:min(260px,19vw);padding:17px;display:grid;gap:9px;justify-items:start;text-align:left;color:var(--set-night-text);background:color-mix(in srgb,var(--film-base) 80%,transparent);border:1px solid color-mix(in srgb,var(--set-night-text) 32%,transparent);border-radius:16px;backdrop-filter:blur(12px);box-shadow:0 16px 36px #0006}
html .klp.edition-home .edition-plugin-card h2{display:flex;align-items:center;gap:9px;font-size:15px;font-weight:750;letter-spacing:-.01em;margin:0}
html .klp.edition-home .edition-plugin-card img{width:22px;height:22px;border-radius:4px;background:#fff;padding:3px}
html .klp.edition-home .edition-plugin-card p{margin:0;font-size:13px;line-height:1.4}
html .klp.edition-home .edition-plugin-link{box-sizing:border-box;display:inline-flex;justify-content:center;align-items:center;gap:7px;min-height:44px;border:1px solid color-mix(in srgb,var(--set-night-text) 40%,transparent);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;line-height:1.15;text-align:center;color:inherit;text-decoration:none;background:transparent}
html .klp.edition-home .edition-plugin-link:hover{background:color-mix(in srgb,var(--set-night-text) 13%,transparent)}
html .klp.edition-home .edition-social-proof{display:flex;align-items:center;justify-content:center;gap:4px 9px;flex-wrap:wrap;color:var(--set-night-text);font:600 12px/1.45 Manrope,system-ui,sans-serif}
html .klp.edition-home .edition-social-proof > span{color:inherit;text-shadow:0 1px 12px #000a}
html .klp.edition-home .edition-extra{padding:3px 16px 30px!important}
html .klp.edition-home .edition-extra .hfc-ideia-chips{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:0}
html .klp.edition-home .edition-extra .hfc-ideia-chips>button{min-height:38px;padding:6px 11px;line-height:1.15}
@media(max-width:1000px){
 html .klp.edition-home .edition-plugin-card{position:relative;inset:auto;width:min(720px,100%);padding:9px 11px;gap:3px;grid-template-columns:minmax(0,1fr) auto;align-items:center}
 html .klp.edition-home .edition-plugin-card h2{font-size:13px}
 html .klp.edition-home .edition-plugin-card p{font-size:12px;grid-column:1}
 html .klp.edition-home .edition-plugin-link{grid-column:2;grid-row:1/span 2;max-width:126px;font-size:12px}
}
@media(max-width:759px){
 html .klp.edition-home .edition-foreground{gap:9px!important}
 html .klp.edition-home .edition-extra{padding:4px 16px 20px!important}
 html .klp.edition-home .edition-extra .hfc-ideia-chips>button{font-size:12px;min-height:36px}
}

html .klp.edition-home .edition-plugin-scene{min-width:0;text-align:left}
html .klp.edition-home .edition-plugin-scene p{margin:0 0 3px;color:color-mix(in srgb,var(--set-night-text) 70%,transparent);font-size:11px;letter-spacing:.08em;text-transform:uppercase}
html .klp.edition-home .edition-plugin-scene span{display:block;font:650 12px/1.35 ui-monospace,Consolas,monospace}
html .klp.edition-home [data-plugin-layout=console] .edition-plugin-card{width:min(296px,22vw);padding:14px;gap:12px;border-radius:12px;border-color:#addace80;background:linear-gradient(135deg,#14252b9c,#101a21cf);box-shadow:0 18px 40px #0006,0 1px 0 #c0e9e333 inset}
html .klp.edition-home [data-plugin-layout=console] .edition-plugin-scene{width:100%;padding:9px 10px;background:#0a162188;border-inline-start:2px solid #a9daca;box-sizing:border-box;border-radius:3px}
html .klp.edition-home [data-plugin-layout=console] .edition-plugin-scene span{animation:edition-plugin-reveal .8s steps(24,end) both}
@keyframes edition-plugin-reveal{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@media(prefers-reduced-motion:reduce){html .klp.edition-home [data-plugin-layout=console] .edition-plugin-scene span{animation:none}}
html .klp.edition-home .edition-plugin-choices{display:flex;gap:14px;padding:0 8px;margin-bottom:4px;border-bottom:1px solid #c0e9e34d}
html .klp.edition-home .edition-plugin-choices button{min-height:40px;padding:0 6px;color:var(--set-night-text);border:0;border-bottom:2px solid transparent;background:transparent;font-size:13px}
html .klp.edition-home .edition-plugin-choices button[aria-pressed=true]{border-bottom-color:var(--set-night-action);font-weight:700}
html .klp.edition-home [data-plugin-layout=tabs] .edition-plugin-card{position:relative;inset:auto;width:100%;border:0;box-shadow:none;background:transparent;backdrop-filter:none;padding:7px 9px;gap:7px;grid-template-columns:minmax(0,1fr) auto;align-items:center}
html .klp.edition-home [data-plugin-layout=tabs] .edition-plugin-link{grid-column:2;grid-row:1/span 2}
html .klp.edition-home [data-plugin-layout=caption] .edition-foreground{z-index:auto}
html .klp.edition-home [data-plugin-layout=caption] .edition-plugin-card{top:auto;bottom:21px;right:clamp(68px,6vw,120px);width:min(435px,30vw);gap:2px 10px;padding:7px 8px 7px 12px;border-radius:9px;border-color:#addace75;background:#101b21b8;grid-template-columns:minmax(0,1fr) auto;align-items:center}
html .klp.edition-home [data-plugin-layout=caption] .edition-plugin-card h2{font-size:12px}
html .klp.edition-home [data-plugin-layout=caption] .edition-plugin-link{grid-column:2;grid-row:1/span 2}
@media(min-width:1001px) and (max-width:1535px){
 html .klp.edition-home [data-plugin-layout=caption] .edition-plugin-card{top:24px;right:24px;bottom:auto;width:min(428px,40vw)}
 html .klp.edition-home [data-plugin-layout=caption]{padding-top:145px}
}
@media(max-width:1000px){
 html .klp.edition-home [data-plugin-layout=console] .edition-plugin-card,html .klp.edition-home [data-plugin-layout=caption] .edition-plugin-card{position:relative;inset:auto;width:min(720px,100%);padding:8px 10px;gap:4px 8px}
 html .klp.edition-home [data-plugin-layout=console] .edition-plugin-scene{grid-column:1;padding:4px 6px}
}
/* Equal side tracks keep the public menu on the same axis as Film / Cartoon. */
@media(min-width:1321px){
  html .klp.edition-home>nav .nav-in{grid-template-columns:1fr auto 1fr}
  html .klp.edition-home>nav .nav-right{justify-self:end}
  html .klp.edition-home>nav .logo{justify-self:start}
}
html .klp.edition-home .price .plan{padding-top:28px;transform:none}
html .klp.edition-home .price .plan .pt{
  position:static;transform:none;display:inline-flex;align-self:flex-start;
  padding:6px 13px;margin:0 0 12px;border-radius:999px;
  font-size:11px;letter-spacing:.09em;line-height:1.15;
}
html .klp.edition-home .price .plan:not(.pop) .pt{
  color:var(--sp-text)!important;background:var(--sp-paper)!important;
  box-shadow:inset 0 0 0 1px var(--sp-rule);
}
html .klp.edition-home .price .plan .nm{margin-top:0}
html .klp.edition-home .price .plan .btn-w{height:54px;transform:none}
`
