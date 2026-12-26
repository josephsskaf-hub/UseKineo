// FALA-GRATIS-ANTES-2312 — no filme grátis de 15 s, o texto próprio que não cabe avisa ANTES do plano de cenas; o servidor mede antes das imagens;
// e o número de palavras sugerido sai do ritmo medido, sempre menor do que o texto enviado. Sem rede e sem voz real.
import React from 'react'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { abrir } from './test-support/tela-viva-2312.mjs'
const require = createRequire(import.meta.url), RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: true })
const ler = p => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const uma = (f, t) => f.split(t).length === 2
const F = jiti(join(RAIZ, 'lib/create/falaDoFilmeGratis.ts')), E = jiti(join(RAIZ, 'lib/create/encurtarParaCaber.ts'))
const NF = jiti(join(RAIZ, 'lib/narrationFit.ts')), SR = jiti(join(RAIZ, 'lib/speechRate.ts')), T = jiti(join(RAIZ, 'lib/textLanguage.ts'))

// 30 palavras compridas, ~240 letras (o formato do caso real), e textos comuns do mesmo tamanho em palavras.
const LONGO = "Underwater divers discovered several bright corridors beneath Alexandria, with forgotten manuscripts, ceremonial jewels and strange machinery, and someone waiting patiently inside, holding tomorrow's newspaper upside down, smiling quietly at them."
const COMUNS = ['The old man opened the door and saw the sea. It had come up to his house in the night. He smiled, took his hat, and walked in to meet it.',
  'Every night the light on the hill turns on by itself. No one lives there now. Last week I went up to see it, and it turned off when I knocked.']

// A — o número sugerido
checa('A 30 palavras em 17,76 s: cabem 26', F.palavrasNoRitmo(30, 17.76) === 26)
let menor = true
for (let p = 2; p <= 80; p++) for (let s = 1; s <= 40; s += 0.37) { const n = F.palavrasNoRitmo(p, s); if (!(n >= 1 && n < p)) menor = false }
checa('A a sugestão é sempre menor que o texto enviado', menor)
checa('A sem medida não há número', [null, undefined, 0, NaN].every(s => F.palavrasNoRitmo(30, s) === undefined) && F.palavrasNoRitmo(1, 20) === undefined)
checa('A os limites são os do servidor', F.GRATIS_TETO_S === Number(/GRATIS_TETO_DO_RITMO_S_2212 = ([\d.]+)/.exec(ler('lib/cinematic/falaLongaGratis2212.ts'))?.[1]) && F.GRATIS_CABE_S === Number(/K4_TETO_MEDIDO_SEGUNDOS = ([\d.]+)/.exec(ler('lib/kling4TrialScript.ts'))?.[1]))

// B — a estimativa da tela
const longa = F.falaLongaDoGratis(LONGO, 'en'), palavras = T.narrationWordCount(LONGO, 'en')
checa('B palavras compridas que passam do tempo são vistas', longa !== null && longa.segundos > 16 && longa.palavras === palavras && longa.palavrasQueCabem < palavras)
checa('B a conta antiga, só por palavras, não via', palavras / 2.5 < F.GRATIS_TETO_S)
checa('B texto comum de 27 a 32 palavras segue sem aviso', COMUNS.every(c => { const n = T.narrationWordCount(c, 'en'); return n >= 27 && n <= 33 && F.falaLongaDoGratis(c, 'en') === null }))
checa('B outra língua, outra escrita ou velocidade escrita: não adivinha', ['de', 'ru', 'he', 'fr'].every(l => F.falaLongaDoGratis(LONGO, l) === null) && F.falaLongaDoGratis('Привет мир. '.repeat(40), 'en') === null && F.falaLongaDoGratis('speed: 1.1\n' + LONGO, 'en') === null)

// C — quem encurta até o número sugerido não ouve "curto demais"
const curtoEmPalavras = LONGO.split(' ').slice(0, 26).join(' ').replace(/,?$/, '.')
checa('C 26 palavras compridas eram recusadas como curtas', SR.narrationFitAt(curtoEmPalavras, 15, { wordsPerSecond: 2.5, voiceSpeed: 1 }).ok === false)
checa('C e as letras provam que enchem o filme', F.letrasEnchem(curtoEmPalavras, 15 * NF.minCoverageFor(15)) === true)
checa('C texto curto de verdade continua recusado', F.letrasEnchem('A cat sat on the mat and slept until the sun went down.', 15 * NF.minCoverageFor(15)) === false && F.letrasEnchem('', 11) === false)

// D — o encurtador a pedido
const boa = "Underwater divers discovered bright corridors beneath Alexandria, with forgotten manuscripts and strange machinery, and someone waiting patiently inside, holding tomorrow's newspaper upside down, smiling quietly."
const pede = (respostas, n = longa.palavrasQueCabem) => { const alvos = []; return E.encurtarParaCaber({ texto: LONGO, palavras: n, language: 'en', reescrever: async () => null, conferir: async a => a.versoes.map(() => true), encurtar: async (_f, alvo) => { alvos.push(alvo); const r = respostas.shift(); if (r instanceof Error) throw r; return r ?? null } }).then(r => ({ r, alvos })) }
checa('D a versão que cabe volta', (await pede([[boa]])).r?.texto === boa)
{ const v = await pede([[LONGO], [boa]]); checa('D a que não encurtou é recusada e tenta uma vez mais, menor', v.r?.texto === boa && v.alvos.length === 2 && v.alvos[1] < v.alvos[0]) }
{ const velho = r => E.encurtarSoApagando({ texto: LONGO, palavras: longa.palavrasQueCabem, language: 'en', encurtar: async () => r })
  checa('D o cliente segue com o encurtador de antes: só apaga, devolve o texto ou nada', await velho([boa]) === boa && await velho([LONGO]) === null && await velho(null) === null && await E.encurtarSoApagando({ texto: 'a'.repeat(4001), palavras: 30, language: 'en', encurtar: async () => [boa] }) === null) }
checa('D fato novo é recusado', (await pede([['In 1999 divers found gold ships near Cairo with 40 robots.'], ['Aliens built everything overnight, and nobody noticed anything.']])).r === null)
checa('D erro do serviço: nada volta, nada quebra', (await pede([new Error('x'), null])).r === null)
checa('D só números inteiros de 8 a 60 são este pedido', E.palavrasPedidas(26) === 26 && [undefined, null, '26', 7, 61, 26.5, true].every(v => E.palavrasPedidas(v) === null))
const G = ler('app/(dashboard)/generate/GenerateClient.tsx'), R = ler('app/api/generate-video-cinematic/route.ts'), W = ler('app/api/generate-script/route.ts')
checa('D a rota do escritor modera antes e responde antes do escritor', W.indexOf('await moderateTopic({ entry:') < W.indexOf('const caber2312 =') && W.indexOf('const caber2312 =') < W.indexOf('const colado = detectPastedScript(topic)') && uma(W, 'const caber2312 ='))

// E — servidor: mede antes das imagens, devolve os créditos e usa o número certo
const bloco = R.slice(R.indexOf('const pedido2312 = body.prompt'), R.indexOf('const gerarStillDaCasa3011 = '))
checa('E a medida vem antes da primeira imagem', uma(R, 'const pedido2312 = body.prompt') && bloco.length > 500 && bloco.length < 6000 && R.indexOf('const pedido2312 = body.prompt') < R.indexOf('const STILL_POOL = 3'))
checa('E só o texto da própria pessoa, com estorno e sem encurtar', /verbatimDoCliente2011/.test(bloco) && /roteiroEscritoPorNos2212/.test(bloco) && /releaseBirthClaim\('narration_over_short_clip'\)/.test(bloco) && !/encurtar|encaixar/i.test(bloco.replace(/^\s*\/\/.*$/gm, '')))
checa('E as duas recusas usam o ritmo medido', R.split('palavrasNoRitmo(').length === 3 && !R.includes('shortNarrationGuide('))
checa('E o portão de fala curta aceita as palavras compridas', /if \(!fit\.ok && duration === SEEDANCE_SHORT_SECONDS && isSeedance15\(typeof body\.engine === 'string' \? body\.engine : null\) && letrasEnchem\(/.test(R) && !/\bseedanceShortFilm\b/.test(R.slice(0, R.indexOf('const seedanceShortFilm ='))) && /MIN_COVERAGE, minCoverageFor \} from '@\/lib\/narrationFit'/.test(R))

// F — a tela para antes de qualquer pedido, e o clique filma o texto que a pessoa leu
const analise = G.slice(G.indexOf('async function handleAnalyze('))
checa('F a parada vem antes da análise e do escritor', analise.indexOf('falaLongaNoGratis(baseChecagem, alvoReal, contaPagaNaSubida)') > 0 && analise.indexOf('falaLongaNoGratis(baseChecagem') < analise.indexOf("'/api/generate-script'") && analise.indexOf('falaLongaNoGratis(baseChecagem') < analise.indexOf('startScenePlanning('))
checa('F só conta grátis, 15 s, motor padrão, narrador', /contaPaga !== false \|\| mode !== 'cinematic_ai' \|\| aiEngine !== 'seedance' \|\| kidsCartoonId\) return null/.test(G) && G.includes('if (segundos !== SEEDANCE_SHORT_SECONDS ||'))
checa('F a escolha feita não pergunta de novo', G.includes('falaConferidaRef.current = texto\n') && G.includes('if (falaConferidaRef.current === texto.trim() ||'))
checa('F a cortina não cobre o aviso', G.includes('!roteiroLongo && !falaGratis && !(caixaDoRoteiro'))

// G — o aviso, clicando
const abreAviso = async (encurtar, creditos = 7) => {
  const t = abrir(), feito = []
  await t.montar(React.createElement(t.m('components/create/FalaLongaGratis').default, { fala: longa, creditos, encurtar, aoFilmar: v => feito.push(['filmar', v]), aoEditar: () => feito.push(['editar']) }))
  const botoes = () => t.achar((p, tipo) => tipo === 'button'), clicar = i => botoes()[i].props.onClick()
  return { t, feito, botoes: () => botoes().map(b => t.texto(b)), clicar: async i => { clicar(i); await t.assentar() }, tudo: () => t.texto(t.um(p => p.role === 'dialog', 'aviso')) }
}
{
  const a = await abreAviso(async () => ({ texto: boa, reescrita: false }))
  checa('G três saídas, com o número que cabe', a.botoes().join('|') === 'Shorten it for me|Edit it myself|Use my text as it is' && a.tudo().includes(`about ${longa.palavrasQueCabem} fit`) && a.feito.length === 0)
  await a.clicar(0)
  checa('G a pessoa lê a versão antes de filmar, com o preço', a.tudo().includes(boa) && a.botoes()[0] === 'Film this version · 7 credits' && a.feito.length === 0)
  await a.clicar(0); await a.clicar(0)
  checa('G o clique filma aquela versão, uma vez só', JSON.stringify(a.feito) === JSON.stringify([['filmar', boa]]))
}
{ const a = await abreAviso(async () => ({ texto: boa, reescrita: false }), null); await a.clicar(0); checa('G no primeiro filme grátis, o botão não fala em créditos', a.botoes()[0] === 'Film this version · first film free' && !/credit/i.test(a.botoes().join())) }
checa('G grátis só com o teste ativo e nenhum filme entregue', G.includes('creditos={trialActive === true && filmsDelivered === 0 ? null : costForDurationOption(falaGratis.segundos)}'))
{ const a = await abreAviso(async () => null); await a.clicar(0); checa('G sem versão boa: editar vem primeiro', a.botoes()[0] === 'Edit it myself' && a.feito.length === 0); await a.clicar(0); checa('G editar volta para a caixa', a.feito[0]?.[0] === 'editar') }
{ const a = await abreAviso(async () => { throw new Error('rede') }); await a.clicar(0); checa('G rede caída não prende ninguém', a.botoes().length === 2); await a.clicar(1); checa('G "Use my text as it is" filma o texto dela', a.feito.length === 1 && a.feito[0][0] === 'filmar' && a.feito[0][1] === undefined) }

// H — línguas
const copy = JSON.parse(ler('lib/ui/roteiroLongoCopy.json')), chaves = Object.keys(copy.en), vars = s => (s.match(/\{\w+\}/g) ?? []).sort().join()
checa('H todas as línguas da tela têm todas as frases e os mesmos números', ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl'].every(l => chaves.every(k => typeof copy[l]?.[k] === 'string' && copy[l][k].trim() && vars(copy[l][k]) === vars(copy.en[k]))) && chaves.includes('gratisEncurtar'))
checa('H nenhuma frase traz preço escrito', Object.values(copy).every(d => Object.values(d).every(v => !/[$€£]\s*\d|\d+\s*(credits|créditos)/i.test(v))))

console.log(`test-fala-gratis-antes-2312: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
