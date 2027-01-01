// KINEO-ARGENTINA-0411 [fundador 04/11: "libera pra argentina o trial"] + KINEO-PAISES-5-0411 [fundador 04/11: "libera os 5 países"] — guardião: executa a régua real e mutante fica vermelho.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }
const ARQ = 'lib/freeFilmPolicy.ts'
const F = createOfflineLoader()(ARQ)
const semLinha = (pais) => createOfflineLoader({ source: (rel, t) => (rel === ARQ ? t.split(/\r?\n/).filter((l) => !l.trim().startsWith(`'${pais}',`)).join('\n') : t) })(ARQ)
checa('Argentina segue na lista de quem já tem conta', F.filmeGratisPermitido('AR') && F.filmeGratisPermitido('ar') && F.paisDaListaConfirmado('AR') === 'AR')
for (const p of ['ZA', 'TR', 'MX', 'MY', 'PR']) checa(`${p} segue na lista de quem já tem conta`, F.filmeGratisPermitido(p) && F.paisDaListaConfirmado(p) === p)
checa('quem estava fora continua fora', ['CL', 'CO', 'PE', 'UY', 'IN', 'PK', 'EG', 'UA', 'KZ', 'RS', 'CR', 'PA'].every((c) => !F.filmeGratisPermitido(c)))
checa('Brasil continua dentro', F.filmeGratisPermitido('BR'))
checa('lista sem repetidos', new Set(F.PAISES_FILME_GRATIS).size === F.PAISES_FILME_GRATIS.length)
// KINEO-PAISES-FECHO-0101 [fundador 01/01/2027] — conta NOVA destes quatro não recebe mais o filme; quem já tem conta mantém tudo (as linhas acima).
const SAIRAM = ['AR', 'TR', 'MX', 'MY']
const fechou = (M) => SAIRAM.every((p) => !M.filmeGratisParaContaNova(p) && !M.filmeGratisParaContaNova(p.toLowerCase()) && !M.PAISES_FILME_GRATIS_CONTA_NOVA.includes(p))
  && SAIRAM.every((p) => M.paisDeContaNovaConfirmado(p) === null) && M.paisDeContaNovaConfirmado('us') === 'US' && [null, 'XX', 'IN'].every((p) => M.paisDeContaNovaConfirmado(p) === null)
  && ['US', 'DE', 'BR', 'ZA', 'PR', null, 'XX'].every((p) => M.filmeGratisParaContaNova(p)) && !M.filmeGratisParaContaNova('IN') && M.filmeGratisParaContaNova('AR', 'todos')
checa('conta nova da Argentina, Turquia, México e Malásia não recebe; os outros recebem', fechou(F))
for (const p of SAIRAM) checa(`mutante que devolve ${p} à conta nova fica vermelho`, !fechou(createOfflineLoader({ source: (rel, t) => (rel === ARQ ? t.replace(/(SEM_FILME_PARA_CONTA_NOVA_0101: readonly string\[\] = \[)([^\]]+)/, (_, a, b) => a + b.split(',').filter((x) => !x.includes(p)).join(',')) : t) })(ARQ)))
for (const [arq, usa] of [['lib/reverseTrial.ts', 'if (!filmeGratisParaContaNova('], ['app/api/geo/route.ts', ': filmeGratisParaContaNova('], ['app/for-creators/page.tsx', 'freeFilm={filmeGratisParaContaNova('], ['app/free-ai-shorts-generator/page.tsx', '? filmeGratisParaContaNova(']]) {
  const t = fs.readFileSync(arq, 'utf8')
  checa(`${arq} pergunta pela conta nova`, t.includes(usa) && !/filmeGratisPermitido\(/.test(t.replace(/^\s*(\/\/|\*).*$/gm, '')))
}
const editor = fs.readFileSync('app/create/[tab]/page.tsx', 'utf8')
checa('editor: o visitante lê a regra da conta nova nas duas abas; quem entrou segue com a de antes', editor.includes('(loggedIn ? paisDaListaConfirmado : paisDeContaNovaConfirmado)(paisDoRequest(headers()))') && editor.includes("gratisNoPais={!loggedIn &&") && (editor.match(/paisDeContaNovaConfirmado\(paisDoRequest/g) ?? []).length === 1)
for (const arq of ['lib/free15GateServer.ts', 'lib/kling4TrialAvailability.ts', 'lib/freeWeeklyFilm.ts']) checa(`${arq} segue com a lista de quem já tem conta`, !fs.readFileSync(arq, 'utf8').includes('ContaNova'))
const fonte = fs.readFileSync(ARQ, 'utf8')
checa('cada país em uma linha só, reversível', ['AR', 'ZA', 'TR', 'MX', 'MY', 'PR'].every((p) => (fonte.match(new RegExp(`^\\s*'${p}',`, 'gm')) ?? []).length === 1))
checa('mutante sem a linha fica vermelho', !semLinha('AR').filmeGratisPermitido('AR'))
const semMx = semLinha('MX')
checa('apagar a linha de um país do teste reverte só ele', !semMx.filmeGratisPermitido('MX') && semMx.filmeGratisPermitido('TR'))
console.log(falhas ? falhas + ' falha(s)' : 'tudo verde')
process.exit(falhas ? 1 : 0)
