// KINEO-SUPERFICIE-DO-OBJETO-0412 (N4-c) [CEO 04/12; varredura V3 do Gemini, docs/revisao-videos/varredura-0412/CASOS-N4-0412.md] — guardião (Node, sem rede, sem render).
// A frase positiva da superfície (lib/cinematic/superficieSemTexto) contradizia o objeto da cena. Com linhas REAIS do planos.jsonl:
//  A1 a versão de antes (main 369b735a8 em superficieSemTexto; d8dc827b8/6257d0a19 só mexeram em kling4QuatroPlanos e filmQuality) reproduz o defeito:
//     o museu (327b45f4 c4, "a glass case displays") e a aurora (90ef8301 c3, "a brilliant display of") ganham "Every screen glows…"; o diorama de
//     escritório (21fe3936 c3) e a mesa 3D (50a39117 c1) ganham "aged texture"; a 2ª metade do 007f5539 (o espelho, sem imagem-chave) herda "Every screen glows…".
//     Os 3 planos (comSuperficieNoPlano) saem byte a byte como foram enviados.
//  A2 depois: sem tela no museu e na aurora; folha limpa no escritório; o espelho sem a tela; e o que é de verdade fica: o laptop (c65451cf c1), a tela
//     digital (07a146d4 c1), os monitores (625707ac c3), o livro e o mapa de 1965 envelhecidos (8080f7e8, época), o pergaminho (1d58094b c6), a 1ª metade
//     com imagem-chave e a metade que cita o celular (d02f83e9).
//  A3 chave desligada = antes, byte a byte, em todos.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ANTES = '6257d0a19'
const SS = 'lib/cinematic/superficieSemTexto.ts', QP = 'lib/kling4QuatroPlanos.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const C = JSON.parse(fs.readFileSync('scripts/test-support/n4c-superficie-reais-0412.json', 'utf8')).casos
const M = JSON.parse(fs.readFileSync('scripts/test-support/n4a-metades-reais-0412.json', 'utf8')).metades
const TELA = 'Every screen glows with soft abstract light and colour.', VELHA = 'Every page shows only aged texture and faint decorative lines.', LIMPA = 'Every page is clean blank paper.'
// o texto longo guardado já traz a frase que a rota pôs na época; a rota a põe UMA vez, no longo sem ela (comSuperficieSemTexto): tira-se e refaz-se
const semFrase = (s) => s.replace(/\s*Every (?:screen glows with soft abstract light and colour|page shows only aged texture and faint decorative lines)\./gu, '')
const carrega = (m) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => m?.[r] ?? t })
const chave = (c) => `${c.filme} c${c.cena}`

function saidas(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), St = ld('@/lib/cinematic/sceneStyle.ts'), Su = ld('@/' + SS), Q = ld('@/' + QP)
  const estilo = (e) => St.deriveStyleAnchor(e === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, e)
  const o = {}
  for (const c of C) {
    if (c.tipo === 'plano') o[chave(c)] = Su.comSuperficieNoPlano(semFrase(c.texto_curto_enviado))
    else if (c.tipo === 'frases') o[chave(c)] = Su.frasesDeSuperficie(semFrase(c.texto_longo)).join(' | ')
    else o[chave(c)] = K.promptDaCenaKling4(Su.comSuperficieSemTexto(semFrase(c.texto_longo)), estilo(/stylized 3D/.test(c.texto_longo) ? 'animated3d' : 'photoreal'), c.cena_longa - 1, true)
  }
  for (const f of ['007f5539', 'd02f83e9']) {
    const ms = M.filter((m) => m.filme === f)
    const mae = K.promptDaCenaKling4(ms[0].texto_longo_da_cena, estilo(ms[0].estilo), ms[0].cena_longa - 1, true)
    const r = Q.planosPorSecao({ prompts: [mae], stills: ['imagem-chave'], falas: [ms.map((_, i) => `fala${i}`).join(' ')], secoes: ms.map((m, i) => ({ voiceover: `fala${i}`, pexelsQuery: m.pista })), objetoConcreto: true })
    r.prompts.forEach((p, i) => { o[`${f} metade ${i + 1}`] = p })
  }
  return o
}

function problemas(t, antes) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  const env = Object.fromEntries(C.map((c) => [chave(c), c.texto_curto_enviado]))
  no(t['327b45f4 c4'] !== env['327b45f4 c4'].replace(` ${TELA}`, ''), `A2 327b45f4 c4: o museu ("a glass case displays") não pode ganhar tela: ${t['327b45f4 c4']}`)
  no(t['21fe3936 c3'] !== env['21fe3936 c3'].replace(VELHA, LIMPA), `A2 21fe3936 c3: o diorama de escritório leva folha limpa, não papel velho: ${t['21fe3936 c3']}`)
  no(t['c65451cf c1'] !== env['c65451cf c1'], `A2 c65451cf c1: o laptop continua com a tela: ${t['c65451cf c1']}`)
  no(t['90ef8301 c3'].includes(TELA), `A2 90ef8301 c3: a aurora ("a brilliant display of") não pode ganhar tela: ${t['90ef8301 c3']}`)
  no(!t['50a39117 c1'].includes(LIMPA) || t['50a39117 c1'].includes(VELHA), `A2 50a39117 c1: a mesa de escritório 3D leva folha limpa: ${t['50a39117 c1']}`)
  for (const k of ['8080f7e8 c2', '8080f7e8 c3']) no(!t[k].includes(VELHA), `A2 ${k}: o livro/mapa de 1965 (época) continua envelhecido: ${t[k]}`)
  for (const k of ['07a146d4 c1', '625707ac c3']) no(!t[k].includes(TELA), `A2 ${k}: a tela de verdade continua: ${t[k]}`)
  no(t['1d58094b c6'] !== VELHA.slice(0, -1).toLowerCase(), `A2 1d58094b c6: o pergaminho continua envelhecido: ${t['1d58094b c6']}`)
  no(t['007f5539 metade 2'] !== antes['007f5539 metade 2'].replace(` ${TELA}`, ''), `A2 007f5539 metade 2: o espelho (sem imagem-chave, sem tela no texto) não herda a tela: ${t['007f5539 metade 2']}`)
  for (const k of ['007f5539 metade 1', 'd02f83e9 metade 1', 'd02f83e9 metade 2']) no(t[k] !== antes[k], `A2 ${k}: metade com imagem-chave ou que cita a tela fica como antes: ${t[k]}`)
  for (const [k, s] of Object.entries(t)) if (!k.endsWith('c6')) no(Array.from(s).length > 512, `${k}: passou de 512`)
  return p
}

let falhas = 0
const show = (f) => execFileSync('git', ['show', `${ANTES}:${f}`], { encoding: 'utf8' })
const velho = { [SS]: show(SS), [QP]: show(QP) }
if (execFileSync('git', ['diff', '369b735a8', ANTES, '--', SS], { encoding: 'utf8' })) { console.error(`FAIL ${SS} mudou entre a main 369b735a8 e ${ANTES}`); falhas++ }
const antes = saidas(carrega(velho))
const a1 = []
for (const k of ['327b45f4 c4', '21fe3936 c3', 'c65451cf c1']) if (antes[k] !== C.find((c) => chave(c) === k).texto_curto_enviado) a1.push(`${k} não sai byte a byte como enviado`)
if (!antes['327b45f4 c4'].includes(TELA) || !antes['90ef8301 c3'].includes(TELA)) a1.push('o museu/a aurora não ganham a tela')
if (!antes['21fe3936 c3'].includes(VELHA) || !antes['50a39117 c1'].includes(VELHA)) a1.push('o escritório não ganha papel velho')
if (!antes['007f5539 metade 2'].includes(TELA)) a1.push('o espelho não herda a tela')
if (a1.length) { console.error(`FAIL A1 ${a1.join('; ')}`); falhas++ } else console.log('ok · A1 antes: os 3 planos byte a byte como enviados; museu e aurora com tela, escritório com papel velho, espelho com a tela herdada')

const fonte = lf(fs.readFileSync(SS, 'utf8')), fonteQ = lf(fs.readFileSync(QP, 'utf8'))
const atual = saidas(carrega())
const p = problemas(atual, antes)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log(`ok · A2 ${C.length} casos reais e 4 metades: tela só onde há tela, folha limpa no escritório, papel velho só na época e no pergaminho`)
for (const k of ['327b45f4 c4', '21fe3936 c3', '007f5539 metade 2']) console.log(`   ${k}\n     antes: ${antes[k]}\n     agora: ${atual[k]}`)

const desl = fonte.replace('export const SUPERFICIE_DO_OBJETO_0412: boolean = true', 'export const SUPERFICIE_DO_OBJETO_0412: boolean = false')
if (desl === fonte) { console.error('FAIL A3 chave não encontrada'); falhas++ } else {
  const d = saidas(carrega({ [SS]: desl }))
  const dif = Object.keys(antes).filter((k) => d[k] !== antes[k])
  if (dif.length) { console.error(`FAIL A3 chave desligada difere de antes: ${dif.join(', ')}`); falhas++ } else console.log(`ok · A3 chave desligada = antes byte a byte (${Object.keys(antes).length} saídas)`)
}

const MUTANTES = [
  [SS, 'volta à frase de antes', 'export const SUPERFICIE_DO_OBJETO_0412: boolean = true', 'export const SUPERFICIE_DO_OBJETO_0412: boolean = false'],
  [SS, '"display" solto volta a ser tela', 'tvs?|(?:digital', 'tvs?|displays?|(?:digital'],
  [SS, 'página sempre envelhece', '(PAGINA_0412.test(p) && PAPEL_VELHO_0412.test(p))', 'PAGINA_0412.test(p)'],
  [SS, 'página nunca envelhece', '(PAGINA_0412.test(p) && PAPEL_VELHO_0412.test(p))', 'false'],
  [SS, 'a época ("Period setting:") não conta como papel velho', '|\\bPeriod setting:/i', '/i'],
  [SS, 'o pergaminho sai do balde', 'PAGINA_ANTIGA_0412.test(p) || ', ''],
  [SS, 'a metade tira até a superfície que ela cita', 'if (doCorpo.has(f)) continue', ''],
  [QP, 'a metade herda a frase da cena-mãe', 'semSuperficieAlheia0412(p) : p', 'p : p'],
  [QP, 'a metade com imagem-chave também perde a frase', 'segunda[k] && !stills[k] ?', 'true ?'],
]
let mortos = 0
for (const [arq, nome, de, para] of MUTANTES) {
  const base = arq === SS ? fonte : fonteQ
  const m = base.replace(de, para)
  if (m === base) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let t
  try { t = saidas(carrega({ [arq]: m })) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  if (problemas(t, antes).length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
