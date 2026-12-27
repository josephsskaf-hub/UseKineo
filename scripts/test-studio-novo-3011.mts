// KINEO-STUDIO-NOVO-3011 — guardião (dono 30/11: "teria que ser uma sequência da primeira tela... a partir do momento que tiver nas telas
// novas, a gente já tira essas telas antigas, porque essas telas antigas fazem as pessoas não comprarem").
// O QUE ELE PROVA:
//   M. o Generate do /create/film (vai a /studio/create) cai na MOLDURA NOVA: sem a lateral antiga, com a aba Film marcada e a compra de
//      créditos no topo; o /studio inteiro (avançado e prévia) também.
//   R. as rotas antigas redirecionam preservando a query: /studio → /create/film com ideia/prompt, duração, estilo, voz, motor,
//      intent_campaign, gclid e utm; /generate → /studio/create (já na moldura nova). Nunca há laço com o /create/film.
//   V. a voz (?voice_mode=) passa a ser aceita e chega à caixa do Film.
//   E. cada etapa diz o que é: escrevendo, revisão ("Review your script" + "Nothing is charged yet"), gerando, pronto. Nenhum título
//      "Studio — rendering your film" na revisão; a cortina e a revisão usam o desenho do /create/film (fluxo-filme, tokens do tema).
//   L. a lógica não muda: o clique de criar segue o mesmo (PLANO_EVENTOS.confirmed + handleConfirmScript, sem crédito → modal de compra).
//   U. UM QUADRO SÓ (dono 30/11 16:53: "tem que ser tudo uma coisa só, um quadro só"): do roteiro ao download, um cartão de coluna única
//      com a régua 1 Idea · 2 Script · 3 Filming · 4 Ready; o roteiro em uma linha por cena (tocar edita só ela) com os dois botões e o
//      "Nothing is charged until you confirm" logo abaixo; a geração com UMA frase de estado (fraseDoEstado) + a cena grande e a fileira
//      de miniaturas (PremiereStage layout="palco"), sem a lista de 5 linhas e sem o cartão "Current project"; reconexão em tom neutro;
//      "Skip" vira "Not now"; o pronto numa coluna com o player em cima; a faixa da Black Friday fora das telas de criação.
//   P. o PRONTO (dono 16:58 "muito confuso"; Gemini + CEO): player mudo e em loop com "Turn on sound"; UM "Download MP4"; UMA ação
//      (quem paga: Next episode; quem não paga: a oferta de plano, que leva à compra); "Make it HD" pequeno; o resto (Next film / More
//      credits / Change plan — este só para quem não assina —, refazer, roteiro, publicar) no "More"; sem a frase de créditos por motor
//      (brigava com o selo); o saldo uma vez só (na barra de cima). Na espera: sem "What best describes you?" e prévia desfocada até o
//      filtro de nudez (ele confere o filme montado). Na revisão: "Your first 15-second film is free — no card" só na descida do código
//      ao filme grátis; fora dela, o custo em créditos do botão.
//   X. mutantes: cada regra acima fica vermelha quando a quebramos de propósito.
import fs from 'node:fs'
import path from 'node:path'
import { MOLDURA_TOPO_ROTAS, usaMolduraNova, abaDaMoldura, superficieDaMoldura } from '../lib/create/molduraNova'
import { rotaDeMudarIdeia, capasDasCenas, pecasDoPronto } from '../lib/create/fluxoDoFilme'
import { cabecalhoDaEtapa, rotaDoFilmeNovo, SEM_COBRANCA_NA_REVISAO, reguaDoFilme, fraseDoEstado, linhaDaCobranca } from '../lib/create/fluxoDoFilme'
import { filmParamsSupported } from '../lib/create/entry'
import { bf2026BannerHidden } from '../lib/billing/blackFriday2026'
import { planoCopy } from '../lib/growth/planoDoFilme'
import { capaNitida, capasParaConferir, cotaDasCapas } from '../lib/safety/capaDaCena'

const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
const ARQ = {
  shell: 'app/(dashboard)/DashboardShell.tsx', topo: 'components/create/CreateMolduraTopo.tsx', studio: 'app/(dashboard)/studio/page.tsx',
  generate: 'app/(dashboard)/generate/page.tsx', gc: 'app/(dashboard)/generate/GenerateClient.tsx', criar: 'app/create/[tab]/page.tsx',
  moldura: 'components/create/StudioNaMoldura.tsx', css: 'components/create/fluxo-filme.css',
  exits: 'components/FilmReadyExits.tsx', upsell: 'components/FilmReadyFullVersionUpsell.tsx',
  rotaCapas: 'app/api/film-preview/covers/route.ts', premiereCss: 'components/premiere/premiere.module.css',
  premiere: 'components/premiere/Premiere.tsx', oferta: 'components/premiere/FilmDeliveryPlanOffer.tsx', perguntas: 'components/premiere/EsperaPerguntas0511.tsx', regua: 'components/create/ReguaDoFilme.tsx',
} as const
type Fontes = Record<keyof typeof ARQ, string>

type Puros = { pronto: typeof pecasDoPronto; capa: typeof capaNitida; linha: typeof linhaDaCobranca; rotas: readonly string[]; usa: (p: string) => boolean; aba: (p: string) => string | null; sup: (p: string) => string; rota: typeof rotaDoFilmeNovo; aceita: typeof filmParamsSupported; cab: typeof cabecalhoDaEtapa; regua: typeof reguaDoFilme; frase: typeof fraseDoEstado; bf: typeof bf2026BannerHidden }
const PUROS: Puros = { pronto: pecasDoPronto, capa: capaNitida, linha: linhaDaCobranca, rotas: MOLDURA_TOPO_ROTAS, usa: usaMolduraNova, aba: abaDaMoldura, sup: superficieDaMoldura, rota: rotaDoFilmeNovo, aceita: filmParamsSupported, cab: cabecalhoDaEtapa, regua: reguaDoFilme, frase: fraseDoEstado, bf: bf2026BannerHidden }

const palcoG = (f: Fontes) => f.premiere.slice(f.premiere.indexOf("if (props.layout === 'palco') {"), f.premiere.indexOf('  return (\n    <section className={s.stage}'))
function regras(f: Fontes, p: Puros): string[] {
  const e: string[] = []
  const ok = (c: unknown, m: string) => { if (!c) e.push(m) }
  // M — moldura
  for (const r of ['/studio', '/studio/create', '/studio/previa']) ok(p.usa(r) && p.aba(r) === 'film' && p.sup(r) === 'studio_top', `M: ${r} na moldura nova com a aba Film`)
  ok(p.usa('/library') && p.aba('/library') === null && !p.usa('/studios') && !p.usa('/create/film'), 'M: Library segue igual; rotas vizinhas não entram')
  const ramo = f.shell.match(/if \(usaMolduraNova\(pathname\)\) return \(([\s\S]*?)\n  \)\n/)?.[1] ?? ''
  ok(ramo.includes('<CreateMolduraTopo') && ramo.includes('active={abaDaMoldura(pathname)}') && ramo.includes('surface={superficieDaMoldura(pathname)}') && !/<Sidebar|<MobileNav|<TopBar/.test(ramo), 'M: a casca da moldura não monta lateral, barra de baixo nem o topo antigo')
  ok(ramo.includes('<BlackFridayBanner') && ramo.includes('<AnnualWelcomeBar'), 'M: a oferta vigente segue no topo (caminho de compra)')
  ok(f.shell.indexOf('if (usaMolduraNova(pathname))') > 0 && f.shell.indexOf('if (usaMolduraNova(pathname))') < f.shell.indexOf('<Sidebar'), 'M: a moldura volta antes de montar a lateral')
  ok(f.topo.includes("(active === null || surface === 'studio_top') && <BuyCreditsLink"), 'M: "Buy credits" da lateral antiga continua no topo do Studio')
  // R — redirecionamentos
  const red = "if (searchParams.avancado === undefined && filmParamsSupported(paraATelaNova, { arrival: true })) redirect(rotaDoFilmeNovo(pedido))"
  ok(f.studio.includes('const pedido = semMotorForaDaOferta(publicFilmEditor() ? assuntoComoIdeia(searchParams) : searchParams)\n  const paraATelaNova = publicFilmEditor() ? chegadaNaTelaNova(pedido).limpos : pedido\n  ' + red) && f.studio.indexOf(red) < f.studio.indexOf('if (usarCaixaUnica(entryParams)) {') && f.studio.indexOf(red) < f.studio.indexOf('<StudioClient'), 'R: /studio redireciona antes de montar a caixa antiga ou o Studio')
  ok(/redirect\(query \? `\/studio\/create\?\$\{query\}` : '\/studio'\)/.test(f.generate), 'R: /generate leva ao /studio/create com a query (já na moldura nova)')
  const q = { prompt: 'A lighthouse keeper', duration: '15', look: 'photoreal', voice_mode: 'characters', engine: 'seedance', intent_campaign: 'x1', gclid: 'G1', utm_source: 'u1', utm_campaign: 'c1', aspect: '9:16', script_mode: 'ai' }
  const destino = new URL(p.rota(q), 'https://k.test')
  ok(destino.pathname === '/create/film' && Object.entries(q).every(([k, v]) => destino.searchParams.get(k) === v), `R: /studio → /create/film preserva a query inteira (${destino.search})`)
  ok(p.rota({}) === '/create/film?intent_campaign=studio_simple' && p.rota({ utm: ['a', 'b'] }).includes('utm=a&utm=b') && p.rota({ utm: ['a'] }).includes('intent_campaign=studio_simple'), 'R: sem query e com valores repetidos')
  ok(p.aceita(q, { arrival: true }), 'R: o /create/film aceita a query que o /studio manda (sem laço)')
  for (const fora of [{ avancado: '1' }, { resume: '1' }, { episode_return: '1' }, { voice_mode: 'robot' }, { duration: '17' }]) ok(!p.aceita(fora, { arrival: true }), `R: ${JSON.stringify(fora)} fica no /studio (o /create/film devolveria)`)
  // arrivalParams.ts — chaves não funcionais viajam na URL, sem escolher um editor.
  for (const [k, v] of [['texto', 'x'], ['episode', 'e1']]) {
    const livre = { [k]: v }, op = { arrival: true }
    ok(p.aceita(livre, op) && !p.aceita(livre) && new URL(p.rota(livre), 'https://k.test').searchParams.get(k) === v && !p.aceita({ ...livre, avancado: '1' }, op), 'R: preservar ' + k + ' sem liberar modo avançado')
  }
  // V — voz
  ok(p.aceita({ voice_mode: 'narrator' }) && p.aceita({ voice_mode: 'characters' }) && !p.aceita({ voice_mode: 'x' }), 'V: voice_mode aceito só com os dois valores reais')
  ok(f.criar.includes("if (voiceModeFields(arrival.voice_mode).voice_mode) delete arrival.voice_mode") && f.criar.includes('initialVoiceMode: voiceModeFields(searchParams.voice_mode).voice_mode'), 'V: o /create/film lê a voz e a passa à caixa')
  ok(f.moldura.includes('{...(initialVoiceMode ? { initialVoiceMode } : {})}'), 'V: a caixa recebe a voz')
  // E — etapas
  const rev = p.cab({ pronto: false, falhou: false, ideia: false, revisao: true, cenas: false, detalhes: false })
  ok(rev.titulo === 'Review your script' && rev.semCobranca === null && /Nothing is made until you confirm/.test(rev.sub) && !/render/i.test(rev.titulo + rev.rotulo), 'E: a revisão se chama revisão e diz que nada é feito antes de confirmar')
  const linha = f.gc.includes('{showFilmPlan && <p className="ff-gratis ff-gratis-botoes" data-fluxo-filme-sem-cobranca="" data-filme-gratis={filmeGratisNaRevisao ? \'\' : undefined}>✓ {comecaSozinho && !filmeGratisNaRevisao ? planoCopy(capacityLocale).teste.replace(\'{n}\', String(selectedCost)) : linhaDaCobranca({ gratis: filmeGratisNaRevisao, creditos: selectedCost, paga: isPaidAccount, saldo: credits, copy: planoCopy(capacityLocale) })}</p>}')
  ok(linha && f.gc.indexOf('data-fluxo-filme-sem-cobranca') < f.gc.indexOf('data-fluxo-filme-criar=""'), 'E: a linha da cobrança fica junto dos dois botões da revisão')
  const en = planoCopy('en')
  ok(p.linha({ gratis: true, creditos: 35, copy: en }) === 'Your first 15s film is free — no card needed' && p.linha({ gratis: false, creditos: 35, copy: en }) === 'This film uses 35 credits · nothing is charged until you confirm' && p.linha({ gratis: false, creditos: 0, copy: en }) === 'Nothing is charged until you confirm' && !/\$|US\$|R\$/.test(p.linha({ gratis: false, creditos: 9, copy: en })), 'P: revisão — o grátis só quando é o grátis; fora dele, o custo em créditos (sem dinheiro)')
  ok(f.gc.includes('const filmeGratisNaRevisao = freeFilmFrom !== null && duration === SEEDANCE_SHORT_SECONDS && !isPaidAccount'), 'P: o "grátis" na revisão vem da descida do código ao filme grátis e de a conta não pagar')
  ok(p.cab({ pronto: false, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false, escrevendo: true }).semCobranca === SEM_COBRANCA_NA_REVISAO, 'E: escrevendo também diz que nada foi cobrado')
  ok(p.cab({ pronto: true, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false }).titulo === 'Your film is ready' && p.cab({ pronto: true, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false, tituloDoFilme: 'The Phantom Frigate' }).titulo === 'The Phantom Frigate' &&p.cab({ pronto: false, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false }).semCobranca === null, 'E: pronto e gerando sem a frase de "nada cobrado" (lá já foi)')
  ok(!f.gc.includes("'Studio — rendering your film'") && !f.gc.includes("'Studio — your finished film'") && !/<h1 style=\{\{ margin: '0 auto 6px' \}\}>Studio<\/h1>/.test(f.gc), 'E: os títulos "Studio" da casca velha saíram do fluxo')
  ok(f.gc.includes("import '@/components/create/fluxo-filme.css'") && f.gc.includes('className={`fluxo-filme px-4') && f.gc.includes('<div className="ff-cortina" role="status" aria-live="polite">'), 'E: o fluxo inteiro e a cortina usam o desenho do /create/film')
  ok(f.gc.includes('className="gv-card ff-cartao rounded-2xl p-5 sm:p-6 mb-6" data-fluxo-filme-revisao=""') && f.gc.includes('className="ff-gerar rounded-xl px-6 py-3 font-black text-sm" data-fluxo-filme-criar=""'), 'E: a revisão usa o cartão e o botão azul da caixa nova')
  ok(!f.gc.includes("background: '#131316'") && f.gc.includes("'var(--rc-card, #131316)'"), 'E: nenhum fundo escuro fixo no fluxo (tema claro igual ao escuro)')
  ok(/\.fluxo-filme \.gv-card:not\(\.render-workspace-primary\):not\(\.done-result\)\{--text:var\(--rc-text\)/.test(f.css), 'E: os cartões antigos seguem o tema dentro do fluxo (o claro não fica com texto branco)')
  // U — um quadro só
  const r2 = p.regua(2).map((x) => `${x.nome}:${x.estado}`).join(' ')
  ok(r2 === 'Idea:feito Script:feito Filming:agora Ready:depois' && p.regua(0)[0].estado === 'agora' && p.regua(3).slice(0, 3).every((x) => x.estado === 'feito'), `U: a régua 1 Idea · 2 Script · 3 Filming · 4 Ready marca feitos e o atual (${r2})`)
  ok(f.regua.includes("{p.estado === 'feito' ? '✓' : i + 1}") && f.regua.includes("aria-current={p.estado === 'agora' ? 'step' : undefined}"), 'U: na régua, os passos feitos com ✓ e o atual anunciado')
  ok((f.gc.match(/<ReguaDoFilme passo=\{e\.passo\} \/>/g) ?? []).length === 2 && !f.gc.includes('className="ff-passos"'), 'U: a régua no cartão da cortina (escrevendo) e no cabeçalho de todas as etapas')
  ok(p.frase({ fase: 'fal_polling', prontas: 6, total: 10 }) === 'Filming your scenes' && p.frase({ fase: 'fal_polling', prontas: 10, total: 10 }).startsWith('All scenes filmed') && p.frase({ fase: 'composing', prontas: 10, total: 10 }) === 'Putting your final film together' && p.frase({ fase: 'fal_polling', prontas: 1, total: 4, reconectando: true }) === 'Reconnecting to your film — nothing is lost', 'U: UMA frase de estado com os dados de hoje (filmando, voz e legenda, montagem, reconexão)')
  ok(f.gc.includes("layout={fluxoA ? 'fluxo' : 'palco'}") && f.gc.includes("status={fluxoA || premiereItems.length > 0 || (reconectando && isProcessingPhase(phase)) ? fraseDoEstado({ fase: phase, prontas: premiereItems.filter((it) => it.status === 'ready').length, total: premiereItems.length, reconectando: reconectando && isProcessingPhase(phase) }) : null}"), 'U: a geração do Filme no palco, com a frase de estado')
  ok(!/<PipelineStages\b|<FastPipelineStages\b/.test(f.gc.slice(0, f.gc.indexOf('function PipelineStages'))) && !f.gc.includes('aria-label="Current project"') && !f.gc.includes('<summary>Next video idea</summary>'), 'U: saem a lista de 5 linhas e o cartão "Current project" com os acordeões')
  const palco = f.premiere.slice(f.premiere.indexOf("if (props.layout === 'palco') {"), f.premiere.indexOf('  return (\n    <section className={s.stage}'))
  ok(palco.includes('className={s.palcoGrande}') && palco.includes('className={s.palcoFila}') && palco.includes("?? ultimaPronta ?? items.find((i) => i.status === 'working')") && palco.indexOf('data-premiere-status') < palco.indexOf('className={s.palcoGrande}') && palco.indexOf('role="progressbar"') < palco.indexOf('className={s.palcoGrande}'), 'U: no palco, frase e barra em cima, a cena mais recente grande e a fileira de miniaturas')
  ok(f.premiere.includes('gridTemplateColumns: `repeat(${Math.min(total, props.wide ? 4 : 6)}, minmax(0, 1fr))`'), 'U: as outras telas (layout padrão) continuam na grade de sempre')
  ok(f.perguntas.includes('<UiLabel>Not now</UiLabel>') && !f.perguntas.includes('<UiLabel>Skip</UiLabel>'), 'U: "Skip" virou "Not now" (não parece pular o filme)')
  ok(f.gc.includes("{error && phase !== 'failed' && !(reconectando && isProcessingPhase(phase)) && (") && f.gc.includes('const reconectando = Boolean(error && /Reconnecting/i.test(error))') && f.gc.includes("style={reconectando ? {\n            background: 'var(--card2)'"), 'U: reconexão sem faixa vermelha (no meio do filme vira a frase de estado)')
  ok(f.gc.includes('onClick={() => { if (filmPlanEdit === null) startFilmPlanEdit(); setCenaAberta(index) }}') && f.gc.includes('{filmPlanEdit?.[index] && cenaAberta === index ? <div className="mt-2 grid gap-3">') && /\.fluxo-filme \.ff-cena-texto\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/.test(f.css), 'U: o roteiro compacto: uma linha por cena, tocar edita só aquela')
  ok(f.gc.includes('const umQuadro = showScriptPreview || showRender') && f.gc.includes("data-um-quadro={umQuadro ? '' : undefined}") && /main\.fluxo-filme\[data-um-quadro\]\{max-width:760px!important/.test(f.css), 'U: do roteiro ao download, um cartão de coluna única')
  ok(/\.done-result-preview\{order:0/.test(f.css) && /\.done-result-heading\{order:1/.test(f.css), 'U: no pronto, o player em cima e o Download MP4 logo abaixo')
  ok(['/create/film', '/studio/create', '/generate', '/kids-cartoon'].every((r) => p.bf(r, 'app')) && !p.bf('/library', 'app') && !p.bf('/', 'site') && !p.bf('/pricing', 'site'), 'U: a faixa da Black Friday fora das telas de criação; fica na home, no /pricing e nas outras telas logadas')
  // P — o filme pronto e a espera, depois do Gemini e da CEO
  ok(f.gc.includes('muted={somLigadoEm !== finalVideoUrl}') && f.gc.includes('                    loop\n') && f.gc.includes('<span aria-hidden="true">🔊</span> Turn on sound') && /\.fluxo-filme \.ff-som\{[^}]*position:absolute[^}]*top:50%/.test(f.css), 'P: o filme pronto começa mudo e em loop, com "Turn on sound" à vista')
  ok(f.gc.includes('{!showPostVideoExportChoice && !umQuadro && (') && f.gc.includes('data-testid="done-download-top"'), 'P: UM "Download MP4" (o 2º botão de download sai do cartão)')
  ok(f.gc.includes('{!showFilmNextSteps && pronto.proximoEpisodio && episode2Seed && (') && !p.pronto({ umQuadro: true, caixaExportacao: false, pagante: false, temEpisodio2: true, gemeoLimpo: false, cartaoPrimeiroFilme: false }).proximoEpisodio
    && p.pronto({ umQuadro: true, caixaExportacao: false, pagante: true, temEpisodio2: true, gemeoLimpo: false, cartaoPrimeiroFilme: false }).proximoEpisodio, 'P: "Next episode" é a ação de quem paga; quem não paga segue pela oferta de plano')
  const mais = f.gc.slice(f.gc.indexOf('<details className="ff-mais" data-ff-mais=""'), f.gc.indexOf('<details className="ff-mais" data-ff-mais=""') + 900)
  ok(mais.includes('<FilmReadyExits videoId={publicVideoId} plan={commercialPlan} showPurchaseLinks={!useUnifiedDeliveryOffer && !sameFilmRequested} showPlanLink={!isPaidAccount && !sameFilmRequested} />') && f.exits.includes('{showPlanLink && <a') && (f.gc.match(/<FilmReadyExits /g) ?? []).length === 1, 'P: Next film / More credits / Change plan no "More"; "Change plan" nunca para quem assina')
  ok(f.gc.indexOf('<details className="ff-mais" data-ff-mais=""') < f.gc.indexOf('<ResultScriptReview') && f.gc.indexOf('<ResultScriptReview') < f.gc.indexOf('<summary>Sharing, publishing & more</summary>') && /\.done-result:has\(\.ff-mais:not\(\[open\]\)\) \.done-result-support\{display:none/.test(f.css), 'P: roteiro, refazer, publicar e o bloco de apoio ficam no "More"')
  ok(f.gc.includes('{credits !== null && !umQuadro && (') && f.gc.includes('{!umQuadro && (/* KINEO-UM-QUADRO-3011 — no cartão do filme o saldo já está na barra de cima */'), 'P: sem a frase de créditos por motor e sem o saldo repetido no cartão')
  const palco3 = f.premiere.slice(f.premiere.indexOf("if (props.layout === 'palco') {"), f.premiere.indexOf('  return (\n    <section className={s.stage}'))
  ok(!palco3.includes('{perguntas}') && !palco3.includes('EsperaPerguntas0511') && f.premiere.includes('{perguntas}'), 'P: "What best describes you?" saiu da espera do Filme (fica nas outras e no componente)')
  ok(f.gc.includes('desfocarPrevia /*') && palco3.includes('props.desfocarPrevia ? s.palcoDesfocado') && palco3.includes('Clear picture after the safety check'), 'P: prévia desfocada até o filtro de nudez (que confere o filme montado)')
  // G — depois do Gemini (CEO 30/11): revisão sem "charged" para quem não paga; barra = cenas prontas; pronto de quem não paga com a oferta como principal
  const semPlano = p.linha({ gratis: false, creditos: 9, paga: false, saldo: 35, copy: en })
  ok(semPlano === 'Uses 9 of your 35 credits' && !/charged/i.test(semPlano) && p.linha({ gratis: false, creditos: 35, paga: true, saldo: 480, copy: en }) === 'This film uses 35 credits · nothing is charged until you confirm' && p.linha({ gratis: false, creditos: 1, paga: false, saldo: null, copy: en }) === 'Uses 1 credit', 'G: quem não paga lê "Uses N of your M credits" (sem "charged"); quem paga segue com "nothing is charged until you confirm"')
  ok(f.gc.includes('creditos: selectedCost, paga: isPaidAccount, saldo: credits,'), 'G: a linha da revisão usa o custo do botão e o saldo da conta')
  ok(palcoG(f).includes('const pctPalco = total > 0 ? Math.round((ready / total) * 100) : pct') && palcoG(f).includes('aria-valuenow={pctPalco}') && palcoG(f).includes('width: `${Math.max(5, pctPalco)}%`'), 'G: no palco a barra acompanha as cenas prontas (6 de 10 = 60%)')
  const downloadPos = f.gc.indexOf('data-testid="done-download-top"')
  const offerPos = f.gc.indexOf("{renderDownloadUpsell('top')}", downloadPos)
  ok(downloadPos >= 0 && offerPos > downloadPos && !/\.done-download-primary\{[^}]*order:4|\.done-download-primary\{[^}]*background:transparent/.test(f.css) && /\.done-result-heading \.done-download-primary\{width:100%;min-height:48px/.test(f.css) && /\.done-result-heading\[data-ff-quem=nao-paga\] \.done-ready-offer a\[data-cta-primario\]\{width:100%!important[^}]*background:var\(--rc-primary\)/.test(f.css) && /data-cta-primario="" onClick=\{event => \{\s*\/\/[^\n]+\s*if \(event\.defaultPrevented[^\n]+\) return\s*event\.preventDefault\(\)\s*void trackEvent\('film15_full_offer_clicked'/.test(f.upsell) && !/:has\(\.done-ready-offer\)|first-of-type/.test(f.css) && /@media \(min-width:641px\)\{[^}]*\.gv-done-frame\{width:min\(100%,225px\)/.test(f.css), 'G: Download primário antes da oferta, que mantém CTA e player')
  // R2 — o que o revisor achou (30/11)
  ok(f.gc.includes("{(maisAberto || !umQuadro) && <FirstFilmRedo videoId={publicVideoId} />}") && f.gc.includes('{publicVideoId && (maisAberto || !umQuadro) ? <SceneRedoPanel') && f.gc.includes("{phase === 'done' && analysis && (maisAberto || !umQuadro) && (") && f.gc.includes('onToggle={(e) => setMaisAberto('), 'R2: o que mora no "More" só monta (e conta impressão) com ele aberto')
  const mi = new URL(rotaDeMudarIdeia(new URLSearchParams('engine=seedance&prompt=old&duration=60&studio=1&script_mode=ai&voice_mode=narrator&intent_campaign=create_film&utm_source=x&gclid=G'), 'A ship of light'), 'https://k.test')
  ok(mi.pathname === '/create/film' && mi.searchParams.get('prompt') === 'A ship of light' && mi.searchParams.get('duration') === '60' && mi.searchParams.get('utm_source') === 'x' && mi.searchParams.get('gclid') === 'G' && !mi.searchParams.has('studio') && !mi.searchParams.has('engine') && f.gc.includes("if (searchParams?.get('studio') === '1') { window.location.assign(rotaDeMudarIdeia(searchParams, ideiaDoPlanoRef.current ?? prompt)); return }"), 'R2: "Change my idea" volta à caixa do /create/film com a ideia (sem a cortina do studio=1)')
  ok(!/\.done-ready-offer p\{display:none/.test(f.css), 'R2: o preço da oferta do pronto fica à vista (nada de esconder o texto do preço)')
  ok(f.gc.includes("{ ...metadata, player: 'muted_loop_3011' }") && f.gc.includes("player: 'muted_loop_3011', // KINEO-UM-QUADRO-3011"), 'R2: as métricas de "assistiu" levam a marca do player mudo em loop')
  // O — uma oferta só no pronto, nenhuma oferta na espera do 1º filme (CEO 30/11)
  ok(f.upsell.includes("const showStarterAlternative = creatorPrimary && original.tier === 'starter' && !umaOferta") && f.upsell.includes('{linhaUnica}') && f.upsell.includes('${TIER_CREDITS.basic} monthly credits') && f.gc.includes('<FilmReadyFullVersionUpsell videoId={publicVideoId} actor={initialUserId} umaOferta={umQuadro} freeFilmSeconds={finalVideoSeconds ?? duration} />') && f.upsell.includes('{copy.more && !umaOferta ?'), 'O: no pronto, UMA oferta — o plano que o botão compra, numa linha com preço, créditos e Cancel anytime')
  ok(f.gc.includes('afterTitle={!umQuadro && firstFilmWaitOfferVisible('), 'O: a oferta sai da espera do 1º filme no cartão (a prévia é o centro)')
  // R3 — 2º revisor (30/11)
  ok(f.gc.includes('{(maisAberto || !umQuadro) && <FilmReadyExits ') && f.gc.includes('{publicVideoId && (maisAberto || !umQuadro) ? <PublishEarnCta'), 'R3: atalhos (e a leitura da recarga) e o "publicar e ganhar" só montam com o More aberto')
  ok(f.gc.includes("useEffect(() => { setMaisAberto(false) }, [phase === 'done', publicVideoId])"), 'R3: o More volta fechado a cada filme')
  ok(f.gc.includes("if (searchParams?.get('studio') === '1') { window.location.assign(rotaDeMudarIdeia(searchParams, reviewed)); return }"), 'R3: "Review this new version" também volta à caixa com o roteiro revisto (sem a cortina)')
  const en3 = planoCopy('en')
  ok(p.linha({ gratis: false, creditos: 9, paga: false, saldo: 3, copy: en3 }) === 'Uses 9 credits' && p.linha({ gratis: false, creditos: 1, paga: false, saldo: 1, copy: en3 }) === 'Uses 1 of your 1 credit' && p.linha({ gratis: false, creditos: 0, paga: false, saldo: 5, copy: en3 }) === 'Nothing is made until you confirm', 'R3: sem "9 of your 3" e sem "charged" para quem não paga, nem com custo 0')
  // P — o pronto no ar (CEO 01/12): o estado REAL do filme 8ed9d394 — assinante (pro), filme marcado pelo servidor (serverWatermark),
  // sem oferta unificada (showPostVideoExportChoice verdadeiro), 3 episódios já escritos, fase 'done' (logo umQuadro).
  const doAr = { umQuadro: true, caixaExportacao: true, pagante: true, temEpisodio2: true, gemeoLimpo: false, cartaoPrimeiroFilme: false }
  const ar = p.pronto(doAr)
  ok(!ar.cartaoVelho && !ar.barraFixaDeEpisodios && ar.proximoEpisodio && !ar.gemeoLimpo, 'P: no estado do ar (assinante, filme com marca, 3 episódios) o pronto tem só o download do topo e o "Next episode" — sem o cartão velho, sem a barra fixa, sem oferta')
  const naoPagaComMarca = p.pronto({ ...doAr, pagante: false, gemeoLimpo: true })
  ok(!naoPagaComMarca.cartaoVelho && naoPagaComMarca.gemeoLimpo && !naoPagaComMarca.proximoEpisodio, 'P: quem não paga, com filme marcado, tem UMA oferta (a versão limpa deste filme) e nenhum 2º download')
  ok(!p.pronto({ ...doAr, pagante: false, gemeoLimpo: true, cartaoPrimeiroFilme: true }).gemeoLimpo, 'P: a versão limpa nunca ao lado do cartão do 1º filme (uma oferta só)')
  ok(p.pronto({ ...doAr, umQuadro: false }).cartaoVelho && p.pronto({ ...doAr, umQuadro: false }).barraFixaDeEpisodios, 'P: fora do quadro único (telas antigas) nada muda')
  { const ks = ['umQuadro', 'caixaExportacao', 'pagante', 'temEpisodio2', 'gemeoLimpo', 'cartaoPrimeiroFilme'] as const; let excl = true
    for (let m = 0; m < 64; m++) { const e = Object.fromEntries(ks.map((k, i) => [k, Boolean(m & (1 << i))])) as Parameters<typeof pecasDoPronto>[0]; const r = p.pronto(e)
      if ((r.cartaoVelho && r.proximoEpisodio) || (e.umQuadro && (r.cartaoVelho || r.barraFixaDeEpisodios)) || (e.umQuadro && r.gemeoLimpo && (e.pagante && !e.gemeoLimpo))) excl = false }
    ok(excl, 'P: nas 64 combinações, o cartão velho e o Next episode nunca juntos (o ref não colide) e o quadro único nunca mostra cartão velho nem barra fixa') }
  ok(/const showRender =[\s\S]{0,400}phase === 'done'/.test(f.gc) && f.gc.includes('const umQuadro = showScriptPreview || showRender'), 'P: todo pronto do filme é quadro único (showRender inclui done)')
  ok(f.gc.includes('{pronto.cartaoVelho && (') && !/\{showPostVideoExportChoice && \(\n/.test(f.gc), 'P: o cartão velho só monta pela regra do pronto')
  ok(f.gc.includes('&& !nextDoorDismissed && !nextDoorShelfInView && pronto.barraFixaDeEpisodios && ('), 'P: a barra fixa de episódios segue a regra do pronto')
  ok(f.gc.includes('{pronto.gemeoLimpo && cleanDownloadTwinButton}') && f.gc.includes('{!showFilmNextSteps && pronto.proximoEpisodio && episode2Seed && ('), 'P: oferta limpa e Next episode seguem a regra do pronto')
  ok(f.gc.includes('caixaExportacao: showPostVideoExportChoice,') && f.gc.includes('pagante: isPaidAccount,') && f.gc.includes('gemeoLimpo: Boolean(cleanDownloadTwinButton),') && f.gc.includes('cartaoPrimeiroFilme: Boolean(firstFilmContinuation),'), 'P: a regra lê o estado real da tela')
  // Gemini 01/12 — capa que chega depois, piso da barra, alvo de 44 px
  ok(f.gc.includes('    confirmouNaRevisaoRef.current = Date.now()\n    if (!filmPlanEdit) {\n      // COMECA-SOZINHO-2512 — o clique e o começo automático passam pela mesma trava: um roteiro, um filme.\n      filmPlanSaveLock.current = true\n      try { await handleAnalyze(undefined, { skipPreview: true }) } finally { filmPlanSaveLock.current = false }\n      return\n    }')
    && f.gc.includes("if (searchParams?.get('studio') !== '1' && !confirmouNaRevisao) return")
    && f.gc.includes('if (!tokenValido && !confirmouNaRevisao) { studioAutoFirePendingRef.current = false; return }')
    && f.gc.includes('confirmouNaRevisaoRef.current = 0 // KINEO-LOOKS-RIGHT-CRIA-0112 — um clique, um filme'), 'L2: o "Looks right" cria o filme em todo caminho (sem token, sem studio=1): a tela velha de opções não aparece; um clique, um filme')
  ok(f.oferta.includes('<a href={plansPath(campaign, `/pricing?intent_campaign=${CAMPAIGN}#plans`)} data-cta-primario=""') && f.gc.includes('#plans`} data-cta-primario="" className="btn btn-w done-first-film-plans"'), 'G2: as 3 ofertas do pronto marcam o botão principal (versão completa, próximo filme e 1º filme)')
  ok(f.gc.includes('}, [phase, falRequestIds, capasVersao, fotosDaEspera])') && (f.gc.match(/sceneAnchorsRef\.current = capasDasCenas\([a-z]+\); setCapasVersao\(\(v\) => v \+ 1\)/g) ?? []).length === 2, 'G2: capa nova (retomada ou polling) dispara a conferência de novo')
  ok(f.premiere.includes('width: `${Math.max(5, pctPalco)}%`') && f.premiere.includes('aria-valuenow={pctPalco}'), 'G2: a barra da espera tem piso de 5% no desenho e o número real no aria')
  ok(!f.css.includes('ff-cena-linha{min-height:38px') && !f.css.includes('min-height:38px!important;padding:0 14px') && !f.perguntas.includes('minHeight: 30'), 'G2: nenhum botão do fluxo abaixo de 44 px no celular')
  // N — achados no ar (CEO 01/12)
  const fal = 'https://v3b.fal.media/files/a.png'
  ok(JSON.stringify(capasDasCenas({ scene_fal_inputs: [{ image_url: fal, prompt: 'x' }, { prompt: 'y' }, { image_url: fal }] })) === JSON.stringify([fal, null, fal])
    && JSON.stringify(capasDasCenas({ scene_anchor_urls: ['https://a.supabase.co/x.png', null], scene_fal_inputs: [{ image_url: fal }] })) === JSON.stringify(['https://a.supabase.co/x.png', null])
    && JSON.stringify(capasDasCenas({ scene_anchor_urls: [null, null], scene_fal_inputs: [{ image_url: fal }] })) === JSON.stringify([fal])
    && capasDasCenas({}).length === 0 && capasDasCenas(null).length === 0, 'N: a capa da cena vem de scene_anchor_urls ou, no caminho clássico (H3/Seedance i2v), da imagem em scene_fal_inputs')
  ok((f.gc.match(/sceneAnchorsRef\.current = capasDasCenas\(/g) ?? []).length === 2 && !f.gc.includes('sceneAnchorsRef.current = Array.isArray('), 'N: o despacho e a retomada usam a mesma leitura das capas')
  ok(f.gc.includes("const auto = searchParams?.get('autoanalyze') === '1' || (searchParams?.get('studio') === '1' && Boolean(sp.trim()) && !searchParams?.get('resume') && !searchParams?.get('create_intent') && phase === 'idle' && !finalVideoUrl)") && (f.gc.match(/if \(!pecasDoPronto\(\{ umQuadro: true,[^\n]*\.barraFixaDeEpisodios\) return/g) ?? []).length === 2
    && f.gc.includes('{(umQuadro || !showPostVideoExportChoice) && currentResultHasWatermark && ('), 'N/P: o link do Studio sem autoanalyze (studio=1 + ideia) também escreve o roteiro; retomada e criação automática ficam de fora')
  ok(f.gc.includes("if (searchParams?.get('studio') === '1' && autoAnalyzeKeyRef.current !== key && phase === 'idle') {") && f.gc.includes('window.location.replace(rotaDeMudarIdeia(searchParams, key))'), 'N: texto já usado na aba com studio=1 volta à caixa (nunca a cortina eterna)')
  // C — a capa conferida (CEO 30/11: "borrado mata isso"): capa limpa = nítida; barrada, sem leitura ou sem chave = desfocada
  ok(p.capa(true, { sexual: 0.001, flagged: false }) && !p.capa(true, { sexual: 0.7, flagged: true }) && !p.capa(true, { sexual: 0.5, flagged: false }) && !p.capa(true, { sexual: 0.1, flagged: true }) && !p.capa(true, { sexual: null, flagged: null }) && !p.capa(false, { sexual: 0.001, flagged: false }) && !p.capa(true, null), 'C: capa limpa = nítida; barrada (≥ 0,5 ou marcada), sem leitura ou sem chave = desfocada')
  ok(capasParaConferir(['https://abc.supabase.co/storage/v1/object/public/x.jpg', 'https://outro.supabase.co/storage/v1/object/public/x.jpg', 'http://abc.supabase.co/a.jpg', 'https://evil.example/a.jpg', 'javascript:1', 7], 'abc.supabase.co').length === 1 && capasParaConferir(['https://abc.supabase.co/x.jpg'], null).length === 0 && capasParaConferir(Array.from({ length: 40 }, (_, i) => `https://v3.fal.media/files/${i}.png`), null).length === 16, 'C: só https do NOSSO projeto do Storage e da fal, no máximo 16 por chamada')
  const c1 = cotaDasCapas(undefined, 0, 16), c3 = cotaDasCapas({ em: 0, n: 40 }, 1000, 16), cNova = cotaDasCapas({ em: 0, n: 48 }, 11 * 60_000, 16)
  ok(c1.cabe === 16 && c3.cabe === 8 && c3.proxima.n === 48 && cotaDasCapas(c3.proxima, 2000, 5).cabe === 0 && cNova.cabe === 16 && f.rotaCapas.includes('const urls = todas.slice(0, cota.cabe)') && f.rotaCapas.includes('nitida: i < urls.length && capaNitida(temChave, leituras[i])'), 'C: teto de capas por pessoa (48 em 10 min); acima dele volta desfocada sem ler')
  ok(f.rotaCapas.includes('await createClient().auth.getUser()') && f.rotaCapas.includes("status: 401") && f.rotaCapas.includes('const temChave = Boolean(process.env.OPENAI_API_KEY)') && f.rotaCapas.includes('if (!temChave || todas.length === 0) {') && f.rotaCapas.includes('nitida: false') && f.rotaCapas.includes("import('@/lib/safety/videoNudity')") && !/fal\.(subscribe|queue)|@fal-ai/.test(f.rotaCapas), 'C: a rota exige login, sem chave devolve tudo desfocado e lê pelo moderador do filtro (sem fal)')
  ok(f.gc.includes("void fetch('/api/film-preview/covers'") && f.gc.includes("posterLimpo: capasConferidas[sceneAnchorsRef.current[i] ?? ''] === true") && f.gc.includes("for (const c of j.capas) if (typeof c?.url === 'string') lidas[c.url] = c.nitida === true"), 'C: a tela pede a conferência das capas e só marca nítida a que voltou nitida === true')
  const palco4 = f.premiere.slice(f.premiere.indexOf("if (props.layout === 'palco') {"), f.premiere.indexOf('  return (\n    <section className={s.stage}'))
  ok(palco4.includes('const limpa = (it: PremiereItem) => Boolean(props.desfocarPrevia && it.posterLimpo && it.posterUrl)') && palco4.includes("(limpa(it) ? { ...it, kind: 'image', url: it.status === 'ready' ? it.posterUrl : null } : it)") && palco4.includes('item={vista(grande)}') && palco4.includes('item={vista(it)}') && /\.palcoDesfocado \[data-capa-limpa\] img/.test(f.premiereCss), 'C: no palco a cena aparece pela capa conferida (nítida); o clipe sem conferir nunca aparece nítido')
  // L — a lógica do clique de criar não mudou
  ok(f.gc.includes("onClick={outOfCredits() ? () => openOutOfCreditsModal('credits') : () => { void trackEvent(PLANO_EVENTOS.confirmed, { engine: aiEngine, mode, duration }); void handleConfirmScript() }}"), 'L: criar o filme segue o mesmo clique (sem crédito → compra; com crédito → mesmo envio)')
  return e
}

const fontes = Object.fromEntries(Object.entries(ARQ).map(([k, f]) => [k, ler(f)])) as Fontes
const base = regras(fontes, PUROS)
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
const troca = (k: keyof typeof ARQ, de: string, para: string): Fontes => { if (!fontes[k].includes(de)) throw new Error(`âncora sumiu em ${k}: ${de.slice(0, 60)}`); return { ...fontes, [k]: fontes[k].replace(de, para) } }
const mutantes: [string, () => string[]][] = [
  ['o Studio perde a normalização', () => regras(troca('studio', 'chegadaNaTelaNova(pedido).limpos', 'pedido'), PUROS)],
  ['a confirmação pula o bloqueio de clique duplo', () => regras(troca('gc', 'try { await handleAnalyze(undefined, { skipPreview: true }) } finally { filmPlanSaveLock.current = false }', 'await handleAnalyze(undefined, { skipPreview: true })'), PUROS)],
  ['o Studio volta à casca velha', () => regras(fontes, { ...PUROS, usa: (r) => PUROS.usa(r) && !r.startsWith('/studio') })],
  ['a aba Film não fica marcada', () => regras(fontes, { ...PUROS, aba: () => null })],
  ['o /studio para de redirecionar', () => regras(troca('studio', 'redirect(rotaDoFilmeNovo(pedido))', 'void 0'), PUROS)],
  ['o redirecionamento perde o gclid', () => regras(fontes, { ...PUROS, rota: (s) => PUROS.rota(Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'gclid'))) })],
  ['a voz deixa de ser aceita', () => regras(fontes, { ...PUROS, aceita: (q, o) => { const m = q instanceof URLSearchParams ? new URLSearchParams(q) : { ...q }; if (m instanceof URLSearchParams) { if (m.has('voice_mode')) return false } else if ('voice_mode' in m) return false; return PUROS.aceita(q, o) } })],
  ['a revisão volta a dizer "rendering"', () => regras(fontes, { ...PUROS, cab: (s) => s.revisao ? { ...PUROS.cab(s), titulo: 'Studio — rendering your film' } : PUROS.cab(s) })],
  ['a revisão perde o "nada é feito antes de confirmar"', () => regras(fontes, { ...PUROS, cab: (s) => s.revisao ? { ...PUROS.cab(s), sub: 'Check every scene.' } : PUROS.cab(s) })],
  ['a lateral volta na moldura', () => regras(troca('shell', '<main className="pb-10">{children}</main>', '<Sidebar /><main className="pb-10">{children}</main>'), PUROS)],
  ['o "Buy credits" some do Studio', () => regras(troca('topo', "(active === null || surface === 'studio_top')", 'active === null'), PUROS)],
  ['fundo escuro fixo volta', () => regras(troca('gc', "'var(--rc-card, #131316)'", "'#131316'"), PUROS)],
  ['o clique de criar muda', () => regras(troca('gc', 'void handleConfirmScript() }}', 'void handleConfirmScript(); void 0 }}'), PUROS)],
  ['a régua perde o ✓', () => regras(troca('regua', "p.estado === 'feito' ? '✓' : i + 1", 'i + 1'), PUROS)],
  ['a régua marca o passo errado', () => regras(fontes, { ...PUROS, regua: (n) => PUROS.regua(Math.max(0, n - 1) as 0 | 1 | 2 | 3) })],
  ['a frase volta a ser genérica', () => regras(fontes, { ...PUROS, frase: () => 'Rendering…' })],
  ['a lista de 5 linhas volta', () => regras(troca('gc', '              {/* KINEO-UM-QUADRO-3011 [dono 30/11] — a lista de 5 linhas', '              <PipelineStages phase={phase} renderProgress={renderProgress} finalReady={!!finalVideoUrl} />{/* KINEO-UM-QUADRO-3011 [dono 30/11] — a lista de 5 linhas'), PUROS)],
  ['a geração volta à grade', () => regras(troca('gc', "layout={fluxoA ? 'fluxo' : 'palco'}", 'layout="grade"'), PUROS)],
  ['o palco perde a cena grande', () => regras(troca('premiere', '<div className={s.palcoGrande} style={ratio} data-capa-limpa', '<div style={ratio} data-capa-limpa'), PUROS)],
  ['volta o "Skip"', () => regras(troca('perguntas', '<UiLabel>Not now</UiLabel>', '<UiLabel>Skip</UiLabel>'), PUROS)],
  ['reconexão volta vermelha', () => regras(troca('gc', "{error && phase !== 'failed' && !(reconectando && isProcessingPhase(phase)) && (", "{error && phase !== 'failed' && ("), PUROS)],
  ['o roteiro volta a abrir tudo', () => regras(troca('gc', '{filmPlanEdit?.[index] && cenaAberta === index ? <div className="mt-2 grid gap-3">', '{filmPlanEdit?.[index] ? <div className="mt-2 grid gap-3">'), PUROS)],
  ['a linha da cobrança sai dos botões', () => regras(troca('gc', '{showFilmPlan && <p className="ff-gratis ff-gratis-botoes"', '{false && <p className="ff-gratis ff-gratis-botoes"'), PUROS)],
  ['o "grátis" aparece para todo mundo', () => regras(fontes, { ...PUROS, linha: (s) => PUROS.linha({ ...s, gratis: true }) })],
  ['o "grátis" deixa de olhar a conta', () => regras(troca('gc', ' && !isPaidAccount\n', '\n'), PUROS)],
  ['o player volta com som e sem botão', () => regras(troca('gc', 'muted={somLigadoEm !== finalVideoUrl}', 'muted={false}'), PUROS)],
  ['volta o 2º download', () => regras(troca('gc', '{!showPostVideoExportChoice && !umQuadro && (', '{!showPostVideoExportChoice && ('), PUROS)],
  ['quem não paga ganha Next episode de graça', () => regras(fontes, { ...PUROS, pronto: (s) => ({ ...PUROS.pronto(s), proximoEpisodio: s.temEpisodio2 }) })],
  ['assinante vê "Change plan"', () => regras(troca('gc', 'showPlanLink={!isPaidAccount && !sameFilmRequested}', 'showPlanLink'), PUROS)],
  ['o More volta a montar fechado', () => regras(troca('gc', '{(maisAberto || !umQuadro) && <FirstFilmRedo', '{<FirstFilmRedo'), PUROS)],
  ['o preço da oferta some de novo', () => regras(troca('css', '.fluxo-filme[data-um-quadro] .done-ready-offer p{margin:4px 0 0!important', '.fluxo-filme[data-um-quadro] .done-ready-offer p{display:none!important;margin:4px 0 0!important'), PUROS)],
  ['"Change my idea" volta a travar', () => regras(troca('gc', "if (searchParams?.get('studio') === '1') { window.location.assign(rotaDeMudarIdeia(searchParams, ideiaDoPlanoRef.current ?? prompt)); return } ", ''), PUROS)],
  ['a frase de créditos volta', () => regras(troca('gc', '{credits !== null && !umQuadro && (', '{credits !== null && ('), PUROS)],
  ['a pergunta volta na espera', () => regras(troca('premiere', '<div className={s.palcoGrande} style={ratio} data-capa-limpa', '{perguntas}<div className={s.palcoGrande} style={ratio} data-capa-limpa'), PUROS)],
  ['a prévia volta nítida', () => regras(troca('gc', 'desfocarPrevia /*', '/*'), PUROS)],
  ['quem não paga volta a ler "charged"', () => regras(fontes, { ...PUROS, linha: (s) => PUROS.linha({ ...s, paga: true }) })],
  ['a barra volta ao tempo estimado', () => regras(troca('premiere', 'aria-valuenow={pctPalco}', 'aria-valuenow={pct}'), PUROS)],
  ['o Download volta a ser rebaixado após a oferta', () => regras(troca('css', '.done-download-primary{width:100%;min-height:48px', '.done-download-primary{order:4;background:transparent;width:100%;min-height:48px'), PUROS)],
  ['as duas ofertas voltam', () => regras(troca('upsell', "original.tier === 'starter' && !umaOferta", "original.tier === 'starter'"), PUROS)],
  ['a oferta volta na espera', () => regras(troca('gc', 'afterTitle={!umQuadro && firstFilmWaitOfferVisible(', 'afterTitle={firstFilmWaitOfferVisible('), PUROS)],
  ['os atalhos voltam a montar fechados', () => regras(troca('gc', '{(maisAberto || !umQuadro) && <FilmReadyExits ', '{<FilmReadyExits '), PUROS)],
  ['o More não fecha no filme seguinte', () => regras(troca('gc', "useEffect(() => { setMaisAberto(false) }, [phase === 'done', publicVideoId])", 'void 0'), PUROS)],
  ['"Review this new version" volta a travar', () => regras(troca('gc', "if (searchParams?.get('studio') === '1') { window.location.assign(rotaDeMudarIdeia(searchParams, reviewed)); return } ", ''), PUROS)],
  ['o cartão velho volta no pronto', () => regras(fontes, { ...PUROS, pronto: (s) => ({ ...PUROS.pronto(s), cartaoVelho: s.caixaExportacao }) })],
  ['a barra fixa volta no pronto', () => regras(fontes, { ...PUROS, pronto: (s) => ({ ...PUROS.pronto(s), barraFixaDeEpisodios: true }) })],
  ['o assinante com marca perde o Next episode', () => regras(fontes, { ...PUROS, pronto: (s) => ({ ...PUROS.pronto(s), proximoEpisodio: s.temEpisodio2 && !s.caixaExportacao && (s.pagante || !s.umQuadro) }) })],
  ['duas ofertas para quem não paga', () => regras(fontes, { ...PUROS, pronto: (s) => ({ ...PUROS.pronto(s), gemeoLimpo: s.gemeoLimpo }) })],
  ['o JSX volta à condição antiga do cartão', () => regras(troca('gc', '{pronto.cartaoVelho && (', '{showPostVideoExportChoice && ('), PUROS)],
  ['a barra ignora a regra', () => regras(troca('gc', ' && pronto.barraFixaDeEpisodios && (', ' && ('), PUROS)],
  ['a capa do clássico some de novo', () => regras(troca('gc', '        sceneAnchorsRef.current = capasDasCenas(data)', '        sceneAnchorsRef.current = Array.isArray(data.scene_anchor_urls) ? data.scene_anchor_urls : []'), PUROS)],
  ['a capa que chega depois não é conferida', () => regras(troca('gc', '}, [phase, falRequestIds, capasVersao, fotosDaEspera])', '}, [phase, falRequestIds])'), PUROS)],
  ['a oferta do 1º filme perde o botão principal', () => regras(troca('gc', '#plans`} data-cta-primario="" className="btn btn-w done-first-film-plans"', '#plans`} className="btn btn-w done-first-film-plans"'), PUROS)],
  ['a oferta do próximo filme perde o botão principal', () => regras(troca('oferta', '#plans`)} data-cta-primario=""', '#plans`)}'), PUROS)],
  ['o Looks right volta a abrir a tela de opções', () => regras(troca('gc', 'if (!tokenValido && !confirmouNaRevisao) {', 'if (!tokenValido) {'), PUROS)],
  ['o Looks right sem studio=1 para nas opções', () => regras(troca('gc', "if (searchParams?.get('studio') !== '1' && !confirmouNaRevisao) return", "if (searchParams?.get('studio') !== '1') return"), PUROS)],
  ['o Looks right cria dois filmes', () => regras(troca('gc', 'confirmouNaRevisaoRef.current = 0 // KINEO-LOOKS-RIGHT-CRIA-0112 — um clique, um filme', 'void 0'), PUROS)],
  ['a barra volta a nascer vazia', () => regras(troca('premiere', 'Math.max(5, pctPalco)', 'pctPalco'), PUROS)],
  ['o botão do pago volta a depender da ordem', () => regras(troca('upsell', 'data-cta-primario="" onClick=', 'onClick='), PUROS)],
  ['o gatilho do studio=1 atropela o pronto', () => regras(troca('gc', " && phase === 'idle' && !finalVideoUrl) /* KINEO-LINK-STUDIO-0112 [revisor]", ') /* KINEO-LINK-STUDIO-0112 [revisor]'), PUROS)],
  ['a barra sem tela volta a contar impressão', () => regras(troca('gc', '.barraFixaDeEpisodios) return\n    if (nextIdeasCount <= 0) return\n    if (nextDoorShelfInView || nextDoorDismissed) return\n    const attemptId', '.barraFixaDeEpisodios) void 0\n    if (nextIdeasCount <= 0) return\n    if (nextDoorShelfInView || nextDoorDismissed) return\n    const attemptId'), PUROS)],
  ['o aviso da marca some no quadro', () => regras(troca('gc', '{(umQuadro || !showPostVideoExportChoice) && currentResultHasWatermark && (', '{!showPostVideoExportChoice && currentResultHasWatermark && ('), PUROS)],
  ['o link sem autoanalyze volta a travar', () => regras(troca('gc', " || (searchParams?.get('studio') === '1' && Boolean(sp.trim()) && !searchParams?.get('resume') && !searchParams?.get('create_intent') && phase === 'idle' && !finalVideoUrl)", ''), PUROS)],
  ['a recarga volta à cortina eterna', () => regras(troca('gc', 'window.location.replace(rotaDeMudarIdeia(searchParams, key))', 'void 0'), PUROS)],
  ['capa sem leitura fica nítida', () => regras(fontes, { ...PUROS, capa: (k, l) => PUROS.capa(k, l) || (k && l?.sexual === null) })],
  ['capa nítida sem chave', () => regras(fontes, { ...PUROS, capa: (k, l) => PUROS.capa(true, l) })],
  ['a rota deixa de exigir login', () => regras(troca('rotaCapas', "status: 401", "status: 200"), PUROS)],
  ['a tela confia em qualquer resposta', () => regras(troca('gc', "lidas[c.url] = c.nitida === true", "lidas[c.url] = Boolean(c.nitida)"), PUROS)],
  ['o clipe sem conferir aparece nítido', () => regras(troca('premiere', "{ ...it, kind: 'image', url: it.status === 'ready' ? it.posterUrl : null }", "{ ...it }"), PUROS)],
  ['vários cartões em vez de um', () => regras(troca('css', 'main.fluxo-filme[data-um-quadro]{max-width:760px!important', 'main.fluxo-filme[data-um-quadro]{max-width:1240px!important'), PUROS)],
  ['a faixa volta na criação', () => regras(fontes, { ...PUROS, bf: (r, pl) => pl === 'app' ? false : PUROS.bf(r, pl) })],
  ['o player desce no pronto', () => regras(troca('css', '.done-result-preview{order:0', '.done-result-preview{order:5'), PUROS)],
]
let vivos = 0
for (const [nome, rodar] of mutantes) { if (!rodar().length) { vivos++; console.error('mutante VIVO: ' + nome) } }
if (vivos) process.exit(1)
console.log(`ok · Studio novo: moldura, redirecionamentos, voz, etapas, um quadro só e clique de criar conferidos · ${mutantes.length}/${mutantes.length} mutantes mortos`)
