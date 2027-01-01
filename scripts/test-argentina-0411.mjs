// KINEO-ARGENTINA-0411 [fundador 04/11: "libera pra argentina o trial"] + KINEO-PAISES-5-0411 [fundador 04/11: "libera os 5 países"] — guardião: executa a régua real e mutante fica vermelho.
// KINEO-PAISES-FECHO-0101 [fundador 01/01/2027]: o teste fechou. Turquia, México, Argentina e Malásia saíram; África do Sul, Porto Rico e Brasil ficaram.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }
const ARQ = 'lib/freeFilmPolicy.ts'
const F = createOfflineLoader()(ARQ)
const semLinha = (pais) => createOfflineLoader({ source: (rel, t) => (rel === ARQ ? t.split(/\r?\n/).filter((l) => !l.trim().startsWith(`'${pais}',`)).join('\n') : t) })(ARQ)
const comLinha = (pais) => createOfflineLoader({ source: (rel, t) => (rel === ARQ ? t.replace("  'ZA', //", `  '${pais}',\n  'ZA', //`) : t) })(ARQ)
const SAIRAM = ['AR', 'TR', 'MX', 'MY']
const fechou = (M) => SAIRAM.every((p) => !M.filmeGratisPermitido(p) && !M.filmeGratisPermitido(p.toLowerCase()) && M.paisDaListaConfirmado(p) === null)
checa('Argentina, Turquia, México e Malásia não recebem mais o filme grátis', fechou(F))
for (const p of ['ZA', 'PR', 'BR']) checa(`${p} recebe o trial e a cota semanal`, F.filmeGratisPermitido(p) && F.paisDaListaConfirmado(p) === p)
checa('quem estava fora continua fora', ['CL', 'CO', 'PE', 'UY', 'IN', 'PK', 'EG', 'UA', 'KZ', 'RS', 'CR', 'PA', ...SAIRAM].every((c) => !F.filmeGratisPermitido(c)))
checa('Brasil continua dentro', F.filmeGratisPermitido('BR'))
checa('lista sem repetidos', new Set(F.PAISES_FILME_GRATIS).size === F.PAISES_FILME_GRATIS.length)
const fonte = fs.readFileSync(ARQ, 'utf8')
checa('cada país em uma linha só, reversível', ['ZA', 'PR', 'BR'].every((p) => (fonte.match(new RegExp(`^\\s*'${p}',`, 'gm')) ?? []).length === 1))
for (const p of SAIRAM) checa(`mutante que devolve ${p} fica vermelho`, !fechou(comLinha(p)))
const semZa = semLinha('ZA')
checa('apagar a linha de um país reverte só ele', !semZa.filmeGratisPermitido('ZA') && semZa.filmeGratisPermitido('PR'))
console.log(falhas ? falhas + ' falha(s)' : 'tudo verde')
process.exit(falhas ? 1 : 0)
