// A cor, a letra e as formas da home (components/homeZero) nas páginas que já convertem: /faceless-video-generator, /partners,
// /business e /ai-kids-cartoon-videos. Só pintura: nenhuma regra daqui muda tamanho de letra, margem ou ordem, então a caixa de
// escrever e o botão ficam onde estavam. A home é sempre escura, e estas telas também: quem guardou o tema claro vê o mesmo.
// Entra pelo <style> da página, com data-pintura="casa" no <main>.
const P = '[data-pintura=casa]'
export const PINTURA_DA_CASA_CSS = `
html:has(${P}),html:has(${P}) body{--bg:#050607!important;--card:#0f1214!important;--card2:#161a1d!important;--text:#eef1f3!important;--text2:#cdd3d7!important;--muted:#a9b1b6!important;--muted2:#cdd3d7!important;--border:rgba(255,255,255,.1)!important;--border2:rgba(255,255,255,.2)!important;--accent:#f3b66a!important;--indigo:#f3b66a!important;--on-accent:#0a0d0f!important;--accent-soft:rgba(243,182,106,.12)!important;--sh-card:none!important;--sh-card-h:none!important;--sh-cta:none!important;color-scheme:dark;background:#050607!important}
html ${P}.kug{--bg:#050607;--card:#0f1214;--card2:#161a1d;--line:rgba(255,255,255,.1);--txt:#eef1f3;--txt2:#cdd3d7;--muted:#a9b1b6;--blue:#f3b66a;--blue-ink:#f3b66a;--blue-soft:rgba(243,182,106,.12);--on-blue:#0a0d0f;--wash:transparent;--sh:none;background:#050607!important;color:#eef1f3}
html ${P}:is(.partners-page,.kbz,.pinta-faceless){background:#050607!important;color:#eef1f3!important}
html ${P} :is(h1,h2){text-wrap:balance}
html ${P} :is(h1,h2,h3){font-family:inherit!important;font-weight:600!important;letter-spacing:-.04em!important;color:#eef1f3!important}
/* Selo em cima do título: só a palavra, sem moldura. A altura continua a de antes. */
html ${P} :is(.kug-eyebrow,.kbz-eyebrow,.pinta-selo,.partners-hero>:first-child){background:none!important;border-color:transparent!important;color:#a9b1b6!important;text-transform:none!important;letter-spacing:-.01em!important;font-weight:500!important;padding-inline:0!important}
/* Botões: cápsula âmbar, sem brilho */
html ${P} :is(.kug-cta,.kbz-btn,.partners-primary){border-radius:999px!important;box-shadow:none!important}
html ${P} :is(form button[type=submit],.pinta-botao){background:#f3b66a!important;color:#0a0d0f!important;border-color:transparent!important;border-radius:999px!important}
html ${P} .kug-cta{background:#f3b66a!important;color:#0a0d0f!important}
/* Cartões: superfície lisa, canto grande, sem borda aparente nem sombra */
html ${P} :is(.kug-card,.kug-steps li,.kug-summary,.kbz-step,.kbz-plan,.kbz-buy,.kbz-dfy-card,.partners-card){border-color:transparent!important;border-radius:24px!important;box-shadow:none!important}
html ${P} :is(.kbz-faq details){border-radius:18px;border-color:transparent}
html ${P} textarea{background:#0b0e10!important;border-color:rgba(255,255,255,.22)!important;color:#eef1f3!important;border-radius:20px!important}
html ${P} :is(a,button,textarea,input,summary):focus-visible{outline:2px solid #f3b66a!important;outline-offset:4px}
${P} [data-chatgpt-cita-0712],${P} [data-kineo="chatgpt-cita-0712"]{background:#0f1214!important;border-color:transparent!important;border-radius:24px!important}
/* A barra da home por cima do respiro que já existia: nada desce. */
.pinta-faceless{position:relative}
html .pinta-faceless>.kpl-topo.klp{position:absolute;inset:0 0 auto;z-index:20;min-height:0!important;background:none!important}
/* No topo da página a barra é transparente, como na home, e o selo aparece embaixo dela. */
html .pinta-faceless.pinta-faceless>.kpl-topo.klp.edition-home:has(.hz)>nav:not([data-hz]){background:transparent!important;border-color:transparent!important}
.pinta-faceless>.kpl-topo>.hz{display:block;height:0;overflow:hidden}
/* /faceless-video-generator: as cores estão escritas nos elementos (hex no servidor, rgb no navegador) */
html .pinta-faceless :is([style*="background:#161618"],[style*="background: rgb(22, 22, 24)"],[style*="background:#101012"],[style*="background: rgb(16, 16, 18)"]){background:#0f1214!important;border-color:transparent!important;border-radius:24px!important}
html .pinta-faceless #faceless-video-generator-form{background:#0f1214!important;border-color:transparent!important;border-radius:26px!important}
html .pinta-faceless :is([style*="color:#86868b"],[style*="color: rgb(134, 134, 139)"]){color:#a9b1b6!important}
html .pinta-faceless :is([style*="color:#2997ff"],[style*="color: rgb(41, 151, 255)"]){color:#f3b66a!important}
`
