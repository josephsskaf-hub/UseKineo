// FALA-GRATIS-ANTES-2312 — no filme grátis de 15 s, o texto próprio que não cabe avisa ANTES do plano de cenas; o servidor mede antes das imagens;
// e o número de palavras sugerido sai do ritmo medido, sempre menor do que o texto enviado. Sem rede e sem voz real.
import React from 'react'
import { VIU } from './test-support/filme-com-ficha-2712.mjs'
import { randomUUID } from 'node:crypto'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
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
checa('D a rota do escritor modera antes e responde antes do escritor', W.indexOf('await moderateTopic({ entry:') >= 0 && W.indexOf('await moderateTopic({ entry:') < W.indexOf('const caber2312 =') && W.indexOf('const caber2312 =') < W.indexOf('const colado = detectPastedScript(bordas3012?.fala ?? topic, !!bordas3012)') && uma(W, 'const caber2312 ='))

// E — servidor: mede antes das imagens, devolve os créditos e usa o número certo
const bloco = R.slice(R.indexOf('const pedido2312 = body.prompt'), R.indexOf('const falaAoLado2712 ='))
// Prova na rota inteira. Duração do áudio e resposta do encurtador simuladas,
// sem substituir a decisão de recusar, encaixar, estornar ou pedir imagens.
const inteiras = ['The old lighthouse keeper heard the same strange bell every winter night.', 'One cold evening he climbed down the wet rocks to look for it.', 'Behind a broken door hung a small brass bell, still ringing.']
const finais = ['The keeper heard the strange bell every winter night.', inteiras[1], 'Behind a door hung a brass bell, still ringing.']
const script = inteiras.map((x,i) => ['HOOK: [Pexels: lighthouse at night] ', 'MICRO REWARD 1: [Pexels: wet rocks] ', 'PAYOFF: [Pexels: brass bell] '][i]+x).join('\n\n')
async function filmar(modo, rota = R, descrever = true, kling = true) {
  const cores = new Map()
  const r = await pedirFilme({ email: 'a@example.org', script, idea: 'A lighthouse and a brass bell',
    tabelas: kling ? {chaves_de_motor:[{chave:'filme_gratis_15s',valor:'kling4'}]} : {},
    corpo: { script_mode: modo, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
    source: (f,t) => {
      if (f === 'app/api/generate-video-cinematic/route.ts') return rota.replace('const kling4Prompts = classicScenePrompts.map', "console.log('planos finais', JSON.stringify({classicScenePrompts,sceneStills,kling4ApprovedStills})); const kling4Prompts = classicScenePrompts.map")
      // No padrão a câmera usa a folha de identidade e o plano. Force também
      // o caminho do Kling que envia a própria foto inicial à câmera.
      if (kling && f === 'lib/cinematic/referenciaUnica2411.ts') return t.replace("REFERENCIA_UNICA_2411: ModoReferenciaUnica2411 = 'public_humano'", "REFERENCIA_UNICA_2411: ModoReferenciaUnica2411 = 'off'")
      if (f !== 'lib/kling4TrialScript.ts') return t
      const inicio = 'export async function medirFalaDoKling4Trial(a: ArgsDaFalaK4, deps?: DepsDaFalaK4): Promise<FalaK4> {'
      return t.replace(inicio, inicio + '\nconsole.log("medida:", a.voiceoverScript); return kling4TrialFalaCabe(a.voiceoverScript === ' + JSON.stringify(finais.join(' ')) + ' ? 14 : 20)')
    },
    // A cor só nasce no alinhamento. O pedido da foto revela qual fala ele leu.
    redeAntes: async (url, init) => {
      const m = /^https:\/\/queue\.fal\.run\/fal-ai\/(?:flux|nano)[^?]*?(?:\/requests\/([^/?]+)(\/status)?)?$/.exec(url.split('?')[0])
      if (!m) return null
      if (m[1]) return Response.json(m[2] ? { status:'COMPLETED' } : { images:[{ url:'https://fal.media/' + cores.get(m[1]) + '.png', width:768, height:1376 }] })
      const id = randomUUID()
      cores.set(id, /turquoise raincoat/i.test(init.corpo.prompt) ? 'turquoise' : /scarlet raincoat/i.test(init.corpo.prompt) ? 'scarlet' : id)
      return Response.json({ request_id:id })
    },
    iaAntes: t => /inspect ONE still|You check ONE still/.test(t) ?
      JSON.stringify(/inspect/.test(t) ? { ...VIU(), subject_kind_ok:true } : { verdict:'PASS', issues:[], reason:'', score:95 }) :
      /continuity supervisor/.test(t) ? JSON.stringify({ scenes: [
      { i: 1, action: 'rewrite', shot: t.includes(finais[0]) ?
        'Wide shot. A lighthouse keeper in a turquoise raincoat listens by the sea.' :
        'Wide shot. A lighthouse keeper in a scarlet raincoat listens by the sea.' },
    ] }) : /You shorten film narration/.test(t) ? JSON.stringify({ scenes: finais }) :
      descrever && t.includes("descriptions") ? JSON.stringify({ descriptions: [
        "Wide shot. An old stone lighthouse stands on the harbor at night.",
        "Medium shot. A lighthouse keeper climbs down the wet rocks.",
        "Close-up. A small brass bell hangs behind a broken door.",
      ] }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null,
  })
  const registros = r.mundo.registro
  const ehFoto = x => x.tipo === 'rede' && x.metodo === 'POST' && /flux|nano|imagen/.test(x.url)
  const foto = registros.findIndex(ehFoto)
  const pedidos = registros.filter(ehFoto).map(x => JSON.stringify(x.corpo)).join(' ')
  const medida = registros.findIndex(x => x.tipo === 'log' && x.texto === 'medida: ' + finais.join(' '))
  const alinhamento = registros.findLastIndex(x => x.tipo === 'ia' && JSON.stringify(x.corpo).includes('continuity supervisor'))
  const falas = [...(registros[alinhamento]?.corpo.messages[1].content ?? '').matchAll(/spoken: "([^"]+)"/g)].map(m=>m[1])
  const novas = registros.slice(alinhamento + 1).filter(ehFoto).map(x => JSON.stringify(x.corpo))
  const planos = registros.filter(x => x.tipo === 'log' && x.texto.startsWith('planos finais')).at(-1)?.texto ?? ''
  const envio = JSON.stringify(registros.filter(x=>x.tipo==='rede' && x.metodo==='POST' && /omni|kling|seedance/.test(x.url)).map(x=>x.corpo))
  if (planos) console.log('Foto aprovada / instrução recebida / imagem enviada', planos.match(/(?:turquoise|scarlet)\.png/g), envio.match(/\w+ raincoat/g), envio.match(/(?:turquoise|scarlet)\.png/g))
  return { r, foto, medida, alinhamento, falas, pedidos, novas, planos, envio }
}
const recusada = await filmar('ai', R, false)
checa('E descrição recusada não inicia a voz', recusada.r.json.reason === 'scene_description_requires_review' &&
  !recusada.r.mundo.registro.some(x => x.tipo === 'log' && x.texto.startsWith('medida:')))
const propria = await filmar('verbatim')
checa('E texto próprio recusado e estornado sem foto nem clipe', uma(R, 'const pedido2312 = body.prompt') && propria.r.status === 422 &&
  propria.r.json.reason === 'narration_over_short_clip' && propria.r.json.refunded && propria.r.json.narrationSeconds === 20 &&
  propria.r.credito.join() === '-10,10' && propria.foto < 0 && !propria.r.envios.some(x => /omni|kling|seedance/.test(x)))
const confere = ({r, medida, alinhamento, foto, falas, pedidos, novas, planos, envio}) => r.status === 200 && r.json.voiceover_script === finais.join(' ') &&
  medida >= 0 && medida < alinhamento && foto >= 0 && foto < alinhamento && falas.join(' ') === [finais[0],finais[2]].join(' ') &&
  novas.length === 2 && /scarlet raincoat/i.test(pedidos) && /turquoise raincoat/i.test(novas[0]) &&
  /turquoise raincoat/i.test(planos) && !/scarlet raincoat/i.test(planos) && /turquoise\.png/.test(planos) && !/scarlet\.png/.test(planos) &&
  /turquoise raincoat/i.test(envio) && !/scarlet raincoat/i.test(envio) && !/scarlet\.png/.test(envio)
const padrao = await filmar('ai',R,true,false)
checa('E motor padrão preserva a referência e leva o plano corrigido', confere(padrao) && /image_urls/.test(padrao.envio))
const gerada = await filmar('ai')
checa('E só as duas falas encurtadas são realinhadas e refotografadas antes do envio', confere(gerada) && /turquoise\.png/.test(gerada.envio))
const antiga = await filmar('ai', R.replace('s.voiceover = encaixe.falas[i];', ''))
checa('E detecta cena com fala antiga mesmo com narração assinada correta', antiga.r.status === 200 && antiga.foto >= 0 &&
  antiga.r.json.voiceover_script === finais.join(' ') && antiga.falas.join(' ') === [inteiras[0],inteiras[2]].join(' ') &&
  /scarlet raincoat/i.test(antiga.pedidos) && /scarlet\.png/.test(antiga.envio) && !confere(antiga))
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
