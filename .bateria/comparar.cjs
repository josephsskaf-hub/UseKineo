// Vermelho novo = vermelho no código novo e verde (ou inexistente) no antigo. O resumo sai em avisos, que se leem sem login.
const fs = require('node:fs'), path = require('node:path'), pasta = process.argv[2]
const ler = (lado) => { const m = new Map(); for (let i = 0; i < 40; i++) { const f = path.join(pasta, `${lado}-${i}`, 'r.json'); if (fs.existsSync(f)) for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) m.set(x.t, x) } return m }
const novo = ler('novo'), base = ler('base'), total = JSON.parse(fs.readFileSync(path.join(__dirname, 'partes.json'), 'utf8')).flat()
const esc = (s) => s.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A'), folha = [process.argv[3] ?? ''], aviso = (titulo, s) => { folha.push(`\n## ${titulo}\n${s}`); console.log(`::notice title=${titulo}::${esc(s)}`) }
const ruim = (x) => x && (x.r === 'vermelho' || x.r === 'teto'), faltou = total.filter((t) => !novo.has(t) || (ruim(novo.get(t)) && !base.has(t))) // verde no novo não vai à base (25/12)
const novos = total.filter((t) => ruim(novo.get(t)) && !ruim(base.get(t))), dois = total.filter((t) => ruim(novo.get(t)) && ruim(base.get(t))), sarou = total.filter((t) => novo.has(t) && !ruim(novo.get(t)) && ruim(base.get(t)))
aviso('RESUMO', `total ${total.length} · verdes ${total.filter((t) => novo.get(t)?.r === 'verde').length} · novos ${novos.length} · vermelhos nos dois ${dois.length} · sararam ${sarou.length} · sem resultado ${faltou.length} · instaveis ${total.filter((t) => novo.get(t)?.instavel).length}`)
aviso('NOVOS', novos.join('\n') || 'nenhum'); aviso('NOS_DOIS', dois.join('\n') || 'nenhum'); aviso('SEM_RESULTADO', faltou.join('\n') || 'nenhum')
// Vermelho nos dois, mas com uma falha que a base não tinha.
const piorou = dois.map((t) => [t, (novo.get(t).falhas ?? []).filter((l) => !(base.get(t).falhas ?? []).includes(l))]).filter(([, l]) => l.length)
aviso('PIORARAM', piorou.map(([t, l]) => `${t}\n${l.slice(0, 12).map((x) => '   ' + x).join('\n')}`).join('\n') || 'nenhum')
// Lista com nome errado: o teste nem existe no codigo novo. Nao conta como aprovado.
const ausentes = total.filter((t) => novo.get(t)?.r === "ausente")
aviso("AUSENTES", ausentes.join("\n") || "nenhum")
for (const t of novos) aviso(t, novo.get(t).fim)
const tipos = path.join(pasta, 'tipos', 'tipos.txt') // 28/12: os erros de tipo, quando houver
if (fs.existsSync(tipos)) aviso('TIPOS', fs.readFileSync(tipos, 'utf8').split('\n').filter((l) => /error TS/.test(l)).slice(0, 30).join('\n') || 'sem texto')
const montagem = path.join(pasta, 'montagem', 'montagem.txt') // 29/12: o fim do texto da montagem que quebrou
if (fs.existsSync(montagem)) { const l = fs.readFileSync(montagem, 'utf8').split('\n').filter((x) => x.trim() && !/^\s*(?:[├└┌○●ƒ+]|Generating static pages)/u.test(x)); aviso('MONTAGEM', l.slice(-70).join('\n').slice(-9000)) }
// O veredito mora no resultado gravado no ramo. Falhar aqui mandava um e-mail do GitHub ao dono a cada bateria (30/12).
fs.writeFileSync(path.join(__dirname, 'resultado.txt'), folha.join('\n') + '\n')
