#!/usr/bin/env node
// KINEO-ACAO-DA-METADE-2312 — filme com ficha: a metade de cena que iria ao motor só com a etiqueta de busca leva a ação que o descritor já escreveu.
//   A · a base reproduz o defeito ("Main subject of this shot: …, shown in motion.").
//   B · com a ação pronta: quem, fazendo o quê, onde; mesma ficha e proteção; até 430; nunca frase aberta.
//   C · o que não muda: sem ação pronta, metade que já leva a ação da cena-mãe, cena de uma seção, caminho novo (descricao).
//   D · guardas: modo sem rosto, nome de terceiro, checagem que falha, contagem errada, motivos, filme sem gente ou só de bichos, desligado.
//   E · a rota: só depois da volta por ficha/rosto, antes do envio, com prazo e com a versão no claim.
// Casos inventados para o teste. Offline, sem custo. Rodar: node scripts/test-acao-da-metade-2312.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const BASE = '555369814', QP = 'lib/kling4QuatroPlanos.ts'
let falhas = 0, n = 0
const ok = (nome, c, extra = '') => { n++; if (!c) falhas++; console.log(`${c ? 'ok  ' : 'FALHA'} ${nome}${c || !extra ? '' : ` → ${extra}`}`) }
const env = { OPENAI_API_KEY: 'offline' }
const L = createOfflineLoader({ env }), V = createOfflineLoader({ env, source: (p, s) => (p.replace(/\\/g, '/').endsWith(QP) ? execFileSync('git', ['show', `${BASE}:${QP}`], { encoding: 'utf8' }) : s) })
const N = L(QP), B = V(QP), P = L('lib/kling4PlanoDaFala1911.ts')

const FIM = 'no readable text, letters, numbers, labels or signage Mouth closed, no speaking.'
const FICHA = 'Identity: Otto, an old lighthouse keeper with a grey beard and a yellow raincoat; a real person filmed in photorealistic live action.'
const cenas = [`Photoreal film. ${FICHA} Otto climbs the stairs of the lighthouse with a lantern. ${FIM}`, `Photoreal film. ${FICHA} Otto looks at the empty sea from the balcony. ${FIM}`, `Photoreal film. ${FICHA} Otto closes the iron door. ${FIM}`]
const secoes = [
  { voiceover: 'Otto climbed the lighthouse every night.', pexelsQuery: 'lighthouse stairs lantern' },
  { voiceover: 'One night a stranger knocked.', pexelsQuery: 'old wooden door' },
  { voiceover: 'She gave him a wet map.', pexelsQuery: 'paper closeup' },
  { voiceover: 'He never opened the door again.', pexelsQuery: 'iron door' },
]
const falas = [secoes[0].voiceover, `${secoes[1].voiceover} ${secoes[2].voiceover}`, secoes[3].voiceover]
const ACOES = [null, 'A woman in a soaked coat knocks on the wooden door of the lighthouse at night.', 'Otto takes a dripping map from the woman at the open door.', null]
const planos = (m, ss) => m.planosPorSecao({ prompts: cenas, stills: ['a', 'b', 'c'], falas, secoes: ss, objetoConcreto: true })
const comAcao = secoes.map((s, i) => ({ ...s, acaoPronta: ACOES[i] }))
const cru = /Main subject of this shot: [^.]+, shown in motion\./, cp = (s) => Array.from(s).length

const antes = planos(B, comAcao), semAcao = planos(N, secoes), depois = planos(N, comAcao)
ok('A base: as duas metades vão só com a etiqueta', cru.test(antes.prompts[1]) && cru.test(antes.prompts[2]), antes.prompts[1])
for (const k of [1, 2]) {
  ok(`B plano ${k + 1}: leva a ação da própria seção`, depois.prompts[k].includes(ACOES[k]) && !cru.test(depois.prompts[k]), depois.prompts[k])
  ok(`B plano ${k + 1}: mesma ficha e mesma proteção, até ${N.PLANO_DA_FALA_TETO}`, depois.prompts[k].includes('Identity: Otto') && depois.prompts[k].endsWith(FIM) && cp(depois.prompts[k]) <= N.PLANO_DA_FALA_TETO, `${cp(depois.prompts[k])}`)
}
const longa = comAcao.map((s, i) => (i === 1 ? { ...s, acaoPronta: `${ACOES[1]} ${'The rain keeps falling over the rocks and the waves hit the tower again and again while the light turns. '.repeat(3)}` } : s))
const pl = planos(N, longa).prompts[1]
ok('B ação longa: cortada em fim de frase, dentro do teto', pl.includes(ACOES[1]) && cp(pl) <= N.PLANO_DA_FALA_TETO && pl.endsWith(FIM) && !/\b(?:the|and|over|while)\. /.test(pl), pl)
const umaSo = comAcao.map((s, i) => (i === 1 ? { ...s, acaoPronta: `A woman ${'walks and walks over the wet rocks '.repeat(14)}toward the door` } : s))
ok('B ação que não cabe em frase inteira: a metade de hoje', planos(N, umaSo).prompts[1] === semAcao.prompts[1])
ok('C sem ação pronta: byte a byte a base', JSON.stringify(semAcao) === JSON.stringify(planos(B, secoes)))
ok('C cenas de uma seção só: iguais', depois.prompts[0] === antes.prompts[0] && depois.prompts[3] === antes.prompts[3])
ok('C falas, imagens e grupos: iguais', JSON.stringify([depois.falas, depois.stills, depois.grupos]) === JSON.stringify([antes.falas, antes.stills, antes.grupos]))
const mae = cenas.map((c, i) => (i === 1 ? `Photoreal film. ${FICHA} A woman knocks on the old wooden door of the lighthouse. ${FIM}` : c))
const comMae = (m, ss) => m.planosPorSecao({ prompts: mae, stills: [null, null, null], falas, secoes: ss, objetoConcreto: true }).prompts[1]
ok('C metade que já leva a ação da cena-mãe: igual', comMae(N, comAcao) === comMae(B, secoes) && !cru.test(comMae(B, secoes)), comMae(B, secoes))
const comDesc = comAcao.map((s, i) => ({ ...s, descricao: ACOES[i] ?? 'Otto stands by the lamp of the lighthouse.' }))
ok('C caminho novo (descrição): igual', JSON.stringify(planos(N, comDesc)) === JSON.stringify(planos(B, comDesc)))
const reescrita = N.planosPorSecao({ prompts: cenas, stills: ['a', 'b', 'c'], falas: [falas[0], 'One night a stranger knocked twice. She gave him a wet old map.', falas[2]], secoes: comAcao, objetoConcreto: true })
ok('B fala encurtada pelo encaixe: a ação chega também', reescrita && reescrita.prompts[1].includes(ACOES[1]) && reescrita.prompts[2].includes(ACOES[2]))

const nenhum = async () => []
const pega = (o) => P.acoesDasMetades2312({ descricoes: ACOES.map((a) => a ?? 'Otto stands by the lamp of the lighthouse.'), nSecoes: 4, semRosto: false, nomes: nenhum, ...o })
ok('D normal: uma ação por seção', (await pega({})).every(Boolean))
ok('D nome de terceiro: só aquela seção fica como hoje', JSON.stringify((await pega({ nomes: async () => [2] })).map(Boolean)) === '[true,true,false,true]')
ok('D checagem falhou, lançou ou contagem errada: nenhuma', [await pega({ nomes: async () => null }), await pega({ nomes: async () => { throw new Error('x') } }), await pega({ nSecoes: 3 }), await pega({ descricoes: null })].every((r) => r.every((x) => x === null)))
let lidos = null
await pega({ nomes: async (ps) => { lidos = ps; return [] } })
ok('D a checagem de nome lê a ação inteira', lidos.every((p, i) => !ACOES[i] || P.acaoDoPlano(p).includes(ACOES[i].slice(0, 30))), JSON.stringify(lidos))
const sr = await pega({ semRosto: true, descricoes: ['She smiles at the camera in the kitchen.', 'Waves hit the tall tower at night.', null, null] })
ok('D modo sem rosto: rosto não entra, objeto entra', sr[0] === null && sr[1] === 'Waves hit the tall tower at night.', JSON.stringify(sr))
ok('D motivos', P.acaoDaMetadeVale('com_ficha') && P.acaoDaMetadeVale('sem_rosto_com_rosto') && !P.acaoDaMetadeVale('nome_persistiu') && !P.acaoDaMetadeVale('prazo_do_descritor') && !P.acaoDaMetadeVale(null))
ok('D filme sem gente ou só de bichos, e desligado: não vale', !P.acaoDaMetadeVale('com_ficha', { semGente: true }) && !P.acaoDaMetadeVale('com_ficha', { soBichos: true }) && !P.acaoDaMetadeVale('com_ficha', {}, false))
ok('D ligado para todas; a chave antiga segue off', P.ACAO_DA_METADE_2312 === true && P.PLANO_DA_FALA_COM_FICHA_0312 === 'off')

const R = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8')
const i = R.indexOf('acaoDaMetadeVale(rastro1911.motivo'), bloco = R.slice(i, R.indexOf('/* prazo ou erro: as metades de hoje */', i))
ok('E depois da volta por ficha e antes do envio', i > R.indexOf("voltaAoHoje1911('com_ficha')") && i < R.indexOf('const revisarA2DoFilme') && i > 0)
ok('E reaproveita a descrição, com prazo; nenhuma descrição nova', bloco.includes('prazo1911.corrida(descricoesDasSecoesK4, ACAO_DA_METADE_ESPERA_MS)') && bloco.includes('ACAO_DA_METADE_NOMES_MS') && !bloco.includes('generateCinematicDescriptions'))
ok('E a versão vai ao claim', bloco.includes('rastro1911.versao = ') && R.includes('plano_da_fala: rastro1911'))
console.log(`${n - falhas}/${n}`)
process.exit(falhas ? 1 : 0)
