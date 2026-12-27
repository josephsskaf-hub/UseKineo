// KINEO-FOLHA-PAGANTE-0311 [TRAVA 8.2 — fundador 03/11 "universalizar"; Canal do Revisor: Rick, 3ª troca de personagem] — guardião.
// Caso: gapozweb (anual) 03/11 14:53 BRT, Seedance pago 60→90 s, "Roland Pernicus Oznard, a gruff old man with shoulder-length
// gray-brown hair" → ~7 Rolands diferentes (nota 4,5). Nenhum cinematic_character_sheet (a folha era só interna / grátis 15 s) e o
// crítico do still reprovou 6 cenas em modo log_only (regeracoes 0). Prova:
//   (A) a decisão REAL (decidirPersonagem, executada) liga a folha para o pagante nas regras de sempre e respeita [faceless]/Estrela/motor;
//   (B) a rota liga a folha do pagante DEPOIS de isPaidUser e ANTES do casting/folha (os dois leitores de qualidadeFilme.gerarFolha);
//   (C) o crítico do still fica em 'enforce' para pagante com personagem (grátis 15 s continua enforce; o resto continua log_only);
//   (M) mutantes ficam vermelhos.
import fs from 'node:fs'
import { semH3Letreiro0611 } from './test-support/desfaz-h3-letreiro-0611.mjs' // KINEO-H3-LETREIRO-0611
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { execFileSync } from 'node:child_process'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const F = createOfflineLoader({ globals: { AbortController, setTimeout: () => 0, clearTimeout() {} } })('lib/cinematic/folhaDePersonagem.ts')
const base = { interna: true, pedido: ['personagem'], engine: 'seedance', anchorEnabled: true, estrelaAtiva: false, tagFaceless: false }
checa('A pagante no Seedance ganha a folha', F.decidirPersonagem(base).ativo === true)
checa('A Kling 2.5 e Veo também', F.decidirPersonagem({ ...base, engine: 'kling' }).ativo && F.decidirPersonagem({ ...base, engine: 'veo' }).ativo)
checa('A [faceless], Estrela, âncora desligada e motor fora continuam sem folha', !F.decidirPersonagem({ ...base, tagFaceless: true }).ativo && !F.decidirPersonagem({ ...base, estrelaAtiva: true }).ativo && !F.decidirPersonagem({ ...base, anchorEnabled: false }).ativo && !F.decidirPersonagem({ ...base, engine: 'hollywood' }).ativo)

function provasRota(r, atual = false) {
  const erros = []
  const LIGA = "if (isPaidUser && !qualidadeFilme.gerarFolha && decidirPersonagem({ interna: true, pedido: ['personagem'], engine: body.engine, anchorEnabled: CINEMATIC_ANCHOR_ENABLED, estrelaAtiva, tagFaceless: tagFacelessPresente }).ativo) qualidadeFilme.gerarFolha = true"
  const iPago = r.indexOf('const isPaidUser = profile?.has_paid === true || PAID_PLANS.has(planVal)'), iLiga = r.indexOf(LIGA)
  const iCasting = r.indexOf('qualidadeFilme.gerarFolha ? await elencoComCastingAjuste(prompt, elencoDoPedido)')
  const iFiltro = r.indexOf('const elencoDaFolha1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311)')
  const iFolha = r.indexOf(atual ? 'if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDaFolha1311.length > 0)' : 'if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDoAjuste.length > 0)')
  if (atual && !(iFiltro > iCasting && iFolha > iFiltro && r.indexOf('const elencoP = elencoDaFolha1311', iFolha) > iFolha)) erros.push('B a folha deve usar o elenco sem fichas cortadas')
  if (!(iPago > 0 && iLiga > iPago)) erros.push('B a folha do pagante não é ligada depois de isPaidUser')
  if (!(iCasting > iLiga && iFolha > iLiga)) erros.push('B a folha do pagante não vem antes do casting e da folha')
  if (atual) {
    const modo = r.indexOf("const criticoModo = modoDoCriticoDoStill(undefined, 'enforce')")
    if (modo <= iCasting || !r.includes("const criticoFilme = criticoModo === 'off' ? null : novoFilmeDoCritico(criticoModo,")) erros.push('C o crítico de todos os filmes deve continuar em enforce')
  } else if (!r.includes("modoDoCriticoDoStill(undefined, seedanceShortFilm || (isPaidUser && personagemElenco.elenco.length > 0) ? 'enforce' : 'log_only')")) erros.push('C o crítico não refaz para o pagante com personagem')
  return erros
}
// Em 06/11 o crítico foi estendido a todos os filmes. A folha passou
// a excluir fichas cortadas. O recibo de novembro permanece obrigatório
// contra a rota exata daquela entrega, em paralelo à prova da rota atual.
const revisao = 'd85909699f81eb076e51b0ca6f8db20cd2f84a5f'
const historico = rev => lf(execFileSync('git', ['show', rev + ':' + ROTA], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }))
const rota = lf(semH3Letreiro0611(historico(revisao), ROTA))
checa('o recibo do crítico recompõe o arquivo anterior inteiro', rota === historico(revisao + '^'))
const e = provasRota(rota)
checa(`B/C a rota liga a folha e o crítico do pagante${e.length ? ': ' + e.join(' · ') : ''}`, e.length === 0)
const MUTANTES = [
  ['sem a folha do pagante', (s) => s.replace(') qualidadeFilme.gerarFolha = true // KINEO-FOLHA-PAGANTE-0311', ') void 0 // KINEO-FOLHA-PAGANTE-0311').replace('if (isPaidUser && !qualidadeFilme.gerarFolha', 'if (false && !qualidadeFilme.gerarFolha')],
  ['crítico volta a log_only no pago', (s) => s.replace("seedanceShortFilm || (isPaidUser && personagemElenco.elenco.length > 0) ? 'enforce'", "seedanceShortFilm ? 'enforce'")],
]
for (const [nome, fn] of MUTANTES) {
  const m = fn(rota)
  checa(`mutante "${nome}" fica vermelho`, m !== rota && provasRota(m).length > 0)
}
const atual = lf(fs.readFileSync(ROTA, 'utf8'))
const errosHoje = provasRota(atual, true)
checa('B/C regra vigente: folha para pagante e crítico para todos ' + errosHoje.join(' · '), errosHoje.length === 0)
for (const [nome, fn] of [
  MUTANTES[0],
  ['crítico atual vira log_only', s => s.replace("const criticoModo = modoDoCriticoDoStill(undefined, 'enforce')", "const criticoModo = modoDoCriticoDoStill(undefined, 'log_only')")],
  ['folha ignora a exclusão de fichas cortadas', s => s.replace('const elencoP = elencoDaFolha1311', 'const elencoP = elencoDoAjuste')],
]) {
  const m = fn(atual)
  checa('mutante atual "' + nome + '" fica vermelho', m !== atual && provasRota(m, true).length > 0)
}
console.log(`\n${ok} ok, ${falhas.length} falha(s)`)
process.exit(falhas.length ? 1 : 0)
