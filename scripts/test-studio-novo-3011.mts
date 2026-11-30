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
//   X. mutantes: cada regra acima fica vermelha quando a quebramos de propósito.
import fs from 'node:fs'
import path from 'node:path'
import { MOLDURA_TOPO_ROTAS, usaMolduraNova, abaDaMoldura, superficieDaMoldura } from '../lib/create/molduraNova'
import { cabecalhoDaEtapa, rotaDoFilmeNovo, SEM_COBRANCA_NA_REVISAO } from '../lib/create/fluxoDoFilme'
import { filmParamsSupported } from '../lib/create/entry'

const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
const ARQ = {
  shell: 'app/(dashboard)/DashboardShell.tsx', topo: 'components/create/CreateMolduraTopo.tsx', studio: 'app/(dashboard)/studio/page.tsx',
  generate: 'app/(dashboard)/generate/page.tsx', gc: 'app/(dashboard)/generate/GenerateClient.tsx', criar: 'app/create/[tab]/page.tsx',
  moldura: 'components/create/StudioNaMoldura.tsx', css: 'components/create/fluxo-filme.css',
} as const
type Fontes = Record<keyof typeof ARQ, string>

type Puros = { rotas: readonly string[]; usa: (p: string) => boolean; aba: (p: string) => string | null; sup: (p: string) => string; rota: typeof rotaDoFilmeNovo; aceita: typeof filmParamsSupported; cab: typeof cabecalhoDaEtapa }
const PUROS: Puros = { rotas: MOLDURA_TOPO_ROTAS, usa: usaMolduraNova, aba: abaDaMoldura, sup: superficieDaMoldura, rota: rotaDoFilmeNovo, aceita: filmParamsSupported, cab: cabecalhoDaEtapa }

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
  const red = "if (searchParams.avancado === undefined && filmParamsSupported(searchParams, { arrival: true })) redirect(rotaDoFilmeNovo(searchParams))"
  ok(f.studio.includes(red) && f.studio.indexOf(red) < f.studio.indexOf('if (usarCaixaUnica(entryParams)) {') && f.studio.indexOf(red) < f.studio.indexOf('<StudioClient'), 'R: /studio redireciona antes de montar a caixa antiga ou o Studio')
  ok(/redirect\(query \? `\/studio\/create\?\$\{query\}` : '\/studio'\)/.test(f.generate), 'R: /generate leva ao /studio/create com a query (já na moldura nova)')
  const q = { prompt: 'A lighthouse keeper', duration: '15', look: 'photoreal', voice_mode: 'characters', engine: 'seedance', intent_campaign: 'x1', gclid: 'G1', utm_source: 'u1', utm_campaign: 'c1', aspect: '9:16', script_mode: 'ai' }
  const destino = new URL(p.rota(q), 'https://k.test')
  ok(destino.pathname === '/create/film' && Object.entries(q).every(([k, v]) => destino.searchParams.get(k) === v), `R: /studio → /create/film preserva a query inteira (${destino.search})`)
  ok(p.rota({}) === '/create/film' && p.rota({ utm: ['a', 'b'] }).includes('utm=a&utm=b'), 'R: sem query e com valores repetidos')
  ok(p.aceita(q, { arrival: true }), 'R: o /create/film aceita a query que o /studio manda (sem laço)')
  for (const fora of [{ avancado: '1' }, { texto: 'x' }, { episode: 'e1' }, { voice_mode: 'robot' }, { duration: '17' }]) ok(!p.aceita(fora, { arrival: true }), `R: ${JSON.stringify(fora)} fica no /studio (o /create/film devolveria)`)
  // V — voz
  ok(p.aceita({ voice_mode: 'narrator' }) && p.aceita({ voice_mode: 'characters' }) && !p.aceita({ voice_mode: 'x' }), 'V: voice_mode aceito só com os dois valores reais')
  ok(f.criar.includes("if (voiceModeFields(arrival.voice_mode).voice_mode) delete arrival.voice_mode") && f.criar.includes('initialVoiceMode: voiceModeFields(searchParams.voice_mode).voice_mode'), 'V: o /create/film lê a voz e a passa à caixa')
  ok(f.moldura.includes('{...(initialVoiceMode ? { initialVoiceMode } : {})}'), 'V: a caixa recebe a voz')
  // E — etapas
  const rev = p.cab({ pronto: false, falhou: false, ideia: false, revisao: true, cenas: false, detalhes: false })
  ok(rev.titulo === 'Review your script' && rev.semCobranca === SEM_COBRANCA_NA_REVISAO && !/render/i.test(rev.titulo + rev.rotulo), 'E: a revisão se chama revisão e diz que nada foi cobrado')
  ok(p.cab({ pronto: false, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false, escrevendo: true }).semCobranca === SEM_COBRANCA_NA_REVISAO, 'E: escrevendo também diz que nada foi cobrado')
  ok(p.cab({ pronto: true, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false }).titulo === 'Your film is ready' && p.cab({ pronto: false, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false }).semCobranca === null, 'E: pronto e gerando sem a frase de "nada cobrado" (lá já foi)')
  ok(!f.gc.includes("'Studio — rendering your film'") && !f.gc.includes("'Studio — your finished film'") && !/<h1 style=\{\{ margin: '0 auto 6px' \}\}>Studio<\/h1>/.test(f.gc), 'E: os títulos "Studio" da casca velha saíram do fluxo')
  ok(f.gc.includes("import '@/components/create/fluxo-filme.css'") && f.gc.includes('<main className={`fluxo-filme px-4') && f.gc.includes('<div className="ff-cortina" role="status" aria-live="polite">'), 'E: o fluxo inteiro e a cortina usam o desenho do /create/film')
  ok(f.gc.includes('className="gv-card ff-cartao rounded-2xl p-5 sm:p-6 mb-6" data-fluxo-filme-revisao=""') && f.gc.includes('className="ff-gerar rounded-xl px-6 py-3 font-black text-sm" data-fluxo-filme-criar=""'), 'E: a revisão usa o cartão e o botão azul da caixa nova')
  ok(!f.gc.includes("background: '#131316'") && f.gc.includes("'var(--rc-card, #131316)'"), 'E: nenhum fundo escuro fixo no fluxo (tema claro igual ao escuro)')
  ok(/\.fluxo-filme \.gv-card:not\(\.render-workspace-primary\):not\(\.done-result\)\{--text:var\(--rc-text\)/.test(f.css), 'E: os cartões antigos seguem o tema dentro do fluxo (o claro não fica com texto branco)')
  // L — a lógica do clique de criar não mudou
  ok(f.gc.includes("onClick={outOfCredits() ? () => openOutOfCreditsModal('credits') : () => { void trackEvent(PLANO_EVENTOS.confirmed, { engine: aiEngine, mode, duration }); void handleConfirmScript() }}"), 'L: criar o filme segue o mesmo clique (sem crédito → compra; com crédito → mesmo envio)')
  return e
}

const fontes = Object.fromEntries(Object.entries(ARQ).map(([k, f]) => [k, ler(f)])) as Fontes
const base = regras(fontes, PUROS)
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
const troca = (k: keyof typeof ARQ, de: string, para: string): Fontes => { if (!fontes[k].includes(de)) throw new Error(`âncora sumiu em ${k}: ${de.slice(0, 60)}`); return { ...fontes, [k]: fontes[k].replace(de, para) } }
const mutantes: [string, () => string[]][] = [
  ['o Studio volta à casca velha', () => regras(fontes, { ...PUROS, usa: (r) => PUROS.usa(r) && !r.startsWith('/studio') })],
  ['a aba Film não fica marcada', () => regras(fontes, { ...PUROS, aba: () => null })],
  ['o /studio para de redirecionar', () => regras(troca('studio', 'redirect(rotaDoFilmeNovo(searchParams))', 'void 0'), PUROS)],
  ['o redirecionamento perde o gclid', () => regras(fontes, { ...PUROS, rota: (s) => PUROS.rota(Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'gclid'))) })],
  ['a voz deixa de ser aceita', () => regras(fontes, { ...PUROS, aceita: (q, o) => { const m = q instanceof URLSearchParams ? new URLSearchParams(q) : { ...q }; if (m instanceof URLSearchParams) { if (m.has('voice_mode')) return false } else if ('voice_mode' in m) return false; return PUROS.aceita(q, o) } })],
  ['a revisão volta a dizer "rendering"', () => regras(fontes, { ...PUROS, cab: (s) => s.revisao ? { ...PUROS.cab(s), titulo: 'Studio — rendering your film' } : PUROS.cab(s) })],
  ['a revisão perde o "nada cobrado"', () => regras(fontes, { ...PUROS, cab: (s) => s.revisao ? { ...PUROS.cab(s), semCobranca: null } : PUROS.cab(s) })],
  ['a lateral volta na moldura', () => regras(troca('shell', '<main className="pb-10">{children}</main>', '<Sidebar /><main className="pb-10">{children}</main>'), PUROS)],
  ['o "Buy credits" some do Studio', () => regras(troca('topo', "(active === null || surface === 'studio_top')", 'active === null'), PUROS)],
  ['fundo escuro fixo volta', () => regras(troca('gc', "'var(--rc-card, #131316)'", "'#131316'"), PUROS)],
  ['o clique de criar muda', () => regras(troca('gc', 'void handleConfirmScript() }}', 'void handleConfirmScript(); void 0 }}'), PUROS)],
]
let vivos = 0
for (const [nome, rodar] of mutantes) { if (!rodar().length) { vivos++; console.error('mutante VIVO: ' + nome) } }
if (vivos) process.exit(1)
console.log(`ok · Studio novo: moldura, redirecionamentos, voz, etapas e clique de criar conferidos · ${mutantes.length}/${mutantes.length} mutantes mortos`)
