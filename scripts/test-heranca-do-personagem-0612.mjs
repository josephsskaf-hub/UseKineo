#!/usr/bin/env node
/**
 * Guardião V2: HERANCA-DO-PERSONAGEM-0612 (ficha + foto de referência do Filme 1 -> Episódio 2).
 * Offline, $0, 0 rede, 0 banco, com 10 mutantes obrigatórios.
 *
 * Prova em ensaio seco que:
 *   1. Chave nasceu DESLIGADA; desde 26/12 (TEMPORADA-2612) vale só na conta da casa, e nunca para cliente;
 *   2. Trava anti-IDOR bloqueia qualquer donoVideoUserId !== solicitanteUserId;
 *   3. URLs inseguras (http, file, data, localhost, IP privado/link-local) são recusadas;
 *   4. Episódio 2 (35 s multi-bloco Omni e 15 s) recebe a ficha e a foto EXATA do Filme 1 em image_urls + REFERENCES em todos os blocos;
 *   5. Filme 1 legado sem foto herda ficha textual sem quebrar;
 *   6. Personagem animal preserva ehAnimal=true ("the animal", nunca "the person");
 *   7. Teto de 2 referências (dentro do maxItems=10 do schema Gemini Omni 1.2) + deduplicação + limpeza de nome famoso;
 *   8. route.ts liga a herança exclusivamente atrás da chave e sem interferir em film_complete_id.
 */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const req = createRequire(import.meta.url)
const ts = req('typescript')

const ROOT = process.cwd()
const loadDependency = createOfflineLoader()
const MOD_HERANCA = path.join(ROOT, 'lib/cinematic/herancaPersonagem0612.ts')
const MOD_OMNI = path.join(ROOT, 'lib/cinematic/omniMultiBloco0612.ts')
const ROUTE_PATH = path.join(ROOT, 'app/api/generate-video-cinematic/route.ts')

function loadTs(filePath, mutate = (s) => s) {
  const src = mutate(fs.readFileSync(filePath, 'utf8'))
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const m = { exports: {} }
  const customReq = (spec) => {
    if (spec.startsWith('.')) return loadDependency(spec, path.dirname(filePath))
    if (spec.startsWith('@/')) {
      return loadTs(path.join(ROOT, spec.slice(2) + '.ts'))
    }
    return req(spec)
  }
  vm.runInNewContext(js, {
    module: m,
    exports: m.exports,
    require: customReq,
    console,
    URL,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Date,
  })
  return m.exports
}

const UUID_EP1 = '11111111-2222-4333-8444-555555555555'
const USER_DONO = 'aaaa1111-bbbb-4ccc-8ddd-eeee22222222'
const USER_OUTRO = 'ffff9999-8888-4777-8666-555544444444'
const URL_CLARA = 'https://cdn.usekineo.com/sheets/clara-mercer-ep1.png'
const URL_THOMAS = 'https://cdn.usekineo.com/sheets/thomas-vance-ep1.png'
const URL_TERCEIRA = 'https://cdn.usekineo.com/sheets/harbor-captain-ep1.png'
const URL_PICKLES = 'https://cdn.usekineo.com/sheets/pickles-dog-ep1.png'

const SNAPSHOT_FILME_1 = {
  version: 'film_quality_2910_v1',
  sourceGenerationId: 'gen-ep1-clara-0612',
  characters: [
    {
      nome: 'Clara Mercer',
      nucleo: 'Clara Mercer',
      tipo: 'humano',
      canonica: 'Clara Mercer, a sharp-eyed woman in her 30s wearing a tan trench coat and brown fedora hat, 1954 noir style',
      origem: 'autor',
      protagonista: true,
      genero: 'woman',
    },
    {
      nome: 'Thomas Vance',
      nucleo: 'Thomas Vance',
      tipo: 'humano',
      canonica: 'Thomas Vance, an elderly watchmaker with white hair, round wire spectacles and a dark tweed waistcoat',
      origem: 'autor',
      protagonista: false,
      genero: 'man',
    },
  ],
  style: { look: 'noir', lookPhrase: '1954 noir live-action cinema', suffix: '35mm film grain' },
  characterReferences: [
    { nome: 'Clara Mercer', url: URL_CLARA },
    { nome: 'Thomas Vance', url: URL_THOMAS },
    { nome: 'Harbor Captain', url: URL_TERCEIRA },
  ],
  approvedStills: [],
  characterSheet: 'Clara Mercer, tan trench coat and fedora; Thomas Vance, elderly watchmaker',
  styleSheet: '1954 noir live-action cinema, 35mm film grain',
  environmentSheet: 'Foggy 1954 coastal harbor',
  portraitUrl: URL_CLARA,
  environmentUrl: null,
  provenance: 'snapshot',
  missing: [],
}

const SNAPSHOT_LEGADO_SEM_FOTO = {
  ...SNAPSHOT_FILME_1,
  characterReferences: [],
  portraitUrl: null,
  provenance: 'legacy_birth',
  missing: ['character_reference_urls_not_persisted'],
}

const SNAPSHOT_ANIMAL = {
  ...SNAPSHOT_FILME_1,
  characters: [
    {
      nome: 'Pickles',
      nucleo: 'Pickles',
      tipo: 'animal',
      canonica: 'Pickles, a black and white mixed-breed terrier dog with floppy ears and a brown leather collar',
      origem: 'autor',
      protagonista: true,
      genero: null,
    },
  ],
  characterReferences: [{ nome: 'Pickles', url: URL_PICKLES }],
  portraitUrl: URL_PICKLES,
}

const OMNI = loadTs(MOD_OMNI)
const ROUTE_SRC = fs.readFileSync(ROUTE_PATH, 'utf8')

function runSuite(mut) {
  const H = loadTs(MOD_HERANCA, mut ? (s) => mut(s.replace(/\r\n/g, '\n')) : (s) => s)
  const checks = []
  const assert = (name, cond, det = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${det ? ': ' + det : ''}`)
    checks.push(name)
  }

  // 1. Chave só na casa e regras de porta
  assert('chave_so_na_casa', H.HERANCA_DO_PERSONAGEM_0612 === 'internal' && H.herancaPersonagemAtiva0612(undefined, false) === false, String(H.HERANCA_DO_PERSONAGEM_0612))
  assert('porta_off_sempre_false', H.herancaPersonagemAtiva0612('off', true) === false && H.herancaPersonagemAtiva0612('off', false) === false)
  assert('porta_internal_exige_casa', H.herancaPersonagemAtiva0612('internal', true) === true && H.herancaPersonagemAtiva0612('internal', false) === false)
  assert('porta_public_libera', H.herancaPersonagemAtiva0612('public', false) === true)

  // 2. Parser do series_parent_video_id
  assert('ler_uuid_valido', H.lerSeriesParentVideoId0612({ series_parent_video_id: UUID_EP1 }) === UUID_EP1)
  assert('rejeita_uuid_invalido', H.lerSeriesParentVideoId0612({ series_parent_video_id: 'not-a-uuid' }) === null)
  assert('rejeita_body_nulo', H.lerSeriesParentVideoId0612(null) === null)

  // 3. Anti-IDOR: donoVideoUserId !== solicitanteUserId SEMPRE retorna null
  const idor = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_OUTRO,
    snapshot: SNAPSHOT_FILME_1,
  })
  assert('bloqueia_idor_outra_conta', idor === null, JSON.stringify(idor))

  // 4. URLs inseguras recusadas
  const urlsRuins = [
    'http://cdn.usekineo.com/a.png',
    'file:///etc/passwd',
    'data:image/png;base64,AAA',
    'https://localhost/sheet.png',
    'https://foo.local/sheet.png',
    'https://service.internal/sheet.png',
    'https://127.0.0.1/sheet.png',
    'https://10.0.0.5/sheet.png',
    'https://192.168.1.2/sheet.png',
    'https://169.254.169.254/latest/meta-data',
    'https://172.16.0.1/sheet.png',
  ]
  for (const u of urlsRuins) {
    assert(`rejeita_url_insegura_${u.slice(0, 22)}`, H.ehUrlReferenciaSegura0612(u) === false, u)
  }
  assert('aceita_url_https_publica', H.ehUrlReferenciaSegura0612(URL_CLARA) === true)

  // 5. Extração do Filme 1 + teto operacional 2 (respeitando maxItems=10 do Gemini Omni 1.2)
  const hEp1 = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_DONO,
    snapshot: SNAPSHOT_FILME_1,
  })
  assert('extrai_2_fichas_e_teto_2_fotos',
    hEp1 !== null &&
    hEp1.fichas.length === 2 &&
    hEp1.referencias.length === 2 &&
    hEp1.referencias[0].url === URL_CLARA &&
    hEp1.referencias[1].url === URL_THOMAS &&
    hEp1.temFotoReferencia === true &&
    hEp1.motivoSemFoto === null,
    JSON.stringify(hEp1))

  // 6. PROVA EM ENSAIO SECO (0 render): Episódio 2 (35 s, 3 blocos Omni) leva a foto EXATA do Filme 1 em TODOS os blocos!
  const planoEp2 = OMNI.montarBlocosOmni0612({
    modo: 'internal',
    casaExata: true,
    segundosAlvo: 35,
    aspecto: '9:16',
    estiloVisual: '1954 noir live-action cinema, 35mm film grain',
    referencias: hEp1.referencias,
    narracaoCompleta: 'The next night, Clara Mercer boarded the dark ferry while Thomas Vance held up the silver compass. Across the stormy channel they spotted a signal lamp flashing from the island cliff. Inside the sea cave, Clara uncovered a brass logbook locked with the ferry crest.',
    cenas: [
      { prompt: 'Clara Mercer boards the dark ferry while Thomas Vance checks the silver compass in rain.', voiceover: 'The next night, Clara Mercer boarded the dark ferry while Thomas Vance held up the silver compass.', seconds: 12 },
      { prompt: 'Across the stormy channel Clara and Thomas watch a signal lamp flashing from the rocky island cliff.', voiceover: 'Across the stormy channel they spotted a signal lamp flashing from the island cliff.', seconds: 12 },
      { prompt: 'Inside the damp sea cave Clara uncovers a brass logbook stamped with the ferry crest.', voiceover: 'Inside the sea cave, Clara uncovered a brass logbook locked with the ferry crest.', seconds: 11 },
    ],
  })
  assert('ep2_3_blocos_ref2v_com_foto_filme_1',
    planoEp2 !== null &&
    planoEp2.blocos.length === 3 &&
    planoEp2.blocos.every((b) =>
      b.model === 'google/gemini-omni-flash/v1.2/reference-to-video' &&
      Array.isArray(b.input.image_urls) &&
      b.input.image_urls[0] === URL_CLARA &&
      b.input.image_urls[1] === URL_THOMAS &&
      String(b.input.prompt).includes('<IMAGE_REF_0>') &&
      String(b.input.prompt).includes('<IMAGE_REF_1>'),
    ),
    JSON.stringify(planoEp2?.blocos.map((b) => ({ model: b.model, imgs: b.input.image_urls }))))

  const relatoDry = H.relatoEnsaioHeranca0612({
    chave: 'internal',
    heranca: hEp1,
    planoMultiBloco: planoEp2,
  })
  assert('relato_ensaio_seco_comprova_transporte',
    relatoDry !== null &&
    relatoDry.motor_recebe_foto_do_filme_1 === true &&
    relatoDry.blocos_com_referencia_do_filme_1 === 3 &&
    relatoDry.custo_extra_usd === 0 &&
    relatoDry.origem_video_id === UUID_EP1 &&
    relatoDry.referencias_herdadas[0].url === URL_CLARA,
    JSON.stringify(relatoDry))

  // The third reference in the legacy fixture is unbound. Independently test
  // the cap with three *valid* cards, so ignoring it remains observable.
  const trio = [...SNAPSHOT_FILME_1.characters, {
    ...SNAPSHOT_FILME_1.characters[1], nome: 'Harbor Captain', nucleo: 'Harbor Captain',
    canonica: 'Harbor Captain, a tall man in a blue uniform',
  }]
  const inherit = (snapshot, maxReferencias) => H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1, donoVideoUserId: USER_DONO, solicitanteUserId: USER_DONO,
    snapshot: { ...SNAPSHOT_FILME_1, ...snapshot }, maxReferencias,
  })
  assert('teto_com_tres_fichas_validas', inherit({characters:trio}).referencias.length === 2 &&
    inherit({characters:trio},3).referencias[2]?.nome === 'Harbor Captain')
  assert('sem_ficha_nao_herda_protagonista', inherit({},3).referencias.length === 2 &&
    inherit({characterReferences:SNAPSHOT_FILME_1.characterReferences.slice(2)}).referencias.length === 0)

  // 7. Fallback portraitUrl quando characterReferences está vazio
  const hPortrait = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_DONO,
    snapshot: { ...SNAPSHOT_FILME_1, characterReferences: [], portraitUrl: URL_CLARA },
  })
  assert('fallback_portrait_url',
    hPortrait !== null && hPortrait.referencias.length === 1 && hPortrait.referencias[0].origemFoto === 'portrait_url' && hPortrait.referencias[0].url === URL_CLARA)

  // 8. Filme 1 legado sem foto: herda ficha textual sem quebrar
  const hLegado = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_DONO,
    snapshot: SNAPSHOT_LEGADO_SEM_FOTO,
  })
  assert('legado_sem_foto_herda_ficha_sem_quebrar',
    hLegado !== null &&
    hLegado.fichas.length === 2 &&
    hLegado.temFotoReferencia === false &&
    hLegado.motivoSemFoto === 'filme_1_legado_sem_url_de_folha_persistida',
    JSON.stringify(hLegado))

  // 9. Personagem animal: ehAnimal=true e prompt do Ep2 usa "the animal" (nunca "the person")
  const hAnimal = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_DONO,
    snapshot: SNAPSHOT_ANIMAL,
  })
  const planoAnimal = OMNI.montarBlocosOmni0612({
    modo: 'internal',
    casaExata: true,
    segundosAlvo: 20,
    aspecto: '9:16',
    referencias: hAnimal.referencias,
    narracaoCompleta: 'Pickles dashed across the foggy park and uncovered a golden key hidden under autumn leaves.',
    cenas: [
      { prompt: 'Pickles dashes across the foggy park chasing a scent.', voiceover: 'Pickles dashed across the foggy park.', seconds: 10 },
      { prompt: 'Pickles uncovers a golden key hidden under autumn leaves.', voiceover: 'And uncovered a golden key hidden under autumn leaves.', seconds: 10 },
    ],
  })
  assert('heranca_animal_preserva_the_animal',
    hAnimal.referencias[0].ehAnimal === true &&
    planoAnimal.blocos.every((b) => String(b.input.prompt).includes('the animal in the first reference image') && !String(b.input.prompt).includes('the person in the first reference image')))

  // 10. Combinar referências deduplica e prioriza Filme 1; limparNome impede vazamento de nome famoso
  const combinadas = H.combinarReferenciasEpisodio2_0612(hEp1, [
    { nome: 'Clara Mercer', url: 'https://cdn.usekineo.com/sheets/clara-nova.png' },
    { nome: 'Novo Vilão', url: 'https://cdn.usekineo.com/sheets/vilao.png' },
  ], 2)
  assert('combinar_prioriza_filme_1_e_respeita_teto_2',
    combinadas.length === 2 && combinadas[0].url === URL_CLARA && combinadas[1].url === URL_THOMAS)

  const hFamoso = H.extrairHerancaDoFilme1_0612({
    origemVideoId: UUID_EP1,
    donoVideoUserId: USER_DONO,
    solicitanteUserId: USER_DONO,
    snapshot: {
      ...SNAPSHOT_FILME_1,
      characters: [{ ...SNAPSHOT_FILME_1.characters[0], nome: 'Elon Musk', canonica: 'Elon Musk in a dark suit' }],
      characterReferences: [{ nome: 'Elon Musk', url: URL_CLARA }],
      characterSheet: 'Elon Musk in a dark suit',
    },
    limparNome: (s) => s.replace(/Elon Musk/gi, 'the tech founder'),
  })
  assert('limpa_nome_famoso_na_heranca',
    hFamoso !== null &&
    !hFamoso.fichas[0].nome.includes('Elon') &&
    !hFamoso.fichas[0].canonica.includes('Elon') &&
    !hFamoso.referencias[0].nome.includes('Elon'))

  // 11. Verificação estrutural do route.ts
  assert('route_usa_chave_heranca_e_respeita_film_complete',
    ROUTE_SRC.includes('herancaPersonagemAtiva0612(HERANCA_DO_PERSONAGEM_0612, casaExata0212)') &&
    ROUTE_SRC.includes('!qualidadeHerdada && herancaPersonagemAtiva0612') &&
    ROUTE_SRC.includes('heranca_personagem_0612: ensaioHerancaPersonagem0612'))

  return checks
}

const MUTANTS = [
  ['M1_chave_nasce_public', (s) => s.replace("HERANCA_DO_PERSONAGEM_0612: ModoHerancaPersonagem0612 = 'internal'", "HERANCA_DO_PERSONAGEM_0612: ModoHerancaPersonagem0612 = 'public'")],
  ['M2_off_retorna_true', (s) => s.replace("if (modo === 'off') return false", "if (modo === 'off') return true")],
  ['M3_internal_vaza_sem_casa', (s) => s.replace("return modo === 'internal' && casaExata === true", "return modo === 'internal'")],
  ['M4_remove_trava_idor', (s) => s.replace('if (!args.donoVideoUserId || !args.solicitanteUserId || args.donoVideoUserId !== args.solicitanteUserId)', 'if (false)')],
  ['M5_aceita_http_inseguro', (s) => s.replace("if (parsed.protocol !== 'https:') return false", "if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false")],
  ['M6_aceita_localhost_ssrf', (s) => s.replace("if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false", 'if (!host) return false')],
  ['M7_aceita_ip_privado_ssrf', (s) => s.replace("if (/^(127\\.|10\\.|192\\.168\\.|169\\.254\\.|0\\.)/.test(host)) return false", 'if (false) return false')],
  ['M8_ignora_teto_2_referencias', (s) => s.replace('if (referencias.length >= teto) return', 'if (false) return')],
  ['M9_perde_tipo_animal_na_ref', (s) => s.replace("tipo: fichaObj.tipo,", "tipo: 'humano',")],
  ['M10_ignora_limparNome', (s) => s.replace("return args.limparNome ? String(args.limparNome(base) ?? '').replace(/\\s+/g, ' ').trim() : base", 'return base')],
]

const baseChecks = runSuite()
let killed = 0
for (const [name, mut] of MUTANTS) {
  const orig = fs.readFileSync(MOD_HERANCA, 'utf8').replace(/\r\n/g, '\n')
  if (mut(orig) === orig) {
    console.error(`ERRO: mutante ${name} não alterou ${MOD_HERANCA}`)
    process.exit(1)
  }
  let failed = false
  try {
    runSuite(mut)
  } catch {
    failed = true
  }
  if (!failed) {
    console.error(`MUTANTE SOBREVIVEU: ${name}`)
    process.exit(1)
  }
  killed++
}

console.log(`PASS test-heranca-do-personagem-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
