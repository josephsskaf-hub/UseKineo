// KINEO-SITE-NOVO-SEM-AZUL-GLOBAL-0812 [dono 08/12 15:08 "tá azul ainda ... Precisa arrumar tudo"; 15:45 "me deixa impecável sem erros"]
// ~190 telas antigas (checkout cancelado/sucesso, conta, ferramentas) pintam o azul da casa velha (#2997ff, rgba(41,151,255), #5cb3ff)
// em style inline. Com o site novo ligado ('all' ou a chave antiga), esta folha única troca esse azul pelo âmbar do Luz de set
// (#f0a44a no escuro, #9a5207 no claro), sem mexer em tela nenhuma. Chave em 'off'/'internal': 0 bytes (ver app/layout.tsx).
export const SEM_AZUL_GLOBAL_CSS = `
html{--kn-amber:#f0a44a;--kn-amber-ink:#1a1208;--kn-amber-soft:rgba(240,164,74,.09);--kn-amber-line:rgba(240,164,74,.32)}
html[data-theme='light']{--kn-amber:#9a5207;--kn-amber-ink:#fff8ee;--kn-amber-soft:rgba(154,82,7,.08);--kn-amber-line:rgba(154,82,7,.3)}
:root,html[data-theme]{--indigo:var(--kn-amber);--indigo-light:var(--kn-amber);--purple:var(--kn-amber);--purple-light:var(--kn-amber)}
[style*="color: rgb(41, 151, 255)"],[style*="color: rgb(92, 179, 255)"],[style*="color: rgb(98, 179, 255)"],[style*="color: #2997ff"],[style*="color:#2997ff"],[style*="color: #5cb3ff"],[style*="color:#5cb3ff"],[style*="color: #62b3ff"],[style*="color:#62b3ff"],[style*="color: #8cc6ff"],[style*="color: #8ecbff"]{color:var(--kn-amber)!important}
[style*="rgba(41,151,255"],[style*="rgba(41, 151, 255"],[style*="rgba(98,179,255"],[style*="rgba(98, 179, 255"]{border-color:var(--kn-amber-line)!important;background-color:var(--kn-amber-soft)!important}
[style*="solid rgb(41, 151, 255)"],[style*="solid #2997ff"],[style*="solid #5cb3ff"],[style*="border-color: #2997ff"]{border-color:var(--kn-amber)!important}
[style*="linear-gradient(135deg, #2997ff"],[style*="linear-gradient(135deg,#2997ff"],[style*="background: #2997ff"],[style*="background:#2997ff"],[style*="background-color: #2997ff"],[style*="background: rgb(41, 151, 255)"],[style*="linear-gradient(135deg, rgb(41, 151, 255)"],[style*="background-color: rgb(41, 151, 255)"]{background:var(--kn-amber)!important;color:var(--kn-amber-ink)!important;box-shadow:none!important;border-color:transparent!important}
.btn-brand,.btn-neon{background:var(--kn-amber)!important;color:var(--kn-amber-ink)!important;box-shadow:none!important}
:is([style*="text-fill-color:transparent"],[style*="text-fill-color: transparent"]):is([style*="#2997ff" i],[style*="rgb(41, 151, 255)"]){background:none!important;-webkit-text-fill-color:var(--kn-amber)!important;color:var(--kn-amber)!important}
.grad-text{background:none!important;-webkit-text-fill-color:var(--kn-amber)!important;color:var(--kn-amber)!important}
[class*="rounded-2xl"][class*="border"]:hover,[class*="rounded-xl"][class*="border"]:hover,[class*="rounded-lg"][class*="border"]:hover,.neon-card:hover,.glass-card:hover{border-color:var(--kn-amber-line)!important;box-shadow:0 0 0 1px var(--kn-amber-line)!important}
.text-blue-400,.text-blue-500,.text-blue-600{color:var(--kn-amber)!important}
.bg-blue-500,.bg-blue-600{background-color:var(--kn-amber)!important;color:var(--kn-amber-ink)!important}
html :is(.kineo-gaveta,.kineo-topbar,.kineo-mobile-nav,.recreate .rc-nav){--nav-navy:#121416;--card2:#1b1e21;--text:#f2f0eb;--text2:#d9d6cf;--muted:#aeb3b8;--muted2:#c3c6c9;--accent:#f0a44a;--on-accent:#1c1205;--accent-soft:rgba(240,164,74,.14);--border:#2c3035;--border2:#3d4248}
html .kmc{--accent:var(--kn-amber);--on-accent:var(--kn-amber-ink);--accent-soft:var(--kn-amber-soft)}
html[data-theme='dark'] .kmc{--card:#1b1e21;--card2:#24282c;--text:#f2f0eb;--text2:#d9d6cf;--muted:#aeb3b8;--muted2:#c3c6c9;--border:#33383d;--border2:#454b51}
:root,html[data-theme]{--accent:var(--kn-amber);--on-accent:var(--kn-amber-ink);--accent-soft:var(--kn-amber-soft);--brand:var(--kn-amber);--cta-shadow-color:var(--kn-amber-line)}
html .gv-card:not(.render-workspace-primary):not(.done-result){--card:#1b1e21;--card2:#22262a;--border:#3a3f45;--text:#f2f0eb;--text2:#d9d6cf;--muted:#aeb3b8;--muted2:#9aa0a6;--indigo:#f0a44a;--accent:#f0a44a;--accent-soft:rgba(240,164,74,.14);--on-accent:#1c1205}
[style*="linear-gradient"][style*="rgba(41,151,255"],[style*="linear-gradient"][style*="rgba(41, 151, 255"],[style*="linear-gradient"][style*="rgba(139,92,246"],[style*="linear-gradient"][style*="rgba(139, 92, 246"]{background-image:none!important}
[style*="box-shadow"][style*="rgba(41,151,255"],[style*="box-shadow"][style*="rgba(41, 151, 255"],[style*="box-shadow"][style*="rgba(139,92,246"],[style*="box-shadow"][style*="rgba(139, 92, 246"],[style*="box-shadow"][style*="rgba(167,139,250"],[style*="box-shadow"][style*="rgba(167, 139, 250"]{box-shadow:none!important}
[style*="rgba(139,92,246"],[style*="rgba(139, 92, 246"],[style*="rgba(167,139,250"],[style*="rgba(167, 139, 250"],[style*="rgba(124,58,237"],[style*="rgba(124, 58, 237"],[style*="rgba(168,85,247"],[style*="rgba(168, 85, 247"],[style*="rgba(99,102,241"],[style*="rgba(99, 102, 241"],[style*="#a78bfa8c" i]{border-color:var(--kn-amber-line)!important;background-color:var(--kn-amber-soft)!important}
[style*="color:#a78bfa" i],[style*="color: #a78bfa" i],[style*="color: rgb(167, 139, 250)"],[style*="color:#c084fc" i],[style*="color: #c084fc" i],[style*="color: rgb(192, 132, 252)"],[style*="solid #a78bfa" i],[style*="solid rgb(167, 139, 250)"]{color:var(--kn-amber)!important;border-color:var(--kn-amber-line)!important}
[style*="background:#a78bfa" i],[style*="background: #a78bfa" i],[style*="background: rgb(167, 139, 250)"],[style*="background:#818cf8" i],[style*="background: #818cf8" i],[style*="background: rgb(129, 140, 248)"],[style*="linear-gradient(135deg, #7c3aed" i],[style*="linear-gradient(135deg, rgb(124, 58, 237)"],[style*="linear-gradient(135deg,#8b5cf6" i],[style*="linear-gradient(135deg, #8b5cf6" i],[style*="linear-gradient(135deg, rgb(139, 92, 246)"],[style*="linear-gradient(90deg, #8b5cf6" i],[style*="linear-gradient(90deg, rgb(139, 92, 246)"]{background:var(--kn-amber)!important;color:var(--kn-amber-ink)!important;border-color:transparent!important}
`
// KINEO-SEM-ROXO-0812 [varredura logada 08/12 ~18:15 na Library]: cartão "Keep your show moving" com gradiente azul, selo 4K #c084fc,
// refazer cena/filme em #a78bfa (telas depois do filme pronto). As 5 linhas acima levam esses roxos e gradientes para o âmbar.
// KINEO-MENU-CONTA-AMBAR-0812 [dono 08/12 17:34, foto do menu da conta no celular ainda azul]: as duas últimas linhas
// tiram o azul-marinho da barra (#102848 de app/appearance.css) e o azul do menu da conta (portal no body, lê --accent da raiz).
// KINEO-ACCENT-RAIZ-AMBAR-0812 [dono 08/12 ~17:45 "arruma essa parte aí das configurações, tá com azul... telas depois do vídeo pronto,
// na tela de download"]: --accent da raiz (#0A5CFF/#8DB4FF) pintava Aparência, filme pronto, download e o fluxo do filme; vira âmbar.
