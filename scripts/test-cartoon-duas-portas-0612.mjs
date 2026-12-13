#!/usr/bin/env node
/**
 * Guardião: CARTOON-DUAS-PORTAS-0612 (Opção A do dono · 06/12/2026).
 * Offline, $0, 0 rede, 0 banco, com 12 mutantes obrigatórios.
 *
 * Prova:
 *   1. Chave CARTOON_DUAS_PORTAS_0612 nasce DESLIGADA ('off' = 046aec7af byte a byte);
 *   2. Porta 1 (personagem da casa): ficha pronta vai no slot 0 em TODOS os blocos (15 s e 35 s), 0 folha gerada;
 *   3. Porta 2 (sem personagem da casa): 1 folha única gerada do texto, mesma em TODOS os blocos;
 *   4. Guarda anti-reprovado de identidade (caso real b5f37188 cenas 4 e 5): quadro FAIL/original ou fallback sem_folha
 *      NUNCA vai ao motor (troca por vizinha PASS sem repetir ou remove para usar folha pronta);
 *   5. Coadjuvante nunca ocupa a cena sozinho no lugar do escolhido e nunca rouba slot 0 (<IMAGE_REF_0>);
 *   6. Escritor não pode batizar coadjuvante com nome do elenco da casa ("Mia the squirrel" bloqueado, 0 falso positivo);
 *   7. route.ts e app/api/kids-cartoon/story/route.ts ligados exclusivamente atrás da chave.
 */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'

const req = createRequire(import.meta.url)
const ts = req('typescript')

const ROOT = process.cwd()
const MOD = path.join(ROOT, 'lib/cinematic/cartoonDuasPortas0612.ts')
const MOD_OMNI = path.join(ROOT, 'lib/cinematic/omniMultiBloco0612.ts')
const ROUTE_CINEMATIC = path.join(ROOT, 'app/api/generate-video-cinematic/route.ts')
const ROUTE_STORY = path.join(ROOT, 'app/api/kids-cartoon/story/route.ts')

function loadTs(filePath, mutate = (s) => s) {
  const src = mutate(fs.readFileSync(filePath, 'utf8'))
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const m = { exports: {} }
  const customReq = (spec) => {
    if (spec.startsWith('@/')) return loadTs(path.join(ROOT, spec.slice(2) + '.ts'))
    if (spec.startsWith('./') || spec.startsWith('../')) return loadTs(path.resolve(path.dirname(filePath), spec + '.ts'))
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

const OMNI = loadTs(MOD_OMNI)
const CINEMATIC_SRC = fs.readFileSync(ROUTE_CINEMATIC, 'utf8')
const STORY_SRC = fs.readFileSync(ROUTE_STORY, 'utf8')

const URL_PRETA = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/kids-cartoon/sheets/front-preta.png'
const URL_LEO = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/kids-cartoon/sheets/leo.png'
const URL_ESQUILO = 'https://cdn.usekineo.com/sheets/pipkin-squirrel.png'
const URL_CUSTOM = 'https://cdn.usekineo.com/sheets/custom-red-panda.png'
const CATALOGO_TESTE = { preta: URL_PRETA, leo: URL_LEO }

function runSuite(mut) {
  const M = loadTs(MOD, mut ? (s) => mut(s.replace(/\r\n/g, '\n')) : (s) => s)
  const checks = []
  const assert = (name, cond, det = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${det ? ': ' + det : ''}`)
    checks.push(name)
  }

  // 1. Chave nasce DESLIGADA ('off') e regras de porta
  assert('chave_nasce_off', M.CARTOON_DUAS_PORTAS_0612 === 'off', String(M.CARTOON_DUAS_PORTAS_0612))
  assert('off_sempre_false', M.cartoonDuasPortasAtivo0612('off', true) === false && M.cartoonDuasPortasAtivo0612('off', false) === false)
  assert('internal_exige_casa', M.cartoonDuasPortasAtivo0612('internal', true) === true && M.cartoonDuasPortasAtivo0612('internal', false) === false)
  assert('public_libera', M.cartoonDuasPortasAtivo0612('public', false) === true)
  assert('catalogo_padrao_sem_url_inventada', Object.values(M.CARTOON_FICHAS_PRONTAS_0612).every((v) => v === null))
  assert('resolver_off_retorna_null', M.resolverPortaCartoon0612({ modo: 'off', casaExata: true, characterId: 'preta', catalogo: CATALOGO_TESTE }) === null)

  // 2. Validação estrita de URL
  for (const u of [
    'http://cdn.usekineo.com/a.png',
    'file:///C:/kineo-wt/_buldogues/front-preta.png',
    'data:image/png;base64,AAA',
    'https://localhost/preta.png',
    'https://foo.local/preta.png',
    'https://api.internal/preta.png',
    'https://127.0.0.1/preta.png',
    'https://10.0.0.1/preta.png',
    'https://192.168.0.2/preta.png',
    'https://169.254.169.254/meta',
  ]) {
    assert(`url_insegura_bloqueada_${u.slice(0, 20)}`, M.ehUrlFichaProntaSegura0612(u) === false, u)
  }
  assert('url_bucket_https_aceita', M.ehUrlFichaProntaSegura0612(URL_PRETA) === true)

  // 3. Porta 1: personagem da casa escolhido com ficha pronta -> 0 folha gerada + mesma ficha pronta em TODOS os blocos de 35 s
  const p1 = M.resolverPortaCartoon0612({ modo: 'internal', casaExata: true, characterId: 'preta', catalogo: CATALOGO_TESTE })
  assert('porta1_personagem_casa_ficha_pronta',
    p1 !== null && p1.porta === 'personagem_da_casa' && p1.usarFolhaPronta === true &&
    p1.urlFolhaPronta === URL_PRETA && p1.precisaGerarFolha === false && p1.maxFolhasGeradas === 0,
    JSON.stringify(p1))

  const refsPreta = M.referenciasCartoonParaBlocos0612({
    protagonistaUrl: p1.urlFolhaPronta,
    protagonistaNome: 'Preta',
    protagonistaDescricao: 'Preta, a charcoal blue-grey French bulldog 3D cartoon character with a white chest patch',
    protagonistaTipo: M.CARTOON_TIPO_POR_ID_0612.preta,
    secundario: { url: URL_ESQUILO, nome: 'Pipkin', descricao: 'Pipkin the little brown squirrel', tipo: 'animal' },
  })
  assert('slot0_sempre_escolhido_slot1_secundario',
    refsPreta.length === 2 && refsPreta[0].url === URL_PRETA && refsPreta[0].tipo === 'animal' && refsPreta[1].url === URL_ESQUILO,
    JSON.stringify(refsPreta))

  const plano35 = OMNI.montarBlocosOmni0612({
    modo: 'internal',
    casaExata: true,
    segundosAlvo: 35,
    aspecto: '9:16',
    estiloVisual: '3D animated cartoon for young children, Pixar-like stylized look',
    referencias: refsPreta,
    narracaoCompleta: 'Preta trotted into the sunny park with her favorite red ball. A shy squirrel named Pipkin watched from an oak branch. Preta rolled the red ball toward Pipkin and they laughed together under the warm afternoon sun.',
    cenas: [
      { prompt: 'Preta trots into the sunny park holding a red ball.', voiceover: 'Preta trotted into the sunny park with her favorite red ball.', seconds: 12 },
      { prompt: 'Preta looks up as Pipkin the squirrel watches from an oak branch.', voiceover: 'A shy squirrel named Pipkin watched from an oak branch.', seconds: 12 },
      { prompt: 'Preta rolls the red ball to Pipkin and they laugh together in the sunny park.', voiceover: 'Preta rolled the red ball toward Pipkin and they laughed together under the warm afternoon sun.', seconds: 11 },
    ],
  })
  assert('porta1_3_blocos_35s_usam_ficha_pronta_e_the_animal',
    plano35 !== null &&
    plano35.blocos.length === 3 &&
    plano35.blocos.every((b) =>
      b.model === 'google/gemini-omni-flash/v1.2/reference-to-video' &&
      Array.isArray(b.input.image_urls) &&
      b.input.image_urls[0] === URL_PRETA &&
      b.input.image_urls[1] === URL_ESQUILO &&
      String(b.input.prompt).includes('the animal in the first reference image'),
    ),
    JSON.stringify(plano35?.blocos.map((b) => ({ m: b.model, imgs: b.input.image_urls }))))

  // 3b. Porta 1 sem ficha ainda publicada no bucket -> fallback limpo sem quebrar
  const p1Pendente = M.resolverPortaCartoon0612({ modo: 'internal', casaExata: true, characterId: 'dino', catalogo: CATALOGO_TESTE })
  assert('porta1_pendente_no_bucket_cai_limpo',
    p1Pendente !== null && p1Pendente.usarFolhaPronta === false && p1Pendente.precisaGerarFolha === true &&
    p1Pendente.motivoFallback === 'ficha_pronta_pendente_no_bucket')

  // 4. Porta 2: sem personagem da casa -> 1 única folha gerada do texto, mesma em todos os blocos
  const p2 = M.resolverPortaCartoon0612({ modo: 'internal', casaExata: true, characterId: null })
  assert('porta2_prompt_usuario_1_folha_so',
    p2 !== null && p2.porta === 'prompt_do_usuario' && p2.usarFolhaPronta === false &&
    p2.precisaGerarFolha === true && p2.maxFolhasGeradas === 1 && p2.reutilizarEmTodosOsBlocos === true)
  const refsCustom = M.referenciasCartoonParaBlocos0612({
    protagonistaUrl: URL_CUSTOM,
    protagonistaNome: 'Nori',
    protagonistaDescricao: 'Nori, a fluffy red panda wearing a tiny blue backpack',
    protagonistaTipo: 'animal',
  })
  const planoP2 = OMNI.montarBlocosOmni0612({
    modo: 'internal',
    casaExata: true,
    segundosAlvo: 35,
    aspecto: '9:16',
    referencias: refsCustom,
    narracaoCompleta: 'Nori the red panda packed blueberries in his blue backpack. He crossed the little wooden bridge over the brook. On the meadow he shared berries with every forest friend.',
    cenas: [
      { prompt: 'Nori the red panda packs blueberries into a tiny blue backpack.', voiceover: 'Nori the red panda packed blueberries in his blue backpack.', seconds: 12 },
      { prompt: 'Nori crosses a wooden bridge over a sparkling brook.', voiceover: 'He crossed the little wooden bridge over the brook.', seconds: 12 },
      { prompt: 'Nori shares berries with forest friends on a sunny meadow.', voiceover: 'On the meadow he shared berries with every forest friend.', seconds: 11 },
    ],
  })
  assert('porta2_mesma_folha_unica_em_todos_os_3_blocos',
    planoP2.blocos.length === 3 && planoP2.blocos.every((b) => b.input.image_urls?.[0] === URL_CUSTOM))

  // 5. GUARDA ANTI-REPROVADO DE IDENTIDADE: reprodução exata do b5f37188 (cenas 4 e 5 NUNCA vão ao motor!)
  const URL_C1 = 'https://cdn.usekineo.com/stills/c1-pass.png'
  const URL_C2 = 'https://cdn.usekineo.com/stills/c2-pass-90.png'
  const URL_C3 = 'https://cdn.usekineo.com/stills/c3-pass-95.png'
  const URL_C4_FAIL = 'https://cdn.usekineo.com/stills/c4-fail-20-original.png'
  const URL_C5_SEM_FOLHA = 'https://cdn.usekineo.com/stills/c5-fail-sem-folha.png'
  const resB5 = M.filtrarQuadrosReprovadosIdentidadeCartoon0612({
    ativo: true,
    cenas: [
      { cenaIndice: 0, stillUrl: URL_C1, veredito: 'PASS', problemas: [], escolhida: 'original', contemProtagonista: true },
      { cenaIndice: 1, stillUrl: URL_C2, veredito: 'PASS', problemas: [], escolhida: 'regerada', contemProtagonista: true },
      { cenaIndice: 2, stillUrl: URL_C3, veredito: 'PASS', problemas: [], escolhida: 'regerada', contemProtagonista: true },
      { cenaIndice: 3, stillUrl: URL_C4_FAIL, veredito: 'FAIL', problemas: ['identidade', 'estilo'], escolhida: 'original', contemProtagonista: true },
      { cenaIndice: 4, stillUrl: URL_C5_SEM_FOLHA, veredito: 'FAIL', problemas: ['identidade'], escolhida: 'original', fallbackSemFolha: true, vereditoSemFolha: 'FAIL', contemProtagonista: false, coadjuvanteSozinho: true },
    ],
  })
  assert('b5f37188_cenas_4_e_5_reprovadas_nunca_vao_ao_motor',
    resB5.bloqueados === 2 &&
    !resB5.stillsFinais.includes(URL_C4_FAIL) &&
    !resB5.stillsFinais.includes(URL_C5_SEM_FOLHA) &&
    resB5.stillsFinais[0] === URL_C1 &&
    resB5.stillsFinais[1] === URL_C2 &&
    resB5.stillsFinais[2] === URL_C3 &&
    resB5.stillsFinais[3] === URL_C3 &&
    resB5.stillsFinais[4] === URL_C2 &&
    resB5.trocadosPorVizinha === 2,
    JSON.stringify(resB5))

  // 5b. Sem nenhuma vizinha PASS -> remove still (null) para o motor seguir pela folha pronta (NUNCA o still FAIL!)
  const resSemVizinha = M.filtrarQuadrosReprovadosIdentidadeCartoon0612({
    ativo: true,
    cenas: [
      { cenaIndice: 0, stillUrl: URL_C4_FAIL, veredito: 'FAIL', problemas: ['identidade'], escolhida: 'original', contemProtagonista: true },
    ],
  })
  assert('sem_vizinha_pass_zera_still_para_usar_folha_pronta',
    resSemVizinha.bloqueados === 1 &&
    resSemVizinha.removidosParaFolhaPronta === 1 &&
    resSemVizinha.stillsFinais[0] === null &&
    resSemVizinha.decisoes[0].acao === 'removido_usar_folha_pronta')

  // 5b2. Caso isolado: fallback sem_folha sem PASS é bloqueado mesmo sem veredito FAIL explícito nem coadjuvanteSozinho
  const resSemFolhaIsolado = M.filtrarQuadrosReprovadosIdentidadeCartoon0612({
    ativo: true,
    cenas: [
      { cenaIndice: 0, stillUrl: URL_C5_SEM_FOLHA, veredito: 'PULADO', fallbackSemFolha: true, vereditoSemFolha: 'ERRO', contemProtagonista: true, coadjuvanteSozinho: false },
    ],
  })
  assert('fallback_sem_folha_sem_pass_bloqueado_isoladamente',
    resSemFolhaIsolado.bloqueados === 1 &&
    resSemFolhaIsolado.stillsFinais[0] === null &&
    resSemFolhaIsolado.decisoes[0].motivoBloqueio === 'fallback_sem_folha_nao_aprovado')

  // 5c. Cena com coadjuvante sozinho ganha o escolhido no primeiro plano
  const planoSoEsquilo = M.garantirEscolhidoNoPlanoCartoon0612(
    'A little squirrel plays with a red ball alone in the grass.',
    'Preta',
    'Preta, a charcoal blue-grey French bulldog 3D cartoon character',
  )
  assert('garante_escolhido_quando_coadjuvante_sozinho',
    planoSoEsquilo.corrigido === true && planoSoEsquilo.prompt.includes('Preta') && planoSoEsquilo.prompt.includes('foreground'))
  const planoComPreta = M.garantirEscolhidoNoPlanoCartoon0612('Preta plays with a red ball.', 'Preta', 'Preta, bulldog')
  assert('nao_duplica_quando_escolhido_ja_esta', planoComPreta.corrigido === false)

  // 6. BLOQUEIO DE CHOQUE DE NOME NO ESCRITOR ("Mia the squirrel" em história da Cora/Leo)
  const choqueCoraMia = M.detectarChoqueDeNomeCartoon0612(
    'Cora shared her shiny red ball with Mia the squirrel at the sunny park.',
    'cora',
  )
  assert('bloqueia_mia_the_squirrel_na_historia_da_cora',
    choqueCoraMia.colisao === true && choqueCoraMia.nomesColididos.includes('Mia'),
    JSON.stringify(choqueCoraMia))

  const semChoqueProprio = M.detectarChoqueDeNomeCartoon0612(
    'Mia shared her shiny red ball with Pipkin the squirrel at the sunny park.',
    'mia',
  )
  assert('permite_nome_do_proprio_escolhido', semChoqueProprio.colisao === false, JSON.stringify(semChoqueProprio))

  const semFalsoPositivo = M.detectarChoqueDeNomeCartoon0612(
    'Leo saw a million stars and a tiny dinosaur piping a happy tune in his coracao.',
    'leo',
  )
  assert('zero_falso_positivo_em_substrings', semFalsoPositivo.colisao === false, JSON.stringify(semFalsoPositivo))

  const inst = M.instrucaoSemChoqueDeNomeCartoon0612('cora')
  assert('instrucao_lista_outros_nomes_e_nao_escolhido',
    inst.includes('Mia') && inst.includes('Leo') && inst.includes('Amora') && !inst.includes('Cora'))

  // 7. Relato de ensaio seco
  const rel = M.relatoEnsaioCartoonDuasPortas0612({
    chave: 'internal',
    resolucao: p1,
    historia: 'Preta shared her ball with Pipkin.',
    blocosComFichaPronta: 3,
  })
  assert('relato_ensaio_seco_ok',
    rel !== null && rel.usar_folha_pronta === true && rel.blocos_com_ficha_pronta === 3 &&
    rel.choque_de_nome.colisao === false && rel.custo_extra_usd === 0)

  // 8. Verificação estrutural das rotas (atrás da chave!)
  assert('rotas_ligadas_atras_da_chave',
    CINEMATIC_SRC.includes('resolverPortaCartoon0612({ modo: CARTOON_DUAS_PORTAS_0612, casaExata: casaExata0212') &&
    CINEMATIC_SRC.includes('filtrarQuadrosReprovadosIdentidadeCartoon0612') &&
    STORY_SRC.includes('cartoonDuasPortasAtivo0612(CARTOON_DUAS_PORTAS_0612') &&
    STORY_SRC.includes('detectarChoqueDeNomeCartoon0612'))

  return checks
}

const MUTANTS = [
  ['M1_chave_nasce_public', (s) => s.replace("CARTOON_DUAS_PORTAS_0612: ModoCartoonDuasPortas0612 = 'off'", "CARTOON_DUAS_PORTAS_0612: ModoCartoonDuasPortas0612 = 'public'")],
  ['M2_off_retorna_true', (s) => s.replace("if (modo === 'off') return false", "if (modo === 'off') return true")],
  ['M3_internal_vaza_sem_casa', (s) => s.replace("return modo === 'internal' && casaExata === true", "return modo === 'internal'")],
  ['M4_aceita_http_inseguro', (s) => s.replace("if (u.protocol !== 'https:') return false", "if (u.protocol !== 'https:' && u.protocol !== 'http:') return false")],
  ['M5_aceita_localhost_ssrf', (s) => s.replace("if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false", 'if (!host) return false')],
  ['M6_aceita_ip_privado', (s) => s.replace("if (/^(127\\.|10\\.|192\\.168\\.|169\\.254\\.|0\\.)/.test(host)) return false", 'if (false) return false')],
  ['M7_porta1_redesenha_folha', (s) => s.replace('usarFolhaPronta: true,\n        urlFolhaPronta: url,\n        precisaGerarFolha: false,', 'usarFolhaPronta: false,\n        urlFolhaPronta: url,\n        precisaGerarFolha: true,')],
  ['M8_deixa_passar_fail_identidade', (s) => s.replace("if (c.veredito === 'FAIL') {", 'if (false) {')],
  ['M9_deixa_passar_sem_folha_fail', (s) => s.replace("if (c.fallbackSemFolha === true && c.vereditoSemFolha !== 'PASS') return 'fallback_sem_folha_nao_aprovado'", 'if (false) return null')],
  ['M10_reusa_mesma_vizinha_2x', (s) => s.replace('vizinhasUsadas.add(vizinha.stillUrl)', '/* sem trava */')],
  ['M11_nao_detecta_choque_de_nome', (s) => s.replace('achados.push(nome)', '/* ignora colisao */')],
  ['M12_nao_injeta_escolhido_em_cena_so_coadjuvante', (s) => s.replace('if (citaEscolhido) return { prompt: p, corrigido: false }', 'return { prompt: p, corrigido: false }')],
]

const baseChecks = runSuite()
let killed = 0
for (const [name, mut] of MUTANTS) {
  const orig = fs.readFileSync(MOD, 'utf8').replace(/\r\n/g, '\n')
  if (mut(orig) === orig) {
    console.error(`ERRO: mutante ${name} não alterou ${MOD}`)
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

console.log(`PASS test-cartoon-duas-portas-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
