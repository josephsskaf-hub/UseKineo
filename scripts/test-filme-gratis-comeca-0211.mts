// KINEO-FILME-GRATIS-COMECA-0211 — retirada da oferta e proteção do texto e da duração.
// [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
//
// Casos reais (02/11): noroutine2026 clicou às 17:22:47 BRT e nada aconteceu (o clique só fechava a caixa e trocava o
// motor); madsandreasen ficou com o roteiro de 197 palavras escrito pela IA para 60 s e o 15 s recusou ("reads for about
// 79 seconds").
//
// A. Texto da pessoa e roteiro correspondente à duração.
// B/C. A oferta do modal saiu. O botão para reduzir a duração mantém análise, travas e envio único.
// D. Uma diretiva colada não substitui a duração aceita.
// Rodar: npx tsx scripts/test-filme-gratis-comeca-0211.mts   (sem rede, sem custo)
import fs from 'node:fs'
import ts from 'typescript'

let ok = 0
const falhas: string[] = []
function checa(nome: string, cond: unknown) {
  if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  XX  ' + nome) }
}
const lf = (t: string) => t.replace(/\r\n/g, '\n')
const GC = lf(fs.readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8'))
function trecho(src: string, inicio: string, fim: string): string | null {
  const a = src.indexOf(inicio)
  if (a < 0) return null
  const b = src.indexOf(fim, a + inicio.length)
  return b < 0 ? null : src.slice(a + inicio.length, b)
}
const js = (code: string) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText
function roda(code: string, env: Record<string, unknown>) {
  const nomes = Object.keys(env)
  return new Function(...nomes, js(code))(...nomes.map((n) => env[n]))
}

type Helper = typeof import('../lib/growth/filmeGratisComeca')
let helper: Helper | null = null
try { helper = await import('../lib/growth/filmeGratisComeca') } catch { helper = null }
const { roteiroCabeNoFilmeCurto } = await import('../lib/growth/entradaSeedance15')
const { readPastedDirectives } = await import('../lib/pastedDirectives')
const { subidaQueOSaldoPaga } = await import('../lib/growth/motor15s')
const { creditCostForDuration } = await import('../lib/credits/engineCost')
const custoSeedance = (s: number) => creditCostForDuration('cinematic_ai', true, s)

// O roteiro de madsandreasen: ~197 palavras faladas, com os rótulos do escritor (60 s).
const frase = (n: number, p: string) => Array.from({ length: n }, (_, i) => `${p}${i % 7}`).join(' ') + '.'
const ROTEIRO_60 = [
  `HOOK (0-2s): ${frase(14, 'shock')}`, `MICRO REWARD 1: ${frase(30, 'fact')}`, `MICRO REWARD 2: ${frase(30, 'twist')}`,
  `MICRO REWARD 3: ${frase(30, 'detail')}`, `ESCALATION: ${frase(33, 'rise')}`, `RHYTHM: ${frase(20, 'beat')}`, `PAYOFF: ${frase(40, 'reveal')}`,
].join('\n')
const IDEIA = 'Why the Vikings vanished from Greenland'
const PREVIA = ROTEIRO_60.replace(/^[A-Z ]+\d?\s*(\([^)]*\))?:\s*/gm, '')
const ROTEIRO_PT_DELA = `Eu escrevi este roteiro inteiro sobre a minha avó e a fazenda dela no interior de Minas. ${frase(150, 'palavra')}`

// ─────────────────────────────────────────────────────────────────────────────
console.log('== A. a regra do texto ==')
checa('A0 lib/growth/filmeGratisComeca existe', helper !== null)
if (helper) {
  const { textoDoFilmeGratis } = helper
  const a1 = textoDoFilmeGratis({ prompt: PREVIA, estruturado: ROTEIRO_60, ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60, segundos: 60 }, scriptMode: 'ai', segundos: 15, curto: true, language: 'en' })
  checa('A1 madsandreasen: o roteiro de 60 s da IA sai, a ideia original volta, modo IA', a1.texto === IDEIA && a1.modo === 'ai' && a1.descartouRoteiro === true)
  const a2 = textoDoFilmeGratis({ prompt: PREVIA, estruturado: ROTEIRO_60, ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60, segundos: 60 }, scriptMode: 'verbatim', segundos: 15, curto: true, language: 'en' })
  checa('A2 roteiro da IA com a tela em "as is" também sai (nunca vai verbatim)', a2.texto === IDEIA && a2.modo === 'ai')
  const a3 = textoDoFilmeGratis({ prompt: ROTEIRO_60, estruturado: ROTEIRO_60, ideiaDoRoteiro: null, scriptMode: 'verbatim', segundos: 15, curto: true, language: 'en' })
  checa('A3 roteiro COLADO por ela, longo para 15 s: o texto dela fica, vira a ideia em modo IA (sem recusa)', a3.texto === ROTEIRO_60 && a3.modo === 'ai' && !a3.descartouRoteiro)
  const curto40 = `HOOK: ${frase(12, 'a')}\nMICRO REWARD 1: ${frase(10, 'b')}\nMICRO REWARD 2: ${frase(10, 'c')}\nPAYOFF: ${frase(8, 'd')}`
  checa('A4 (pré) o roteiro de ~40 palavras cabe no 15 s pela régua da guarda', roteiroCabeNoFilmeCurto(curto40, 15, 'en'))
  const a4 = textoDoFilmeGratis({ prompt: curto40, estruturado: null, ideiaDoRoteiro: null, scriptMode: 'verbatim', segundos: 15, curto: true, language: 'en' })
  checa('A4 roteiro dela que CABE em 15 s segue verbatim, intacto', a4.texto === curto40 && a4.modo === 'verbatim')
  const a5 = textoDoFilmeGratis({ prompt: ROTEIRO_PT_DELA, estruturado: null, ideiaDoRoteiro: null, scriptMode: 'verbatim', segundos: 15, curto: true, language: 'pt' })
  checa('A5 português: roteiro dela longo vira ideia em modo IA, texto preservado', a5.texto === ROTEIRO_PT_DELA && a5.modo === 'ai')
  const a6 = textoDoFilmeGratis({ prompt: 'a', estruturado: 'roteiro editado por ela', ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60, segundos: 60 }, scriptMode: 'ai', segundos: 15, curto: true })
  checa('A6 roteiro que ela editou (não é mais o da IA) não é descartado', a6.texto === 'roteiro editado por ela' && !a6.descartouRoteiro)
  const a7 = textoDoFilmeGratis({ prompt: '   ', estruturado: null, ideiaDoRoteiro: null, scriptMode: 'ai', segundos: 15, curto: true })
  checa('A7 caixa vazia = texto vazio (nada a filmar)', a7.texto === '')
  const a8 = textoDoFilmeGratis({ prompt: ROTEIRO_60, estruturado: null, ideiaDoRoteiro: null, scriptMode: 'verbatim', segundos: 35, curto: false })
  checa('A8 Kineo 1 (não é o curto): o roteiro dela segue como está', a8.texto === ROTEIRO_60 && a8.modo === 'verbatim')
  // 0211b — roteiro da IA já medido para a MESMA duração do filme grátis: fica, sem reescrever.
  const a9 = textoDoFilmeGratis({ prompt: PREVIA, estruturado: ROTEIRO_60, ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60, segundos: 35 }, scriptMode: 'ai', segundos: 35, curto: false, language: 'en' })
  checa('A9 (0211b) Kineo 1 na duração da tela: o roteiro da IA de 35 s fica (não vira a ideia crua), sem passar pelo escritor', a9.texto === ROTEIRO_60 && !a9.descartouRoteiro && a9.estruturar === false && a9.modo === 'ai')
  const a10 = textoDoFilmeGratis({ prompt: PREVIA, estruturado: ROTEIRO_60, ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60, segundos: 35 }, scriptMode: 'ai', segundos: 15, curto: true, language: 'en' })
  checa('A10 (0211b) o mesmo roteiro de 35 s no filme de 15 s: sai, a ideia volta e passa pelo escritor', a10.texto === IDEIA && a10.descartouRoteiro && a10.estruturar === true)
  const a11 = textoDoFilmeGratis({ prompt: PREVIA, estruturado: ROTEIRO_60, ideiaDoRoteiro: { ideia: IDEIA, roteiro: ROTEIRO_60 }, scriptMode: 'ai', segundos: 15, curto: true })
  checa('A11 (0211b) roteiro da IA sem duração registrada conta como outra duração (sai)', a11.texto === IDEIA && a11.descartouRoteiro)
  checa('A12 o roteiro dela que cabe vai sem escritor; a ideia em modo IA passa pelo escritor', a4.estruturar === false && a3.estruturar === true && a1.estruturar === true)
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('== B/C. o clique, executado ==')
checa('B0 modal e oferta antiga fora da tela', !/<UpgradeModal\b|onFirstFilmFree=|first_film_free_offer_clicked/.test(GC))
const menor = trecho(GC, '  function duracaoMenorEmCurso()', '  // PUSH #38')
const botao = trecho(GC, '{scriptTooShort.suggestedDuration > 0 && (', '</button>') ?? ''
const cliqueSrc = trecho(botao, 'onClick={() => {', '\n                      }}')
checa('B0a o botão de duração menor continua disponível', menor?.includes('function comecarNaDuracaoMenor(') && cliqueSrc?.includes('comecarNaDuracaoMenor(scriptTooShort.suggestedDuration)'))
const efeitoAnalise = trecho(GC, 'useEffect(() => { // KINEO-FILME-GRATIS-COMECA-0211\n', '    // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [filmeGratisTick])')
const efeitoDespacho = trecho(GC, "useEffect(() => { // KINEO-FILME-GRATIS-COMECA-0211 — despacho único depois da análise do filme grátis\n", '    // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [phase, error]) // KINEO-FILME-GRATIS-COMECA-0211')
checa('B0b os dois efeitos (análise no render seguinte, despacho único) existem', efeitoAnalise !== null && efeitoDespacho !== null)

function simula(prompt: string, roteiro: string | null = null, segundos = 15) {
  const refs = {
    filmeGratisDespachoRef: { current: null }, generationInFlightRef: { current: false },
    studioOneClickFiredRef: { current: false }, studioAutoFirePendingRef: { current: true }, verbatimOrderHoldRef: { current: false },
  }
  const s = { duration: 60, despachos: 0, ticks: 0, analises: [] as { texto: string, opts: Record<string, unknown> }[] }
  const isProcessingPhase = (p: string) => ['scripting', 'analyzing', 'generating'].includes(p)
  const clique = () => roda('function duracaoMenorEmCurso()' + menor + '\n' + cliqueSrc, {
    ...refs, prompt, structuredScriptRef: { current: roteiro }, duration: 60, scriptMode: 'ai', phase: 'options', isProcessingPhase,
    scriptTooShort: { suggestedDuration: segundos }, sameFailureCount: 1, trackEvent() {}, setPhase() {}, setScriptTooShort() {}, setError() {},
    setDuration: (n: number) => { s.duration = n }, setFilmeGratisTick: (fn: (n: number) => number) => { s.ticks = fn(s.ticks) },
  })
  const renderSeguinte = () => roda(efeitoAnalise!, {
    ...refs, filmeGratisTick: s.ticks,
    handleAnalyze: (texto: string, opts: Record<string, unknown>) => { s.analises.push({ texto, opts }); return Promise.resolve() },
  })
  const fase = (phase: string) => roda(efeitoDespacho!, {
    ...refs, phase, isProcessingPhase, error: null, handleGenerateGuarded: () => { s.despachos++ },
  })
  return { s, refs, clique, renderSeguinte, fase }
}
{
  const t = simula(IDEIA)
  t.clique(); t.clique()
  checa('B1 duplo clique agenda só uma vez sem análise antecipada', t.s.ticks === 1 && !t.s.analises.length)
  t.renderSeguinte(); t.renderSeguinte()
  const a = t.s.analises[0]
  checa('B2 uma análise de 15 s, sem prévia e sem outro envio automático', t.s.analises.length === 1 && a.texto === IDEIA &&
    a.opts.skipPreview === true && a.opts.targetSeconds === 15 && t.refs.studioOneClickFiredRef.current && !t.refs.studioAutoFirePendingRef.current)
  t.fase('options')
  checa('B3 não despacha antes de analisar', !t.s.despachos)
  t.fase('scripting'); t.fase('options'); t.fase('options')
  checa('B4 um despacho', t.s.despachos === 1)
  for (const u of [simula(''), simula(IDEIA, null, 60)]) {
    u.clique(); u.renderSeguinte()
    checa('C1 vazio ou a mesma duração não analisa', !u.s.analises.length)
  }
  const u = simula(IDEIA)
  u.clique(); u.renderSeguinte(); u.fase('analyzing'); u.fase('failed')
  checa('C2 falha libera outro clique sem despacho', !u.s.despachos && !u.refs.filmeGratisDespachoRef.current)
  const v = simula(IDEIA)
  v.clique(); v.renderSeguinte(); await new Promise(r => setTimeout(r, 0))
  checa('C3 análise cancelada libera outro clique sem despacho', !v.s.despachos && !v.refs.filmeGratisDespachoRef.current)
  const w = simula(IDEIA)
  w.clique(); w.renderSeguinte(); w.refs.verbatimOrderHoldRef.current = true; w.fase('analyzing'); w.fase('options')
  checa('C4 aviso da ordem colada segura o despacho', !w.s.despachos)
}
{
  const k = simula(PREVIA, ROTEIRO_60, 35)
  k.clique(); k.renderSeguinte()
  checa('D1 o roteiro editado tem prioridade', k.s.analises[0].texto === ROTEIRO_60 && k.s.analises[0].opts.targetSeconds === 35)

  // O trecho REAL da diretiva colada dentro do handleAnalyze, executado com saldo 25 e "Make a 35-second video…".
  const bloco = trecho(GC, '    const leituraColada = readPastedDirectives(', '\n\n    // ═══ KINEO-ORDEM-NARRADA-2026-09-07')
  checa('D2 o trecho da diretiva colada foi achado', bloco !== null)
  const IDEIA35 = 'Make a 35-second video about why the Vikings vanished from Greenland'
  const rodaBloco = (fixarDuracao: boolean, textoRevisado3012 = false) => {
    const duracoes: number[] = []
    if (!bloco) return { duracoes, alvo: -1 }
    const alvo = roda('let alvoAnalise = 15\nconst leituraColada = readPastedDirectives(' + bloco + '\nreturn alvoAnalise', {
      textoRevisado3012,
      readPastedDirectives, subidaQueOSaldoPaga, expandBaseRef: { current: IDEIA35 }, opcoesDeDuracao: [15, 35, 60, 90].map((v) => ({ value: v })),
      duration: 15, credits: 25, contaPagaNaSubida: false, custoDaOpcao: custoSeedance, opts: { fixarDuracao, skipPreview: true, targetSeconds: 15 },
      setDuration: (d: number) => { duracoes.push(d) }, avisarSubidaSegura: () => {}, trackEvent: () => {}, scriptMode: 'ai',
    })
    return { duracoes, alvo }
  }
  const solto = rodaBloco(false)
  checa('D3 controle: sem a trava, "35-second" com saldo 25 sobe o filme (o defeito existe)', solto.duracoes.length > 0 && solto.alvo > 15)
  const revisado = rodaBloco(false, true)
  checa('D3b roteiro já aprovado não troca a duração', revisado.duracoes.length === 0 && revisado.alvo === 15)
  const preso = rodaBloco(true)
  checa('D4 com fixarDuracao: continua 15 s (nenhum setDuration, alvo 15) — custo ' + custoSeedance(15) + ' cr, o do botão', preso.duracoes.length === 0 && preso.alvo === 15)
  checa('D5 a subida do autofit do verbatim também respeita a trava', /const sobeParaBruto = vereditoAnalise\?\.kind === 'up' && !opts\?\.fixarDuracao/.test(GC))
  checa('D6 o roteiro da IA guarda a duração que o escritor recebeu (segundos: duracaoPedida)', GC.includes('ideiaDoRoteiroRef.current = { ideia: rawSource, roteiro: source, segundos: duracaoPedida,\n              ...(colado3012 ? { palavras3012: true, postagem: sgData.postagem } : {}) }'))
  // A confirmação da duração menor também fixa os 15 s na análise.
  const t = simula(IDEIA35)
  t.clique(); t.renderSeguinte()
  const a = t.s.analises[0]
  checa('D7 "35-second" na ideia, saldo 25: o clique pede 15 s fixos ao handleAnalyze', a && a.opts.targetSeconds === 15 && a.opts.fixarDuracao === true && t.s.duration === 15)
}

console.log(`\n${falhas.length === 0 ? '✅' : '❌'} ${ok} verdes, ${falhas.length} vermelhas`)
if (falhas.length) process.exit(1)
