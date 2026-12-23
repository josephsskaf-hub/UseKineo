export const FOOTER_PRESENTATION_CSS = `
 .kineo-footer{max-width:1200px;margin-inline:auto}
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
 html .kineo-footer.kineo-footer[data-home]{max-width:none;margin:0!important;padding:clamp(36px,7vh,80px) clamp(20px,3.6vw,72px) 40px!important;border:0!important;background:#050607!important;color:rgba(226,232,236,.72)!important;--muted:rgba(226,232,236,.72);--text:#eef1f3;font-family:Manrope,Arial,sans-serif;font-size:15px!important;display:grid;grid-template-columns:minmax(260px,1fr) minmax(0,2.2fr);gap:40px clamp(40px,6vw,120px)}
 html .kineo-footer[data-home]>div:first-child{text-align:start!important;margin:0!important}
 html .kineo-footer[data-home]>div:first-child a{font-size:clamp(34px,3vw,54px)!important;font-weight:600!important;letter-spacing:-.05em}
 html .kineo-footer[data-home]>div:first-child p{margin:10px 0 0!important;font-size:17px;line-height:1.4}
 html .kineo-footer[data-home] .footer-navigation{display:block!important;max-width:none!important;margin:0!important}
 html .kineo-footer[data-home] .footer-group{border:0;border-bottom:1px solid rgba(255,255,255,.12);border-radius:0;padding:0;background:none}
 html .kineo-footer[data-home] .footer-group summary{min-height:58px}
 html .kineo-footer[data-home] .footer-group summary h2{font-size:20px!important;font-weight:500!important;letter-spacing:-.025em!important;text-transform:none!important}
 html .kineo-footer[data-home] .footer-group ul{padding:2px 0 22px!important;columns:3 200px;column-gap:32px}
 html .kineo-footer[data-home] .footer-group li{break-inside:avoid}
 html .kineo-footer[data-home] .footer-group .footer-sublist ul{columns:auto;padding:0!important}
 html .kineo-footer[data-home]>div:not(:first-child){grid-column:1/-1;margin:0!important;justify-content:flex-start!important;text-align:start!important}
 html .kineo-footer[data-home]>div:last-of-type>div{justify-content:flex-start!important}
 html .kineo-footer[data-home] p{font-size:15px!important}
 @media(max-width:860px){html .kineo-footer.kineo-footer[data-home]{grid-template-columns:minmax(0,1fr);gap:30px}}
`
