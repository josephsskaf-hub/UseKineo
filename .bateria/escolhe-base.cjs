// node escolhe-base.cjs <pasta das partes> <parte> <de quantas> <partes.json> — só os testes vermelhos no código novo vão à base, divididos pelo tempo que levaram.
const fs = require('node:fs'), path = require('node:path'), [, , pasta, parte, quantas, saida] = process.argv, N = Number(quantas), todos = []
for (let i = 0; i < 40; i++) { const f = path.join(pasta, 'novo-' + i, 'r.json'); if (fs.existsSync(f)) todos.push(...JSON.parse(fs.readFileSync(f, 'utf8'))) }
const vermelhos = todos.filter((x) => x.r === 'vermelho' || x.r === 'teto').sort((a, b) => b.s - a.s || (a.t < b.t ? -1 : 1)), partes = Array.from({ length: N }, () => ({ s: 0, t: [] }))
for (const x of vermelhos) { const p = partes.reduce((a, b) => (b.s < a.s ? b : a)); p.t.push(x.t); p.s += x.s + 1 }
fs.writeFileSync(saida, JSON.stringify([partes[Number(parte)].t])); console.log('vermelhos no novo:', vermelhos.length, '· nesta parte:', partes[Number(parte)].t.length)
