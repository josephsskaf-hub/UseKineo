// Quem vem de Cartoons encontra os cartoons no login; quem vem de Films encontra os filmes; sem origem, os dois, começando por
// filme. Executa lib/authVitrine.ts e os dois leitores de rascunho, com armazenamento de mentira.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0, falhas = 0
const checa = (nome, c) => { if (c) ok++; else { falhas++; console.error('FALHA ' + nome) } }
const LIB = 'lib/authVitrine.ts'

function regras(V) {
  const r = []
  const tipos = o => V.cenasDaEntrada(o).map(c => c.tipo).join()
  r.push(['cartoons: só as quatro de cartoon', tipos('cartoon') === 'cartoon,cartoon,cartoon,cartoon'])
  r.push(['filmes: só as quatro de filme', tipos('film') === 'film,film,film,film'])
  r.push(['sem origem: alterna, começando por filme', tipos(null) === 'film,cartoon,film,cartoon,film,cartoon,film,cartoon' && new Set(V.cenasDaEntrada(null).map(c => c.nome)).size === 8])
  for (const [caminho, tipo] of [
    ['/create/cartoon', 'cartoon'], ['/create/cartoon?draft=abc&step=2', 'cartoon'], ['/kids-cartoon', 'cartoon'], ['/es/create/cartoon', 'cartoon'],
    ['/create/film?draft=abc#x', 'film'], ['/studio/create', 'film'], ['/generate', 'film'], ['/film-60', 'film'],
    ['/', null], ['/library', null], ['/create/clip', null], ['/create/cartoonish', null], ['/studios', null], ['', null], [null, null], [undefined, null],
    ['https://outro.exemplo/create/cartoon', null], ['//outro.exemplo/create/cartoon', null],
  ]) r.push(['caminho ' + caminho + ' → ' + tipo, V.tipoDoCaminho(caminho) === tipo])
  const O = V.origemDaEntrada
  r.push(['o destino manda mais que a página', O({ destino: '/create/film', pagina: '/create/cartoon', rascunho: 'cartoon' }) === 'film'])
  r.push(['a página manda mais que o rascunho', O({ destino: '/library', pagina: '/create/cartoon', rascunho: 'film' }) === 'cartoon'])
  r.push(['o rascunho vale quando o resto não diz', O({ destino: '/library', pagina: '/', rascunho: 'cartoon' }) === 'cartoon'])
  r.push(['sem nada: origem desconhecida', O({}) === null])
  return r
}
for (const [nome, c] of regras(createOfflineLoader()(LIB))) checa(nome, c)

// Os rascunhos: só a presença conta, vencido e de quem tem conta não contam, e armazenamento bloqueado não derruba a tela.
const caixa = itens => { const s = { ...itens }; Object.defineProperty(s, 'getItem', { value: k => s[k] ?? null }); return s }
const comRascunho = (localStorage, sessionStorage, arquivo, funcao) => createOfflineLoader({ globals: { localStorage, sessionStorage } })(arquivo)[funcao]()
const CARTOON = ['lib/kidsCartoon/cartoonReturnDraft.ts', 'temCartoonDeVisitante'], FILME = ['lib/create/publicEditor.ts', 'temFilmeDeVisitante']
const fonteCartoon = fs.readFileSync('lib/kidsCartoon/cartoonReturnDraft.ts', 'utf8'), fonteFilme = fs.readFileSync('lib/create/publicEditor.ts', 'utf8')
const chaveCartoon = fonteCartoon.match(/const prefix = '([^']+)'/)?.[1], chaveFilme = fonteFilme.match(/const prefix = '([^']+)'/)?.[1]
checa('os dois prefixos continuam no código', chaveCartoon && chaveFilme)
const agora = Date.now(), vazio = caixa({})
const cartoon = (ator, expires) => comRascunho(vazio, caixa({ [chaveCartoon + JSON.stringify([ator, 'ref'])]: JSON.stringify({ expires }) }), ...CARTOON)
checa('cartoon de visitante guardado conta', cartoon(null, agora + 60_000) === true)
checa('cartoon vencido não conta', cartoon(null, agora - 1) === false)
checa('cartoon de quem tem conta não conta', cartoon('alguem', agora + 60_000) === false)
const filme = (valor, naAba) => { const s = caixa({ [chaveFilme + 'x']: JSON.stringify(valor) }); return comRascunho(naAba ? vazio : s, naAba ? s : vazio, ...FILME) }
checa('filme de visitante guardado conta, no navegador ou na aba', filme({ at: agora - 1000 }) === true && filme({ at: agora - 1000 }, true) === true)
checa('filme de mais de 2 h não conta', filme({ at: agora - 3 * 3600_000 }) === false)
checa('filme de quem tem conta não conta', filme({ at: agora - 1000, homeOwner: 'alguem' }) === false)
const bloqueado = new Proxy({}, { ownKeys() { throw new Error('bloqueado') }, get() { throw new Error('bloqueado') } })
checa('armazenamento bloqueado: nada, sem erro', comRascunho(bloqueado, bloqueado, ...CARTOON) === false && comRascunho(bloqueado, bloqueado, ...FILME) === false)

// A tela só usa o que o login já recebe: destino, página de onde abriu e rascunho. Nada de anúncio, robô ou navegador.
const tela = fs.readFileSync('components/auth/AuthVitrine.tsx', 'utf8')
const lidos = [...tela.matchAll(/busca\.get\('([^']+)'\)/g)].map(m => m[1])
checa('nenhum parâmetro novo na busca', lidos.join() === 'redirect,next,prompt')
checa('não depende de anúncio, robô ou navegador', !/utm_|gclid|fbclid|userAgent|navigator\./.test(tela))

const MUTANTES = [
  ['cartoons mostram filmes', 'cena.tipo === origem', 'cena.tipo !== origem'],
  ['sem origem começa por cartoon', '[filme, cartoons[i]]', '[cartoons[i], filme]'],
  ['rascunho passa na frente do destino', 'tipoDoCaminho(destino) ?? tipoDoCaminho(pagina) ?? rascunho', 'rascunho ?? tipoDoCaminho(destino) ?? tipoDoCaminho(pagina)'],
  ['endereço de fora passa a contar', 'normalizeInternalRedirect(caminho)?', "caminho?.replace(/^(https:)?\\/\\/[^/]+/, '')"],
]
for (const [nome, de, para] of MUTANTES) {
  let aplicou = false
  const V = createOfflineLoader({ source: (rel, t) => { if (rel !== LIB) return t; aplicou = t.includes(de); return t.replace(de, () => para) } })(LIB)
  const vermelho = regras(V).some(([, c]) => !c)
  checa('mutante: ' + nome, aplicou && vermelho)
}
console.log(`test-login-cenas-2312: ${ok} ok, ${falhas} falha(s)`)
process.exit(falhas ? 1 : 0)
