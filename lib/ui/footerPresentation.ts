export const FOOTER_PRESENTATION_CSS = `
 .kineo-footer{max-width:1200px;margin-inline:auto}
 .kineo-footer .kf-links,.kineo-footer .kf-links ul{list-style:none;margin:0;padding:0}
 .kineo-footer .kf-links li{margin-bottom:7px}
 .kineo-footer .kf-links a{color:var(--muted);text-decoration:none}
 .kineo-footer .footer-group{border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:var(--card);min-width:0}
 .kineo-footer .footer-group summary{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none;min-height:28px;color:var(--text)}
 .kineo-footer .footer-group summary::-webkit-details-marker{display:none}
 .kineo-footer .footer-group summary:after{content:'+';font-size:20px;color:var(--muted)}
 .kineo-footer .footer-group[open] summary:after{content:'−'}
 .kineo-footer .footer-group summary h2{margin:0!important;color:inherit!important;font-size:12px!important}
 .kineo-footer .footer-group ul{padding-top:14px!important}
 .kineo-footer .footer-group .footer-sublist ul{padding-top:4px!important}
 .kineo-footer .footer-group a{display:block;padding-block:6px;line-height:1.55}
 .kineo-footer a:hover{color:var(--text)!important}
 .kineo-footer summary:focus-visible,.kineo-footer a:focus-visible{outline:2px solid #85baff;outline-offset:4px;border-radius:4px}
 @media(max-width:600px){.kineo-footer .footer-navigation{grid-template-columns:1fr!important;gap:10px!important}.kineo-footer .footer-group summary{min-height:34px}}
 /* Home e conector: sempre escuro, com as próprias cores. O tema claro guardado no navegador não muda nada aqui. */
 html .kineo-footer.kineo-footer[data-home]{--sp-base:#050607;--sp-paper:#050607;--sp-text:#eef1f3;--sp-muted:rgba(226,232,236,.72);--sp-rule:rgba(255,255,255,.2);--sp-action:#f3b66a;--bg:#050607;--card:#050607;--text:#eef1f3;--muted:rgba(226,232,236,.72);--border:rgba(255,255,255,.2);--g:clamp(18px,3.2vw,64px);color-scheme:dark;max-width:none;margin:0;padding:clamp(34px,6vh,64px) var(--g) 34px;border:0!important;background:#050607!important;color:var(--muted)!important;font:400 15px/1.5 Manrope,Arial,sans-serif;text-align:start}
 html .kineo-footer.kineo-footer[data-home] *{box-sizing:border-box}
 html .kineo-footer.kineo-footer[data-home] a{text-decoration:none}
 html .kineo-footer.kineo-footer[data-home] :is(a,summary):focus-visible{outline:2px solid #f3b66a!important;outline-offset:4px;border-radius:4px}
 html .kineo-footer.kineo-footer[data-home] .kf-topo{display:flex;align-items:center;flex-wrap:wrap;gap:18px clamp(28px,4vw,80px)}
 html .kineo-footer.kineo-footer[data-home] .kf-marca{display:inline-flex;align-items:center;gap:8px;color:#eef1f3!important;font-size:34px;font-weight:600;line-height:1;letter-spacing:-.05em}
 html .kineo-footer.kineo-footer[data-home] .kineo-bolt{color:#f3b66a!important}
 html .kineo-footer.kineo-footer[data-home] .kf-menu{flex:1;display:flex;flex-wrap:wrap;gap:0 clamp(20px,2.2vw,42px)}
 html .kineo-footer.kineo-footer[data-home] .kf-menu a{display:inline-flex;align-items:center;min-height:44px;color:#eef1f3;font-size:17px;font-weight:500;letter-spacing:-.02em}
 html .kineo-footer.kineo-footer[data-home] .kf-topo select{min-height:44px!important;max-width:none!important;padding:0 12px!important;font:500 15px Manrope,Arial,sans-serif!important;color:#eef1f3!important;background:#050607!important;border-color:rgba(255,255,255,.2)!important}
 html .kineo-footer.kineo-footer[data-home] .kf-guias{margin-top:clamp(20px,3.4vh,34px);border-block:1px solid rgba(255,255,255,.12)}
 html .kineo-footer.kineo-footer[data-home] .kf-guias summary{display:flex;align-items:center;gap:12px;min-height:56px;cursor:pointer;list-style:none;color:var(--muted);font-size:16px}
 html .kineo-footer.kineo-footer[data-home] .kf-guias summary::-webkit-details-marker{display:none}
 html .kineo-footer.kineo-footer[data-home] .kf-guias summary::after{content:'+';margin-inline-start:auto;font-size:24px;font-weight:300}
 html .kineo-footer.kineo-footer[data-home] .kf-guias[open] summary::after{content:'−'}
 html .kineo-footer.kineo-footer[data-home] .kf-guias summary:hover{color:#eef1f3}
 html .kineo-footer.kineo-footer[data-home] .kf-guias section{padding:10px 0 26px}
 html .kineo-footer.kineo-footer[data-home] .kf-guias h2{margin:0 0 8px;color:#eef1f3;font:600 20px/1.2 Manrope,Arial,sans-serif;letter-spacing:-.03em}
 html .kineo-footer.kineo-footer[data-home] .kf-guias section>ul{columns:4 230px;column-gap:36px}
 html .kineo-footer.kineo-footer[data-home] .kf-guias li{break-inside:avoid;margin:0!important}
 html .kineo-footer.kineo-footer[data-home] .kf-guias li a{display:block;padding-block:6px}
 html .kineo-footer.kineo-footer[data-home] .kf-legal{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px 48px;padding-top:clamp(20px,3.4vh,34px);font-size:14px}
 html .kineo-footer.kineo-footer[data-home] .kf-legal>div:first-child>div:not([style*="font-weight"]){justify-content:flex-start!important}
 html .kineo-footer.kineo-footer[data-home] .kf-legal p{font-size:14px!important}
 html .kineo-footer.kineo-footer[data-home] .kf-selos{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap}
 html .kineo-footer.kineo-footer[data-home] .kf-selos img{display:block;opacity:.7}
 @media(max-width:860px){html .kineo-footer.kineo-footer[data-home] .kf-topo{display:grid;grid-template-columns:1fr auto}html .kineo-footer.kineo-footer[data-home] .kf-menu{grid-column:1/-1;grid-row:2;display:grid;grid-template-columns:1fr 1fr;gap:0 20px}html .kineo-footer.kineo-footer[data-home] .kf-legal :is(a,button){display:inline-flex;align-items:center;min-height:44px}html .kineo-footer.kineo-footer[data-home] .kf-legal span[aria-hidden]{display:none}html .kineo-footer.kineo-footer[data-home] .kf-guias li a{padding-block:10px}}
`
