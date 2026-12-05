// KINEO-FIX-QUEEN-WHISKERINA-0512 [05/12, alerta 0412-2304-5df00c42 "Queen Whiskerina", nota 4,5] — guardião offline.
// Prova determinística (sem rede, sem fal, sem OpenAI, sem gasto) executando os 5 módulos reais transpilados:
//   1. lib/cinematic/elencoEpoca.ts       (REINO_BICHO_E_FIGURINO_REAL_0512)
//   2. lib/cinematic/elencoTrava.ts       (ROUPA_REAL_E_FANTASIA_0512)
//   3. lib/cinematic/elencoSemantico.ts   (ESPECIE_SEMANTICA_REINO_0512)
//   4. lib/cinematic/visualPromptPolicy.ts (QUADRO_UNICO_DIRECAO_0512)
//   5. lib/kling4Trial.ts                 (QUADRO_UNICO_SEM_DIVISAO_0512)
// Cobre: reprodução literal da mulher de jaqueta azul e hair clip com chave OFF (= origin/main byte a byte),
// conserto com chave ON (bicho felino real com coroa; rainha humana sem ano com vestido/coroa e sem hair clip;
// leitor semântico aceitando feline/cat em "Kingdom of Felines" sem afrouxar "Bear Lake"; quadro único sem tela
// dividida em "Two kingdoms clash" herdado pelo Gemini Omni), controles negativos e 10 mutantes.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (s) => String(s).replace(/\r\n/g, '\n')
const EPOCA = 'lib/cinematic/elencoEpoca.ts'
const TRAVA = 'lib/cinematic/elencoTrava.ts'
const SEM = 'lib/cinematic/elencoSemantico.ts'
const POLICY = 'lib/cinematic/visualPromptPolicy.ts'
const KLING4 = 'lib/kling4Trial.ts'
const GEMINI = 'lib/cinematic/geminiNaEsteira2511.ts'
const STYLE = 'lib/cinematic/sceneStyle.ts'
const REAL = 'lib/hollywood/realPeople.ts'

const carrega = (mutacoes = {}) => {
  const L = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    globals: { AbortSignal },
    source: (rel, text) => {
      const r = rel.replace(/\\/g, '/')
      const fn = mutacoes[r]
      return fn ? fn(lf(text)) : text
    },
  })
  return {
    ep: L('@/' + EPOCA),
    tr: L('@/' + TRAVA),
    sem: L('@/' + SEM),
    pol: L('@/' + POLICY),
    k4: L('@/' + KLING4),
    gem: L('@/' + GEMINI),
    st: L('@/' + STYLE),
    rp: L('@/' + REAL),
  }
}

const troca = (src, de, para) => {
  if (!src.includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 80))
  return src.replace(de, para)
}

// ═══ Texto real do filme 0412-2304-5df00c42 (áudio + ideia) ══════════════════════════════════════════════════
const FALAS_REAIS = [
  'Two kingdoms clash in a royal feline fantasy world.',
  'The Kingdom of Felines is ruled by wise Queen Whiskerina.',
  'Beneath the waves, the Oceanic Palace conceals secrets of powerful magic.',
]
const IDEIA_REAL =
  'Two great kingdoms clash in a royal feline fantasy world. The Kingdom of Felines is led by the wise Queen Whiskerina. ' +
  'Beneath the waves, the Oceanic Palace conceals ancient magical secrets.'
const CONTEXTO_REAL = `${IDEIA_REAL}\n${FALAS_REAIS.join(' ')}`
const MULHER_DO_VIDEO =
  'the wise queen, a woman in her thirties with shoulder-length dark hair with a hair clip, a square jaw and tired eyes, wearing a dark blue jacket over a grey shirt'
const PROMPTS_REAIS = [
  'Wide shot of two great kingdoms clashing in a royal feline fantasy world, ornate castle spires and glowing ocean horizon, no readable text. Mouth closed, no speaking.',
  'Medium shot on a sunlit castle balcony overlooking the Kingdom of Felines, a fictional period-accurate figure looking out over the realm, no readable text. Mouth closed, no speaking.',
  'Underwater wide shot of the Oceanic Palace glowing beneath the waves with a silhouetted figure drifting near coral arches, no readable text. Mouth closed, no speaking.',
]

const JSON_SEMANTICO_FELINE = JSON.stringify({
  protagonist: {
    name: 'Queen Whiskerina',
    role_text: 'wise Queen',
    role_en: 'wise queen',
    kind: 'animal',
    species: 'feline',
    species_en: 'cat',
    appearance_from_text: '',
    appearance_en: '',
    gender_if_stated: 'female',
    age_text: null,
    on_screen: true,
  },
  supporting: [],
  places_and_orgs: ['Kingdom of Felines', 'Oceanic Palace'],
})

const JSON_SEMANTICO_CAT = JSON.stringify({
  protagonist: {
    name: 'Queen Whiskerina',
    role_text: 'wise Queen',
    role_en: 'wise queen',
    kind: 'animal',
    species: 'cat',
    species_en: 'cat',
    appearance_from_text: '',
    appearance_en: '',
    gender_if_stated: 'female',
    age_text: null,
    on_screen: true,
  },
  supporting: [],
  places_and_orgs: ['Kingdom of Felines', 'Oceanic Palace'],
})

const JSON_BEAR_LAKE = JSON.stringify({
  protagonist: {
    name: 'Cara',
    role_text: null,
    role_en: null,
    kind: 'animal',
    species: 'bear',
    species_en: 'bear',
    appearance_from_text: '',
    appearance_en: '',
    gender_if_stated: 'female',
    age_text: null,
    on_screen: true,
  },
  supporting: [],
  places_and_orgs: ['Bear Lake'],
})

const JSON_PIGEON_EAGLE = JSON.stringify({
  protagonist: {
    name: 'BRO',
    role_text: null,
    role_en: null,
    kind: 'animal',
    species: 'pigeon',
    species_en: 'eagle',
    appearance_from_text: '',
    appearance_en: '',
    gender_if_stated: 'male',
    age_text: null,
    on_screen: true,
  },
  supporting: [],
  places_and_orgs: [],
})

function checagens(m) {
  const f = []
  const ok = (c, msg) => { if (!c) f.push(msg) }

  // ── 1. elencoEpoca.ts: reino animal + figurino real/fantasia ──
  const prot = m.ep.protagonistaSemNome(CONTEXTO_REAL, null, false, true)
  ok(prot && prot.tipo === 'animal', `C2a Queen Whiskerina reino felino deve ser animal, veio: ${JSON.stringify(prot)}`)
  ok(prot && /\bcat\b/i.test(prot.descricao) && /crown/i.test(prot.descricao), `C2b descrição deve trazer gato + coroa: ${prot?.descricao}`)
  ok(prot && !/woman|hair clip|dark blue jacket/i.test(prot.descricao), `C2c mulher moderna vazou: ${prot?.descricao}`)

  const apl = m.ep.aplicarElencoEEpoca({
    prompts: PROMPTS_REAIS,
    falas: FALAS_REAIS,
    contextoOriginal: CONTEXTO_REAL,
    contextoFiltro: CONTEXTO_REAL,
    modo: 'character_story',
    tagFaceless: false,
    provaDeGente: true,
  })
  ok(apl.prompts.every((p) => !/hair clip|dark blue jacket/i.test(p)), `C2d aplicarElencoEEpoca ainda vazou jaqueta/hair clip: ${apl.prompts.join(' || ')}`)
  ok(apl.relato.elenco.some((e) => e.tipo === 'animal' && /\bcat\b/i.test(e.descricao)), `C2e relato sem gato: ${JSON.stringify(apl.relato.elenco)}`)

  // Rainha humana em fantasia sem ano (não é reino animal)
  const rainhaHumana = m.ep.protagonistaSemNome('The wise queen stands on the crystal balcony and watches the stars.', null, false, true)
  ok(rainhaHumana && rainhaHumana.tipo === 'humano', `C2f rainha humana deve seguir humano: ${JSON.stringify(rainhaHumana)}`)
  ok(rainhaHumana && /royal gown and a golden crown/i.test(rainhaHumana.descricao), `C2g rainha humana sem figurino real: ${rainhaHumana?.descricao}`)
  ok(rainhaHumana && !/hair clip|dark blue jacket/i.test(rainhaHumana.descricao), `C2h rainha humana com hair clip ou jaqueta azul: ${rainhaHumana?.descricao}`)

  // Época explícita continua vencendo
  const epoca1880 = m.ep.epocaDaHistoria('In 1880, the wise queen inspects the harbor.')
  const rainha1880 = m.ep.protagonistaSemNome('In 1880, the wise queen inspects the harbor.', epoca1880, false, true)
  ok(rainha1880 && /period-accurate 19th-century clothing/.test(rainha1880.descricao) && !/royal gown and a golden crown/.test(rainha1880.descricao), `C2i época 19th-century deve vencer: ${rainha1880?.descricao}`)

  // Controles humanos modernos e figuras reais
  const commuter = m.ep.protagonistaSemNome('A tired commuter waits on the cold platform.', null, false, true)
  ok(commuter && commuter.tipo === 'humano' && !/crown|royal gown/i.test(commuter.descricao), `C2j commuter contaminado: ${commuter?.descricao}`)
  const lizSan = m.rp.sanitizeRealPeople('Queen Elizabeth visited London.')
  ok(!/Elizabeth/i.test(lizSan) && /fictional/.test(lizSan) && m.rp.mentionsRealPerson('Queen Elizabeth visited London.') === true, `C2k realPeople.ts alterado — Queen Elizabeth deve seguir bloqueada: ${lizSan}`)
  ok(m.ep.papelRealOuFantasia0512('queen bee') === null && m.ep.papelRealOuFantasia0512('beauty queen') === null, 'C2l idiomas queen bee / beauty queen não devem receber coroa')

  // ── 2. elencoTrava.ts: papéis reais e fantasia em EN/PT/ES ──
  const papel = (nome, desc, pedido, tipo = 'humano') =>
    m.tr.roupaDoPapel0312({ nome, tipo, canonica: `${nome}, ${desc}`, origem: 'autor' }, pedido)
  ok(papel('Lyra', 'wise queen', 'Queen Lyra rules the crystal realm.') === 'a royal gown and a golden crown', 'C3a queen EN')
  ok(papel('Helena', 'rainha sábia', 'A rainha Helena entra no salão.') === 'a royal gown and a golden crown', 'C3b rainha PT')
  ok(papel('Isabel', 'reina', 'La reina Isabel habla al consejo.') === 'a royal gown and a golden crown', 'C3c reina ES')
  ok(papel('Arthur', 'king', 'King Arthur rises from the throne.') === 'a royal crown and an embroidered velvet cloak over a tunic', 'C3d king EN')
  ok(papel('Merlin', 'old wizard', 'Merlin raises his staff.') === 'flowing wizard robes and a pointed hat', 'C3e wizard EN')
  ok(papel('Morgana', 'bruxa', 'A bruxa prepara a poção.') === 'dark layered witch robes and a pointed hat', 'C3f bruxa PT')
  ok(papel('Jack', 'pirata', 'O pirata sobe no convés.') === 'a weathered pirate coat and tricorn hat', 'C3g pirata PT')
  ok(papel('Lyra', 'a queen in a red velvet gown', 'Queen Lyra rules.') === null, 'C3h roupa do autor vence EN')
  ok(papel('Helena', 'rainha com manto azul', 'Rainha Helena.') === null, 'C3i roupa/manto do autor vence PT')
  ok(papel('Bea', 'queen bee', 'She was the queen bee of high school.') === null, 'C3j idioma queen bee = null')
  ok(papel('Whiskerina', 'wise queen', CONTEXTO_REAL, 'animal') === null, 'C3k animal não recebe vestido humano')

  // ── 3. elencoSemantico.ts: feline↔cat + reino animal sem afrouxar Bear Lake ──
  const semFeline = m.sem.lerElencoSemantico(JSON_SEMANTICO_FELINE, CONTEXTO_REAL)
  ok(semFeline?.protagonist?.kind === 'animal' && semFeline.protagonist.species === 'cat', `C4a leitor semântico feline→cat: ${JSON.stringify(semFeline)}`)
  const semCat = m.sem.lerElencoSemantico(JSON_SEMANTICO_CAT, CONTEXTO_REAL)
  ok(semCat?.protagonist?.kind === 'animal' && semCat.protagonist.species === 'cat', `C4b leitor semântico cat em texto Felines: ${JSON.stringify(semCat)}`)
  const bearLake = m.sem.lerElencoSemantico(JSON_BEAR_LAKE, 'Cara grew up in Bear Lake and moved to the city.')
  ok(bearLake === null, `C4c Bear Lake não pode virar urso: ${JSON.stringify(bearLake)}`)
  const pigeon = m.sem.lerElencoSemantico(JSON_PIGEON_EAGLE, 'BRO the pigeon fights an eagle over the rooftops.')
  ok(pigeon?.protagonist?.species === 'pigeon', `C4d outroSer (pigeon vs eagle) preservado: ${JSON.stringify(pigeon)}`)

  // ── 4. visualPromptPolicy.ts + kling4Trial.ts: quadro único sem tela dividida ──
  const estilo = m.st.deriveStyleAnchor('Royal feline fantasy world', undefined, 'animated3d')
  const dir = m.pol.visualDescriptionDirection({ mode: 'character_story', style: estilo, aspect: '9:16' })
  ok(/ONE FULL-BLEED FRAME PER SHOT/i.test(dir) && /never a split-screen/i.test(dir), `C5a visualDescriptionDirection sem regra de quadro único: ${dir}`)

  const envio = m.k4.buildKling4TrialInput(PROMPTS_REAIS, [], { voiceovers: FALAS_REAIS, wordsPerSecond: 2.5 })
  const p0 = envio.input.multi_prompt[0].prompt
  const p1 = envio.input.multi_prompt[1].prompt
  const p2 = envio.input.multi_prompt[2].prompt
  ok(p0.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512), `C5b shot 1 (Two kingdoms clash) sem cláusula de quadro único: ${p0}`)
  ok(p0.endsWith(' Mouth closed, no speaking.'), `C5c cauda da boca preservada no fim: ${p0}`)
  ok(Array.from(p0).length <= m.k4.KLING4_TETO_DO_PLANO, `C5d teto 512 respeitado: ${Array.from(p0).length}`)
  ok(!p1.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512) && !p2.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512), `C5e shots comuns 2 e 3 não devem mudar: ${p1} | ${p2}`)

  // Herança direta no Gemini Omni T2V
  const gemT2v = m.gem.geminiDoGratis0212('on', envio.model, envio.input)
  ok(gemT2v && gemT2v.entrada.prompt.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512), `C5f Gemini Omni T2V deve herdar cláusula de quadro único`)

  // Teto 512 com prompt longo + proteção "no readable text"
  const longo = 'Wide dramatic shot of two kingdoms clashing across a glowing valley of crystal towers, ' + 'ornate golden banners and rushing mist, '.repeat(8) + 'no readable text, letters or labels. Mouth closed, no speaking.'
  const envioLongo = m.k4.buildKling4TrialInput([longo, PROMPTS_REAIS[1], PROMPTS_REAIS[2]], [], { voiceovers: FALAS_REAIS, wordsPerSecond: 2.5 })
  const pl0 = envioLongo.input.multi_prompt[0].prompt
  ok(Array.from(pl0).length <= 512 && pl0.includes('no readable text') && pl0.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512) && pl0.endsWith(' Mouth closed, no speaking.'), `C5g prompt longo no teto 512 com proteções: (${Array.from(pl0).length}) ${pl0}`)

  // Pago (sem timing) fica byte a byte igual
  const pago = m.k4.buildKling4TrialInput(PROMPTS_REAIS, [])
  ok(!pago.input.multi_prompt[0].prompt.includes(m.k4.CLAUSULA_QUADRO_UNICO_0512), 'C5h pago sem timing não muda')

  return f
}

// ═══ Execução na ponta ═══════════════════════════════════════════════════════════════════════════════════════
const falhasBase = checagens(carrega())
if (falhasBase.length) {
  console.error('FAIL na ponta:\n' + falhasBase.join('\n'))
  process.exit(1)
}
console.log('ok · C2-C5 passam na ponta')

// ═══ C1: OFF = origin/main (2b7eba9b6) byte a byte + reprodução literal do defeito ═══════════════════════════
{
  const mOff = carrega({
    [EPOCA]: (s) => troca(s, 'export const REINO_BICHO_E_FIGURINO_REAL_0512: boolean = true', 'export const REINO_BICHO_E_FIGURINO_REAL_0512: boolean = false'),
    [TRAVA]: (s) => troca(s, 'export const ROUPA_REAL_E_FANTASIA_0512: boolean = true', 'export const ROUPA_REAL_E_FANTASIA_0512: boolean = false'),
    [SEM]: (s) => troca(s, 'export const ESPECIE_SEMANTICA_REINO_0512: boolean = true', 'export const ESPECIE_SEMANTICA_REINO_0512: boolean = false'),
    [POLICY]: (s) => troca(s, 'export const QUADRO_UNICO_DIRECAO_0512: boolean = true', 'export const QUADRO_UNICO_DIRECAO_0512: boolean = false'),
    [KLING4]: (s) => troca(s, 'export const QUADRO_UNICO_SEM_DIVISAO_0512: boolean = true', 'export const QUADRO_UNICO_SEM_DIVISAO_0512: boolean = false'),
  })
  const baseSha = '2b7eba9b6'
  const orig = (arq) => lf(execFileSync('git', ['show', `${baseSha}:${arq}`], { encoding: 'utf8' }))
  const mMain = carrega({
    [EPOCA]: () => orig(EPOCA),
    [TRAVA]: () => orig(TRAVA),
    [SEM]: () => orig(SEM),
    [POLICY]: () => orig(POLICY),
    [KLING4]: () => orig(KLING4),
  })

  const protOff = mOff.ep.protagonistaSemNome(CONTEXTO_REAL, null, false, true)
  const protMain = mMain.ep.protagonistaSemNome(CONTEXTO_REAL, null, false, true)
  if (protOff?.descricao !== MULHER_DO_VIDEO || JSON.stringify(protOff) !== JSON.stringify(protMain)) {
    console.error('FAIL C1a OFF não reproduziu a mulher literal de origin/main:\nOFF:  ' + protOff?.descricao + '\nMAIN: ' + protMain?.descricao)
    process.exit(1)
  }
  const travaOff = mOff.tr.roupaDoPapel0312({ nome: 'Lyra', tipo: 'humano', canonica: 'Lyra, wise queen', origem: 'autor' }, 'Queen Lyra rules.')
  const travaMain = mMain.tr.roupaDoPapel0312({ nome: 'Lyra', tipo: 'humano', canonica: 'Lyra, wise queen', origem: 'autor' }, 'Queen Lyra rules.')
  if (travaOff !== null || travaOff !== travaMain) {
    console.error('FAIL C1b elencoTrava OFF != origin/main')
    process.exit(1)
  }
  const semOff = mOff.sem.lerElencoSemantico(JSON_SEMANTICO_FELINE, CONTEXTO_REAL)
  const semMain = mMain.sem.lerElencoSemantico(JSON_SEMANTICO_FELINE, CONTEXTO_REAL)
  if (semOff !== null || semOff !== semMain) {
    console.error('FAIL C1c elencoSemantico OFF != origin/main')
    process.exit(1)
  }
  const estilo = mOff.st.deriveStyleAnchor('Royal feline fantasy world', undefined, 'animated3d')
  const dirOff = mOff.pol.visualDescriptionDirection({ mode: 'character_story', style: estilo, aspect: '9:16' })
  const dirMain = mMain.pol.visualDescriptionDirection({ mode: 'character_story', style: estilo, aspect: '9:16' })
  if (dirOff !== dirMain) {
    console.error('FAIL C1d visualPromptPolicy OFF != origin/main')
    process.exit(1)
  }
  const k4Off = mOff.k4.buildKling4TrialInput(PROMPTS_REAIS, [], { voiceovers: FALAS_REAIS, wordsPerSecond: 2.5 })
  const k4Main = mMain.k4.buildKling4TrialInput(PROMPTS_REAIS, [], { voiceovers: FALAS_REAIS, wordsPerSecond: 2.5 })
  if (JSON.stringify(k4Off) !== JSON.stringify(k4Main)) {
    console.error('FAIL C1e kling4Trial OFF != origin/main')
    process.exit(1)
  }
  console.log('ok · C1 chaves OFF = origin/main (2b7eba9b6) byte a byte e reproduzem a mulher do vídeo')
}

// ═══ Mutantes (10) ═══════════════════════════════════════════════════════════════════════════════════════════
const MUTANTES = [
  ['M1 REINO_BICHO_E_FIGURINO_REAL_0512 desligado', EPOCA, (s) => troca(s, 'export const REINO_BICHO_E_FIGURINO_REAL_0512: boolean = true', 'export const REINO_BICHO_E_FIGURINO_REAL_0512: boolean = false')],
  ['M2 protagonistaSemNome sem reino animal', EPOCA, (s) => troca(s, 'const espReino = especieDoReinoDeBicho0512(texto)', 'const espReino = null')],
  ['M3 descrever sem tirar hair clip de papel real', EPOCA, (s) => troca(s, 'const cabelo = roupaReal0512 && /\\b(?:hair clip|ponytail)\\b/i.test(cabeloBase) ? \'long wavy dark hair\' : cabeloBase', 'const cabelo = cabeloBase')],
  ['M4 ROUPA_REAL_E_FANTASIA_0512 desligado', TRAVA, (s) => troca(s, 'export const ROUPA_REAL_E_FANTASIA_0512: boolean = true', 'export const ROUPA_REAL_E_FANTASIA_0512: boolean = false')],
  ['M5 elencoTrava sem guarda de queen bee', TRAVA, (s) => troca(s, 'queen\\s+bee|drag\\s+queen|beauty\\s+queen', 'xxqueen\\s+bee|drag\\s+queen|beauty\\s+queen')],
  ['M6 ESPECIE_SEMANTICA_REINO_0512 desligado', SEM, (s) => troca(s, 'export const ESPECIE_SEMANTICA_REINO_0512: boolean = true', 'export const ESPECIE_SEMANTICA_REINO_0512: boolean = false')],
  ['M7 elencoSemantico apaga todos os lugares (deixa Bear Lake virar urso)', SEM, (s) => troca(s, 'const textoEspecie = semLugares(texto, lugaresEspecie)', 'const textoEspecie = texto')],
  ['M8 QUADRO_UNICO_DIRECAO_0512 desligado', POLICY, (s) => troca(s, 'export const QUADRO_UNICO_DIRECAO_0512: boolean = true', 'export const QUADRO_UNICO_DIRECAO_0512: boolean = false')],
  ['M9 QUADRO_UNICO_SEM_DIVISAO_0512 desligado', KLING4, (s) => troca(s, 'export const QUADRO_UNICO_SEM_DIVISAO_0512: boolean = true', 'export const QUADRO_UNICO_SEM_DIVISAO_0512: boolean = false')],
  ['M10 quadro único sem gatilho (contamina planos comuns)', KLING4, (s) => troca(s, 'if (!CONTRASTE_DUAL_0512_RE.test(`${p}\\n${voiceover ?? \'\'}`)) return p', 'if (false) return p')],
]

let vivos = 0
for (const [nome, arq, fn] of MUTANTES) {
  try {
    const src = lf(fs.readFileSync(arq, 'utf8'))
    fn(src) // valida aplicação
    const res = checagens(carrega({ [arq]: fn }))
    if (res.length === 0) {
      console.error('MUTANTE VIVO: ' + nome)
      vivos++
    } else {
      console.log(`morto · ${nome} (${res[0].split(':')[0]})`)
    }
  } catch (err) {
    console.error('MUTANTE ERRO: ' + nome + ' — ' + err.message)
    vivos++
  }
}

if (vivos > 0) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
console.log(`PASS · ${MUTANTES.length}/${MUTANTES.length} mutantes mortos`)
process.exit(0)
