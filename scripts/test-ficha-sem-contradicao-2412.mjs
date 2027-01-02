// KINEO-FICHA-SEM-CONTRADICAO-2412 — guardião. OFFLINE: executa o módulo real, sem rede, sem banco, sem gasto.
// Os casos têm a FORMA dos filmes medidos em 24/12 com nomes e histórias inventados aqui (nada de cliente).
// Prova: cada forma do erro é corrigida; o que está certo fica byte a byte; 'off' desliga; e a rota liga as duas chamadas.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/fichaSemContradicao2412.ts'
const carrega = createOfflineLoader({ globals: {} })
const M = carrega(MOD)
const C = carrega('lib/cinematic/elencoCanonico0112.ts')
let ok = 0, ruim = 0
const prova = (nome, cond, visto = '') => { if (cond) ok++; else { ruim++; console.error(`  FALHOU: ${nome}${visto ? `\n     viu: ${visto}` : ''}`) } }

const REAL = '; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing'
const ficha = (nome, canonica, x = {}) => ({ nome, nucleo: nome.split(' ').pop(), tipo: 'humano', canonica: canonica + REAL, origem: 'modelo', protagonista: true, genero: null, ...x })
const mulher30 = (n) => `${n}, a woman in her early thirties with short reddish hair and freckles. She has a slender build and wears a grey wool coat with a black scarf`
const homem30 = (n) => `${n}, a man in their early thirties with curly black hair, narrow face and sharp eyes, wearing a grey wool coat and a black scarf`
const roda = (f, texto) => M.elencoSemContradicao2412([f], texto)
const canon = (f, texto) => roda(f, texto).elenco[0].canonica
const igual = (nome, f, texto) => { const r = roda(f, texto); prova(nome, r.elenco[0] === f && !r.trocas.length, r.elenco[0].canonica) }

// 1. criança
const brinca = 'HOOK: [Pexels: two girls playing] Mia and Zoe argue over a toy. PAYOFF: [Pexels: girls hugging] Mia hugs Zoe.'
prova('meninas brincando não são mulheres de trinta', /^Mia, a girl about nine years old/.test(canon(ficha('Mia', mulher30('Mia')), brinca)), canon(ficha('Mia', mulher30('Mia')), brinca))
prova('a roupa de adulto sai junto', !/wool coat/.test(canon(ficha('Mia', mulher30('Mia')), brinca)))
prova('o estilo do filme fica', canon(ficha('Mia', mulher30('Mia')), brinca).endsWith(REAL))
prova('"girl" sem brinquedo nem criança dita: doze anos', /a girl about twelve years old/.test(canon(ficha('Nora', mulher30('Nora')), '[Pexels: girl looking at phone] Nora logs out. [Pexels: girl turning around] She hears a voice.')))
prova('criança pequena dita na pista', /a toddler about two years old/.test(canon(ficha('the toddler', 'the toddler, a child about nine years old with messy brown hair, wearing a purple sweater', { origem: 'deterministica' }), '[Pexels: toddler clapping] A bath full of joy!')))
igual('romance: a "girl" da pista continua adulta', ficha('Nora', mulher30('Nora')), '[Pexels: girl smiling] Nora meets her boyfriend. [Pexels: girl at table] They kiss.')
igual('a criança da frase é outra pessoa', ficha('Emma', mulher30('Emma')), 'Emma finds a lost girl near the river. Emma takes her home.')
igual('há adulto na história', ficha('Nora', mulher30('Nora')), '[Pexels: girl in park] Nora waits. [Pexels: man walking] A man arrives.')
igual('nada no texto diz criança', ficha('Emma', mulher30('Emma')), '[Pexels: coffee cup] Emma sits alone, sipping coffee.')

// 2. gênero
prova('Leo não é mulher', /^Leo, a man /.test(canon(ficha('Leo', mulher30('Leo'), { genero: 'woman' }), '[Pexels: town square] Leo asks the one question she cannot answer.')))
prova('o campo gênero acompanha', roda(ficha('Leo', mulher30('Leo'), { genero: 'woman' }), '[Pexels: town square] Leo waits.').elenco[0].genero === 'man')
igual('nome fora das tabelas não troca', ficha('Kai', mulher30('Kai')), '[Pexels: town square] Kai waits for him.')

// 3. narração como aparência
const autor = (n, trecho) => ficha(n, `${n}, ${trecho}, exactly as the author wrote`, { origem: 'autor' })
prova('o verbo da história não é aparência', canon(autor('Helena', 'dances joyfully while cooking'), '[Pexels: woman dancing] Helena dances joyfully while cooking.') === `Helena, a woman${REAL}`)
prova('possessivo não é aparência', !/thoughts/.test(canon(autor('Clara', "'s thoughts are silent"), "[Pexels: young woman] Clara's thoughts are silent.")))
prova('"King Rowan\'s soldiers" não é o rei', !/soldiers/.test(canon(autor('King Rowan', 'soldiers'), "King Rowan's soldiers arrive.")))
prova('a primeira palavra da fala não é aparência', !/Guys/.test(canon(autor('Bento', 'Guys'), 'Bento: "Guys, we have to survive."')))
igual('aposto do autor fica', autor('Leo', 'the prince'), 'Leo the prince rides at dawn.')
igual('idade do autor fica', autor('Zoe', '6yo'), 'Zoe 6yo loves the sea.')
igual('papel do autor longe do nome fica', autor('Herr Klein', 'Vermieter'), 'Herr Klein war der schlimmste Vermieter der Stadt.')
prova('aparência de outra pessoa sai', /^Leo, a boy about/.test(canon(ficha('Leo', 'Leo, An old woman', { origem: 'autor' }), '[Pexels: watch] Leo opens a watch. [Pexels: boy walks in frozen city] An old woman stands crying.')))
prova('trecho quebrado sai', /^Clara, a woman;/.test(canon(ficha('Clara', 'ClaraNobody" tag"', { origem: 'autor' }), '[Pexels: crowd] Clara wears a "Nobody" tag.')))
igual('descrição do autor nunca muda', ficha('Mara', 'Mara, a young guard with braided hair', { origem: 'autor' }), 'Mara, a young guard with braided hair, walks.')

// 4. roupa
prova('época bíblica sem sobretudo', /linen tunic/.test(canon(ficha('the man', homem30('the man'), { origem: 'deterministica' }), '[Pexels: rock tomb] Jesus stood before the tomb of Lazarus.')))
prova('roupa em frase do modelo', /slender build, wearing a laced wool tunic/.test(canon(ficha('Clara', mulher30('Clara')), '[Pexels: medieval square] Clara crosses the medieval town.')) && !/scarf/.test(canon(ficha('Clara', mulher30('Clara')), '[Pexels: medieval square] Clara crosses the medieval town.')))
prova('na cama, pijama', /cotton pajamas/.test(canon(ficha('the man', homem30('the man'), { origem: 'deterministica' }), '[Pexels: woman in bed] She smiles. [Pexels: man cuddling pillow] He snores.')))
igual('"sleep" solto na fala não é pijama', ficha('the man', homem30('the man'), { origem: 'deterministica' }), '[Pexels: man at river] He never slept. [Pexels: door] Sleep is the key.')
igual('museu de hoje não é época', ficha('the man', homem30('the man'), { origem: 'deterministica' }), '[Pexels: museum] A man looks at the pharaoh in the museum.')

// 5. traço
prova('o cabelo do pedido vence o sorteado', /a short-haired blonde woman/.test(canon(ficha('the woman', 'the woman, a woman in their early thirties with wavy chestnut hair, thick eyebrows, wearing a dark blue jacket', { origem: 'deterministica' }), '[Pexels: The same short-haired blonde woman at a desk] She waited.')))
igual('duas mulheres diferentes: não adivinha', ficha('the woman', 'the woman, a woman in their early thirties with wavy chestnut hair', { origem: 'deterministica' }), '[Pexels: blonde woman] One. [Pexels: elderly woman] Two.')

// limites
igual('bicho não muda', ficha('the fox', 'the fox, a small fox', { tipo: 'animal' }), brinca)
igual('figura conhecida não muda', ficha('Jesus', mulher30('Jesus'), { origem: 'mitica' }), brinca)
prova('idempotente', (() => { const a = roda(ficha('Mia', mulher30('Mia')), brinca).elenco; return M.elencoSemContradicao2412(a, brinca).elenco === a })())
prova('desligado = o mesmo array', (() => { const e = [ficha('Mia', mulher30('Mia'))]; return M.elencoSemContradicao2412(e, brinca, [], 'off').elenco === e })())
prova('intocável não muda', (() => { const e = [ficha('Mia', mulher30('Mia'))]; return M.elencoSemContradicao2412(e, brinca, ['mia']).elenco === e })())
prova('ligado para todas as contas', M.FICHA_SEM_CONTRADICAO_2412 === 'public')

// a trava do elenco e a rota
{
  const e = [ficha('Mia', mulher30('Mia'))]
  const antes = C.travarElencoCanonico(e, { textoDoPedido: brinca }), depois = C.travarElencoCanonico(e, { textoDoPedido: brinca, semContradicao: { intocaveis: [] } })
  prova('sem o pedido, a trava é a de antes', antes.trocas.length === 0 && antes.elenco[0].canonica === e[0].canonica && !('contradicoes' in antes.relato))
  prova('com o pedido, a troca sai em trocas (as cenas seguem)', depois.trocas.length === 1 && depois.trocas[0][0] === e[0].canonica && depois.relato.contradicoes.join() === 'crianca')
  const rota = lf(fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'))
  prova('a rota liga as duas chamadas da trava', (rota.match(/semContradicao: estrelaFicha \? null : \{ intocaveis: \[/g) ?? []).length === 2)
  prova('a rota grava o evento nos dois momentos', (rota.match(/name: EVENTO_FICHA_SEM_CONTRADICAO_2412/g) ?? []).length === 2)
  const chamada = 'const elencoDoFilme = await prepararElencoDoPedido({'
  const retrato = 'qualitySnapshot = { version: FILM_QUALITY_VERSION, sourceGenerationId: generationId, characters: snapshotCast(personagemElenco.elenco,'
  function antesDoRetrato(texto) {
    const inicio = texto.indexOf('async function prepararElencoDoPedido({')
    const corpo = texto.slice(inicio, texto.indexOf('\n}\n', inicio))
    const trava = corpo.indexOf('const canonicoDoPedido0112 = travarElencoCanonico(')
    const evento = corpo.indexOf("momento: 'pedido'")
    const troca = corpo.indexOf('personagemElenco.elenco = canonicoDoPedido0112.elenco')
    const entrega = corpo.indexOf('return {\n    historiaReal1411, papelEOnomeado1411, personagemElenco,')
    const p = texto.indexOf(chamada), s = texto.indexOf(retrato)
    return inicio > 0 && trava > 0 && evento > trava && troca > evento && entrega > troca &&
      p > 0 && s > p && texto.slice(p, s).includes('personagemElenco, fichaLiteral, origemDoFilme, origemNasCenas,') &&
      texto.slice(p, s).includes('} = elencoDoFilme')
  }
  prova('a primeira roda antes do retrato assinado', antesDoRetrato(rota))
  prova('pega chamada depois do retrato', !antesDoRetrato(rota.replace(chamada, '').replace(retrato, retrato + chamada)))
  prova('pega ficha corrigida descartada', !antesDoRetrato(rota.replace('personagemElenco.elenco = canonicoDoPedido0112.elenco', '')))
}
console.log(`${ruim ? 'VERMELHO' : 'VERDE'} ficha-sem-contradicao-2412: ${ok} ok, ${ruim} falha(s)`)
process.exit(ruim ? 1 : 0)
