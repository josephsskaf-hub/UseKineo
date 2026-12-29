// KINEO-OMNI-LONGO-CONTINUIDADE-0912 — guardião offline + mutantes do conserto da costura do Omni multi-bloco (35/45/60 s).
// Zero rede, zero banco, zero gasto. Os planos imitam o texto que o planejador de produção devolveu no ensaio grátis de
// 60 s de 09/12 02:3x (conta da casa, main 2beb99ffe): "Film visual medium: ... Opening shot: ... Period setting: ...".
// Normaliza CRLF.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}

const MOD_CONT = 'lib/cinematic/omniLongoContinuidade0912.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_ULTIMA = 'lib/cinematic/ultimaAcao2912.ts' // KINEO-ULTIMA-ACAO-2912 — quem escolhe a frase da linha desde 29/12

const carrega = (alvo, muts = {}) =>
  createOfflineLoader({
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

// Planos no formato real do planejador (ensaio de 60 s, Nora Bennett e Henry Shaw).
const ESTILO = 'Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. '
const CENAS_60S = [
  { prompt: ESTILO + 'Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in. photorealistic, ultra-detailed. Nora Bennett inserts a key into an ornate lock of the dim library wing while Henry Shaw stacks leather ledgers beside a green lamp.', voiceover: 'At midnight in 1951, archivist Nora Bennett unlocked the quiet north library wing. Senior curator Henry Shaw stacked leather ledgers beside a green glass desk lamp.', seconds: 10 },
  { prompt: ESTILO + 'Nora opens a deep walnut drawer and lifts a cream envelope sealed in red wax; inside, a heavy brass compass and a folded sheet of river curves.', voiceover: 'Nora opened a deep walnut drawer and lifted a cream envelope sealed in red wax. Inside sat a heavy brass compass and a folded sheet showing hand-drawn river curves.', seconds: 10 },
  { prompt: 'Period setting: 1951 (1950s). Depict this exact action and setting: Henry bends near the lamp, tracing a faint pencil arc toward an unmarked mill. Mouth closed, no speaking.', voiceover: 'Henry bent near the lamp, tracing a faint pencil arc toward an unmarked mill. Carrying a storm lantern, both crossed between oak shelves toward the basement door.', seconds: 10 },
  { prompt: ESTILO + 'Nora steps down worn brick stairs first while Henry follows close behind, toward a weathered iron door with a loose brass padlock.', voiceover: 'Nora stepped down worn brick stairs first while Henry followed close behind. At the bottom stood a weathered iron door with a loose brass padlock.', seconds: 10 },
  { prompt: 'Period setting: 1951 (1950s). Depict this exact action and setting: Nora turns the small steel key, clears the padlock and pushes the door inward to an oak chest on dry river stones. Mouth closed, no speaking.', voiceover: 'Nora turned the small steel key, cleared the padlock, and pushed the door inward. Beyond the threshold sat an oak chest resting high on dry river stones.', seconds: 10 },
  { prompt: 'Period setting: 1951 (1950s). Depict this exact action and setting: Together they raise the lid and lift three rolled architectural drawings tied with ribbon. Mouth closed, no speaking.', voiceover: 'Together they raised the lid and lifted three rolled architectural drawings tied with ribbon. Holding the lantern over the crisp lines, both saw the lost bridge tunnel remained intact.', seconds: 10 },
]
const NARRACAO = CENAS_60S.map((c) => c.voiceover).join(' ')
const base = (casaExata, extra = {}) => ({ casaExata, guias0812: casaExata, segundosAlvo: 60, aspecto: '9:16', estiloVisual: 'photorealistic, ultra-detailed', narracaoCompleta: NARRACAO, cenas: CENAS_60S, ...extra })
const linhasCont = (plano) => plano.blocos.map((b) => /CONTINUING IMMEDIATELY AFTER: ([^\n]*?)(?: — HARD CUT|\.\s|\.$|\n)/.exec(String(b.input.prompt))?.[1] ?? null)

const C = carrega(MOD_CONT)
const M = carrega(MOD_MULTI)
const resumoDe = (U) => (t) => U.ultimaAcao2912(t, { estilo: 'photorealistic, ultra-detailed' })
const resumo = resumoDe(carrega(MOD_ULTIMA))

// 1. Função pura
checa('chave em public (CEO 09/12: o conserto vale também para o cliente)', C.OMNI_LONGO_CONTINUIDADE_0912 === 'public')
checa('internal liga só para a casa', C.omniLongoContinuidadeLigada0912(true, 'internal') === true && C.omniLongoContinuidadeLigada0912(false, 'internal') === false)
checa('off desliga a casa; public liga o cliente', C.omniLongoContinuidadeLigada0912(true, 'off') === false && C.omniLongoContinuidadeLigada0912(false, 'public') === true)
const acao1 = resumo(CENAS_60S[1].prompt)
checa('resumo tira "Film visual medium" e o estilo repetido e fica com a ação', acao1 !== null && acao1.startsWith('Nora opens a deep walnut drawer') && !/visual medium|photorealistic/i.test(acao1))
const acao2 = resumo(CENAS_60S[2].prompt)
checa('resumo tira "Period setting" e "Depict this exact action" e o rabo "Mouth closed"', acao2 === 'Henry bends near the lamp, tracing a faint pencil arc toward an unmarked mill.')
const acao0 = resumo(CENAS_60S[0].prompt)
checa('resumo tira "Opening shot: ..."', acao0 !== null && acao0.startsWith('Nora Bennett inserts a key'))
checa('só estilo (sem ação) devolve null', resumo('Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed.') === null)
const longa = resumo('Period setting: 1951 (1950s). ' + 'Nora walks slowly '.repeat(30) + 'home.') ?? ''
checa('resumo respeita o teto de 160 e não para no meio da palavra', longa.length > 100 && longa.length <= 160 && /(?:Nora|walks|slowly)$/.test(longa))

// 2. Montagem do multi-bloco: casa
const casa = M.montarBlocosOmni0612(base(true))
checa('casa: 60 s monta 4 blocos', casa !== null && casa.blocos.length === 4)
const contCasa = casa ? linhasCont(casa) : []
checa('casa: Partes 2..4 têm linha de continuidade', contCasa.slice(1).every((l) => typeof l === 'string' && l.length > 0))
checa('casa: NENHUMA continuidade é o estilo do planejador', contCasa.slice(1).every((l) => !/^Film visual medium|^Period setting|^photorealistic/i.test(l ?? '')))
checa('casa: continuidade traz a última ação do bloco anterior, sem rótulo nem rabo fixo', contCasa.slice(1).every((l) => !/Depict this exact action|Mouth closed|Period setting/i.test(l ?? '')) && /^Inside sat a heavy brass compass/.test(contCasa[1] ?? '') && /^Carrying a storm lantern/.test(contCasa[2] ?? '') && /^Beyond the threshold sat an oak chest/.test(contCasa[3] ?? ''))
const promptsCasa = casa ? casa.blocos.map((b) => String(b.input.prompt)) : []
checa('casa: só a última Parte leva a cláusula de desfecho', promptsCasa.length === 4 && promptsCasa.slice(0, 3).every((p) => !p.includes('Final shot of the whole film')) && promptsCasa[3].includes('do not return to the opening scene'))
checa('resumo tira o fragmento solto do planejador ("wreck, photorealistic, ultra-detailed.", 09/12)', (resumo('Film visual medium: photorealistic, ultra-detailed. wreck, photorealistic, ultra-detailed. A close-up of Marcus Hale climbing down the rope ladder into the clear blue water. The same main character appears.') ?? '').startsWith('A close-up of Marcus Hale climbing down'))
checa('ação real com vírgula não é cortada', resumo('Nora walks in, smiling at Henry by the lamp.') === 'Nora walks in, smiling at Henry by the lamp.')
checa('casa: linha de continuidade sem ponto duplo', promptsCasa.every(((p) => p.split('\n').filter((l) => l.includes('CONTINUING IMMEDIATELY AFTER:')).every((l) => !l.includes('..')))))
checa('casa: texto cabe no teto do schema (20.000)', promptsCasa.every((p) => p.length < 20000))

// 3. Cliente (pagante pela via public) recebe o conserto; com a chave em 'internal' fica byte a byte como 'off'
const cli = M.montarBlocosOmni0612({ ...base(false), segundosAlvo: 35, modo: 'public', cenas: CENAS_60S.slice(0, 4), narracaoCompleta: CENAS_60S.slice(0, 4).map((c) => c.voiceover).join(' ') })
const MOFF = carrega(MOD_MULTI, { [MOD_CONT]: (s) => s.replace("OMNI_LONGO_CONTINUIDADE_0912: ModoOmniLongoContinuidade0912 = 'public'", "OMNI_LONGO_CONTINUIDADE_0912: ModoOmniLongoContinuidade0912 = 'off'") })
const cliOff = MOFF.montarBlocosOmni0612({ ...base(false), segundosAlvo: 35, modo: 'public', cenas: CENAS_60S.slice(0, 4), narracaoCompleta: CENAS_60S.slice(0, 4).map((c) => c.voiceover).join(' ') })
const contCli = cli ? linhasCont(cli) : []
checa('cliente 35 s: continuidade traz a última ação (conserto vale para o cliente)', cli !== null && cli.blocos.length === 3 && contCli.slice(1).every((l) => l && !/^(Film visual medium|Period setting|Depict this exact action)/i.test(l)))
const MINT = carrega(MOD_MULTI, { [MOD_CONT]: (s) => s.replace("OMNI_LONGO_CONTINUIDADE_0912: ModoOmniLongoContinuidade0912 = 'public'", "OMNI_LONGO_CONTINUIDADE_0912: ModoOmniLongoContinuidade0912 = 'internal'") })
const cliInt = MINT.montarBlocosOmni0612({ ...base(false), segundosAlvo: 35, modo: 'public', cenas: CENAS_60S.slice(0, 4), narracaoCompleta: CENAS_60S.slice(0, 4).map((c) => c.voiceover).join(' ') })
checa('cliente com a chave em internal = texto de hoje (off) byte a byte', cliInt !== null && cliOff !== null && JSON.stringify(cliInt.blocos.map((b) => b.input)) === JSON.stringify(cliOff.blocos.map((b) => b.input)))
const casaOff = MOFF.montarBlocosOmni0612(base(true))
checa('casa com chave off = linha antiga (prova que o conserto muda algo)', casaOff !== null && linhasCont(casaOff).slice(1).some((l) => /^(Film visual medium|Period setting|Depict this exact action)/i.test(l ?? '')))

// 4. Mutantes (cada um precisa ser pego)
const mutantes = [
  ['prefixo "Film visual medium" não é tirado', { [MOD_CONT]: (s) => s.replace('  /^Film visual medium:[^.]*\\.+\\s*/i,\n', '') }],
  ['prefixo "Period setting" não é tirado', { [MOD_CONT]: (s) => s.replace('  /^Period setting:[^.]*\\.+\\s*/i,\n', '') }],
  ['rabo "Mouth closed" fica', { [MOD_CONT]: (s) => s.replace('  /\\s*Mouth closed, no speaking\\.?/gi,\n', '') }],
  ['rota usa a linha antiga', { [MOD_MULTI]: (s) => s.replace('const ultima2912 = continuidade0912 ? ultimaAcao2912(', 'const ultima2912 = false ? ultimaAcao2912(') }],
  ['desfecho vai em todo bloco', { [MOD_MULTI]: (s) => s.replace('duracoes.length > 1 && b === duracoes.length - 1) cabecalhoPartes.push(OMNI_LONGO', 'duracoes.length > 1) cabecalhoPartes.push(OMNI_LONGO') }],
  ['desfecho some', { [MOD_MULTI]: (s) => s.replace('cabecalhoPartes.push(OMNI_LONGO_CLAUSULA_DESFECHO_0912)', 'void 0') }],
  ['chave vaza para o cliente', { [MOD_CONT]: (s) => s.replace("if (modo === 'internal') return casaExata === true", "if (modo === 'internal') return true") }],
  ['fragmento solto do planejador fica', { [MOD_CONT]: (s) => s.replace('  /^(?:[\\w', '  /^NUNCA(?:[\\w') }],
  ['ponto duplo volta', { [MOD_MULTI]: (s) => s.replace('${continuidade0912 ? semPontoFinal0912(ultima2912) : ultima2912}', '${ultima2912}') }],
  ['sem ação, a linha volta com o estilo', { [MOD_MULTI]: (s) => s.replace('ultimaAcao2912(ultimoPromptAnterior, { inteiro: ultimoInteiro2912, estilo }) :', '(ultimaAcao2912(ultimoPromptAnterior, { inteiro: ultimoInteiro2912, estilo }) ?? resumoContextoAnterior(ultimoPromptAnterior)) :') }],
  ['aspa de fechamento some', { [MOD_CONT]: (s) => s.replace("/[.!?…]+([\"'”’)]*)$/u, '$1'", "/[.!?…]+[\"'”’)]*$/u, ''") }],
  ['resumo só de ponto vira vazio', { [MOD_CONT]: (s) => s.replace('return t.trim() ? t : resumo', 'return t') }],
  ['só-estilo devolve o estilo', { [MOD_ULTIMA]: (s) => s.replace('if (!daCasa(f, estilo) && ', 'if (') }],
]
// Planos só de estilo (sem ação legível): desde KINEO-ULTIMA-ACAO-2912 a linha não vai (antes ia o estilo no lugar da ação).
const CENAS_SO_ESTILO = CENAS_60S.slice(0, 4).map((c) => ({ ...c, prompt: 'Film visual medium: photorealistic, ultra-detailed.', voiceover: c.voiceover.split('. ')[0] + '.' }))
const baseSoEstilo = () => ({ ...base(false), segundosAlvo: 35, modo: 'public', cenas: CENAS_SO_ESTILO, narracaoCompleta: CENAS_SO_ESTILO.map((c) => c.voiceover).join(' ') })
const SUITE = (MC, MM, MU) => {
  try {
    const resumo = resumoDe(MU)
    const a = MC.acaoDoPlano0912(CENAS_60S[1].prompt)
    const b2 = MC.acaoDoPlano0912(CENAS_60S[2].prompt)
    if (!resumo(CENAS_60S[1].prompt)?.startsWith('Nora opens') || resumo(CENAS_60S[2].prompt) !== b2) return false
    if (!a || !a.startsWith('Nora opens') || b2 !== 'Henry bends near the lamp, tracing a faint pencil arc toward an unmarked mill.') return false
    if (resumo('Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed.') !== null || resumo('Photoreal film. photorealistic, ultra-detailed, no readable text anywhere.') !== null) return false
    if (MC.omniLongoContinuidadeLigada0912(false, 'internal') !== false) return false
    const p = MM.montarBlocosOmni0612(base(true))
    const ls = linhasCont(p).slice(1)
    if (!ls.every((l) => l && !/Film visual medium|Period setting|Depict this exact action|Mouth closed/i.test(l))) return false
    if ((resumo('Period setting: 1951 (1950s). Depict this exact action and setting: Nora closes the heavy oak door behind her Mouth closed, no speaking.') ?? '').includes('Mouth')) return false
    const ps = p.blocos.map((x) => String(x.input.prompt))
    if (!MC.acaoDoPlano0912('Film visual medium: photorealistic, ultra-detailed. wreck, photorealistic, ultra-detailed. A close-up of Marcus Hale climbing down the rope ladder into the clear blue water. The same main character appears.').startsWith('A close-up')) return false
    if (!ps.every(((p) => p.split('\n').filter((l) => l.includes('CONTINUING IMMEDIATELY AFTER:')).every((l) => !l.includes('..'))))) return false
    // KINEO-ULTIMA-ACAO-2912: só-estilo não leva linha nenhuma (revisor 09/12: aspa de fechamento fica; nunca vazio)
    const pSo = MM.montarBlocosOmni0612(baseSoEstilo())
    if (!pSo || !pSo.blocos.slice(1).every((x) => !/CONTINUING IMMEDIATELY AFTER/.test(String(x.input.prompt)) && !String(x.input.prompt).split('\n')[0].includes('..'))) return false
    if (MC.semPontoFinal0912('He says, "Keep the map."') !== 'He says, "Keep the map"') return false
    if (MC.semPontoFinal0912('...') !== '...') return false
    if (!(ps.slice(0, 3).every((x) => !x.includes('Final shot of the whole film')) && ps[3].includes('Final shot of the whole film'))) return false
    return true
  } catch { return false }
}
checa('suíte passa no código real', SUITE(C, M, carrega(MOD_ULTIMA)))
for (const [nome, muts] of mutantes) {
  const MC = carrega(MOD_CONT, muts)
  const MM = carrega(MOD_MULTI, muts)
  checa(`mutante pego: ${nome}`, SUITE(MC, MM, carrega(MOD_ULTIMA, muts)) === false)
}

console.log(`\n${ok} ok, ${falhas.length} falha(s)`)
if (falhas.length) { console.log(falhas.join('\n')); process.exit(1) }
