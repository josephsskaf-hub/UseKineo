// põe as duas perguntas da opção no código baixado, só para a foto
import fs from 'node:fs'
const O = JSON.parse(fs.readFileSync(new URL('./opcoes.json', import.meta.url), 'utf8'))[process.argv[2]], f = 'lib/home/homeZeroCenas.ts'; let t = fs.readFileSync(f, 'utf8')
for (const [cena, frase] of Object.entries(O)) { const re = new RegExp("comPergunta\\('" + cena + "', '[^']*'\\)"); if (!re.test(t)) throw new Error(cena); t = t.replace(re, () => "comPergunta('" + cena + "', '" + frase + "')") }
fs.writeFileSync(f, t); console.log(O)
