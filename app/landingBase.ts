import { ACCOUNT_MENU_MAY_RENDER } from '@/lib/ui/unifiedAccountMenu'

export const KLP_CSS = `
/* KINEO-HOME-POLISH-2026-07-27 — refino visual do hero. Nenhum preço, CTA,
   promessa ou copy mudou; só tipografia, espaçamento, profundidade e cor.
   Tokens novos (--r-*, --sh-*, --blue-soft) centralizam raio/sombra/glow para
   que card, plano, FAQ e botao parem de cada um inventar o proprio acabamento. */
html{scroll-behavior:smooth}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
/* KINEO-UI-DIARIO-2026-08-14 — dia 12 do roadmap Higgsfield (metade "cinzas"),
   na landing. A escala de raios ja e unica desde o dia 11; a de CINZA nao era:
   este arquivo tinha 21 tons quase-neutros distintos para ~6 papeis reais, e a
   maioria nascia solta dentro de um gradiente ou de um style inline, sem passar
   por nenhuma das vars que a propria .klp ja declarava. A rampa abaixo fecha o
   conjunto em 4 superficies + 3 tracos + 4 textos. Toda colagem de SUPERFICIE
   tem delta <= 6/255 por canal; a unica colagem de TEXTO (#86868b do rodape ->
   --muted2 #8f8f96) sobe 11/255, ou seja CLAREIA — nenhum texto ficou mais
   escuro. E consolidacao, nao redesign: nada muda a olho.
   Papeis: s0 = poco (fundo de wash, overlay) · card = superficie base ·
   card2 = superficie elevada · s3 = realce (mesmo tom do traco --line de
   proposito: 1px dele le como hairline, uma area dele le como degrau) ·
   line/line2/line3 = traco quieto / forte / de enfase ·
   txt > txt2 > muted > muted2 = a rampa de texto, do titulo ao rodape.
   NAO colapsadas de proposito, porque a diferenca SE VE e exigiria decisao do
   fundador, nao consolidacao: --line3 (#4d4d50, a borda do plano Most Popular,
   19/255 acima de --line2) e --muted2 (#8f8f96, 18/255 abaixo de --muted).
   Sao exatamente as 2 que faltam para a meta de 9 tons do dia 20. */
.klp{--bg:#000;--s0:#0c0c0e;--card:#141416;--card2:#1d1d1f;--s3:#26262a;--line:#26262a;--line2:#3a3a3d;--line3:#4d4d50;--txt:#f5f5f7;--txt2:#c7c7cd;--muted:#a1a1a8;--muted2:#8f8f96;--blue:#2997ff;--blue-soft:rgba(41,151,255,.16);--r-xs:8px;--r-sm:13px;--r-md:18px;--r-lg:22px;--r-pill:999px;--sh-card:inset 0 1px 0 rgba(255,255,255,.045),0 18px 44px -30px rgba(0,0,0,.95);--sh-card-h:inset 0 1px 0 rgba(255,255,255,.07),0 26px 60px -30px rgba(0,0,0,1);--sh-cta:0 1px 0 rgba(255,255,255,.5) inset,0 10px 28px -12px rgba(255,255,255,.32);--dur-fast:150ms;--dur-base:250ms;--dur-slow:400ms;--ease-swift:cubic-bezier(.2,0,0,1);--ease-out-expo:cubic-bezier(.16,1,.3,1);background:var(--bg);color:var(--txt);font-family:var(--font-inter),'Inter',-apple-system,BlinkMacSystemFont,system-ui,sans-serif;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;line-height:1.5}
/* O App Router mantém a folha. A faixa .klp dos cards de busca não ocupa uma tela. */
:where(main).klp{min-height:100vh}
.klp *{box-sizing:border-box;margin:0;padding:0}
.klp a{text-decoration:none;color:inherit}
.klp .wrap{max-width:none;margin:0 auto;padding:0 32px}
.klp .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;font-weight:650;font-size:16px;letter-spacing:-.01em;padding:14px 30px;border-radius:var(--r-pill);cursor:pointer;transition:transform var(--dur-fast) var(--ease-swift),background var(--dur-fast) ease,box-shadow var(--dur-fast) ease;border:1px solid transparent}
.klp .btn-w{background:var(--txt);color:#000;box-shadow:var(--sh-cta);position:relative;overflow:hidden}
/* Dia 17 (13/08): sheen — um brilho diagonal atravessa o CTA branco UMA vez
   apos o load e a cada hover. CSS puro, sem repetir sozinho (cafona se
   repetir — regra do backlog). */
@media (prefers-reduced-motion: no-preference){
.klp .btn-w::before{content:'';position:absolute;top:-30%;bottom:-30%;left:-70%;width:42%;background:linear-gradient(105deg,transparent,rgba(120,175,255,.38),transparent);transform:skewX(-18deg);pointer-events:none;animation:ctaSheen 1s var(--ease-swift) .9s 1 both}
.klp .btn-w:hover::before{animation:ctaSheen .8s var(--ease-swift) 1}
@keyframes ctaSheen{from{left:-70%}to{left:130%}}
}
.klp .btn-w:hover{background:#fff;transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 14px 34px -12px rgba(255,255,255,.42)}
.klp .btn-w:active{transform:translateY(0) scale(.985);box-shadow:0 1px 0 rgba(255,255,255,.4) inset,0 6px 16px -10px rgba(255,255,255,.3)}
.klp .btn:focus-visible{outline:2px solid var(--blue);outline-offset:3px}
.klp .btn[disabled]{opacity:.6;cursor:not-allowed;transform:none;box-shadow:none}
.klp .link{color:var(--blue);font-weight:600;font-size:16px;display:inline-flex;align-items:center;gap:4px;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size var(--dur-base) var(--ease-swift)}
.klp .link:hover{background-size:100% 1px}
.klp .link:hover{text-decoration:underline}
/* O gradiente antigo comecava a apagar em 35% e terminava em #a1a1a6, o que
   deixava a segunda linha do h1 visivelmente lavada. Agora fica solido ate
   58% e para em #c7c7cd — mesma sensacao, muito mais presenca. */
.klp .gtxt{background:linear-gradient(180deg,#fff 0%,#fff 64%,var(--txt2) 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.klp section[id],.klp #pricing,.klp #how,.klp #faq,.klp #compare{scroll-margin-top:78px}
.klp .progress{position:fixed;top:0;left:0;height:2px;width:calc(var(--scroll-p,0)*100%);background:var(--blue);z-index:60;pointer-events:none;transition:width 80ms linear}
.klp nav{position:sticky;top:0;z-index:50;background:rgba(0,0,0,.7);backdrop-filter:blur(20px);border-bottom:1px solid var(--line)}
.klp .nav-in{display:flex;align-items:center;justify-content:space-between;height:62px}
.klp .logo{display:flex;align-items:center;gap:9px;font-weight:600;font-size:18px;letter-spacing:-.01em;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif}
.klp .logo .mk{width:28px;height:28px;border-radius:var(--r-xs);background:linear-gradient(135deg,var(--card2),var(--card));border:1px solid rgba(41,151,255,.45);box-shadow:0 0 14px rgba(41,151,255,.4),0 0 6px rgba(41,151,255,.25);display:grid;place-items:center;font-size:14px}
.klp .nav-links{display:flex;gap:26px;font-size:15px;color:var(--txt2);font-weight:650;align-items:center}/* KINEO-MENU-FONTE-0411 — fundador 05/11: "as fontes dos menus principais um pouco mais fortes" */
.klp .nav-links a:hover{color:var(--txt)}
/* Dia 14 (13/08): estado ativo da nav — o RevealOnScroll poe .nav-on no link
   da secao visivel (hoje so #pricing tem ancora na nav). */
.klp .nav-links a{position:relative;transition:color var(--dur-fast) ease}
.klp .nav-links a .badge{height:18px;font-size:12px;padding:0 5px;margin-left:5px;vertical-align:2px;animation:none}
.klp .nd{position:relative;display:inline-flex}
/* KINEO-NAV-HOVER-2026-08-17 (fundador: "o sub menu desaparece antes de eu
   clicar") — dois defeitos: (1) o dropdown abria deslocado 4px pra baixo,
   criando um VAO MORTO entre o titulo e o menu onde o hover morria no
   caminho do mouse; (2) o fechamento era instantaneo — 1px fora e sumia.
   Cura: ::after cria uma PONTE invisivel cobrindo o vao (e um respiro
   lateral pro trajeto diagonal), o menu abre colado (translateY 0) e o
   fechamento ganha 0.25s de tolerancia (delay so na SAIDA; abrir segue
   imediato). */
.klp .nd::after{content:'';position:absolute;left:-14px;right:-14px;top:100%;height:16px}
.klp .nd-car{font-size:12px;margin-left:5px;opacity:.6;vertical-align:1px}
.klp .nd-menu{position:absolute;top:100%;left:50%;transform:translate(-50%,10px);padding-top:12px;opacity:0;pointer-events:none;transition:opacity var(--dur-fast) ease .25s,transform var(--dur-fast) var(--ease-swift) .25s,visibility 0s linear .45s;visibility:hidden;z-index:60}
.klp .nd:hover .nd-menu,.klp .nd:focus-within .nd-menu{opacity:1;pointer-events:auto;visibility:visible;transform:translate(-50%,0);transition-delay:0s,0s,0s}
.klp .nd-menu{display:flex}
.klp .nd-menu>*{display:block}
.klp .nd-menu{flex-direction:column;min-width:172px;background:transparent}
.klp .nd-menu::before{content:'';position:absolute;inset:12px 0 0 0;background:#111115;border:1px solid var(--line);border-radius:var(--r-sm);box-shadow:0 18px 44px rgba(0,0,0,.55)}
.klp .nd-menu a{position:relative;z-index:1}
.klp .nd-menu a{padding:10px 15px;border-radius:var(--r-xs);font-size:14px;white-space:nowrap;margin:0 5px}
.klp .nd-menu a:first-child{margin-top:17px}
.klp .nd-menu a:last-child{margin-bottom:5px}
/* KINEO-NAV-MEGA-2026-08-17 (fundador: 'dentro de Video todos os motores,
   parecido com o Higgsfield — motores de um lado, o resto do outro'): o
   dropdown Video vira mega-menu de DUAS COLUNAS. Coluna 1 = o catalogo dos
   5 motores com descricao+preco (o dropdown vira vitrine de casa multi-motor);
   coluna 2 = ferramentas de criacao. */
.klp .nd-mega{min-width:500px}
.klp .nd-mega .nm-col{display:flex;flex-direction:column;position:relative;z-index:1;min-width:235px;margin-top:12px;padding:8px 5px 8px}
.klp .nd-mega .nm-col+.nm-col{border-left:1px solid var(--line)}
.klp .nd-mega .nm-h-next{margin-top:8px;padding-top:13px;border-top:1px solid var(--line)}
.klp .nd-mega .nm-h{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--txt2);font-weight:700;padding:6px 15px 7px;margin:0 5px}
.klp .nd-mega .nm-col a{margin:0 5px;line-height:1.25;display:flex;align-items:center;gap:11px}
.klp .nm-th{flex-shrink:0;width:40px;height:40px;border-radius:10px;overflow:hidden;background:#111;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}.klp .nm-th img{width:100%;height:100%;object-fit:cover;display:block}
.klp .nm-ic{flex-shrink:0;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);font-weight:800;font-size:14px;color:#e8eaee;letter-spacing:-.02em}
.klp .nm-tx{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.klp .nd-mega .nm-col a i{display:block;font-style:normal;font-size:12px;color:var(--txt2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
.klp .nd-mega .nm-col a b{font-weight:600}
/* KINEO-NAV-MEGA-PREVIEW-2026-08-17 — mini-clipe flutuando a direita do menu
   no hover do motor (preview de 8s ja existente; preload none = zero custo
   ate o primeiro hover). */
.klp .nd-mega .nvp{position:absolute;left:calc(100% - 2px);top:12px;width:268px;height:150px;border-radius:12px;overflow:hidden;border:1px solid var(--line);box-shadow:0 18px 44px rgba(0,0,0,.55);background:#0a0a0c;opacity:0;pointer-events:none;transition:opacity .18s ease}
.klp .nd-mega .nvp video{width:100%;height:100%;object-fit:cover;display:block}
.klp .nd-mega .nm-col a:hover .nvp{opacity:1}
/* Chip de tier (STUDIO) — ensina a hierarquia sem uma palavra. */
.klp .nm-chip{display:inline-block;margin-left:7px;font-style:normal;font-size:12px;font-weight:800;letter-spacing:.1em;padding:2px 7px;border-radius:99px;background:rgba(41,151,255,.16);color:#7cc0ff;vertical-align:1px}
.klp .nd-menu a:hover{background:rgba(255,255,255,.06);color:#fff}
/* KINEO-NAV-4-ITENS-2026-09-25 (decisao do fundador 24/09: topo com 4 itens) —
   Create video e o unico mega-menu e ganha a 3a coluna "More tools" (Imagem,
   Audio, Animate, Thumbnails, Avatar). Empilhadas, as colunas ja passavam de
   650px de altura (medido em producao, 1280x720); em linha cabem em ~670px de
   largura. O menu ancora na esquerda do rotulo (1o item do topo) para nao
   sair da tela em 1201px. A coluna nova e secundaria: so texto, menor, apagada. */
.klp .nd-mega{flex-direction:row;align-items:stretch;left:-18px;transform:translate(0,10px)}
.klp .nd:hover .nd-mega,.klp .nd:focus-within .nd-mega{transform:translate(0,0)}
.klp .nd-mega .nm-more{min-width:170px}
.klp .nd-mega .nm-more a{padding:8px 15px;font-size:13px;color:var(--muted2)}
.klp .nd-mega .nm-more a:hover{color:#fff}
.klp .nav-login{display:inline-flex;align-items:center;height:40px;font-size:14px;font-weight:650;color:var(--txt);white-space:nowrap;transition:color var(--dur-fast) ease} /* KINEO-HOME-TOPO-0511 — mesma altura e mesma letra do Get started */
.klp .nav-login:hover{color:var(--blue)}
.klp .nd-more{min-width:190px} /* KINEO-MENU-4-MAIS-1211 [CEO 12/11, tarefa 4 do fundador "design mais bonito"; opção C da imagem div1-t4-decisao-ABC.png — a escolha final é do fundador] */
.klp .nav-right>.btn-w,.klp .nav-right .nav-dashboard{height:40px;line-height:1} /* KINEO-HOME-TOPO-0511 */
.klp .nav-right .appearance-icon{width:44px;height:44px;border-color:transparent;background:transparent;color:var(--txt)} /* KINEO-HOME-TOPO-0511 — o presente, na altura dos botões */
.klp [data-kineo="caixa-presente"] [role="dialog"]{margin-top:6px;padding:8px}
.klp [data-kineo="caixa-presente"] [role="dialog"] a{padding:10px 12px}
.klp [data-kineo="caixa-presente"] [role="status"]{padding:6px 12px 4px} /* KINEO-HOME-TOPO-0511 — a home zera margem e recuo de tudo em .klp * */
.klp select.kineo-idioma-menu{appearance:none;-webkit-appearance:none;width:calc(var(--idioma-letras,7) * 1ch + 14px);max-width:170px;height:auto;min-height:0;margin:0;padding:0 14px 0 0;border:0;border-radius:4px;font:inherit;letter-spacing:inherit;color:inherit;color-scheme:inherit;cursor:pointer;background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%238a8f98' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E") no-repeat right center} /* KINEO-HOME-TOPO-0511 — o seletor com a letra e a cor dos itens do menu */
.klp .nav-links>select.kineo-idioma-menu{color:var(--txt)}
html:not([data-theme=dark]) .klp .nav-links>select.kineo-idioma-menu{color:#0E1116} /* KINEO-HOME-TOPO-0511 — a cor dos outros itens (app/kineoLandingTheme.ts) */
.klp select.kineo-idioma-menu:focus-visible{outline:2px solid var(--blue);outline-offset:3px}
.klp select.kineo-idioma-menu option{color:var(--txt);background:var(--card)}
.klp .nav-right .nav-mobile-menu select.kineo-idioma-menu{width:100%!important;max-width:none!important;min-height:44px;padding:10px 20px 10px 4px!important;font-size:15px!important;font-weight:500;color:var(--txt)!important;background-color:transparent!important;background-position:right 4px center;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;flex:none} /* KINEO-HOME-TOPO-0511 — vence o tema do seletor em .nav-right; a mesma linha dos itens do menu compacto */
.klp .nav-mobile-menu .nav-mobile-kicker{padding:18px 4px 6px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted2);font-weight:700}
.klp .nav-mobile-menu a.nav-mobile-more{font-size:14px;color:var(--muted)}

.klp .nav-links a.nav-on{color:var(--txt)}
.klp .nav-links a.nav-on::after{content:'';position:absolute;left:0;right:0;bottom:-8px;height:2px;border-radius:var(--r-pill);background:var(--blue)}
.klp .nav-right{display:flex;align-items:center;gap:14px}
.klp .nav-toggle-wrap{display:none}
.klp .nav-toggle-input{position:absolute;inset:0;width:44px;height:44px;opacity:0;margin:0;cursor:pointer;z-index:2}
.klp .nav-toggle-btn{display:flex;flex-direction:column;gap:5px;pointer-events:none}
.klp .nav-toggle-btn .bar{display:block;width:20px;height:2px;background:var(--txt);border-radius:var(--r-pill);transition:var(--dur-fast)}
.klp .nav-toggle-input:checked~.nav-toggle-btn .bar:nth-child(1){transform:translateY(7px) rotate(45deg)}
.klp .nav-toggle-input:checked~.nav-toggle-btn .bar:nth-child(2){opacity:0}
.klp .nav-toggle-input:checked~.nav-toggle-btn .bar:nth-child(3){transform:translateY(-7px) rotate(-45deg)}
.klp .nav-mobile-menu{display:none}
.klp .nav-toggle-input:checked~.nav-mobile-menu{display:flex}
/* KINEO-HERO-FIRSTFOLD-2026-08-07 — os espacos verticais do hero deixam de ser
   fixos e passam a escalar com a ALTURA da viewport (vh). Num notebook comum
   (1440x900 => ~790px uteis) 96px de padding-top eram quase 12% da dobra
   gastos em vazio antes de qualquer palavra. O clamp mantem o respiro em
   monitores altos (cap 88px) e comprime onde falta espaco (piso 22px).
   Medido, nao chutado — ver a conta completa no corpo do commit. */
.klp .hero::after{content:'';position:absolute;inset:0;pointer-events:none;opacity:.025;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.klp .hero{position:relative;padding:clamp(16px,2.4vh,40px) 0 0;overflow:hidden}
/* rgba(120,140,175) era um azul-acinzentado que nao existe em lugar nenhum da
   paleta — o unico tom solto do hero. Trocado pelo azul da marca, em duas
   camadas (uma quente e larga, uma fria e concentrada) para dar profundidade
   em vez de uma mancha chapada. */
.klp .hero .glow{position:absolute;width:980px;height:600px;left:50%;top:-180px;transform:translateX(-50%);background:radial-gradient(ellipse at 50% 40%,rgba(41,151,255,.13),transparent 64%),radial-gradient(ellipse at 50% 26%,rgba(255,255,255,.05),transparent 60%);pointer-events:none}
/* KINEO-HERO-FIRSTFOLD-2026-08-07 — 22px fixos viram clamp por altura de tela.
   A FONTE nao muda (o fundador aprovou a escala tipografica); so o respiro. */
.klp .hero-center .sub{font-size:clamp(1.08rem,2.1vw,1.3rem);color:var(--muted);max-width:544px;margin:clamp(10px,1.5vh,22px) 0 0;line-height:1.52;letter-spacing:-.005em;text-wrap:balance}
/* KINEO-HERO-NO-CHIPS-2026-08-05 — o <form> é o SHELL (sem moldura) e o card
   visual é um filho .composer. Os chips de tópico que ladeavam/empilhavam foram
   removidos (decisão do fundador após ver no ar), então o shell é uma coluna em
   todas as larguras e o card ocupa a largura toda do shell no desktop. */
.klp .composer-shell{display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:30px;width:100%}
.klp .composer:focus-within{border-color:rgba(41,151,255,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 26px 64px -30px rgba(0,0,0,1),0 0 0 3px rgba(41,151,255,.14)}
.klp .composer{display:flex;flex-direction:column;gap:14px;background:linear-gradient(180deg,var(--card2) 0%,var(--card) 100%);border:1px solid var(--line2);border-radius:var(--r-lg);padding:26px;width:100%;max-width:820px;min-height:300px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 26px 64px -30px rgba(0,0,0,1),0 0 0 1px rgba(41,151,255,.08);transition:box-shadow var(--dur-base) ease,border-color var(--dur-base) ease}
.klp .composer:focus-within{border-color:rgba(41,151,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 26px 64px -30px rgba(0,0,0,1),0 0 0 3px var(--blue-soft)}
.klp #try-kineo{scroll-margin-top:82px}
.klp .composer .ci{flex:1;width:100%;min-height:170px;resize:none;background:transparent;border:none;outline:none;color:var(--txt);font-size:18px;line-height:1.55;font-family:inherit;padding:6px 2px}
.klp .composer .ci::placeholder{color:var(--muted2)}
.klp .composer .cbtn{align-self:flex-end;white-space:nowrap;padding:14px 28px;font-size:15.5px;border-radius:var(--r-sm);transition:transform var(--dur-fast) var(--ease-swift),box-shadow var(--dur-base) ease}
.klp .composer .cbtn:hover{transform:translateY(-1px)}
.klp .composer-head{display:flex;align-items:center;justify-content:space-between;gap:14px}
.klp .composer-head label{font-size:15px;font-weight:700;color:var(--txt)}
.klp .composer-head span{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:var(--r-pill);background:rgba(41,151,255,.13);border:1px solid rgba(41,151,255,.28);color:var(--blue);font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.klp .composer-proof{font-size:12px;line-height:1.45;color:var(--muted2);text-align:right}
.klp section{padding:34px 0}
/* Sticky nav is 62px — keep in-page anchor targets from landing underneath it. */
.klp section[id],.klp [id^="try-"]{scroll-margin-top:78px}
.klp .sec-h{text-align:center;max-width:660px;margin:0 auto 26px}
/* ONDA7 (14/08): eyebrow de secao — o rotulo pequeno acima do h2 da estrutura de leitura (padrao Higgsfield) sem pedir um pixel a mais. */
.klp .hero a[target]{transition:border-color var(--dur-fast) ease,color var(--dur-fast) ease}
.klp .hero a[target]:hover{border-color:rgba(41,151,255,.5)!important;color:var(--txt)!important}
.klp #compare::before,.klp #pricing::before,.klp #faq::before{content:'';display:block;width:min(560px,72%);height:1px;margin:0 auto clamp(48px,7vh,84px);background:linear-gradient(90deg,transparent,var(--line2),transparent)}
/* KINEO-CONCORRENTES-2026-08-15 — 4 blocos da analise de concorrentes:
   statband (numeros reais), niches (29 paginas viram chips), sv (mini-visual
   por passo), fnote (nota do fundador — o toque humano que nenhum template tem). */
/* KINEO-ENGINE-WALL-2026-08-15 v2 — o layout REAL da home do Higgsfield
   (print do fundador): fileira de cards LARGOS com titulo caps ABAIXO da
   midia + bento dos motores (promo grande a esquerda, 6 tiles a direita com
   icone, nome, frase e badge). Nossos videos e motores reais. */
@keyframes ewsh{0%{background-position:200% 0}100%{background-position:-200% 0}}
.klp .ew-wrap{max-width:none;margin:0 auto;padding:0 32px}
.klp .ftr-row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.klp .ftr{display:block}
.klp .ftr-media{position:relative;aspect-ratio:16/10;border-radius:var(--r-sm);overflow:hidden;border:1px solid var(--line);background:linear-gradient(100deg,rgba(255,255,255,.035) 40%,rgba(255,255,255,.08) 50%,rgba(255,255,255,.035) 60%) var(--card2);background-size:200% 100%;animation:ewsh 1.6s linear infinite;transition:border-color var(--dur-fast) ease,transform var(--dur-base) var(--ease-swift)}
.klp .ftr:hover .ftr-media{border-color:rgba(41,151,255,.5);transform:translateY(-2px)}
.klp .ftr h3{margin-top:12px;font-size:13.5px;font-weight:750;letter-spacing:.04em;text-transform:uppercase;color:var(--txt);font-family:var(--font-display),var(--font-inter),sans-serif}
.klp .ftr p{margin-top:4px;font-size:13px;color:var(--muted2);line-height:1.45}
.klp .bento{display:grid;grid-template-columns:1.35fr 1fr 1fr 1fr;grid-auto-rows:minmax(122px,auto);gap:12px;margin-top:12px}
.klp .bento .promo{grid-row:span 2;position:relative;border-radius:var(--r-md);overflow:hidden;border:1px solid rgba(41,151,255,.28);background:radial-gradient(120% 90% at 15% 10%,rgba(41,151,255,.28),transparent 55%),radial-gradient(100% 80% at 85% 95%,rgba(41,151,255,.12),transparent 60%),linear-gradient(160deg,#0b1830 0%,#0a0f1c 45%,#0c0c0e 100%);display:flex;flex-direction:column;justify-content:center;padding:30px 28px}
.klp .bento .promo::before{content:'';position:absolute;left:-40px;top:-40px;width:220px;height:220px;border-radius:var(--r-pill);background:radial-gradient(circle,rgba(41,151,255,.35),transparent 70%);filter:blur(30px);pointer-events:none}
.klp .bento .promo>*{position:relative;z-index:1}
.klp .bento .promo h3{font-size:clamp(1.3rem,2.4vw,1.8rem);font-weight:650;letter-spacing:-.01em;line-height:1.12;text-transform:uppercase;font-family:var(--font-display),var(--font-inter),sans-serif}
.klp .bento .promo p{margin-top:10px;font-size:.95rem;color:var(--txt2);max-width:34ch}
.klp .bento .promo .btn{margin-top:20px;align-self:flex-start;padding:12px 24px;font-size:14.5px}
.klp .tile .tvid{position:absolute;inset:0;z-index:0;opacity:.45}
.klp .tile::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,13,.5) 0%,rgba(10,10,13,.9) 100%);z-index:1;pointer-events:none}
.klp .tile .trow,.klp .tile .tbody{position:relative;z-index:2}
.klp .tile:hover .tvid{opacity:.65}
.klp .tile{position:relative;border-radius:var(--r-md);border:1px solid var(--line);background:linear-gradient(160deg,var(--card2) 0%,var(--card) 60%);padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;transition:border-color var(--dur-fast) ease,background var(--dur-fast) ease,transform var(--dur-base) var(--ease-swift)}
.klp .tile .trow{display:flex;align-items:center;justify-content:space-between}
.klp .tile .tbody{display:flex;flex-direction:column;gap:2px}
.klp .tile:hover{border-color:rgba(41,151,255,.5);background:var(--card2);transform:translateY(-2px)}
.klp .tile .tic{width:30px;height:30px;border-radius:var(--r-xs);display:grid;place-items:center;color:var(--blue);background:rgba(41,151,255,.12);border:1px solid rgba(41,151,255,.3);transition:box-shadow var(--dur-fast) ease,border-color var(--dur-fast) ease}
.klp .tile:hover .tic{border-color:rgba(41,151,255,.6);box-shadow:0 0 14px rgba(41,151,255,.35)}
.klp .tile h3{font-size:1.02rem;font-weight:650;letter-spacing:-.01em;color:var(--txt);font-family:var(--font-display),var(--font-inter),sans-serif}
.klp .tile p{font-size:12.5px;color:var(--muted2);line-height:1.4}
.klp .tile .tb{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:3px 8px;border-radius:var(--r-pill);background:rgba(41,151,255,.13);border:1px solid rgba(41,151,255,.32);color:var(--blue)}
.klp .tile.hot{background:linear-gradient(135deg,#0b2a52 0%,#123a6e 45%,var(--card) 100%);border-color:rgba(41,151,255,.5)}
.klp .tile.hot:hover{background:linear-gradient(135deg,#0d3160 0%,#164382 45%,var(--card2) 100%)}
@media(max-width:1000px){.klp .ftr-row{grid-template-columns:repeat(2,1fr)}.klp .bento{grid-template-columns:1fr 1fr;grid-auto-rows:minmax(128px,auto)}.klp .bento .promo{grid-column:span 2;grid-row:span 1;min-height:0;padding:24px 22px}}
@media(max-width:560px){.klp .ftr-row{grid-template-columns:1fr 1fr;gap:10px}.klp .bento{grid-template-columns:1fr 1fr;gap:10px}}
.klp .ftr-row.rv .ftr,.klp .bento.rv>*{opacity:0;transform:translateY(14px);transition:opacity var(--dur-slow) var(--ease-out-expo),transform var(--dur-slow) var(--ease-out-expo)}
.klp .ftr-row.rv-in .ftr,.klp .bento.rv-in>*{opacity:1;transform:none}
.klp .ftr-row.rv-in .ftr:nth-child(2){transition-delay:60ms}
.klp .ftr-row.rv-in .ftr:nth-child(3){transition-delay:120ms}
.klp .ftr-row.rv-in .ftr:nth-child(4){transition-delay:180ms}
.klp .bento.rv-in>*:nth-child(2){transition-delay:60ms}
.klp .bento.rv-in>*:nth-child(3){transition-delay:110ms}
.klp .bento.rv-in>*:nth-child(4){transition-delay:160ms}
.klp .bento.rv-in>*:nth-child(5){transition-delay:210ms}
.klp .bento.rv-in>*:nth-child(6){transition-delay:260ms}
.klp .bento.rv-in>*:nth-child(7){transition-delay:310ms}
.klp .statband{display:flex;justify-content:center;gap:clamp(28px,6vw,84px);flex-wrap:wrap;margin:28px auto 0;padding-top:22px;border-top:1px solid var(--line)}
.klp .statband-item{display:flex;flex-direction:column;align-items:center;gap:4px}
.klp .statband-n{font-family:var(--font-display),var(--font-inter),sans-serif;font-weight:600;font-size:clamp(1.9rem,4vw,2.6rem);letter-spacing:-.02em;color:var(--txt)}
.klp .statband-l{font-size:12.5px;color:var(--muted2);letter-spacing:.02em}
.klp .niches{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:820px;margin:0 auto}
.klp .niches a{display:inline-flex;align-items:center;padding:9px 16px;border-radius:var(--r-pill);border:1px solid var(--line);background:var(--card);color:var(--txt2);font-size:13.5px;font-weight:600;transition:border-color var(--dur-fast) ease,color var(--dur-fast) ease,transform var(--dur-fast) var(--ease-swift)}
.klp .niches a:hover{border-color:rgba(41,151,255,.5);color:var(--txt);transform:translateY(-1px)}
.klp .sv{height:72px;border-radius:var(--r-sm);border:1px solid var(--line);background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}
.klp .sv1 span{font-size:12.5px;color:var(--muted);font-style:italic;padding:0 14px;text-align:center}
.klp .sv2{flex-direction:column;gap:6px;padding:0 18px}
.klp .sv2 i{display:block;height:6px;border-radius:var(--r-pill);background:linear-gradient(90deg,rgba(41,151,255,.35),rgba(255,255,255,.10));width:100%}
.klp .sv2 i:nth-child(2){width:78%}
.klp .sv2 i:nth-child(3){width:56%}
.klp .sv3{background:url('/videos/example-sentinel.webp') center/cover}
.klp .sv3::after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.25)}
.klp .sv3 b{position:relative;z-index:1;width:26px;height:26px;border-radius:var(--r-pill);background:rgba(41,151,255,.9);display:grid;place-items:center;color:#fff;font-size:12px}
.klp .fnote{max-width:640px;margin:0 auto;text-align:center}
.klp .fnote p{font-size:1.08rem;line-height:1.7;color:var(--txt2)}
.klp .fnote .sig{margin-top:14px;font-size:13px;color:var(--muted2)}
.klp .fnote .sig b{color:var(--txt);font-weight:650}
.klp .sec-eyebrow{display:block;margin-bottom:14px;font-size:12px;font-weight:750;letter-spacing:.14em;text-transform:uppercase;color:var(--blue)}
.klp .sec-h h2{font-size:clamp(2.05rem,4.4vw,3.05rem);font-weight:600;letter-spacing:-.026em;line-height:1.08;text-wrap:balance;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif}
.klp .sec-h p{margin-top:18px;color:var(--muted);font-size:1.12rem;line-height:1.55;text-wrap:balance}
.klp .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
/* ONDA7: conector visual entre os passos — a sequencia vira um caminho, nao 3 caixas soltas. */
.klp .steps{counter-reset:kstep}
.klp .step{position:relative;counter-increment:kstep;overflow:hidden}
.klp .step::before{content:counter(kstep);position:absolute;right:14px;top:2px;font-size:112px;font-weight:700;line-height:1;color:rgba(255,255,255,.035);font-family:var(--font-display),var(--font-inter),'Inter',sans-serif;pointer-events:none}
@media(min-width:781px){.klp .step:not(:last-child)::after{content:'→';position:absolute;top:50%;right:-17px;transform:translateY(-50%);color:var(--muted2);font-size:15px;pointer-events:none}}
.klp .step{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:32px;box-shadow:var(--sh-card);transition:transform var(--dur-fast) var(--ease-swift),border-color var(--dur-fast) ease,box-shadow var(--dur-fast) ease}
.klp .step:hover{border-color:rgba(41,151,255,.35);transform:translateY(-3px);box-shadow:var(--sh-card-h)}
/* "Step 1/2/3" era texto cinza solto de 14px, do mesmo peso do corpo — nao
   marcava sequencia nenhuma. Virou um selo numerado, que e o que a palavra
   "step" promete. Mesmo texto. */
.klp .step .n{display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:var(--r-pill);font-size:12px;font-weight:750;letter-spacing:.08em;text-transform:uppercase;color:var(--blue);background:rgba(41,151,255,.11);border:1px solid rgba(41,151,255,.26)}
.klp .step h3{margin-top:18px;font-size:1.28rem;font-weight:600;letter-spacing:-.018em;line-height:1.22;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif}
.klp .step p{margin-top:11px;color:var(--muted);font-size:.99rem;line-height:1.62}
.klp .vcard{aspect-ratio:9/16;border-radius:var(--r-md);background:radial-gradient(120% 80% at 50% 0%,var(--s3),var(--s0) 72%);border:1px solid var(--line);position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:15px;box-shadow:var(--sh-card);transition:transform var(--dur-base) var(--ease-swift),border-color var(--dur-base) ease,box-shadow var(--dur-base) ease}
.klp .vcard:hover,.klp .vcard:focus-visible,.klp .vcard:focus-within{border-color:rgba(41,151,255,.4);transform:translateY(-5px);box-shadow:var(--sh-card-h),0 0 0 1px rgba(41,151,255,.18)}
/* O texto do card fica sobre video em movimento — sem esta camada o titulo
   some assim que passa um frame claro. */
.klp .vcard::after{content:'';position:absolute;left:0;right:0;bottom:0;height:58%;background:linear-gradient(180deg,transparent,rgba(0,0,0,.72));pointer-events:none;z-index:1}
.klp .vcard .vt{position:relative;z-index:2}
.klp .vcard .vt{font-size:14px;font-weight:700;line-height:1.25;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6)}
.klp .cmp{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);overflow-x:auto;position:relative;box-shadow:var(--sh-card)}
.klp .cmp table{width:100%;min-width:560px;border-collapse:collapse;font-size:14.5px}
.klp .cmp th,.klp .cmp td{padding:15px 18px;text-align:center;border-bottom:1px solid rgba(255,255,255,.055)}
.klp .cmp th:first-child,.klp .cmp td:first-child{text-align:left;color:var(--muted);font-weight:400;position:sticky;left:0;background:var(--card2);z-index:1}
.klp .cmp thead th{font-weight:650;color:var(--muted);font-size:13px;letter-spacing:.02em;padding-top:18px;padding-bottom:18px}
/* A coluna "Kineo" agora e uma coluna de verdade — faixa azul continua, com
   as pontas arredondadas no topo e na base, em vez de um cinza quase invisivel
   em rgba(255,255,255,.04) que nao dizia qual coluna importa. */
.klp .cmp thead th.us,.klp .cmp td.us{background:linear-gradient(180deg,rgba(41,151,255,.13),rgba(41,151,255,.07));box-shadow:inset 1px 0 0 rgba(41,151,255,.22),inset -1px 0 0 rgba(41,151,255,.22)}
.klp .cmp thead th.us{color:var(--txt);border-top-left-radius:var(--r-sm);border-top-right-radius:var(--r-sm);box-shadow:inset 1px 1px 0 rgba(41,151,255,.3),inset -1px 0 0 rgba(41,151,255,.3)}
.klp .cmp tbody tr:last-child td.us{border-bottom-left-radius:var(--r-sm);border-bottom-right-radius:var(--r-sm);box-shadow:inset 1px 0 0 rgba(41,151,255,.22),inset -1px -1px 0 rgba(41,151,255,.22)}
.klp .cmp td.us{color:var(--txt);font-weight:700}
.klp .cmp tbody tr:nth-child(even) td{background:rgba(255,255,255,.012)}
.klp .cmp tbody tr:hover td{background:rgba(255,255,255,.018)}
.klp .cmp tbody tr:hover td:first-child{background:var(--s3)}
.klp .cmp .no{color:var(--muted2)}
.klp .cmp tr:last-child td{border-bottom:none}
.klp .price{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;align-items:stretch}
.klp .plan{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:32px 28px;display:flex;flex-direction:column;box-shadow:var(--sh-card);transition:transform var(--dur-fast) var(--ease-swift),border-color var(--dur-fast) ease,box-shadow var(--dur-fast) ease}
.klp .plan:hover,.klp .plan:focus-visible,.klp .plan:focus-within{transform:translateY(-4px);border-color:var(--blue);box-shadow:0 0 0 1.5px var(--blue),0 18px 44px -18px rgba(41,151,255,.32)}
.klp .plan.pop{background:linear-gradient(180deg,var(--s3) 0%,var(--card2) 100%);border-color:rgba(41,151,255,.55);box-shadow:0 0 0 1px rgba(41,151,255,.25),var(--sh-card-h)}
.klp .plan.pop:hover,.klp .plan.pop:focus-visible,.klp .plan.pop:focus-within{border-color:var(--blue);box-shadow:0 0 0 1.5px var(--blue),0 12px 34px rgba(41,151,255,.16)}
.klp .plan{position:relative}
.klp .plan .pt{font-size:12px;font-weight:750;letter-spacing:.07em;text-transform:uppercase;color:var(--muted2)}
/* O card "Most popular" so tinha um cinza levemente mais claro para se
   distinguir — na pratica, nada. O proprio rotulo que ja estava la vira uma
   fita flutuante na borda de cima, que e como um plano recomendado se anuncia.
   Mesmo texto, so reposicionado. */
.klp .plan.pop{padding-top:40px}
.klp .plan.pop .pt{position:absolute;top:-12px;left:50%;transform:translateX(-50%);white-space:nowrap;color:#fff;background:var(--blue);border-radius:var(--r-pill);padding:6px 15px;font-size:12px;letter-spacing:.1em;box-shadow:0 6px 20px -6px rgba(41,151,255,.85)}
.klp .plan .nm{margin-top:12px;font-size:1.34rem;font-weight:600;letter-spacing:-.014em;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif}
.klp .plan.pop .nm{margin-top:0}
.klp .plan .pr{margin-top:8px;font-size:2.75rem;font-weight:600;letter-spacing:-.03em;line-height:1;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif}
.klp .plan .pr span{font-size:1rem;font-weight:500;color:var(--muted);letter-spacing:0}
.klp .plan .pr-then{margin-top:7px;font-size:.85rem;font-weight:550;color:var(--muted2)}
/* KINEO-HOME-TEXTOS-2026-10-12 — preço cheio riscado ao lado do 1º mês com 20% (Creator/Studio mensal). */
.klp .plan .pr .pr-was{font-size:1.15rem;font-weight:500;color:var(--muted);letter-spacing:0;margin-right:8px;text-decoration:line-through}
/* Linha fina separando "quanto custa" de "o que vem" — antes as duas
   informacoes eram um bloco unico e a lista comecava sem respiro. */
.klp .plan ul{list-style:none;margin:24px 0 26px;padding-top:22px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:13px}
.klp .plan li{display:flex;gap:11px;font-size:14.5px;line-height:1.5;color:var(--muted)}
.klp .plan li b{color:var(--txt);font-weight:650}
.klp .plan li .ck{color:var(--blue);flex:none;display:grid;place-items:center;width:19px;height:19px;margin-top:1px;border-radius:var(--r-pill);background:rgba(41,151,255,.13);font-size:12px;font-weight:800}
.klp .plan .btn{justify-content:center;margin-top:auto;width:100%}
.klp .home-pricing-checkout-error{margin:9px 4px 0;color:#ff8b8b;font-size:12px;font-weight:700;line-height:1.45;text-align:center}
/* KINEO-HOME-POLISH-R2-2026-07-27 — ICONOGRAFIA PROPRIA.
   Os 8 cards do toolkit usavam emoji de sistema (🎬 🎭 🫥 📦 🌀 🖼️ 🔥 ⚡).
   Emoji renderiza com desenho, peso e altura-x diferentes em cada SO — no
   Windows os oito ficavam coloridos e desalinhados entre si, o que le como
   "clipart", nao como produto. Agora sao 8 SVGs inline no MESMO grid de
   24x24, mesma espessura de traco (1.6), todos herdando currentColor, dentro
   de uma placa de 46px identica. Sem biblioteca, sem fonte, sem dependencia. */
.klp .tico{width:52px;height:52px;border-radius:var(--r-sm);display:grid;place-items:center;color:var(--blue);background:linear-gradient(180deg,rgba(41,151,255,.14),rgba(41,151,255,.05));border:1px solid rgba(41,151,255,.26);box-shadow:inset 0 1px 0 rgba(255,255,255,.08);flex:none;transition:transform var(--dur-fast) var(--ease-swift),border-color var(--dur-fast) ease,box-shadow var(--dur-fast) ease}
.klp .tcard:hover .tico,.klp .tcard:focus-within .tico{transform:translateY(-1px) scale(1.04);border-color:rgba(41,151,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 6px 18px -8px rgba(41,151,255,.6)}
.klp .tico svg{display:block}
.klp .tools{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.klp .tcard{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:26px 22px;box-shadow:var(--sh-card);transition:transform var(--dur-fast) var(--ease-swift),border-color var(--dur-fast) ease,box-shadow var(--dur-fast) ease;display:flex;flex-direction:column;gap:6px}
.klp .tcard:hover,.klp .tcard:focus-visible,.klp .tcard:focus-within{border-color:rgba(41,151,255,.38);transform:translateY(-3px);box-shadow:var(--sh-card-h)}
.klp .tcard h3{font-size:1.06rem;font-weight:650;letter-spacing:-.015em;margin-top:14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif;font-weight:600}
.klp .tcard p{font-size:.93rem;color:var(--muted);line-height:1.58;margin-top:6px}
.klp .tcard .tlink{margin-top:auto;padding-top:16px;color:var(--blue);font-size:.87rem;font-weight:650;display:inline-flex;align-items:center;gap:5px;transition:gap var(--dur-fast) ease}
.klp .tcard:hover .tlink{gap:9px}
@keyframes badgeIn{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}
.klp .badge{animation:badgeIn .4s var(--ease-out-expo) .3s both;display:inline-flex;align-items:center;height:22px;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.09em;color:var(--blue);background:rgba(41,151,255,.13);border:1px solid rgba(41,151,255,.32);padding:0 7px;border-radius:var(--r-pill)}
.klp .gallery-cap{max-width:760px;margin-left:auto;margin-right:auto;line-height:1.65}
.klp .nav-cta{display:flex;align-items:center;gap:10px}
/* Dia 5 (13/08): fade-up das secoes ao rolar. .rv so e aplicada por JS (o
   RevealOnScroll) a secoes abaixo da dobra — sem JS nada fica escondido. */
/* R3 (14/08): cascata interna — o RevealOnScroll ja observa .tools/.steps/.price; os FILHOS entram em degrau quando o bloco revela. Sem JS novo. */
.klp .steps.rv .step,.klp .tools.rv .tcard,.klp .price.rv .plan{opacity:0;transform:translateY(14px);transition:opacity var(--dur-slow) var(--ease-out-expo),transform var(--dur-slow) var(--ease-out-expo)}
.klp .steps.rv-in .step,.klp .tools.rv-in .tcard,.klp .price.rv-in .plan{opacity:1;transform:none}
.klp .steps.rv-in .step:nth-child(2){transition-delay:70ms}
.klp .steps.rv-in .step:nth-child(3){transition-delay:140ms}
.klp .price.rv-in .plan:nth-child(2){transition-delay:80ms}
.klp .price.rv-in .plan:nth-child(3){transition-delay:160ms}
.klp .tools.rv-in .tcard:nth-child(2){transition-delay:40ms}
.klp .tools.rv-in .tcard:nth-child(3){transition-delay:80ms}
.klp .tools.rv-in .tcard:nth-child(4){transition-delay:120ms}
.klp .tools.rv-in .tcard:nth-child(5){transition-delay:160ms}
.klp .tools.rv-in .tcard:nth-child(6){transition-delay:200ms}
.klp .tools.rv-in .tcard:nth-child(7){transition-delay:240ms}
.klp .tools.rv-in .tcard:nth-child(8){transition-delay:280ms}
.klp .rv{opacity:0;transform:translateY(18px);transition:opacity var(--dur-slow) var(--ease-out-expo),transform var(--dur-slow) var(--ease-out-expo)}
.klp .rv.rv-in{opacity:1;transform:none}
.klp .hvid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;transition:transform var(--dur-base) var(--ease-swift),opacity var(--dur-base) var(--ease-swift)}
.klp .vcard .hvid{border-radius:var(--r-md)}
/* KINEO-HIGGSFIELD-20D dias 2-4 (13/08). Dia 2: o <video> nasce invisivel por
   cima do poster (que agora e camada permanente) e entra em crossfade
   --dur-base no evento playing — nada "pisca". Dia 4: hover da zoom 1.04 no
   CONTEUDO (img ou video), dentro da moldura com overflow:hidden — a
   microinteracao assinatura do Higgsfield: o conteudo responde, nao so a
   moldura. */
.klp .vcard video.hvid{opacity:0}
.klp .vcard video.hvid.hv-on{opacity:1}
.klp .vcard:hover .hvid,.klp .vcard:focus-within .hvid{transform:scale(1.04)}
/* Dia 3: entrada em cascata da galeria — fade-up 400ms com 60ms de degrau por
   card, so opacity/transform (CLS zero), fill backwards (o delay segura o
   estado inicial). So roda para quem aceita movimento; reduced-motion ve os
   seis posters parados, como sempre. */
@media (prefers-reduced-motion: no-preference){
.klp .hero-gallery .vcard{animation:hgIn var(--dur-slow) var(--ease-out-expo) backwards}
.klp .hero-gallery .vcard:nth-child(2){animation-delay:60ms}
.klp .hero-gallery .vcard:nth-child(3){animation-delay:120ms}
.klp .hero-gallery .vcard:nth-child(4){animation-delay:180ms}
.klp .hero-gallery .vcard:nth-child(5){animation-delay:240ms}
.klp .hero-gallery .vcard:nth-child(6){animation-delay:300ms}
@keyframes hgIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
}
@media(max-width:820px){.klp .tools{grid-template-columns:repeat(2,1fr)}}
@media(max-width:520px){.klp .tools{grid-template-columns:1fr}}
/* Empilhado, a fita "Most popular" (top:-12px) invadiria o card de cima com
   o gap original de 18px. 30px deixa a fita respirar. */
@media(max-width:940px){
.klp .composer{margin-left:auto;margin-right:auto}.klp .price{grid-template-columns:1fr;max-width:400px;margin:0 auto;gap:30px}
}
/* BUSINESS-NAV-20260924: leave room for the translated business destination. */
/* KINEO-HOME-REMODELA-2010 — 7 itens no topo (4 principais + conector + Trending + Pricing): rótulo numa linha só e espaço menor até o menu compacto (1200px) */
.klp .nav-links>.nd>summary{white-space:nowrap} /* KINEO-HOME-REMODELA-2010 */
@media(max-width:1390px) and (min-width:1201px){.klp .nav-links{gap:18px}} /* KINEO-HOME-REMODELA-2010 */
@media(max-width:1300px) and (min-width:1201px){.klp .nav-links{gap:14px;font-size:14px}} /* KINEO-HOME-REMODELA-2010 */
/* KINEO-GALERIA-HOME-2710 — 8 itens no topo ("Made with Kineo" entrou): medido no navegador, a fileira encostava no logo e no seletor de língua abaixo de ~1320px. Mesma regra do KINEO-GROWTH-TOOLS-NAV: o menu compacto entra ANTES de encostar (1201–1320 = o compacto de ≤1200, igualzinho); 1321–1390 aperta o espaço. */
@media(max-width:1390px) and (min-width:1321px){.klp .nav-links{gap:13px;font-size:14px}} /* KINEO-GALERIA-HOME-2710 */
@media(max-width:1320px) and (min-width:1201px){.klp .nav-links{display:none}.klp .nav-login{display:none}.klp .nav-toggle-wrap{display:inline-flex;position:relative;width:44px;height:44px;align-items:center;justify-content:center}.klp .nav-in{display:flex;justify-content:space-between;height:78px}.klp .nav-right{margin-inline-start:auto}.klp .nav-mobile-menu{position:fixed;top:78px;left:0;right:0;flex-direction:column;background:var(--s0);border-bottom:1px solid var(--line);padding:8px 28px 20px;gap:2px;max-height:calc(100dvh - 78px);overflow-y:auto;z-index:49}.klp .nav-mobile-menu a{min-height:44px;display:flex;align-items:center;padding:10px 4px;font-size:15px;font-weight:500;color:var(--txt);border-bottom:1px solid var(--line)}.klp .nav-mobile-menu a:last-child{border-bottom:none}.klp .nav-mobile-menu a:hover,.klp .nav-mobile-menu a:focus-visible{color:var(--blue)}.klp .nav-mobile-menu a.btn{margin-top:12px;min-height:48px;justify-content:center;border-bottom:none;font-weight:600}} /* KINEO-GALERIA-HOME-2710 */
@media(max-width:1200px){
/* KINEO-GROWTH-TOOLS-NAV-2026-08-29 — o oitavo destino público ultrapassava
   o espaço disponível em tablets. A navegação compacta entra antes que os
   links encostem no CTA; as demais regras mobile continuam em 780px. */
.klp .nav-links{display:none}
/* KINEO-NAV-4-ITENS-2026-09-25 — no compacto o Log in mora no menu. */
.klp .nav-login{display:none}
.klp .nav-toggle-wrap{display:inline-flex;position:relative;width:44px;height:44px;align-items:center;justify-content:center}
.klp .nav-mobile-menu{position:fixed;top:62px;left:0;right:0;flex-direction:column;background:var(--s0);border-bottom:1px solid var(--line);padding:8px 28px 20px;gap:2px;max-height:calc(100vh - 62px);overflow-y:auto;z-index:49}
.klp .nav-mobile-menu a{min-height:44px;display:flex;align-items:center;padding:10px 4px;font-size:15px;font-weight:500;color:var(--txt);border-bottom:1px solid var(--line)}
.klp .nav-mobile-menu a:last-child{border-bottom:none}
.klp .nav-mobile-menu a:hover,.klp .nav-mobile-menu a:focus-visible{color:var(--blue)}
.klp .nav-mobile-menu a.btn{margin-top:12px;min-height:48px;justify-content:center;border-bottom:none;color:#000;font-weight:600}
.klp .nav-mobile-menu a.btn:hover,.klp .nav-mobile-menu a.btn:focus-visible{color:#000}
}
@media(max-width:780px){
.klp .steps{grid-template-columns:1fr}
.klp .nav-links{display:none}
.klp section{padding:26px 0}
.klp .sec-h{margin-bottom:40px}
.klp .nav-toggle-wrap{display:inline-flex;position:relative;width:44px;height:44px;align-items:center;justify-content:center}
.klp .nav-mobile-menu{position:fixed;top:62px;left:0;right:0;flex-direction:column;background:var(--s0);border-bottom:1px solid var(--line);padding:8px 28px 20px;gap:2px;max-height:calc(100vh - 62px);overflow-y:auto;z-index:49}
.klp .nav-mobile-menu a{min-height:44px;display:flex;align-items:center;padding:10px 4px;font-size:15px;font-weight:500;color:var(--txt);border-bottom:1px solid var(--line)}
.klp .nav-mobile-menu a:last-child{border-bottom:none}
.klp .nav-mobile-menu a:hover,.klp .nav-mobile-menu a:focus-visible{color:var(--blue)}
.klp .nav-mobile-menu a.btn{margin-top:12px;min-height:48px;justify-content:center;border-bottom:none;color:#000;font-weight:600}
.klp .nav-mobile-menu a.btn:hover,.klp .nav-mobile-menu a.btn:focus-visible{color:#000}
/* KINEO-HOME-POLISH-R2-2026-07-27 — TABELA DE COMPARACAO NO MOBILE.
   Antes: scroll horizontal cru de uma tabela de 560px dentro de uma tela de
   390px. O visitante via UMA coluna e meia, tinha que arrastar para descobrir
   que a coluna dele era a primeira, e a dica "Swipe to compare" ficava
   alinhada a direita, longe de onde o dedo estava.
   Agora: cada LINHA vira um card. O nome da caracteristica e o titulo do card;
   os 4 concorrentes viram linhas rotuladas (o rotulo sai do atributo
   data-label no <td>, que espelha exatamente o <th> do cabecalho — nenhum
   texto novo foi escrito). A linha do Kineo fica destacada em azul dentro de
   cada card, entao a resposta "e o Kineo, faz?" aparece sem nenhum arraste.
   Nenhuma palavra da tabela mudou; so a forma. */
/* ONDA7 (14/08): .cmp-hint removido — nunca renderizava (display:none sem override) e o mobile usa cards, nao swipe. */
.klp .cmp{background:transparent;border:none;border-radius:0;overflow:visible;box-shadow:none}
.klp .cmp table,.klp .cmp tbody,.klp .cmp tr,.klp .cmp td{display:block;width:100%;min-width:0}
.klp .cmp thead{display:none}
.klp .cmp tr{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);box-shadow:var(--sh-card);margin-bottom:12px;overflow:hidden}
.klp .cmp tr:last-child{margin-bottom:0}
.klp .cmp td{display:flex;align-items:center;justify-content:space-between;gap:18px;text-align:right;padding:11px 16px;border-bottom:1px solid rgba(255,255,255,.05);font-size:14px}
.klp .cmp td::before{content:attr(data-label);color:var(--muted);font-weight:500;font-size:13px;text-align:left;flex:none}
/* Primeira celula = titulo do card (a caracteristica). */
.klp .cmp td:first-child{display:block;position:static;text-align:left;background:rgba(255,255,255,.028);color:var(--txt);font-weight:650;font-size:14.5px;line-height:1.35;padding:14px 16px}
.klp .cmp td:first-child::before{content:none}
.klp .cmp thead th.us,.klp .cmp td.us{border-radius:0;box-shadow:none}
.klp .cmp td.us{background:rgba(41,151,255,.1);box-shadow:inset 2px 0 0 var(--blue)}
.klp .cmp td.us::before{color:#8cc6ff;font-weight:700}
.klp .cmp tbody tr:last-child td.us{border-radius:0}
.klp .cmp tr td:last-child{border-bottom:none}
.klp .cmp tbody tr:hover td,.klp .cmp tbody tr:hover td:first-child{background:inherit}
.klp .cmp tbody tr:hover td.us{background:rgba(41,151,255,.1)}
}
@media(max-width:520px){.klp .composer{flex-direction:column;align-items:stretch;padding:14px;gap:12px}.klp .composer .cbtn{align-self:stretch;justify-content:center}.klp .composer-proof{text-align:center}}
@media(max-width:560px){.klp .composer .ci{min-height:64px}.klp .hero{padding-top:40px}.klp .composer-shell{margin-top:28px;gap:12px}.klp .composer .cbtn{order:1}.klp .composer-proof{order:1}}
/* KINEO-HERO-BIGGER-2026-08-05 — 780px era a medida de leitura do h1/.sub, mas
   também travava a largura útil do composer. O container passa a 1024px (= a
   largura interna do .wrap, então nada estoura na horizontal) e o h1 recebe a
   medida de leitura antiga de volta, já que é ele quem precisava dela. */
.klp .hero-center{position:relative;z-index:1;text-align:center;max-width:1024px;margin:0 auto}
.klp .hero-center h1{margin:0 auto;max-width:780px;font-size:clamp(3.1rem,7.6vw,6rem);font-weight:640;line-height:.99;letter-spacing:-.045em;text-wrap:balance;font-family:var(--font-display),var(--font-inter),'Inter',sans-serif;font-weight:600;letter-spacing:-.028em}
.klp .hero-center .sub{margin-left:auto;margin-right:auto}
@media(max-width:780px){.klp .hero-center h1{font-size:clamp(2.35rem,8.4vw,3.7rem);line-height:1.02;letter-spacing:-.038em}.klp .hero-center .sub{font-size:1.06rem;max-width:38ch}}
/* KINEO-HERO-FIRSTFOLD-2026-08-07 — 44px fixos entre o subtitulo e a caixa.
   Vira clamp por vh: 44px continua em telas altas, ~19px num notebook de 790px
   uteis. A caixa (667x432) nao encolhe — so o vazio acima dela. */
.klp .hero-center .composer-shell{margin:clamp(15px,2.4vh,44px) auto 0;max-width:1024px;text-align:left}
.klp .hero-center .composer{margin:0 auto;max-width:860px;min-height:auto}
/* KINEO-HERO-DECLUTTER-2026-07-30 — 104px deixava um vazio de quase uma dobra
   entre o placeholder e os atalhos de tópico, e o card lia como "faltando algo".
   84px ainda comporta as 3 linhas de rows={3} sem barra de rolagem.
   KINEO-HERO-BIGGER-2026-08-05 — os atalhos saíram de dentro do card, então os
   ~58px que eles ocupavam (pílula de 44px + gap) voltam para a área de escrita:
   118px a 18px/1.55 são ~4 linhas visíveis. O card não fica mais comprido do
   que era — só deixa de ser uma faixa fina. */
.klp .hero-center .composer .ci{min-height:118px}
.klp .hero-center .trust{text-align:center}
/* KINEO-HERO-667x432-2026-08-06 — nova medida decidida pelo fundador: 820×475
   empurrava a fileira de 6 Shorts (hero-gallery) para fora da primeira dobra.
   Com 667px de largura por 432px de altura os cards da galeria aparecem JÁ
   na 1ª dobra, que é o objetivo. min-height em vez de height travado porque
   a linha de erro e o script gerado inline nascem DENTRO do card — com
   altura fixa eles estourariam; no estado vazio o card fecha em exatamente
   432px porque a textarea (flex:1 na base) absorve toda a folga vertical
   entre label, CTA e proof, sem scroll interno. Fonte da textarea volta de
   19px para 18px — 19px ficava desproporcional na caixa menor.
   Abaixo de 900px nada disto se aplica: o card volta a width:100% fluido
   com altura auto (textarea 118px → 92px em ≤560), nunca 667 fixo, nunca
   overflow horizontal. */
@media(min-width:900px){
.klp .hero-center .composer{width:667px;max-width:667px;min-height:432px}
.klp .hero-center .composer .ci{font-size:18px}
}
@media(max-width:560px){.klp .hero-center .composer-shell{margin-top:28px}.klp .hero-center .composer .ci{min-height:92px}}
/* KINEO-HERO-SHOWCASE-2026-08-05 — seis Shorts reais lado a lado, logo abaixo
   da caixa. No desktop é uma fileira de 6; até 900px vira carrossel horizontal
   com scroll-snap (o container rola, a PÁGINA não — nada de overflow lateral)
   e o card fica com ~38% da largura, então três aparecem e o quarto assoma na
   borda, que é o que convida a arrastar. */
/* KINEO-HERO-FIRSTFOLD-2026-08-07 — margem superior da fileira em clamp por vh.
   Os overrides de <=900px (34px) e <=560px (30px) vem DEPOIS no arquivo e
   continuam ganhando por ordem — mobile/tablet nao herdam este clamp. */
.klp .hero-gallery::before{content:'';position:absolute;left:50%;bottom:-60px;transform:translateX(-50%);width:min(900px,90%);height:260px;background:radial-gradient(ellipse at 50% 100%,rgba(41,151,255,.10),transparent 70%);pointer-events:none;z-index:0}
.klp .hero-gallery{position:relative;z-index:1;display:grid;grid-template-columns:repeat(6,1fr);gap:12px;max-width:100%;margin:clamp(15px,2.2vh,44px) auto 0}
.klp .sr-h1{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.klp .hero-ftr{position:relative;z-index:1;margin-top:clamp(14px,2.2vh,30px);display:flex;gap:14px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding-bottom:8px}
.klp .hero-ftr::-webkit-scrollbar{display:none}
.klp .hero-ftr .ftr{flex:1 0 clamp(280px,calc((100vw - 106px)/4),560px);scroll-snap-align:start}
@media(max-width:700px){.klp .hero-ftr{display:grid;grid-template-columns:1fr 1fr;gap:10px;overflow:visible}.klp .hero-ftr .ftr{flex:none;width:100%}.klp .hero-ftr .ftr h3{font-size:12px}.klp .hero-ftr .ftr p{font-size:12px}}
.klp .hero-ftr::after{content:'';position:absolute;left:50%;bottom:-70px;transform:translateX(-50%);width:min(900px,90%);height:260px;background:radial-gradient(ellipse at 50% 100%,rgba(41,151,255,.10),transparent 70%);pointer-events:none;z-index:0}
.klp .ec-ftr .ftr-media{display:block;aspect-ratio:500/280}
.klp .ec-ftr .ftr-media video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .28s cubic-bezier(.4,0,.2,1)}/*KINEO-CARD-SHARP-2026-08-19: 0.65s de blend entre dois frames diferentes lia como 'sem brilho/borrado' (fundador); 0.28s = corte com respiro*/
.klp .ec-ftr .ftr-media video.hv-on{opacity:1}
/* Same wide geometry for every engine. Only Omni source/framing differs:
   no baked side fill; upper focal point keeps presenter faces in view. */
.klp .ec-ftr.ec-natural .ftr-media{background:#000;animation:none}
.klp .ec-ftr.ec-natural .ftr-media video,.klp .ec-ftr.ec-natural .ec-poster{object-fit:cover;object-position:50% 23%;transition:none}
.klp .hero-line{position:relative;z-index:1;text-align:center;font-size:14.5px;font-weight:600;color:var(--txt);margin:2px auto 0;max-width:72ch}
.klp .hero-line span{color:var(--muted2);font-weight:550}
@media(max-width:700px){.klp .hero-line{font-size:12.5px}.klp .ec-go{opacity:1;transform:none;font-size:12px;padding:6px 11px}}
.klp .tr-wrap{position:relative}
.klp .tr-wrap::after{content:'';position:absolute;top:0;bottom:6px;right:0;width:70px;background:linear-gradient(90deg,transparent,var(--s0));pointer-events:none;z-index:2}
.klp .tr-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:38px;height:38px;border-radius:var(--r-pill);border:1px solid var(--line);background:rgba(17,17,21,.9);color:#fff;font-size:20px;line-height:1;display:grid;place-items:center;cursor:pointer;transition:border-color var(--dur-fast) ease,background var(--dur-fast) ease}
.klp .tr-nav:hover{border-color:rgba(41,151,255,.6);background:rgba(41,151,255,.15)}
.klp .tr-prev{left:-8px}
.klp .tr-next{right:-8px}
@media(max-width:700px){.klp .tr-nav{display:none}.klp .tr-wrap::after{width:34px}}
.klp .faq .qa{max-width:860px;margin-left:auto;margin-right:auto}
.klp .fnote{max-width:820px;margin-left:auto;margin-right:auto}

.klp .ec-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.klp .ec-chip{position:absolute;top:10px;left:10px;z-index:2;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.25);border-radius:var(--r-pill);padding:4px 10px;backdrop-filter:blur(6px)}
.klp .ec-dots{position:absolute;top:14px;right:12px;z-index:2;display:flex;gap:4px}
.klp .ec-dots i{position:relative;overflow:hidden;width:14px;height:2.5px;border-radius:var(--r-pill);background:rgba(255,255,255,.3)}
.klp .ec-dots i.on::after{content:'';position:absolute;inset:0;background:#fff;transform-origin:left;animation:ecFill 8s linear forwards}
@keyframes ecFill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.klp .ec-go{position:absolute;right:10px;bottom:10px;z-index:2;font-size:12px;font-weight:700;color:#000;background:#fff;border-radius:var(--r-pill);padding:7px 14px;opacity:0;transform:translateY(4px);transition:opacity var(--dur-fast) ease,transform var(--dur-fast) var(--ease-swift)}
.klp .ec-ftr:hover .ec-go,.klp .ec-ftr:focus-visible .ec-go{opacity:1;transform:none}
.klp .proofline{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:14px;padding-bottom:10px;font-size:12px;color:var(--muted2)}
.klp .pl-badge{font-weight:600;font-size:12px;border:1px solid var(--line);border-radius:var(--r-pill);padding:4px 10px;color:var(--muted2);text-decoration:none}
a.pl-badge:hover{color:var(--txt);border-color:rgba(41,151,255,.5)}
.klp .tr-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.klp .tr-all{font-size:13.5px;font-weight:650}
.klp .tr-row{display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scrollbar-width:none;padding-bottom:6px}
.klp .tr-row::-webkit-scrollbar{display:none}
.klp .tr-card{position:relative;flex:0 0 clamp(150px,13vw,200px);aspect-ratio:9/16;border-radius:var(--r-sm);overflow:hidden;border:1px solid var(--line);background:linear-gradient(100deg,rgba(255,255,255,.035) 40%,rgba(255,255,255,.08) 50%,rgba(255,255,255,.035) 60%) var(--card2);background-size:200% 100%;animation:ewsh 1.6s linear infinite;scroll-snap-align:start;transition:transform var(--dur-base) var(--ease-swift),border-color var(--dur-fast) ease}
.klp .tr-card:hover{transform:translateY(-3px);border-color:rgba(41,151,255,.5)}
.klp .tr-badge{position:absolute;top:8px;left:8px;z-index:2;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.22);border-radius:var(--r-xs);padding:3px 7px;backdrop-filter:blur(4px)}
.klp .tr-title{position:absolute;inset-inline:0;bottom:0;z-index:2;padding:26px 10px 10px;font-size:12px;font-weight:650;line-height:1.3;color:#fff;background:linear-gradient(0deg,rgba(0,0,0,.85),transparent)}
.klp .tcredits{margin-top:6px;font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--blue);text-transform:uppercase}
.klp .bento .promo{overflow:hidden}
.klp .pstack{position:absolute;right:-14px;bottom:-20px;display:flex;gap:8px;transform:rotate(-8deg);opacity:.9}
.klp .pstack img{width:74px;aspect-ratio:9/14;object-fit:cover;border-radius:var(--r-xs);border:1px solid rgba(255,255,255,.18);box-shadow:0 10px 26px rgba(0,0,0,.45)}
.klp .pstack img:nth-child(2){transform:translateY(10px)}
.klp .pstack img:nth-child(3){transform:translateY(22px)}
@media(max-width:1000px){.klp .pstack{display:none}}
@media (prefers-reduced-motion: no-preference){
.klp .hero-ftr .ftr{animation:hgIn var(--dur-slow) var(--ease-out-expo) backwards}
.klp .hero-ftr .ftr:nth-child(2){animation-delay:60ms}
.klp .hero-ftr .ftr:nth-child(3){animation-delay:120ms}
.klp .hero-ftr .ftr:nth-child(4){animation-delay:180ms}
.klp .hero-ftr .ftr:nth-child(5){animation-delay:240ms}
}


.klp .hero-gallery .vcard{aspect-ratio:9/16;padding:11px}
.klp .hero-gallery .vcard .vt{font-size:12px;letter-spacing:-.01em}

.klp .hero-gallery .vcard .hvid-play span{width:32px;height:32px;font-size:12px}
.klp .gallery-cap{position:relative;z-index:1;margin-top:18px;text-align:center;font-size:12.5px;color:var(--muted2)}
/* Amplitude real: acima de 1240px sobram ≥80px de cada lado do .wrap (1080),
   então a fileira de seis Shorts sai 60px para fora dele e cada card ganha
   ~12% de largura. O .hero tem overflow:hidden, então isto nunca vira barra
   de rolagem horizontal. KINEO-HERO-667x432-2026-08-06: o composer-shell
   SAIU deste bloco — o card agora é 667px fixo e centrado, alargar o shell
   não fazia mais nada por ele. */
@media(min-width:1240px){
.klp .hero-gallery{max-width:none;margin-left:-72px;margin-right:-72px;gap:11px}
}
@media(max-width:900px){
.klp .hero-gallery{display:flex;gap:10px;margin-top:34px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding-bottom:6px}
.klp .hero-gallery::-webkit-scrollbar{display:none}
.klp .hero-gallery .vcard{flex:0 0 38%;max-width:190px;scroll-snap-align:start}
/* O lift de -5px do hover seria cortado pelo overflow-y:hidden do trilho. */
.klp .hero-gallery .vcard:hover,.klp .hero-gallery .vcard:focus-within{transform:none}
}
@media (prefers-reduced-motion: no-preference){
.klp .scroll-cue{position:relative;z-index:1;width:22px;height:34px;margin:26px auto 0;border:1.5px solid var(--line2);border-radius:12px;opacity:.7;transition:opacity var(--dur-base) ease}
.klp .scroll-cue::before{content:'';position:absolute;left:50%;top:7px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:var(--blue);animation:cueDrop 1.8s var(--ease-out-expo) infinite}
@keyframes cueDrop{0%{transform:translateY(0);opacity:1}70%{transform:translateY(12px);opacity:0}100%{transform:translateY(0);opacity:0}}
.klp.scrolled .scroll-cue{opacity:0}
}
@media (prefers-reduced-motion: reduce){.klp .scroll-cue{display:none}}
.klp .platforms{position:relative;z-index:1;margin:22px auto 0;text-align:center;font-size:12px;font-weight:600;letter-spacing:.09em;color:var(--muted2);text-transform:uppercase}
.klp .platforms b{color:var(--muted);font-weight:700}
.klp .faq{max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
/* ONDA6 (14/08): 12 cards sempre abertos em coluna unica eram ~1400px de cinza identico — 2 colunas cortam a altura pela metade sem tocar em texto. */
@media(min-width:900px){.klp .faq{max-width:960px;display:grid;grid-template-columns:1fr 1fr;align-items:start}}
.klp .qa{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:24px 26px;box-shadow:var(--sh-card);transition:border-color var(--dur-fast) ease,box-shadow var(--dur-fast) ease}
.klp .qa:hover,.klp .qa:focus-visible,.klp .qa:focus-within{border-color:rgba(41,151,255,.3);box-shadow:var(--sh-card-h)}
.klp .qa h3{font-size:1.04rem;font-weight:650;letter-spacing:-.018em;line-height:1.35}
.klp .qa p{margin-top:10px;color:var(--muted);font-size:.96rem;line-height:1.65}
${ACCOUNT_MENU_MAY_RENDER ? `@media(max-width:560px){
.klp .nav-cta:has([data-unified-account-trigger]){display:flex}
.klp .nav-cta:has([data-unified-account-trigger]) .nav-dashboard{display:none}
}
` : ''}/* MOBILE DO HERO — o publico chega no celular e o produto e vertical.
   O h1 ganha a maior parte do ganho: menos padding morto em cima, tracking
   mais fechado no tamanho grande, e a .sub travada em medida de leitura. */
@media(max-width:560px){
.klp .hero{padding:44px 0 60px}
.klp .hero .glow{width:640px;height:420px;top:-150px}
.klp .wrap{padding:0 20px}
.klp .hero-center h1{font-size:clamp(2.5rem,11.2vw,3.4rem);line-height:1.0;letter-spacing:-.042em}
.klp .hero-center .sub{font-size:1.02rem;margin-top:16px;max-width:34ch}
.klp .hero-gallery{gap:10px;margin-top:30px}
.klp .composer{padding:18px;border-radius:var(--r-lg)}
.klp .composer .cbtn{padding:15px 24px;font-size:16px;min-height:52px}
.klp .step,.klp .plan{padding:26px 22px}
.klp .plan.pop{padding-top:38px}
.klp .tcard{padding:22px 20px}
.klp .tico{width:42px;height:42px;border-radius:var(--r-sm)}
.klp .plan .pr{font-size:2.5rem}
}
/* Founder: videos directly below navigation, no visible introductory block.
   Keep the semantic heading without reserving layout space. */
.klp .hero{padding-top:16px}
.klp .hero-ftr{margin-top:0}
.klp .hero-title-a11y{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.klp .ec-ftr .ftr-media video,.klp .ec-ftr .ec-poster,.klp .ec-ftr.ec-natural .ftr-media video,.klp .ec-ftr.ec-natural .ec-poster{object-fit:contain;object-position:center}
.klp .ec-ftr .ftr-media{background:#000;animation:none}
/* Respeita quem desligou animacao no sistema — os lifts de hover viram
   mudanca de cor apenas. */
@media(prefers-reduced-motion:reduce){
.klp *,.klp *::before,.klp *::after{transition-duration:.01ms!important;animation-duration:.01ms!important}
.klp .btn-w:hover,.klp .step:hover,.klp .tcard:hover,.klp .plan:hover,.klp .vcard:hover{transform:none}
}
`
