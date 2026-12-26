// Um teste por vez, na pasta do código. Vermelho roda de novo uma vez. Grava uma linha por teste.
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path')
const [, , dir, parte, saida, tsx] = process.argv
const linhas = []
for (const l of JSON.parse(fs.readFileSync(path.join(__dirname, 'partes.json'), 'utf8'))[Number(parte)]) {
  const [t, ...resto] = l.split(/\s+/), args = t === 'node' ? resto : [tsx, 'scripts/' + t, ...resto], arquivo = t === 'node' ? resto[0] : 'scripts/' + t
  if (!fs.existsSync(path.join(dir, arquivo))) { linhas.push({ t: l, r: 'ausente', s: 0, fim: '' }); continue }
  const uma = () => {
    const i = Date.now(), p = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: Number(process.env.TETO_MS ?? 420_000), killSignal: 'SIGKILL', maxBuffer: 64 << 20 })
    const tudo = (p.stdout || '') + '\n' + (p.stderr || '')
    // As linhas que dizem o que falhou, sem número solto: servem para ver se um teste já vermelho piorou.
    const falhas = [...new Set(tudo.split('\n').filter((l) => /✗|✖|❌|FALH|\bFAIL|not ok|AssertionError|\w*Error:/.test(l)).map((l) => l.trim().replace(/(\/tmp\/[A-Za-z0-9-]*-)[A-Za-z0-9]{6}(?=[\/"' ]|$)/g, '$1*').replace(/\d+(\.\d+)?/g, '#').replace(/\/\S*\/UseKineo\//g, '').slice(0, 220)))].slice(0, 300)
    return { falhas, r: p.error?.code === 'ETIMEDOUT' ? 'teto' : p.status === 0 ? 'verde' : 'vermelho', s: Math.round((Date.now() - i) / 100) / 10, fim: ((p.stdout || '') + '\n' + (p.stderr || '')).trim().split('\n').slice(-25).join('\n').slice(-3000) }
  }
  let x = uma()
  if (x.r === 'vermelho') { const y = uma(); x = y.r === 'verde' ? { ...y, instavel: true } : y }
  linhas.push({ t: l, ...x }); console.log(x.r, x.s, l)
  spawnSync('git', ['checkout', '--', '.'], { cwd: dir }) // teste que deixou arquivo mexido não contamina o próximo
}
fs.writeFileSync(saida, JSON.stringify(linhas))
