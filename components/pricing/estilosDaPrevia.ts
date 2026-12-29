export const CREDITOS_POR_MOTOR_CSS = `.pricing-engines{max-width:760px;margin:10px auto 6px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}.pricing-engines>summary{min-height:44px;padding:12px 0;cursor:pointer;text-align:center;font-size:14px;font-weight:650;color:var(--text)}.pricing-engines-body{padding:4px 0 16px;overflow-x:auto}.pricing-engines-table{width:100%;min-width:420px;border-collapse:collapse;margin:8px 0 14px;font-size:13px;color:var(--text)}.pricing-engines-table caption{text-align:left;font-weight:700;padding:6px 0;color:var(--text)}.pricing-engines-table th,.pricing-engines-table td{padding:7px 8px;border-bottom:1px solid var(--border);text-align:right}.pricing-engines-table th:first-child{text-align:left;font-weight:600}.pricing-engines-table th span{font-weight:400;color:var(--muted)}.pricing-engines-body>p{font-size:12.5px;line-height:1.5;color:var(--muted);margin:0}`

export const PLAN_VALUE_STAGE_CSS = `
.pv-stage{--pv-card-bg:var(--card);--pv-head-bg:var(--card2);--pv-line:var(--border);--pv-text:var(--text);--pv-muted:var(--muted);
  --pv-faint:var(--muted2);--pv-accent:var(--indigo);--pv-chip-bg:var(--accent-soft);--pv-chip-text:var(--indigo);--pv-pop-line:var(--indigo);
  --pv-pop-bg:var(--card);--pv-pop-shadow:none;--pv-cta-bg:var(--text);--pv-cta-text:var(--bg);
  --pv-cta-pop-bg:var(--indigo);--pv-cta-pop-text:var(--on-accent);
  position:relative;margin:4px auto 0;max-width:1120px;color:var(--pv-text);font-family:var(--font-sans)}
.pv-stage[data-palette=cobalto],.pv-stage[data-palette=ambar],.pv-stage[data-palette=tinta]{color-scheme:dark;
  --pv-card-bg:#0F131A;--pv-head-bg:#171C26;--pv-line:#232A37;--pv-text:#F2F4F7;--pv-muted:#A3ABB8;--pv-faint:#707A8A;
  --pv-cta-bg:#F2F4F7;--pv-cta-text:#07090D;padding:28px 20px 24px;border-radius:28px;background:#07090D}
.pv-stage[data-palette=cobalto]{--pv-accent:#4D8DFF;--pv-chip-bg:rgba(77,141,255,.16);--pv-chip-text:#A9C6FF;--pv-pop-line:rgba(77,141,255,.7);
  --pv-pop-bg:linear-gradient(180deg,#132036 0%,#0F131A 52%);--pv-pop-shadow:0 30px 70px -38px rgba(77,141,255,.6);--pv-cta-pop-bg:#0A5CFF;--pv-cta-pop-text:#FFFFFF;
  background:radial-gradient(900px 340px at 50% -14%,rgba(77,141,255,.16),transparent 62%),#07090D}
.pv-stage[data-palette=ambar]{--pv-accent:#F5A524;--pv-chip-bg:rgba(245,165,36,.16);--pv-chip-text:#FFD27A;--pv-pop-line:rgba(245,165,36,.62);
  --pv-pop-bg:linear-gradient(180deg,#241A0D 0%,#0F131A 55%);--pv-pop-shadow:0 30px 70px -38px rgba(245,165,36,.5);--pv-cta-pop-bg:#F5A524;--pv-cta-pop-text:#1A1206;
  background:radial-gradient(900px 340px at 50% -14%,rgba(245,165,36,.11),transparent 62%),#07090D}
.pv-stage[data-palette=tinta]{--pv-accent:#F2F4F7;--pv-chip-bg:#F2F4F7;--pv-chip-text:#07090D;--pv-pop-line:rgba(242,244,247,.6);--pv-pop-bg:#131821;
  --pv-pop-shadow:none;--pv-cta-pop-bg:#F2F4F7;--pv-cta-pop-text:#07090D;--pv-cta-bg:transparent;--pv-cta-text:#F2F4F7}
.pv-stage[data-palette=tinta] .pv-cta:not(.pv-cta-pop){box-shadow:inset 0 0 0 1px rgba(242,244,247,.3)}
.pv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch}
/* KINEO-PRICING-LIMPO-0411 — fundador 04/11: "melhorar a correlação das cores, algo mais profissional". */
.pv-card{position:relative;display:flex;flex-direction:column;min-width:0;border-radius:16px;padding:6px 6px 14px;background:var(--pv-card-bg);border:1px solid var(--pv-line);cursor:pointer;transition:border-color var(--dur-fast) var(--ease-swift)}
.pv-card:not([data-selected=true]):hover{border-color:var(--pv-faint)}
.pricing-blue #plans>.pv-card[data-selected=true]{border-color:var(--pv-pop-line);background:var(--pv-pop-bg);box-shadow:var(--pv-pop-shadow)!important}
.pv-card[data-requested=true]{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-head{padding:18px 16px 4px}
.pv-title{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.pv-name{font-size:19px;font-weight:700;line-height:1.1}
/* KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"] — no celular o preço sobe para o lado do nome (antes vinha depois da lista); o bloco de preço de baixo some só lá, para não repetir. No computador nada muda. */
.pv-toprice{display:none;margin-left:auto;text-align:right;line-height:1}
.pv-toprice .pv-was{font-size:14px;margin-right:6px}
.pv-toprice-n{font-size:26px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
.pv-toprice-n .pv-cur{top:-.5em}
.pv-toper{display:none;margin:4px 0 0;font-size:13px;font-weight:500;color:var(--pv-muted);text-align:right}
.pv-chip{border-radius:999px;padding:3px 9px;font-size:12px;font-weight:600;line-height:1.3;background:var(--pv-chip-bg);color:var(--pv-chip-text)}
.pv-chip.pv-deal{background:var(--pv-cta-pop-bg);color:var(--pv-cta-pop-text)}
.pv-tag{margin:6px 0 0;font-size:14px;font-weight:500;line-height:1.4;color:var(--pv-muted)}
.pv-films{margin:14px 0 0;padding:14px 14px 13px;border-radius:12px;background:var(--pv-chip-bg);color:var(--pv-text)}
.pv-films-main{margin:0;font-size:17px;font-weight:700;line-height:1.25;letter-spacing:-.01em}
.pv-films-n{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1}
.pv-films-or{margin:7px 0 0;font-size:14px;font-weight:500;line-height:1.4}
.pv-films-or b{font-weight:700}
.pv-rule{height:1px;margin:14px 0;border:0;background:var(--pv-line)}
.pv-credits{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}
.pv-credits svg{width:18px;height:18px;flex:none}
.pv-lines{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}
.pv-line{display:flex;gap:8px;font-size:14.5px;font-weight:500;line-height:1.4}
.pv-sym{width:14px;flex:none;text-align:center;color:var(--pv-faint);font-weight:700}
.pv-n{font-weight:700}
.pv-dim{color:var(--pv-muted)}
.pv-mix{margin:10px 0 0;font-size:12px;color:var(--pv-faint)}
.pv-buy{padding:14px 16px 4px}
.pv-price{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px}
.pv-was{font-size:18px;font-weight:600;color:var(--pv-faint);text-decoration:line-through}
/* KINEO-PRECO-CIFRAO-0611 — fundador 06/11: "o cifrão está esquisito". O espaço fixo dos números abria um vão no 1 ("$1 9") e o cifrão pesava igual ao valor: número proporcional e cifrão pequeno no alto. */
.pv-amount{font-size:40px;font-weight:700;letter-spacing:-.03em;line-height:1;white-space:nowrap}
.pv-cur{position:relative;top:-.62em;margin-right:.06em;font-size:.56em;font-weight:600;letter-spacing:0}
.pv-per{font-size:13px;font-weight:500;color:var(--pv-muted)}
.pv-note{margin:6px 0 0;font-size:12.5px;color:var(--pv-muted)}
.pv-cta{margin-top:14px;display:block;width:100%;min-height:46px;border:0;border-radius:10px;padding:12px 16px;font:inherit;font-size:15px;font-weight:700;
  cursor:pointer;background:var(--pv-cta-bg);color:var(--pv-cta-text);transition:filter var(--dur-fast) var(--ease-swift),transform var(--dur-fast) var(--ease-swift)}
.pv-cta.pv-cta-pop{background:var(--pv-cta-pop-bg);color:var(--pv-cta-pop-text)}
.pv-cta:hover{filter:brightness(1.08);transform:translateY(-1px)}
.pv-cta:disabled{opacity:.6;cursor:wait}
.pv-cta:focus-visible{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-save{margin:10px 0 0;text-align:center;font-size:13.5px;font-weight:500;color:var(--pv-muted)}
.pv-save b{color:var(--pv-text);font-weight:700}
.pv-perfilm{margin:6px 0 0;font-size:13px;font-weight:600;color:var(--pv-text)}
.pv-guarantee{margin:6px 0 0;text-align:center;font-size:12px;line-height:1.45;color:var(--pv-muted)}
.pv-extra{margin-top:8px}
.pv-sec{margin:14px 0 0;padding-top:12px;border-top:1px solid var(--pv-line)}
.pv-more{margin:14px 16px 0;border-top:1px solid var(--pv-line)}
.pv-more>summary{padding:12px 0 0;font-size:13.5px;font-weight:600;color:var(--pv-muted);cursor:pointer}
.pv-more>summary:focus-visible{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-label{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--pv-muted)}
.pv-table{width:100%;margin-top:6px;border-collapse:collapse;font-size:13.5px}
.pv-table th{padding:4px 0 6px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--pv-faint);text-align:right;white-space:nowrap}
.pv-table th:first-child,.pv-table td:first-child{text-align:left}
.pv-table td{padding:5px 0;font-weight:500;text-align:right;white-space:nowrap}
.pv-table td+td,.pv-table th+th{padding-left:14px}
.pv-table td b{font-weight:700;font-variant-numeric:tabular-nums}
.pv-none{color:var(--pv-faint)}
.pv-caption{margin:8px 0 0;font-size:12px;line-height:1.45;color:var(--pv-faint)}
.pv-inc{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:2px}
.pv-inc li{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13.5px;font-weight:500}
.pv-inc svg{width:15px;height:15px;flex:none;color:var(--pv-accent)}
.pv-stage[data-palette=porcelana] .pv-inc svg{color:var(--pv-text)}
.pv-foot{margin:auto 10px 6px;padding-top:14px;font-size:12px;color:var(--pv-faint);text-align:center}
@media (max-width:900px){.pv-grid{grid-template-columns:1fr;gap:20px}
  /* KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"] — a ordem do celular passa a ser a do computador (Starter · Creator · Studio): o Starter de US$ 9 aparece sem rolar. Antes: .pv-card[data-popular=true]{order:-1} (o Creator primeiro e o Starter a ~1,7 tela). O selo "Most popular" segue no Creator. */
  .pv-toprice{display:block}.pv-toper{display:block}.pv-head .pv-price{display:none}.pv-head{padding-top:16px}.pv-buy{padding-top:6px}
  .pv-stage[data-palette=cobalto],.pv-stage[data-palette=ambar],.pv-stage[data-palette=tinta]{padding:18px 12px;border-radius:22px}}
@media (prefers-reduced-motion:reduce){.pv-cta{transition:none}.pv-cta:hover{transform:none}}
`
