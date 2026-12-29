// KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — guardião offline + mutantes. Zero rede, zero banco, zero gasto.
import { execSync } from 'node:child_process'
// Os planos imitam o formato REAL que foi à fal em 09/12 06:23 UTC (60 s 835cd165 e 35 s f87abc7d):
// "Photoreal film. period piece set strictly in the year 1912. Identity: …; appearance anchors: …; origin: …. <ação longa>".
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { withPhotoInstruction } from './test-support/photo-instruction-1812.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}
const MOD_CONT = 'lib/cinematic/omniLongoContinuidade0912.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const carrega = (alvo, muts = {}) =>
  createOfflineLoader({
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

const FICHA_M = 'Identity: Marcus Hale, diver, exactly as the author wrote; appearance anchors: 30-40, short dark hair, clean-shaven, medium skin, wearing light shirt and dark pants; origin: an American person.'
const FICHA_I = 'Identity: Irene Dukas, captain, exactly as the author wrote; appearance anchors: 40-50, grey bun, tanned skin, wearing navy coat; origin: a Greek person.'
const EP = 'Photoreal film. period piece set strictly in the year 1912. '
const SEM_TEXTO = ', no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.'
const CENAS = [
  { prompt: EP + FICHA_M + ' On the sunlit wooden deck of a small salvage boat off the rocky Greek coast, Marcus Hale stands at the rail in a heavy canvas diving suit, cradling a polished brass diving helmet under one arm while gulls circle above the calm turquoise sea' + SEM_TEXTO, voiceover: 'In the summer of 1912, diver Marcus Hale stood on the deck of a small salvage boat off the Greek coast.', seconds: 5 },
  { prompt: EP + FICHA_M + ' ' + FICHA_I + ' Captain Irene Dukas lowers the brass helmet over Marcus and tightens the last brass bolt on his canvas suit with a heavy wrench, both of them focused and silent on the rocking deck' + SEM_TEXTO, voiceover: 'Captain Irene Dukas checked his brass helmet and tightened the last bolt on his canvas suit.', seconds: 5 },
  { prompt: EP + FICHA_M + ' Wearing the full canvas suit and brass helmet, Marcus climbs down the rope ladder over the side of the boat and sinks slowly into the clear blue water, bubbles rising around the helmet' + SEM_TEXTO, voiceover: 'Marcus climbed down the rope ladder and sank slowly into the clear blue water.', seconds: 5 },
  { prompt: EP + 'Aerial shot revealing the hull of an ancient wooden ship, half buried in white sand thirty meters below. No people. Period setting: 1912 (1910s).' + SEM_TEXTO, voiceover: 'Thirty meters below, the hull of an ancient wooden ship lay half buried in white sand. Marcus walked along the broken ribs of the wreck, his boots raising small clouds of sand. Between two cracked clay jars, he spotted a green bronze object covered in shells.', seconds: 15 },
  { prompt: EP + FICHA_M + ' Marcus lifts the bronze object into a rope basket underwater' + SEM_TEXTO, voiceover: 'He lifted it gently, tied it into a rope basket, and tugged the line twice. On the surface, Irene and two sailors hauled the basket up hand over hand.', seconds: 15 },
  { prompt: EP + FICHA_M + ' Close-up of Marcus removing his helmet, his eyes wide with wonder as he gazes at the glowing strange machine' + SEM_TEXTO, voiceover: 'Water poured from the shells as they set it on the wooden deck. Irene brushed away the sand and revealed dozens of tiny bronze gears locked together. Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset.', seconds: 15 },
]
const NARR = CENAS.map((c) => c.voiceover).join(' ')
const REFS = [
  { url: 'https://example.com/marcus.png', tipo: 'humano', descricao: 'Marcus Hale, diver' },
  { url: 'https://example.com/irene.png', tipo: 'humano', descricao: 'Irene Dukas, captain' },
]
const base = (extra = {}) => ({ modo: 'public', casaExata: true, guias0812: true, segundosAlvo: 60, aspecto: '9:16', estiloVisual: 'photorealistic, ultra-detailed', narracaoCompleta: NARR, cenas: CENAS, referencias: REFS, ...extra })
// Variante: a última cena tem UMA frase só (não se desdobra) e o planejador a escreveu como close-up do rosto (caso real do 60 s).
const CENAS_FIM = CENAS.map((c, i) => i === 4 ? { ...c, voiceover: c.voiceover + ' Water poured from the shells as they set it on the wooden deck. Irene brushed away the sand and revealed dozens of tiny bronze gears locked together.' } : i === 5 ? { ...c, voiceover: 'Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset.' } : c)
const NARR_FIM = CENAS_FIM.map((c) => c.voiceover).join(' ')
const baseFim = () => base({ cenas: CENAS_FIM, narracaoCompleta: NARR_FIM })
const planos = (pl) => pl.blocos.flatMap((b) => b.planosCurtos.map((p) => p.prompt))

const C = carrega(MOD_CONT)
const M = carrega(MOD_MULTI)

// 1. Funções puras
checa('chave em public', C.OMNI_LONGO_ACAO_PRIMEIRO_0912 === 'public')
checa('off desliga; internal só a casa; public todos',
  C.omniLongoAcaoPrimeiroLigada0912(true, 'off') === false && C.omniLongoAcaoPrimeiroLigada0912(false, 'internal') === false &&
  C.omniLongoAcaoPrimeiroLigada0912(true, 'internal') === true && C.omniLongoAcaoPrimeiroLigada0912(false, 'public') === true)
const r1 = C.acaoAntesDaIdentidade0912(CENAS[0].prompt, { tirarRoupaComum: true })
checa('ação vem antes da ficha', r1.indexOf('salvage boat') >= 0 && r1.indexOf('salvage boat') < r1.indexOf('Identity:'))
checa('roupa comum sai da ficha com referência', !/wearing light shirt/.test(r1) && /appearance anchors: 30-40, short dark hair, clean-shaven, medium skin;/.test(r1))
checa('sem referência a roupa comum fica', /wearing light shirt and dark pants/.test(C.acaoAntesDaIdentidade0912(CENAS[0].prompt)))
checa('"Mouth closed" continua no fim', r1.endsWith('Mouth closed, no speaking.'))
const r2 = C.acaoAntesDaIdentidade0912(CENAS[1].prompt, { tirarRoupaComum: true })
checa('duas fichas vão para o fim, na ordem', r2.indexOf('Captain Irene Dukas lowers') < r2.indexOf('Identity: Marcus') && r2.indexOf('Identity: Marcus') < r2.indexOf('Identity: Irene'))
const soFicha = EP + FICHA_M + ' Mouth closed, no speaking.'
checa('plano só com ficha (sem ação) fica como veio', C.acaoAntesDaIdentidade0912(soFicha).includes('Identity: Marcus') && C.acaoAntesDaIdentidade0912(soFicha).startsWith('Photoreal film.'))
const r4 = C.acaoAntesDaIdentidade0912(CENAS[3].prompt)
checa('época uma vez só por plano', (r4.match(/1912/g) ?? []).length === 1)
checa('equipamento ativo: veste na Parte', JSON.stringify(C.equipamentoAtivo0912('', NARR)) === JSON.stringify(['brass helmet', 'canvas suit']))
checa('sem equipamento: sem cláusula', C.clausulaEquipamento0912([], C.equipamentoAtivo0912('', 'pilot Amelia landed her biplane')) === null)
const fin = C.planoFinalComUltimaFrase0912('Photoreal film. Close-up of Marcus removing his helmet. Mouth closed, no speaking.', 'Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset.')
checa('plano final ganha a última frase na frente, médio-aberto', /^Photoreal film\. Final shot, medium-wide framing[^:]*: Marcus climbed back aboard/.test(fin) && fin.endsWith('Mouth closed, no speaking.'))
const jaTem = 'Photoreal film. Depict this exact action and setting: Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset. Mouth closed, no speaking.'
checa('plano final que já traz a frase não muda', C.planoFinalComUltimaFrase0912(jaTem, 'Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset.') === jaTem)

// 2. Montagem real (casa, guias, 60 s, 2 referências)
const pl = M.montarBlocosOmni0612(base())
checa('60 s monta 4 blocos', pl !== null && pl.blocos.length === 4)
const todos = pl ? planos(pl) : []
const pedacos = ['salvage boat', 'tightens the last brass bolt', 'rope ladder']
for (const p of pedacos) checa(`a ação "${p}" chega ao Gemini`, todos.some((x) => x.includes(p)))
checa('todo plano cabe no teto de 512', todos.every((x) => Array.from(x).length <= 512))
const p1 = pl ? String(pl.blocos[0].input.prompt) : ''
checa('cabeçalho deixa o equipamento da história entrar', p1.includes('except work gear the story puts on') && !p1.includes('headwear and outfit identical'))
checa('Parte com capacete/escafandro na narração ganha a continuidade de figurino', pl ? pl.blocos.slice(1).every((b) => /WARDROBE CONTINUITY: the brass helmet and canvas suit are already on from the first shot of this Part/.test(String(b.input.prompt))) : false)
const ult = todos[todos.length - 1] ?? ''
checa('último plano do filme mostra a última frase narrada', /stared at the strange machine glowing in the sunset/.test(ult))
const plFim = M.montarBlocosOmni0612(baseFim())
const tFim = plFim ? planos(plFim) : []
checa('última cena de close-up: o plano final passa a mostrar a última frase', /Final shot, medium-wide framing[^:]*: Marcus climbed back aboard/.test(tFim[tFim.length - 1] ?? ''))
checa('nenhum plano repete o ano', todos.every((x) => (x.match(/1912/g) ?? []).length <= 1))
const contP2 = pl ? /CONTINUING IMMEDIATELY AFTER: ([^\n]*?)(?: REFERENCES:| — HARD CUT)/.exec(String(pl.blocos[1].input.prompt))?.[1] ?? '' : ''
checa('continuidade da Parte 2 é ação, nunca a época', contP2.length > 0 && !/^period piece|^Period setting/i.test(contP2))
checa('plano final médio-aberto perde o "close-up" do planejador', !/close-up/i.test(tFim[tFim.length - 1] ?? ''))

// 3. Chave off = como antes (cabeçalho e planos)
const plOff = M.montarBlocosOmni0612(base())
// KINEO-CENA-COM-ACAO-1112 — a ficha que encurta (peça i) e o plano final filmável também protegem a ação; este guardião isola a
// regra dele: no mundo 'off' e nos mutantes, as duas chaves de cenaComAcao1112 ficam desligadas (a base c47c31aff não as tem)
const MOD_CENA = 'lib/cinematic/cenaComAcao1112.ts'
const CENA_OFF = (s) => s.replace("FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'public'", "FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'off'").replace("CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'public'", "CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'off'")
const MUT_OFF = { [MOD_CONT]: (s) => s.replace("OMNI_LONGO_ACAO_PRIMEIRO_0912: ModoOmniLongoAcaoPrimeiro0912 = 'public'", "OMNI_LONGO_ACAO_PRIMEIRO_0912: ModoOmniLongoAcaoPrimeiro0912 = 'off'"), [MOD_CENA]: CENA_OFF }
const Moff = carrega(MOD_MULTI, MUT_OFF)
const plOff2 = Moff.montarBlocosOmni0612(base())
const offTxt = plOff2 ? plOff2.blocos.map((b) => String(b.input.prompt)).join('\n') : ''
checa('off: cabeçalho antigo de figurino volta', offTxt.includes('headwear and outfit identical') && !offTxt.includes('WARDROBE CONTINUITY'))
checa('off: a ficha volta para a frente (comportamento antigo)', plOff2 ? /Photoreal film\. period piece set strictly in the year 1912\. Identity: Marcus/.test(plOff2.blocos[0].planosCurtos[0].prompt) : false)
checa('montagem é determinística', JSON.stringify(plOff) === JSON.stringify(pl))


// 5. Casos do revisor independente (09/12 07h40)
// #1 último plano longo com referência: o vínculo e "Mouth closed" ficam e o plano cabe no teto
const longoFinal = 'Photoreal film. Close-up of Marcus removing his helmet on the crowded deck while sailors coil wet ropes, gulls wheel overhead, the sea glitters orange and the old captain leans on the rail watching the bronze object drip seawater onto the planks beside a lantern, no readable text, letters, numbers, labels or signage anywhere in the frame. Marcus Hale (the person in the first reference image) clearly visible in the foreground. Mouth closed, no speaking.'
const f1 = C.planoFinalComUltimaFrase0912(longoFinal, 'Marcus climbed back aboard, pulled off his helmet, and stared at the strange machine glowing in the sunset.', 512)
checa('#1 plano final longo cabe em 512', Array.from(f1).length <= 512)
checa('#1 plano final mantém o vínculo da referência e "Mouth closed"', f1.endsWith('Marcus Hale (the person in the first reference image) clearly visible in the foreground. Mouth closed, no speaking.'))
checa('#1 plano final começa pela última frase', /^Photoreal film\. Final shot, medium-wide framing[^:]*: Marcus climbed back aboard/.test(f1))
// #2 close-up só sai quando ABRE o texto, sem mutilar palavras
const fx = (p) => C.planoFinalComUltimaFrase0912(p, 'Irene lifted the glowing machine above her head.', 512)
checa('#2 "A close-up of the hands" vira "The hands", sem "A the"', /: Irene lifted the glowing machine above her head\. The hands/.test(fx('Photoreal film. A close-up of the hands.')) && !/A the/.test(fx('Photoreal film. A close-up of the hands.')))
checa('#2 "Shown in close-up." e "close-ups" ficam intactos', fx('Photoreal film. Shown in close-up.').includes('Shown in close-up.') && fx('Photoreal film. Two close-ups of gears.').includes('Two close-ups of gears.'))
checa('#2 "Medium close-up on Marcus" fica intacto', fx('Photoreal film. Medium close-up on Marcus.').includes('Medium close-up on Marcus.'))
// #3 fecho de narrador não vira plano
checa('#3 fecho de narrador não vira plano', C.ultimaFraseNarrada0912(['That is how one diver changed what we know about ancient science forever.']) === null)
checa('#3 chamada para seguir não vira plano', C.ultimaFraseNarrada0912(['Follow for more lost machines from history.']) === null)
checa('#3 frase de ação vira plano', C.ultimaFraseNarrada0912(['Amelia pulled the throttle and the plane climbed.']) === 'Amelia pulled the throttle and the plane climbed.')
// #4 ficha sem origin antes de ficha com origin: a ação não é engolida
const misto = 'Photoreal film. Identity: Amelia Reyes, pilot; appearance anchors: 20-30, short dark hair, wearing grey coat. He climbs into the cockpit, wearing his leather flight suit, and waves to the crew across the frozen lake. Identity: Samuel Ortiz, mechanic; appearance anchors: 40-50, wearing overalls; origin: a Mexican person. Mouth closed, no speaking.'
const r4b = C.acaoAntesDaIdentidade0912(misto, { tirarRoupaComum: true })
checa('#4 a ação inteira sobrevive, com o macacão de voo', r4b.includes('He climbs into the cockpit, wearing his leather flight suit, and waves to the crew across the frozen lake.'))
checa('#4 a ação vem antes das duas fichas', r4b.indexOf('He climbs') < r4b.indexOf('Identity:'))
checa('#4 "origin: St. Louis." fica inteiro na ficha', C.acaoAntesDaIdentidade0912('Photoreal film. Identity: Joe, pilot; origin: St. Louis. Joe walks across the airfield toward the plane.').includes('origin: St. Louis.') && C.acaoAntesDaIdentidade0912('Photoreal film. Identity: Joe, pilot; origin: St. Louis. Joe walks across the airfield toward the plane.').startsWith('Photoreal film. Joe walks'))
checa('#4 "79 A.D." não deixa "D." solto', !/\bD\.\s*D\.|^D\.|\s D\./.test(C.epocaUmaVez0912('period piece set strictly in the year 79 A.D. The city burns. period piece set strictly in the year 79 A.D. Ash falls.')) && (C.epocaUmaVez0912('period piece set strictly in the year 79 A.D. The city burns. period piece set strictly in the year 79 A.D. Ash falls.').match(/79/g) ?? []).length === 1)
checa('#5 continuidade sem a época longa na frente', C.semEpocaNaFrente0912('Photoreal film. period piece set strictly in the year 1912: every person, building, street, vehicle and object belongs to that exact time as it really looked then. Marcus walks.') === 'Marcus walks.')
// #6 figurino: tirado antes não volta; metáfora não dispara
checa('#6 capacete tirado na Parte anterior não volta', JSON.stringify(C.equipamentoAtivo0912('Irene checked his brass helmet. Marcus pulled off his brass helmet on deck.', 'Marcus sat with the crew.')) === '[]')
checa('#6 "emotional armor" não dispara', C.equipamentoAtivo0912('', 'She wore an emotional armor all day.').length === 0)

// Revisor 09/12, 2ª passada
const p1Wardrobe = pl ? String(pl.blocos[0].input.prompt) : ''
checa('2ª #W Parte 1: o equipamento só entra depois do plano que o veste', /WARDROBE CONTINUITY: once a shot puts on the brass helmet and canvas suit, they stay on in the later shots/.test(p1Wardrobe) && !/already on from the first shot/.test(p1Wardrobe))
checa('2ª #W "the plane took off … flight suit" não tira o macacão', JSON.stringify(C.equipamentoAtivo0912('Amelia zipped up her flight suit. The plane took off from the ice with Amelia in her flight suit.', 'She banked over the peaks.')) === '["flight suit"]')
checa('2ª #W "pulled off his helmet" tira o capacete de latão', JSON.stringify(C.equipamentoAtivo0912('Irene checked his brass helmet. Marcus pulled off his helmet on deck.', 'Marcus smiled.')) === '[]')
checa('2ª #E "79 A.D." na frente sai inteiro', C.semEpocaNaFrente0912('Photoreal film. period piece set strictly in the year 79 A.D. The city burns at dusk.') === 'The city burns at dusk.')
// 2ª #1: o plano final nunca passa de 512 (35 s, 2 referências, época longa, última frase longa)
const ERA_LONGA = 'Photoreal film. period piece set strictly in the year 1912: every person, building, street, vehicle and object belongs to that exact time, with period-correct clothing and tools, as it really looked then. '
const fraseLonga = 'Marcus climbed back aboard the salvage boat in the last orange light of the evening, pulled off his heavy brass helmet with both hands, set it down beside the coiled ropes, and stared for a long silent moment at the strange bronze machine glowing on the wet wooden deck while Irene and the sailors gathered around him.'
const CENAS_35 = [CENAS[0], CENAS[1], { ...CENAS[4], prompt: ERA_LONGA + FICHA_M + ' ' + FICHA_I + ' Close-up of Marcus and Irene on deck at sunset beside the machine, ropes and buckets all around, gulls overhead, the sea burning orange behind them' + SEM_TEXTO, voiceover: fraseLonga, seconds: 12 }]
for (const g of [true, false]) {
  const p35 = M.montarBlocosOmni0612(base({ segundosAlvo: 35, cenas: CENAS_35, narracaoCompleta: CENAS_35.map((c) => c.voiceover).join(' '), guias0812: g }))
  const t35 = p35 ? planos(p35) : []
  checa(`2ª #1 35 s com época longa (guias ${g}): todo plano ≤ 512`, t35.length > 0 && t35.every((x) => Array.from(x).length <= 512))
}
const cap = C.planoFinalComUltimaFrase0912(ERA_LONGA + 'Close-up of the machine. Marcus Hale (the person in the first reference image) and Irene Dukas (the person in the second reference image) clearly visible together in the foreground performing the action. Mouth closed, no speaking.', fraseLonga, 512)
checa('2ª #1 plano final direto: ≤ 512 e o vínculo fica', Array.from(cap).length <= 512 && cap.endsWith('clearly visible together in the foreground performing the action. Mouth closed, no speaking.'))
// #5 chave off = a montagem do commit anterior (c47c31aff), byte a byte — com o G2 desligado dos dois lados: desde KINEO-CONSERTO-LIGA-PARA-TODOS-1112
// o G2 entra fora do habilitarGuias (dono 11/12). A base também recebe a instrução exata de fotos de 0d847b7f7.
const antigo = (p) => execSync(`git show c47c31aff:${p}`, { encoding: 'utf8' }).replace(/\r\n/g, '\n')
const MOff2 = carrega(MOD_MULTI, MUT_OFF)
const MOld = carrega(MOD_MULTI, { [MOD_MULTI]: () => antigo(MOD_MULTI), [MOD_CONT]: () => antigo(MOD_CONT) })
// KINEO-ULTIMA-ACAO-2912 — a linha de continuidade tem contrato próprio desde 29/12 (a última ação, ou nada; quem a prova é test-ficha-inteira-2912.mjs): sai dos dois lados desta comparação
const semContinuidade = (plano) => { for (const b of plano.blocos) b.input.prompt = b.input.prompt.replace(/ CONTINUING IMMEDIATELY AFTER: .*?(?=\n| REFERENCES:| No dialogue| Final shot of the whole film)/, ''); return JSON.stringify(plano) }
const combos = [base(), baseFim(), base({ referencias: [] }), base({ guias0812: false }), base({ segundosAlvo: 35 }), base({ segundosAlvo: 45, aspecto: '16:9' })]
checa('#5 off = base com instrução de fotos, byte a byte (6 combinações)', combos.every((args) => {
  const cfg = { ...args, modosGuias0812: { ...(args.modosGuias0812 ?? {}), g2: 'off' } }
  const expected = MOld.montarBlocosOmni0612(cfg)
  for (const b of expected.blocos) b.input.prompt = withPhotoInstruction(b.input.prompt, cfg.referencias?.length)
  return semContinuidade(MOff2.montarBlocosOmni0612(cfg)) === semContinuidade(expected)
}))
// 4. Mutantes: cada pedaço do conserto tem um guardião que o pega
const mutantes = [
  ['ficha não sai da frente', { [MOD_CONT]: (s) => s.replace('    t = resto\n    ficha = fichas', '    ficha = fichas') }],
  ['roupa comum não sai', { [MOD_CONT]: (s) => s.replace("(opts?.tirarRoupaComum ? f.replace(ROUPA_COMUM_RE, '') : f)", '(f)') }],
  ['plano final não ganha a frase', { [MOD_MULTI]: (s) => s.replace('ult.prompt = planoFinalComUltimaFrase0912(ult.prompt, ultimaFrase0912, OMNI_SHOT_MAX_CODEPOINTS)', 'void ult') }],
  ['cabeçalho de figurino antigo', { [MOD_MULTI]: (s) => s.replace('? `REFERENCES: ${listaRefs}. ${OMNI_LONGO_REGRA_FIGURINO_0912}`', "? `REFERENCES: ${listaRefs}. Keep each reference's exact face, age, hair, headwear and outfit identical across every shot where it appears.`") }],
  ['sem cláusula de equipamento', { [MOD_MULTI]: (s) => s.replace('if (equip0912) cabecalhoPartes.push(equip0912)', 'void equip0912') }],
  ['preparaPlano não passa ao desdobramento', { [MOD_MULTI]: (s) => s.replace('desdobrarGrupoPorFrase0612(grupo, dirigir2812, duracao, fotos2812, refNatural0812, preparaPlano0912, args.manualShots', 'desdobrarGrupoPorFrase0612(grupo, dirigir2812, duracao, fotos2812, refNatural0812, undefined, args.manualShots') }],
  ['época não deduplica', { [MOD_CONT]: (s) => s.replace("(vistas++ === 0 ? m : ' ')", '(m)') }],
]
for (const [nome, mut0] of mutantes) {
  const mut = { ...mut0, [MOD_CENA]: CENA_OFF } // KINEO-CENA-COM-ACAO-1112 — a regra deste guardião, sem a (i) por cima
  let pego = false
  try {
    const Cm = carrega(MOD_CONT, mut)
    const Mm = carrega(MOD_MULTI, mut)
    const plm = Mm.montarBlocosOmni0612(base())
    const tm = plm ? planos(plm) : []
    const plmFim = Mm.montarBlocosOmni0612(baseFim())
    const tmFim = plmFim ? planos(plmFim) : []
    const pm = plm ? plm.blocos.map((b) => String(b.input.prompt)).join('\n') : ''
    pego =
      !pedacos.every((p) => tm.some((x) => x.includes(p))) ||
      /wearing light shirt/.test(Cm.acaoAntesDaIdentidade0912(CENAS[0].prompt, { tirarRoupaComum: true })) ||
      !/stared at the strange machine/.test(tm[tm.length - 1] ?? '') ||
      !/Final shot, medium-wide framing/.test(tmFim[tmFim.length - 1] ?? '') ||
      !pm.includes('except work gear the story puts on') ||
      !pm.includes('WARDROBE CONTINUITY') ||
      (Cm.acaoAntesDaIdentidade0912(CENAS[3].prompt).match(/1912/g) ?? []).length !== 1
  } catch { pego = true }
  checa(`mutante pego: ${nome}`, pego)
}

console.log(`\n${ok} ok, ${falhas.length} falhas`)
if (falhas.length) process.exit(1)
if (process.env.MOSTRAR_0912) { const a = M.montarBlocosOmni0612(baseFim()); for (const b of a.blocos) console.log('\n=== PARTE ' + (b.indice + 1) + '\n' + b.input.prompt) }
if (process.env.MOSTRAR_CAP_0912) { console.log('\nCAP ' + Array.from(cap).length + ': ' + cap) }
