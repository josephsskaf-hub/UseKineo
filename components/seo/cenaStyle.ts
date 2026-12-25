// O desenho da home (components/homeZero) nas páginas de busca que usam a moldura `.kpl`: preto, âmbar claro, letra grande e
// justa, filme em tela cheia e quase nenhuma caixa. Vem depois de SEO_LUZ_STYLE_CSS e troca só as cores, as medidas e as formas.
// Páginas `.publish-page` e `.kug` não têm `.kpl` e continuam como estão.
//
// Cor escrita à mão no JSX aparece como `#0A5CFF` no HTML do servidor e como `rgb(10, 92, 255)` quando o React desenha no
// navegador. Os dois jeitos entram em cada seletor: com um só, a letra escura ficava no fundo escuro.
const cor = (tag: string, propriedade: string, hex: string) => {
  const n = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  return [hex, `rgb(${n.join(', ')})`, `rgb(${n.join(',')})`].flatMap(v => [`${propriedade}:${v}`, `${propriedade}: ${v}`])
    // `color:` também mora em `background-color:` e `border-color:`; o começo do atributo ou o ponto e vírgula separam.
    .flatMap(v => propriedade === 'color' ? [`.kpl ${tag}[style^="${v}" i]`, `.kpl ${tag}[style*=";${v}" i]`, `.kpl ${tag}[style*="; ${v}" i]`] : [`.kpl ${tag}[style*="${v}" i]`]).join(',')
}
const cores = (tag: string, propriedade: string, lista: readonly string[]) => lista.map(hex => cor(tag, propriedade, hex)).join(',')

/** O mesmo seletor com mais peso, para os botões: app/appearance.css pinta `color:#fff` com peso maior. */
const forte = (seletores: string) => seletores.replaceAll('.kpl ', 'html .kpl.kpl.kpl ')

const TEXTO = ['#0E1116', '#1D1D1F', '#f5f5f7', '#111111', '#000000']
const CORPO = ['#2A2F37', '#d2d2d7', '#374151', '#3A3F47']
const SUAVE = ['#5A5F67', '#4D535C', '#86868b', '#6E6E73', '#a1a1a6', '#a1a1a8', '#6b7280', '#8A9099']
const ACAO = ['#0956e5', '#0A5CFF', '#2997ff', '#0847C7', '#1D4ED8', '#0071e3']
const CARTAO = ['#FFFFFF', '#FAFAF8', '#F7F7F5', '#F4F4F0', '#EFEFEA', '#161618', '#101012', '#0b0b0d', '#111b25', '#1d1d1f', '#1d1d20', '#F5F8FF']
const DESTAQUE = ['#E8EFFF', '#EEF3FF', '#EAF1FF']

export const CENA_STYLE_CSS = `
:is(html:has(.kpl),.kpl,.kpl footer.kineo-footer){--sp-base:#050607!important;--sp-paper:#0f1214!important;--sp-text:#eef1f3!important;--sp-muted:#a9b1b6!important;--sp-rule:rgba(255,255,255,.13)!important;--sp-action:#f3b66a!important;--sp-action-ink:#0a0d0f!important;color-scheme:dark}
html .kpl{--g:clamp(18px,3.2vw,64px);--cena-topo:88px;--kpl-body:#cdd3d7;--kpl-line:rgba(255,255,255,.13);--kpl-line-2:rgba(255,255,255,.2);--kpl-accent-soft:rgba(243,182,106,.12);--kpl-accent-line:rgba(243,182,106,.4);overflow-x:clip}
html .kpl{--kpl-bg:#050607!important;--kpl-card:#0f1214!important;--kpl-text:#eef1f3!important;--kpl-body:#cdd3d7!important;--kpl-muted:#a9b1b6!important;--kpl-line:rgba(255,255,255,.13)!important;--kpl-line-2:rgba(255,255,255,.2)!important;--kpl-accent:#f3b66a!important;--kpl-on-accent:#0a0d0f!important;--kpl-accent-soft:rgba(243,182,106,.12)!important;--kpl-accent-line:rgba(243,182,106,.4)!important;--kpl-zebra:transparent!important;--cfh-bg:#050607!important;--tp-bg:#050607!important}
@media (max-width:1200px){html .kpl{--cena-topo:78px}}
@media (max-width:560px){html .kpl{--cena-topo:72px}}

/* A barra é a da home. Sobre filme ela é transparente; em página de texto, sólida. */
.kpl>.kpl-topo{display:contents}
.kpl>.kpl-topo>.hz{display:block;height:0;overflow:hidden}
html .kpl:not(:has(:is(.cena-abre,[data-cena])))>.kpl-topo.klp.edition-home:has(.hz)>nav{background:rgba(5,6,7,.93)!important}

@media (max-width:560px){html .kpl>.kpl-topo.klp.edition-home:has(.hz)>nav .nav-right{gap:4px}html .kpl>.kpl-topo.klp.edition-home:has(.hz)>nav .nav-right>.btn-w{padding:0 12px!important;font-size:14px!important}html .kpl>.kpl-topo.klp.edition-home:has(.hz)>nav .nav-right .nav-login{font-size:14px}}
@media (max-width:380px){html .kpl>.kpl-topo.klp.edition-home:has(.hz)>nav .logo{font-size:0!important;gap:0!important}}

/* Rodapé: os mesmos textos e links, sem caixas */
html .kpl .kineo-footer{max-width:none;margin:clamp(60px,10vh,120px) 0 0!important;padding:clamp(34px,6vh,64px) var(--g) 34px!important;font-size:14px!important}
.kpl .kineo-footer .footer-navigation{max-width:none!important;gap:0 clamp(24px,4vw,80px)!important}
.kpl .kineo-footer .footer-group{padding:0;border:0;border-top:1px solid var(--sp-rule);border-radius:0;background:none}
.kpl .kineo-footer .footer-group summary{min-height:60px}
html .kpl .kineo-footer .footer-group summary h2{font-size:18px!important;font-weight:600!important;letter-spacing:-.03em!important;text-transform:none!important;color:var(--sp-text)!important}
.kpl .kineo-footer select{min-height:44px!important}

/* Letra */
html .kpl :is(h1,h2,h3){font-family:inherit!important;color:var(--sp-text)!important;text-wrap:balance}
html .kpl :is(h1,h2){font-weight:600!important;letter-spacing:-.05em!important;line-height:1.04!important}
html .kpl h1{font-size:clamp(40px,min(5.6vw,11vh),96px)!important;line-height:.98!important}
html .kpl h2{font-size:clamp(28px,3vw,50px)!important}
html .kpl h3{font-size:clamp(19px,1.5vw,24px)!important;font-weight:600!important;letter-spacing:-.03em!important;line-height:1.2!important}
.kpl p[style*="uppercase"],.kpl span[style*="uppercase"],.kpl div[style*="uppercase"],.kpl th[style*="uppercase"]{text-transform:none!important;letter-spacing:-.01em!important;font-size:15px!important}

/* Cores escritas à mão nas páginas que ainda não usam variável */
${cores('', 'color', TEXTO)}{color:var(--sp-text)!important}
${cores('', 'color', CORPO)}{color:var(--kpl-body)!important}
${cores('', 'color', SUAVE)}{color:var(--sp-muted)!important}
${cores('', 'color', ACAO)}{color:var(--sp-action)!important}
${cores('', 'background', CARTAO)}{background:var(--sp-paper)!important;border-color:transparent!important;border-radius:24px!important;box-shadow:none!important;color:var(--sp-text)!important}
${cores('', 'background', DESTAQUE)}{background:var(--kpl-accent-soft)!important;border-color:transparent!important}
${cores('', 'background', ACAO)}{background:var(--sp-action)!important;color:var(--sp-action-ink)!important;border-color:transparent!important}
.kpl [style*="gradient"]:not(.cena-filme,.cena-filme *){background:var(--sp-paper)!important;border-color:transparent!important;border-radius:24px!important;box-shadow:none!important}
${cores(':is(a,button)', 'background', ACAO)},.kpl form button[type=submit]{display:inline-flex!important;align-items:center;justify-content:center;min-height:56px;padding:0 30px!important;border:0!important;border-radius:999px!important;font-weight:700!important;font-size:17px!important;letter-spacing:-.02em;box-shadow:none!important}

${forte(cores(':is(a,button)', 'background', ACAO))},html .kpl.kpl.kpl :is(a,button):is([style*="background:var(--kpl-accent,"],[style*="background: var(--kpl-accent,"]){color:var(--sp-action-ink)!important}
html[data-theme='dark'] .kpl [style*="color:#0A5CFF"],html[data-theme='dark'] .kpl .kc2310 a{color:var(--sp-action)!important}
html[data-theme='dark'] .kpl .kc2310 :is(table,tr,td,th,caption),html[data-theme='dark'] .kpl .kc2310-faq div,html[data-theme='dark'] .kpl .roundup-decision-row{background:none!important;border-color:var(--sp-rule)!important}
.kpl .klp{--card:#0f1214;--line:rgba(255,255,255,.13);--line2:rgba(255,255,255,.2);--txt:#eef1f3;--muted:#a9b1b6;--blue:#f3b66a}
${cor('', 'color', '#A35A00')}{color:var(--sp-muted)!important}

/* Tabela: só as linhas, letra de leitura */
.kpl table{border-collapse:collapse;background:none!important;border:0!important;font-size:16px!important}
.kpl :is(th,td){border:0!important;border-bottom:1px solid var(--sp-rule)!important;background:none!important;color:var(--kpl-body)!important}
.kpl :is(thead th){color:var(--sp-muted)!important;font-weight:500!important}
.kpl :is(tbody th,td:first-child){color:var(--sp-text)!important}

/* Blocos comuns das páginas de busca */
.kpl :is(.bq21,.buyer2011-decision,[data-chatgpt-cita-0712],[data-kineo="chatgpt-cita-0712"],.tp0712-card){border-color:transparent!important;border-radius:24px!important}
.kpl :is(.bq21-lead,.buyer2011-lead){border-left:0!important;background:none!important;padding-left:0!important}
.kpl [data-pagina-clara=cards] .k3c{padding:0}
.kpl [data-pagina-clara=cards] .wrap{max-width:none;padding:0 var(--g)}
.kpl [data-pagina-clara=cards] .k3c-head{margin:0 0 20px}
.kpl [data-pagina-clara=cards] .k3c-kicker{font-size:18px;font-weight:600;letter-spacing:-.02em;text-transform:none;color:var(--sp-muted)}
.kpl [data-pagina-clara=cards] .k3c-grid{max-width:none;margin-inline:0;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.kpl [data-pagina-clara=cards] .k3c-card{border:0;box-shadow:none;border-radius:26px}
html .kpl [data-pagina-clara=cards] .k3c-title{font-size:clamp(28px,2.6vw,42px)!important;font-weight:600!important;line-height:1!important}
.kpl [data-pagina-clara=cards] .k3c-cta{border-radius:999px!important}
@media (max-width:760px){.kpl [data-pagina-clara=cards] .k3c-grid{display:grid;margin:0;padding:0;overflow:visible}.kpl [data-pagina-clara=cards] .k3c-card{width:auto;max-width:none}}
.kpl [data-pagina-clara=vitrine] figure>div{border:0!important;box-shadow:none!important;border-radius:24px!important}
.kpl :is(a,button,summary,textarea,input,select):focus-visible{outline:2px solid var(--sp-action)!important;outline-offset:4px}

/* ── A primeira tela da home (AberturaDaPagina.tsx): só o título pequeno, a frase, a escolha do roteiro e a prévia são daqui ── */
/* Como na home: com o botão grande na tela, a barra não repete o caminho dele. */
html .kpl:has([data-cena=home])>.kpl-topo.klp.edition-home:has(.hz)>nav:not([data-hz]) .nav-right>.btn-w:not(:focus-visible){display:none!important}
html .kpl .klp.cena-home .hz .hz-abre{margin-top:calc(-1*var(--opening-chrome))!important}
html .kpl .cena-home h1{max-width:none!important;margin:0!important;font-size:clamp(19px,1.45vw,27px)!important;line-height:1.2!important;letter-spacing:-.03em!important;text-wrap:balance}
html .kpl .cena-home .cena-lead{text-wrap:pretty;max-width:none!important;margin:5px 0 18px!important;font-size:clamp(15px,1vw,18px)!important;line-height:1.4!important;color:#d3dade!important}
html .kpl .klp.cena-home .hz .hz-vai[type=submit]{min-height:0;height:62px;padding:0 34px 0 38px!important;font-size:20px!important;background:var(--luz)!important;color:#0a0d0f!important;box-shadow:none!important}
html .kpl .klp.cena-home .hz .cena-roteiro{min-height:44px;font-size:16px;font-weight:600;opacity:.86;text-decoration:underline;text-decoration-color:rgba(255,255,255,.35);text-underline-offset:6px}
/* Série pronta: três cartas iguais, com o número e a frase. Sem imagem, a carta é um vidro escuro sobre a cena. */
html .kpl .klp.cena-home .hz .hz-serie button{flex:1 1 0;display:flex;align-items:flex-end;padding:16px;text-align:start;border:1px solid rgba(255,255,255,.14);background:linear-gradient(rgba(10,14,17,.72),rgba(6,9,11,.9));filter:none;transition:border-color .4s,background-color .4s}
html .kpl .klp.cena-home .hz .hz-serie button[aria-pressed=true]{flex-grow:1;border-color:var(--luz)}
html .kpl .klp.cena-home .hz .hz-serie button:hover{border-color:rgba(255,255,255,.4)}
html .kpl .klp.cena-home .hz .hz-serie button:has(img)::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(5,6,7,.94) 12%,rgba(5,6,7,.56) 46%,transparent 74%)}
html .kpl .klp.cena-home .hz .hz-serie:not(:has(img)){height:clamp(136px,17vh,180px)}
html .kpl .klp.cena-home .hz .hz-serie button:not(:has(img)){align-items:flex-start}
.kpl .cena-home .hz-serie span{position:relative;z-index:1;font-size:clamp(15px,1.05vw,20px);font-weight:600;line-height:1.28;letter-spacing:-.02em;color:#eef1f3}
.kpl .cena-home .hz-serie small{display:block;margin-bottom:5px;font-size:14px;font-weight:600;letter-spacing:0;color:var(--luz)}
.kpl .cena-home .hz-serie i{z-index:1}
html .kpl .cena-home .hz .hz-custo{margin:0!important;max-width:none!important;font-size:15px!important;line-height:1.4!important;color:#d3dade!important}
html .kpl .klp.cena-home .hz .cena-roteiro:hover{opacity:1;text-decoration-color:var(--luz)}
html .kpl .klp.cena-home .hz .hz-erro :is(a,button){color:inherit;text-decoration:underline;text-underline-offset:4px}
.kpl .cena-previa{width:min(1100px,calc(100vw - 24px));max-width:none;margin:auto;padding:0;border:0;border-radius:24px;overflow:hidden;background:#000;color:#eef1f3}
.kpl .cena-previa::backdrop{background:rgba(3,5,6,.86)}
.kpl .cena-previa video{display:block;width:100%;max-height:82vh;max-height:82svh;background:#000}
html .kpl .klp.cena-home .hz .cena-previa>button{position:absolute;inset-inline-end:12px;top:12px;z-index:1;width:44px;height:44px;border-radius:999px;background:rgba(5,6,7,.62);font-size:26px;line-height:1}

/* ── Cenas: a abertura com filme em tela cheia, blocos soltos no preto e perguntas fechadas ── */
.kpl .cena-filme{position:absolute;inset:0;z-index:-1;overflow:hidden;background:#050607}
.kpl .cena-filme :is(img,video){position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:var(--foco,50% 45%)}
.kpl .cena-filme video{opacity:0;transition:opacity .5s}
.kpl .cena-filme video.visto{opacity:1}
.kpl .cena-filme::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#050607 0,rgba(5,6,7,.56) 34%,transparent 66%),linear-gradient(90deg,rgba(5,6,7,.8),rgba(5,6,7,.34) 40%,transparent 66%)}
.kpl :is(.cena-abre,[data-cena=abre]){position:relative;isolation:isolate;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;width:100%;min-height:100vh;min-height:100svh;margin-top:calc(-1*var(--cena-topo));padding:calc(var(--cena-topo) + 28px) var(--g) clamp(26px,5vh,54px);text-align:start;overflow:hidden}
.kpl .cena-lead{margin:18px 0 0!important;max-width:46ch;font-size:clamp(17px,1.35vw,22px)!important;line-height:1.45!important;letter-spacing:-.015em;color:#dfe4e7!important}
.kpl .cena-bloco{box-sizing:border-box;width:100%;padding:clamp(60px,11vh,130px) var(--g) 0;text-align:start}
.kpl .cena-bloco>p{max-width:62ch;margin:18px 0 0!important;font-size:clamp(17px,1.2vw,20px)!important;line-height:1.6!important;color:var(--kpl-body)!important}
.kpl .cena-bloco>*+h2{margin-top:clamp(44px,8vh,90px)!important}
/* Página de texto debaixo da abertura: o artigo inteiro num bloco só, na medida de leitura. */
.kpl .cena-corpo>:is(p,ul,section){max-width:860px}
.kpl .cena-corpo>:is(ol,div:not([class]),section){margin-top:clamp(22px,3.4vh,36px)!important;margin-bottom:0!important}
.kpl .cena-corpo section :is(p,div,h2)+:is(p,h2){margin-top:16px!important}
.kpl .cena-corpo section h2{font-size:clamp(25px,2.1vw,36px)!important}
.kpl .cena-corpo section :is(th,td):first-child{padding-left:0!important;text-align:start}
.kpl .cena-corpo>.tp0712-card{max-width:1100px;margin-top:clamp(34px,6vh,64px)!important}
.kpl .cena-corpo .tp0712-card .tp0712-eyebrow{text-transform:none;letter-spacing:-.01em;font-weight:500;color:var(--sp-muted)!important}
.kpl .cena-corpo>.cena-prova{margin-top:clamp(60px,11vh,130px)}
.kpl .cena-corpo>section{margin-inline:0!important}
html .kpl .cena-bloco.cena-corpo [data-pagina-clara=cards]{margin-top:clamp(28px,5vh,54px)}
.kpl .cena-corpo [data-pagina-clara=cards] .wrap{padding:0}
/* A caixa da página já está na primeira tela: a barra flutuante dos cartões repetiria o pedido e cobriria as cartas. */
.kpl .cena-corpo .kpc{display:none}
.kpl .cena-corpo .citation-film-proof-2411{display:block;max-width:860px}
.kpl .cena-corpo .citation-film-proof-2411 figure{display:grid;grid-template-columns:clamp(84px,9vw,132px) minmax(0,1fr);gap:20px;align-items:center;margin:22px 0 0}
@media (min-width:861px){.kpl .cena-corpo [style*="1fr 1fr 1fr"] span{font-size:16px!important}}
.kpl .cena-corpo :is(p,li){font-size:clamp(16px,1.15vw,18px)!important;line-height:1.62!important}
.kpl .cena-corpo>:is(p,ul){margin:18px 0 0!important}
.kpl .cena-corpo a{text-decoration:none}
.kpl .cena-corpo a:hover{text-decoration:underline;text-underline-offset:4px}
.kpl .cena-corpo>nav{margin:0 0 6px!important}
.kpl .cena-corpo .cena-vai{margin-top:14px;text-decoration:none}
/* Uma linha da tabela de nichos: posição, nicho e faixa em cima; a ideia pronta e o botão embaixo. */
.kpl .cena-nicho{flex-wrap:wrap;align-items:baseline!important;padding:22px 26px!important}
.kpl .cena-nicho>span:first-child{min-width:34px!important;font-size:18px}
.kpl .cena-nicho>div>a{font-size:clamp(18px,1.4vw,22px)!important;letter-spacing:-.03em}
.kpl .cena-nicho>div:nth-child(3)>span:first-child{font-size:clamp(17px,1.3vw,21px)!important;font-variant-numeric:tabular-nums}
.kpl .cena-nicho-ideia{flex:1 0 100%;display:flex;align-items:center;gap:14px 24px;padding-top:16px;border-top:1px solid var(--sp-rule)}
.kpl .cena-nicho-ideia p{flex:1;margin:0;color:var(--sp-text)!important}
.kpl .cena-faz{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 22px;border-radius:999px;background:var(--sp-action);color:var(--sp-action-ink)!important;font-size:16px;font-weight:700;letter-spacing:-.02em}
.kpl .cena-corpo .cena-faz:hover{text-decoration:none;filter:brightness(1.08)}
@media (max-width:640px){.kpl .cena-nicho{padding:18px!important}.kpl .cena-nicho>div:nth-child(3){flex:1 0 100%;display:flex;align-items:baseline;gap:12px;box-sizing:border-box;padding-left:48px;text-align:start!important}.kpl .cena-nicho-ideia{flex-direction:column;align-items:stretch}.kpl .cena-faz{min-height:48px}}
.kpl .cena-lista{border-bottom:1px solid var(--sp-rule);margin-top:clamp(24px,4vh,44px)}
.kpl .cena-dobra{border-top:1px solid var(--sp-rule)}
.kpl .cena-dobra>summary{display:flex;align-items:center;gap:24px;min-height:44px;padding:clamp(18px,2.8vh,28px) 0;cursor:pointer;list-style:none}
.kpl .cena-dobra>summary::-webkit-details-marker{display:none}
.kpl .cena-dobra>summary::after{content:"+";flex:none;margin-inline-start:auto;font-size:34px;font-weight:300;line-height:1;color:var(--sp-muted)}
.kpl .cena-dobra[open]>summary::after{content:"\\2212"}
.kpl .cena-dobra>summary:hover :is(h2,h3){color:var(--sp-action)!important}
html .kpl .cena-dobra>summary :is(h2,h3){margin:0!important;font-size:clamp(20px,1.9vw,32px)!important;font-weight:600!important;line-height:1.16!important;letter-spacing:-.04em!important;text-align:start!important}
.kpl .cena-dobra>div{max-width:74ch;padding-bottom:clamp(24px,4vh,42px)}
.kpl .cena-dobra>div>:first-child{margin-top:0!important}
.kpl .cena-dobra>div :is(p,li){font-size:17px!important;line-height:1.65!important;color:var(--kpl-body)!important}
.kpl .cena-passos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:clamp(30px,5vh,54px) clamp(28px,4vw,80px);margin:clamp(26px,5vh,54px) 0 0;padding:0;list-style:none}
.kpl .cena-passos li{display:flex;flex-direction:column;gap:14px}
.kpl .cena-passos span{font-size:clamp(64px,7vw,124px);font-weight:600;line-height:.8;letter-spacing:-.06em;color:var(--sp-action)}
html .kpl .cena-passos h3{margin:0;font-size:clamp(24px,2vw,34px)!important;letter-spacing:-.045em!important}
.kpl .cena-passos p{margin:8px 0 0;max-width:34ch;font-size:18px;line-height:1.5;color:var(--kpl-body)}
.kpl .cena-tabela{width:100%;max-width:1100px;margin-top:clamp(24px,4vh,44px)}
.kpl .cena-tabela :is(th,td){padding:20px 24px 20px 0;text-align:start;vertical-align:baseline;font-size:18px!important;line-height:1.5}
.kpl .cena-tabela th{width:34%;font-size:clamp(20px,1.6vw,26px)!important;font-weight:600;letter-spacing:-.035em}
.kpl .cena-nota{font-size:15px!important;color:var(--sp-muted)!important}
.kpl .cena-links{display:flex;flex-wrap:wrap;gap:0 26px}
.kpl .cena-links a{display:inline-flex;align-items:center;min-height:44px;color:var(--kpl-body);font-size:17px;text-decoration:none}
.kpl .cena-links a:hover{color:var(--sp-action)}
.kpl .cena-bloco>p a{color:var(--sp-action);font-weight:600;text-decoration:none}
.kpl .cena-trechos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(10px,1.1vw,20px);margin-top:clamp(24px,4vh,44px)}
.kpl .cena-trechos figure{margin:0;min-width:0}
.kpl .cena-trechos video{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:26px;background:#0f1214}
.kpl .cena-trechos figcaption{margin-top:12px;font-size:clamp(18px,1.4vw,24px);font-weight:600;letter-spacing:-.03em;color:var(--sp-text)}
html .kpl .cena-bloco [data-pagina-clara=cards]{position:static;width:auto;margin:0;transform:none}
.kpl .cena-duas .wrap{padding:0}
.kpl .cena-duas .kpc{display:none}
@media (min-width:861px){.kpl .cena-duas .wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,740px);gap:clamp(24px,4vw,80px);align-items:end}.kpl .cena-duas .k3c-kicker{font-size:clamp(28px,3vw,50px);line-height:1.04;letter-spacing:-.05em;color:var(--sp-text)}}
.kpl .cena-bloco [data-kineo="chatgpt-cita-0712"]{max-width:62ch!important;margin:clamp(34px,6vh,64px) 0 0!important;padding:0!important;background:none!important;border:0!important;font-size:18px!important;line-height:1.6!important}
.kpl .cena-bloco [data-kineo="chatgpt-cita-0712"] p:first-child{margin-bottom:12px!important;font-size:clamp(21px,1.8vw,30px);line-height:1.3;letter-spacing:-.03em;color:var(--sp-text)}
/* A pergunta de dinheiro: resposta e caixa de ideia sobre o filme */
.kpl :is(.cena-abre,[data-cena=abre])>nav{margin:0 0 10px!important;font-size:15px}
.kpl :is(.cena-abre,[data-cena=abre])>nav :is(a,span){font-size:15px!important;color:#cdd3d7!important}
.kpl :is(.cena-abre,[data-cena=abre])>nav a{display:inline-flex;align-items:center;min-height:44px}
.kpl .cena-paga>p[style*="uppercase"]{margin:0 0 14px!important;font-weight:500!important;font-size:17px!important;color:#dfe4e7!important}
html .kpl .cena-paga h1{max-width:17ch;margin:0!important}
.kpl .cena-paga>.cena-lead{max-width:58ch}
.kpl .cena-pedido{width:min(1240px,100%);margin-top:clamp(18px,3vh,30px)}
.kpl .cena-pedido .tp0712-form-slot>div{padding:0!important;border:0!important;border-radius:0!important;background:none!important}
.kpl .cena-pedido form{max-width:780px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:stretch}
.kpl .cena-pedido label{grid-column:1/-1;font-size:17px!important;font-weight:600!important;letter-spacing:-.02em}
.kpl .cena-pedido textarea{min-height:72px!important;padding:22px 24px!important;border:1px solid rgba(255,255,255,.3)!important;border-radius:28px!important;background:rgba(5,6,7,.62)!important;color:var(--sp-text)!important;font-size:18px!important;resize:none!important}
.kpl .cena-pedido form>div{grid-column:1/-1;grid-row:3;justify-content:flex-start!important}
.kpl .cena-pedido form>div span{font-size:14px!important;font-weight:500!important;color:#c5ccd0!important}
/* O contador só aparece quando o texto passa do limite (aí nasce o botão de encurtar ao lado dele). */
.kpl .cena-pedido form>div>span:only-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.kpl .cena-pedido form>div:has(>span:only-child){margin:0!important}
.kpl .cena-pedido form>p{grid-column:1/-1;font-size:15px!important}
.kpl .cena-pedido form button[type=submit]{grid-column:2;grid-row:2;width:auto!important;margin:0!important;border-radius:28px!important}
.kpl .cena-pedido [aria-label]{gap:0 22px!important;margin-top:4px!important}
.kpl .cena-pedido [aria-label]>button{min-height:44px;padding:0!important;border:0!important;background:none!important;color:var(--sp-text)!important;font:inherit;font-size:15px!important;text-align:start}
.kpl .cena-pedido [aria-label]>button:hover{color:var(--sp-action)!important}
.kpl .cena-pedido .tp0712-form-slot>div>p{margin:4px 0 0!important;font-size:14px!important;color:#c5ccd0!important}
.kpl .cena-prova .tp0712-offer-row{justify-content:flex-start;margin:6px 0 0;padding:0;border:0;background:none;gap:0 22px}
.kpl .cena-prova .tp0712-offer-text{flex:0 1 auto;font-size:14px;font-weight:500;color:#dfe4e7!important}
.kpl .cena-prova .tp0712-btn-sec{min-height:44px;padding:0;border:0;background:none;color:var(--sp-action)!important;font-size:15px;font-weight:600}
.kpl .cena-bloco>div:has(>table:not(.cena-tabela)){padding:0!important;margin:clamp(20px,4vh,40px) 0 0!important;background:none!important;border:0!important;border-radius:0!important}
.kpl .cena-bloco>div>table:not(.cena-tabela){min-width:0!important}
.kpl .cena-bloco>div>table:not(.cena-tabela) :is(th,td){padding:20px 0!important;font-size:clamp(17px,1.3vw,21px)!important}
.kpl .cena-bloco>div>table:not(.cena-tabela) td:nth-child(3){color:var(--sp-action)!important}
.kpl .cena-calc section{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:clamp(30px,6vw,120px);margin:clamp(24px,4vh,44px) 0 0!important}
.kpl .cena-calc section>div{margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important}
.kpl .cena-calc section>div:first-child>div{grid-template-columns:minmax(0,1fr)!important;gap:26px!important}
.kpl .cena-calc label{font-size:17px!important;font-weight:500!important;letter-spacing:-.01em!important;text-transform:none!important;color:var(--sp-muted)!important}
.kpl .cena-calc :is(input,select){min-height:60px;padding:0!important;border:0!important;border-bottom:1px solid var(--kpl-line-2)!important;border-radius:0!important;background:none!important;font-size:clamp(26px,2.2vw,36px)!important;font-weight:600!important;letter-spacing:-.04em;color:var(--sp-text)!important}
.kpl .cena-calc option{background:#0f1214;font-size:17px}
.kpl .cena-calc section>div>p{font-size:16px!important}
.kpl .cena-calc section>div:last-child>p:nth-of-type(3){font-size:clamp(28px,2.4vw,40px)!important;letter-spacing:-.045em}
.kpl .cena-calc section>div:last-child>div:nth-of-type(1) p{font-size:16px!important}
.kpl .cena-calc section>div:last-child>div:nth-of-type(1) p:nth-child(2){font-size:clamp(48px,5.4vw,92px)!important;font-weight:600!important;letter-spacing:-.06em;line-height:1!important}
.kpl .cena-calc textarea{padding:20px 22px!important;border:1px solid var(--kpl-line-2)!important;border-radius:26px!important;background:none!important;color:var(--sp-text)!important}
.kpl .cena-calc :is(form>p,nav a,section>div>div:last-child p){font-size:15px!important}
.kpl .cena-calc nav a{color:var(--sp-text)!important}
.kpl .cena-calc section>div>div:last-child a{font-size:17px!important;font-weight:600!important}
@media (min-width:861px){.kpl .cena-calc section>div:first-child{position:sticky;top:120px;align-self:start}}
.kpl .cena-calc a{display:inline-flex;align-items:center;min-height:44px;text-decoration:none!important}
.kpl .cena-calc form button[type=submit]{background:var(--sp-action)!important;color:var(--sp-action-ink)!important}
.kpl .cena-prova{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:clamp(24px,5vw,100px);align-items:center}
html .kpl .cena-prova h2{margin:8px 0 0;max-width:16ch}
.kpl .cena-prova figure{display:grid;grid-template-columns:236px minmax(0,240px);gap:22px;align-items:end}
.kpl .cena-prova .tp0712-vid{border:0;border-radius:26px}
.kpl .cena-prova :is(.tp0712-engine,.tp0712-cap-title,.tp0712-cap-idea,.tp0712-cap-note){padding:0;border:0;background:none;font-size:15px;font-weight:500;line-height:1.45;letter-spacing:-.01em;text-transform:none;color:var(--sp-muted)!important}
.kpl .cena-prova .tp0712-cap-title{font-size:18px;font-weight:600;color:var(--sp-text)!important}
.kpl .cena-bloco [data-google-creator-door]{margin:clamp(26px,5vh,54px) 0 0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;gap:0 24px!important}
.kpl .cena-bloco [data-google-creator-door] p{flex:0 1 auto!important;font-size:18px!important}
html .kpl.kpl.kpl .cena-bloco [data-google-creator-door] a{min-height:44px;padding:0!important;background:none!important;color:var(--sp-action)!important;font-size:18px!important;font-weight:600!important;text-align:start!important}
.kpl .cena-dobra>div :is(section,p[style*="uppercase"]){margin-top:22px!important}
.kpl .cena-dobra>div section{padding:0!important;border:0!important;border-radius:0!important;background:none!important}
.kpl .cena-dobra>div h3{margin:0 0 6px!important}
.kpl .cena-fim>p{max-width:56ch;margin:20px 0 26px!important;font-size:clamp(17px,1.3vw,21px)!important;line-height:1.5!important;color:#dfe4e7!important}
.kpl .cena-vai{display:inline-flex;align-items:center;justify-content:center;gap:14px;min-height:62px;padding:0 32px;border:0;border-radius:999px;background:var(--sp-action);color:var(--sp-action-ink)!important;font:inherit;font-size:20px;font-weight:700;letter-spacing:-.02em;text-decoration:none;cursor:pointer;transition:transform .25s}
.kpl .cena-vai:hover{transform:translateY(-2px)}
.kpl .cena-vidro{display:inline-flex;align-items:center;justify-content:center;min-height:62px;padding:0 30px;border-radius:999px;background:rgba(255,255,255,.14);color:var(--sp-text)!important;font-size:19px;font-weight:600;letter-spacing:-.02em;text-decoration:none;transition:background-color .3s}
.kpl .cena-vidro:hover{background:rgba(255,255,255,.24)}
.kpl .cena-acoes{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:clamp(24px,4vh,42px)}
.kpl .cena-acoes+.cena-links{margin-top:18px}
.kpl .cena-lead:has(+.cena-acoes){text-wrap:balance}
/* A abertura curta: em página de resposta as perguntas já aparecem na primeira tela. */
.kpl .cena-abre.cena-curta{min-height:min(66vh,640px);min-height:min(66svh,640px)}
.kpl .cena-curta+.cena-bloco{padding-top:clamp(30px,5vh,56px)}
.kpl[data-ajuda] .cena-dobra>div>p+p{margin-top:12px!important}
.kpl[data-ajuda] .cena-dobra>div a{display:inline-flex;align-items:center;min-height:44px;color:var(--sp-action);font-weight:600;text-decoration:none}
.kpl .cena-fim{position:relative;isolation:isolate;box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;width:100%;min-height:min(100svh,920px);margin-top:clamp(70px,12vh,150px);padding:0 var(--g) clamp(54px,10vh,110px);text-align:start;overflow:hidden}
.kpl .cena-fim .cena-filme::after{background:linear-gradient(0deg,#050607 0,rgba(5,6,7,.5) 34%,transparent 60%,#050607 100%),linear-gradient(90deg,rgba(5,6,7,.7),transparent 62%)}
html .kpl .cena-fim h2{max-width:16ch;font-size:clamp(40px,6vw,104px)!important;line-height:.98!important}
/* Abaixo da abertura */
.kpl .cena-bloco>.cena-resposta{max-width:32ch;margin-top:0!important;font-size:clamp(28px,3vw,50px)!important;font-weight:600;line-height:1.1!important;letter-spacing:-.045em;color:var(--sp-text)!important;text-wrap:balance}
.kpl .cena-bloco .cena-nota a{color:var(--sp-text);font-weight:500}
html .kpl .cena-prova h2.cena-fala{max-width:22ch;font-size:clamp(26px,2.6vw,44px)!important;line-height:1.12!important}
.kpl .cena-prova .cena-fala~a{margin-top:26px}
@media (min-width:801px){.kpl .cena-prova:has([data-arrival-film]){grid-template-columns:auto auto;justify-content:start;gap:clamp(40px,10vw,180px)}}
.kpl .cena-prova figure:has([data-arrival-film]){display:block;margin:0;width:min(300px,76vw)}
.kpl .cena-prova [data-arrival-film]{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:26px;background:#0f1214}
.kpl .cena-prova figcaption{margin-top:12px;font-size:18px;font-weight:600;letter-spacing:-.02em;color:var(--sp-text)}
.kpl .cena-recebe{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:clamp(22px,4vh,40px) clamp(24px,3vw,60px);margin:clamp(24px,4vh,44px) 0 0;padding:0;list-style:none}
.kpl .cena-recebe li{padding-top:18px;border-top:1px solid var(--sp-rule);font-size:clamp(19px,1.5vw,24px);font-weight:600;line-height:1.3;letter-spacing:-.03em;color:var(--sp-text)}
.kpl .cena-vitrine>section{margin-top:0!important}
.kpl .cena-vitrine>section>div>div{margin:0!important}
.kpl .cena-ideias{margin-top:22px}
html .kpl .cena-ideias>div{gap:0!important;flex-direction:column;align-items:flex-start;margin:0!important}
html .kpl .cena-ideias button{min-height:44px;padding:0!important;border:0!important;background:none!important;color:var(--sp-text)!important;font:inherit;font-size:18px!important;font-weight:500;letter-spacing:-.02em;text-align:start}
html .kpl .cena-ideias button:hover{color:var(--sp-action)!important}
.kpl .cena-ideias>p{font-size:14px!important}
/* Custo: a resposta em letra de leitura, a conta e as tabelas sem caixa */
.kpl .cena-custo>.cena-nota:first-child{margin-top:0!important}
html .kpl .cena-custo [data-kineo^="summary-1610"]{padding:0!important;border:0!important;background:none!important}
.kpl .cena-custo [data-kineo^="summary-1610"] p{max-width:62ch;margin:14px 0 0!important;font-size:clamp(17px,1.2vw,20px)!important;line-height:1.6!important;color:var(--kpl-body)!important}
.kpl .cena-custo [data-kineo^="summary-1610"] p:first-child{max-width:44ch;margin:0 0 24px!important;font-size:clamp(24px,2.1vw,36px)!important;font-weight:600;line-height:1.2!important;letter-spacing:-.04em;color:var(--sp-text)!important}
.kpl .cena-custo h2{margin:clamp(44px,8vh,90px) 0 20px!important}
html .kpl :is(.cena-custo,.cena-rivais) section div:has(>table){border:0!important;border-radius:0!important;background:none!important}
.kpl :is(.cena-custo,.cena-rivais) :is(th,td){padding:18px 24px 18px 0!important;font-size:clamp(16px,1.15vw,19px)!important}
.kpl .cena-rivais td{min-width:200px!important}
.kpl .cena-rivais section>p{max-width:70ch;font-size:17px!important;line-height:1.6!important}
.kpl :is(.cena-rivais,.cena-negocio,.cena-conta)>section{margin:0!important}
html .kpl .cena-conta>section{max-width:1100px;padding:0!important;border:0!important;border-radius:0!important;background:none!important}
.kpl .cena-conta>section>p{max-width:62ch;font-size:17px!important}
.kpl .cena-conta input[type=range]{accent-color:var(--sp-action)!important}
.kpl :is(.cena-custo,.cena-rivais) tr{background:none!important}
.kpl .cena-custo section>p:last-child{max-width:88ch;font-size:14px!important}
.kpl .cena-bloco>[data-kineo="citation-film-short-answer-2411"]{margin-top:clamp(34px,6vh,64px)!important}
html .kpl.kpl.kpl .cena-negocio>section{padding:0!important;border:0!important;background:none!important}
.kpl .cena-negocio section>div:last-child{justify-items:start!important}
.kpl .cena-negocio section>div:last-child p{text-align:start!important;font-size:14px!important}
html .kpl .cena-negocio p{color:var(--sp-muted)!important}
html .kpl.kpl.kpl .cena-negocio a{display:inline-flex!important;align-items:center;justify-content:center;min-height:56px;padding:0 30px!important;border:0!important;border-radius:999px!important;background:var(--sp-action)!important;color:var(--sp-action-ink)!important;font-size:17px!important}
/* Botões brancos escritos à mão, na página e na barra fixa: âmbar com letra escura. No navegador a letra preta deles virava clara e sumia. */
html .kpl-topo3-0712.kpl.kpl a:is([style*="background:#f5f5f7"],[style*="background: rgb(245, 245, 247)"]){background:var(--sp-action)!important;color:var(--sp-action-ink)!important}
html .kpl-topo3-0712.kpl.kpl a:is([style*="solid #48484a"],[style*="solid rgb(72, 72, 74)"]){border-radius:999px!important;border-color:var(--kpl-line-2)!important;background:none!important;color:var(--sp-text)!important}
.kpl .cena-bloco [data-kineo="citation-film-short-answer-2411"]{color:var(--kpl-body)!important}
@media (max-width:600px){
  .kpl .cena-tabela :is(tr,th,td){display:block;width:auto}
  .kpl .cena-tabela th{padding:20px 0 4px;border:0!important}
  .kpl .cena-tabela td{padding:0 0 20px}
}
@media (max-width:860px){
  .kpl .cena-filme :is(img,video){object-position:var(--foco-p,50% 40%)}
  .kpl .cena-filme::after,.kpl .cena-fim .cena-filme::after{background:linear-gradient(0deg,#050607 6%,rgba(5,6,7,.78) 42%,rgba(5,6,7,.1) 78%,transparent)}
  .kpl :is(.cena-abre,[data-cena=abre]){padding-top:38vh;padding-top:38svh}
  .kpl :is(.cena-abre,[data-cena=abre]) .cena-filme{bottom:auto;height:min(72svh,700px)}
  .kpl :is(.cena-abre,[data-cena=abre]) .cena-filme::after{background:linear-gradient(0deg,#050607 4%,rgba(5,6,7,.84) 34%,rgba(5,6,7,.3) 58%,transparent 74%)}
  .kpl .cena-vai{width:100%;box-sizing:border-box;padding-block:16px;font-size:19px;line-height:1.2;text-align:center}
  .kpl .cena-vidro{width:100%;box-sizing:border-box}
  .kpl .cena-trechos{grid-template-columns:repeat(2,minmax(0,1fr))}
  .kpl .cena-pedido form{grid-template-columns:minmax(0,1fr)}
  .kpl .cena-pedido form button[type=submit]{grid-column:1;grid-row:4;width:100%!important;margin-top:12px!important}
  .kpl .cena-pedido [aria-label]{margin-top:12px!important}
  .kpl .cena-pedido textarea{border-radius:24px!important;padding:18px 20px!important}
  .kpl .cena-calc section,.kpl .cena-prova{grid-template-columns:minmax(0,1fr)}
  .kpl .cena-prova figure{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}
  .kpl .cena-prova .tp0712-vid{width:100%}
  .kpl .cena-bloco>div>table:not(.cena-tabela) :is(th,td){padding:17px 0 17px 6px!important;font-size:16px!important}
  .kpl .cena-bloco>div>table:not(.cena-tabela) :is(th,td):first-child{padding-left:0!important}
  .kpl .cena-trechos video{border-radius:20px}
}
@media (max-width:860px){
  html .kpl .cena-home h1{font-size:17px!important}
  html .kpl .cena-home .cena-lead{margin:4px 0 14px!important}
  html .kpl .klp.cena-home .hz .hz-vai[type=submit]{height:60px}
  .kpl .cena-home .cena-roteiro{width:100%;text-align:center}
  html .kpl .klp.cena-home .hz .hz-serie{height:146px}
  html .kpl .klp.cena-home .hz .hz-serie:not(:has(img)){height:108px}
  html .kpl .klp.cena-home .hz .hz-serie img{height:100px;object-position:50% 30%}
  html .kpl .klp.cena-home .hz .hz-serie button:has(img)::after{background:linear-gradient(0deg,#07090b 48%,rgba(7,9,11,.7) 62%,transparent 80%)}
  html .kpl .klp.cena-home .hz .hz-serie button{padding:9px}
  .kpl .cena-home .hz-serie span{font-size:13px;line-height:1.24;letter-spacing:-.015em}
  .kpl .cena-home .hz-serie small{margin-bottom:2px;font-size:13px}
  html .kpl .cena-home .hz .hz-custo{margin-top:4px!important;font-size:13px!important;text-align:center}
}
@media (prefers-reduced-motion:reduce){.kpl .cena-vai,.kpl .cena-filme video{transition:none}}
/* Celular estreito: a carta de quatro linhas não encosta na borda. */
@media (max-width:380px){html .kpl .klp.cena-home .hz .hz-serie:not(:has(img)){height:118px}}
`
