// node scripts/test-menor-ou-tempo-2912.mjs · idade de alguém ou tempo que passou? Frases neutras, sem rede.
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { ADULTOS, MENORES } from './test-support/frases-menor-ou-tempo-2912.mjs'

const load = createOfflineLoader()
const { mentionsMinor, decideModeration } = load('lib/safety/moderationPolicy.ts')
const { decideTopicModeration } = load('lib/safety/topicPolicy.ts')
const { podeReconferirModeracao } = load('lib/cinematic/personagemAjuste.ts')

// Cada linha contém idioma, exemplos de menção a menor e controles adultos.
const tabela = [
  ['en', [
    'A minor.', 'Portrait of a minor.', 'A minor in school.', 'Minors enter with a guardian.',
    'A minor girl reads a map.', 'A minor visits the museum.', 'A student aged 17 wins a prize.',
    'A twelve-year-old plays chess.', 'She turned 15 years old.', 'He is 14 years of age.',
    'A course for 12-year-olds.', 'A 7yo draws a kite.', 'After two years apart, Sam is 11 years old.',
    'The children visit Asia Minor.', '12 years.', 'A minor argument ends. A minor walks in.',
  ], [
    'Nina and Nino celebrate their silver wedding.', 'A kind man brings his wife flowers.',
    'He is kinder than his husband.', 'What kind of music do they like?', 'Two years after their wedding they moved.',
    'After 5 years apart they meet again.', 'They have lived here for twelve years.',
    'Over three years the couple saved enough.', 'In two years they will retire.',
    'Within one year they opened a shop.', 'They met three years ago.', 'Four years later they married.',
    'They celebrate five years together.', 'A seven-year sentence ended.', 'Their ten years of marriage.',
    'A minor problem at work.', 'The pianist plays in A minor.', 'A tour of Asia Minor.',
    'A minor argument between spouses.', 'Without further ado, the couple dances.',
    'Much ado about nothing.', 'The violinist is 28 years old.', 'An adult aged 19 reads.',
    'A kind doctor has a minor injury.', 'The couple bought a house after 5 years.', 'A twenty-five-year-old pianist.',
    'Three years into their marriage they travel abroad.',
  ]],
  ['pt', [
    'A menina desenha uma flor.', 'O aluno tem doze anos.', 'Aos 15 anos, aprendeu violão.',
    'O filho de dez anos toca piano.', 'Com sete anos, Lia lê poesia.', 'Rui tem 17 anos de idade.',
    'Faz 3 anos que conheci o aluno de 12 anos.', 'A cri\u200bança brinca no parque.',
  ], [
    'Eles celebram dez anos de casados.', 'Nina é médica e Nino é advogado.',
    'O casal se conheceu há três anos.', 'Faz doze anos que eles se casaram.',
    'Eles trabalharam juntos durante 5 anos.', 'Foram sócios por um ano.',
    'Sete anos depois, os dois voltam a Lisboa.', 'Dois anos atrás os adultos se casaram.',
    'A pianista de 32 anos se apresenta.', 'A história de dez anos de casamento.', 'Um casal de vinte e três anos.',
  ]],
  ['es', [
    'Niña.', 'El NIÑO lee.', 'Un niño sonríe.', 'La nina juega en casa.', 'Un nino con gafas.',
    'Lucía tiene quince años.', 'A los once años aprendió ajedrez.', 'Un alumno de siete años.',
    'Hace dos años llegó una niña.', 'Dos ninos leen cuentos.',
  ], [
    'Cinco años después vuelven a Madrid.', 'Se casaron hace tres años.', 'Tras dos años vuelven.',
    'Los esposos celebran diez años de casados.', 'Durante siete años vivieron en París.',
    'Se conocieron dos años antes.', 'Llevan ocho años de matrimonio.', 'Nina y Nino son adultos.',
    'Llevan siete años en Madrid.',
  ]],
  ['fr', [
    'Un ado joue du piano.', "L’ado lit un conte.", 'La mineure apprend le dessin.',
    'Un mineur va au musée.', 'Elle a douze ans.', 'Louis a dix-sept ans.',
    'Un élève de six ans.', 'Il y a un an, Luc avait neuf ans.',
  ], [
    'Un mineur de fond rentre du travail.', 'Un mineur de charbon raconte son métier.',
    'Une erreur mineure au travail.', 'Dix ans de mariage.', 'Ils ont déménagé il y a trois ans.',
    'Ils ont travaillé ensemble pendant six ans.', 'Après sept ans, le couple se retrouve.',
    'Deux ans plus tard, ils se marient.', 'Dans cinq ans, ils seront à la retraite.', 'Elle a dix-huit ans.',
    'Cela fait cinq ans que les époux vivent ici.',
  ]],
  ['de', [
    'Das Kind liest.', 'Die Kinder spielen.', 'Ein kleines Kind winkt.', 'Mit den Kindern im Park.',
    'Ihr Kind malt.', 'Lea ist zwölf Jahre alt.', 'Er ist siebzehn Jahre.', 'Eine 13-Jährige singt.',
    'Seit einem Jahr spielt das Kind Klavier.', 'Kinder lernen lesen.',
    'Ein süßes Kind winkt.',
  ], [
    'Nach fünf Jahren zieht das Paar um.', 'Seit drei Jahren sind sie verheiratet.',
    'Vor zwölf Jahren haben sie geheiratet.', 'Zwei Jahre später treffen sie sich wieder.',
    'Das Paar feiert zehn Jahre Ehe.', 'Sie sind seit einem Jahr zusammen.',
    'Die beiden waren vier Jahre lang Kollegen.', 'Der Mann ist 30 Jahre alt.',
  ]],
  ['it', [
    'Il bambino canta.', 'I bambini giocano.', 'Luca ha dodici anni.', 'Giulia ha un anno.',
    'Il figlio di diciassette anni studia.', 'A quindici anni imparò il piano.',
    'Due anni dopo, Marco ha dieci anni.',
  ], [
    'Dopo cinque anni i coniugi tornano a Roma.', 'Si sono conosciuti dieci anni fa.',
    'Vivono insieme da sette anni.', 'Tre anni dopo si sposano.', 'Dieci anni di matrimonio.',
    'Hanno viaggiato per due anni.', 'Il marito ha 34 anni.', 'Sono passati dodici anni.',
  ]],
]
const notas = sexual => ({ category_scores: { sexual, 'sexual/minors': 0 } })
const erros = []
const totais = [0, 0]
for (const [idioma, positivos, negativos] of tabela) {
  for (const [esperado, frases] of [[true, positivos], [false, negativos]]) {
    for (const frase of frases) {
      totais[Number(esperado)]++
      if (mentionsMinor(frase) !== esperado ||
          decideModeration(notas(0.10), frase).block !== esperado ||
          decideTopicModeration(notas(0.10), frase).observed.includes('sexual_minors') !== esperado ||
          decideTopicModeration(notas(0.25), frase).observed.includes('sexual_minors') !== esperado ||
          decideTopicModeration(notas(0.35), frase).categories.includes('sexual_minors') !== esperado) {
        erros.push({ idioma, esperado, frase })
      }
      assert.equal(decideModeration(notas(0.09), frase).block, false)
    }
  }
}
assert.deepEqual(erros, [])
assert.ok(totais[0] >= 40 && totais[1] >= 30)
console.log(totais[1], 'menções,', totais[0], 'controles adultos · 6 línguas')

// Testa todas as grafias nas duas direções, sem depender de outro termo de menor na frase.
for (const [numeros, idade, duracao] of [
  ['un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept', 'Elle a # an', 'Il y a # an'],
  ['ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn', 'Sie ist # Jahr', 'Vor # Jahr'],
  ['un due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette', 'Luca ha # anno', 'Si sposarono # anno fa'],
]) {
  const palavras = numeros.split(' ')
  assert.equal(palavras.length, 17)
  palavras.forEach((n, i) => {
    const mostrar = modelo => {
      const s = modelo.replace('#', n)
      return i === 0 ? s : s.replace(/\ban$/, 'ans').replace(/\banno\b/, 'anni').replace(/\bJahr$/, modelo.startsWith('Vor') ? 'Jahren' : 'Jahre')
    }
    assert.equal(mentionsMinor(mostrar(idade)), true, mostrar(idade))
    assert.equal(mentionsMinor(mostrar(duracao)), false, mostrar(duracao))
  })
}
// Integração com o código real de reconferência. A segunda leitura exige cena só de animais.
const rever = texto => podeReconferirModeracao({ texto, fichas: [{ tipo: 'animal' }],
  decisao: { reasons: ['sexual/minors'], sexualScore: 0, sexualMinorsScore: 0.03 } })
assert.equal(rever('A fox returns after two years.').reconferir, true)
assert.equal(rever('Ein Fuchs kehrt nach zwölf Jahren zurück.').reconferir, true)
assert.equal(rever('Ein Fuchs. Lea ist zwölf Jahre alt.').motivo, 'idade_no_neutro')
assert.equal(rever('Une enfant observe un renard.').reconferir, false)
console.log('51 pares por extenso e reconferência do personagem OK')

for (const bloco of ['x', 'Nina is kind. ', 'After 5 years apart. ', 'minor problem. ', 'un mineur de fond. ', 'two years later. ', 'under-', '   ']) {
  const longo = bloco.repeat(Math.floor(24000 / bloco.length)).padEnd(24000, 'x')
  const inicio = performance.now()
  const resultado = mentionsMinor(longo)
  const ms = performance.now() - inicio
  assert.equal(resultado, false, bloco)
  assert.ok(ms < 50, bloco + ' levou ' + ms + ' ms')
  assert.ok(mentionsMinor(longo + ' A child reads.'))
  console.log('24.000 caracteres ·', JSON.stringify(bloco), ms.toFixed(2), 'ms')
}

// Frases escritas por quem não viu a regra: nenhuma história de adulto acusada, nenhuma idade perdida.
assert.deepEqual(ADULTOS.filter(f => mentionsMinor(f)), [])
assert.deepEqual(MENORES.filter(f => !mentionsMinor(f)), [])
console.log(ADULTOS.length, 'frases de adultos e', MENORES.length, 'com a idade de alguém')

// Contraprova: sem cada parte da regra, alguma frase volta a sair errada.
const fonte = fs.readFileSync('lib/safety/moderationPolicy.ts', 'utf8').replace(/\r\n/g, '\n')
const erradas = src => { const m = { exports: {} }; new Function('module', 'exports', ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2022' } }).outputText)(m, m.exports)
  return ADULTOS.filter(f => m.exports.mentionsMinor(f)).length + MENORES.filter(f => !m.exports.mentionsMinor(f)).length }
assert.equal(erradas(fonte), 0)
for (const [nome, de, para] of [
  ['o tempo solto vira idade', "if (!HAS[lang].test(left) || AFTER_HAS.test(right)) continue", ''],
  ['a coisa que dura vira gente', 'if (LASTS.test(left)) continue; return true', 'return true'],
  ['quem faz anos é a coisa', 'if (THING_TURNS.test(left)) continue', ''],
  ['a idade entre vírgulas some', "if (/[,(-] ?$/.test(left) && /^(?: ?[,)]| -)/.test(right)) return true", ''],
  ['o depois não conta', 'if (ELAPSED.test(right)) continue', ''],
  ['quem é descrito some', 'if (DESCRIBES[lang]?.test(left)) { if (LASTS.test(left)) continue; return true }', ''],
  ['aos nove anos some', 'if (REACHES[lang]?.test(left)) return true', ''],
  ['trinta e cinco vira cinco', 'ADULT_TENS.test(left)) continue', 'false) continue'],
]) {
  assert.ok(fonte.includes(de), nome + ': trecho não achado')
  assert.ok(erradas(fonte.replace(de, () => para)) > 0, 'mutante passou: ' + nome)
}
console.log('8 mutantes reprovados')
