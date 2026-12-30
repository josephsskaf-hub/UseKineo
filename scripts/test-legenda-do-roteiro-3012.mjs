// node scripts/test-legenda-do-roteiro-3012.mjs [--documentar]
// Dados inteiramente sintéticos. Uma palavra a cada 500 ms, salvo @início:fim e pausas explícitas.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const base = '211d63264', modulo = 'lib/legendaDoRoteiro3012.ts'
const ler = p => readFileSync(p, 'utf8').replaceAll('\r', '')
const antigo = p => execFileSync('git', ['show', base + ':' + p], { encoding: 'utf8', maxBuffer: 2e6 }).replaceAll('\r', '')
const casos = [
  // nome, língua, texto de exibição, palavras ouvidas, segundos de áudio, texto passado à síntese (se diferente)
  ['fim','en','She left food for the little cat','She left food for',5],
  ['frase final','fr','Il range la boîte. Le chat est là','Il range la boîte!',6],
  ['meio','en','At dawn. The old man returned it untouched and walked away','At dawn! returned@2.5:2.9 it untouched and walked away',6],
  ['moeda','pl','To kosztowało 2 000 000 złotych w maju','To kosztowało 2 000 000 w@3:3.4 maju',5],
  ['vogal','ru','Маленькая кошка ждала мальчика у двери','Маленькая кашка ждала мальчика у двери',5],
  ['sobra','pt','O menino guardou o pão','O menino ontem guardou o pão',5],
  ['acento','pt','João viu o avô no café','Joao viu o avo no cafe',5],
  ['aspas','fr','Élise dit «bonjour» au chat','Elise dit bonjour au chat',5],
  ['duas ocorrências','en','The cat ran past the cat near home','The cat ran the@2:2.4 cat near home',5],
  ['frase repetida','en','Go home. Go home. Stay safe','Go home! Stay@2:2.4 safe',5],
  ['primeira omitida','en','Go home. Go home. Stay safe','Go@1:1.4 home! Stay safe',5],
  ['pausa','pt','O gato dormiu até amanhecer','O gato dormiu até@6:6.4 amanhecer',8],
  ['juntou','en','We bought ice cream by the sea','We bought icecream by the sea',5],
  ['separou','en','We made icecream on Sunday','We made ice cream on Sunday',5],
  ['composto','de','Der Haustürschlüssel lag im Garten','Der Haustür Schlüssel lag im Garten',5],
  ['composto','nl','De fietsbel klinkt heel luid','De fiets bel klinkt heel luid',5],
  ['sigla','en','Our NASA team found water','Our N A S A team found water',5],
  ['percentual','pt','Ela poupou 25% em maio','Ela poupou vinte e cinco por cento em maio',6],
  ['valor','en','He left $12 near the till','He left twelve dollars near the till',5],
  ['ano','en','In 1983 the river froze','In nineteen eighty three the river froze',5],
  ['milhar','fr','Il gagne 2000000 euros par an','Il gagne deux millions euros par an',5],
  ['percentual','fr','Elle garde 30% pour demain','Elle garde trente pour cent pour demain',5],
  ['direção','ar','عاد القط الصغير إلى البيت','عاد القط إلى@1.5:1.9 البيت',5],
  ['direção','he','הילד הקטן חזר הביתה היום','הילד חזר@1:1.4 הביתה היום',5],
  ['pausa e emoji','pt','O gato voltou para casa','O gato voltou para casa',5,'O gato ... 🐾 voltou para casa'],
  ['marca muda','en','We finally found the kitten','We finally found the kitten',5,'We [pause] finally found the kitten'],
  ['início','pl','Stary kot wrócił do domu','wrócił@1:1.4 do domu',5],
  ['sem folga','pt','A luz da cozinha apagou cedo','A luz@0.5:2 apagou@2:2.4 cedo',5],
  ['última esticada','pt','A menina trouxe água para o gato','A menina trouxe água@1.5:5',5],
  ['repetição real','en','She whispered very very softly today','She whispered very very softly today',5],
  ['entre blocos','en','She waited all night night after night','She waited all night night after night',5],
  ['seis perdidas','ru','Он ушёл но потом вернулся за своим котом','Он ушёл',6],
  ['frase no meio','fr','Le soir tombe. Il ouvre la porte. Elle sourit doucement devant la fenêtre illuminée','Le soir tombe! Elle@3.5:3.9 sourit doucement devant la fenêtre illuminée',8],
  ['sigla pontuada','pt','A U.S.A. ficou no mapa','A U S A ficou no mapa',5],
  ['sobrou no fim','pl','Pies pobiegł przez pole','Pies pobiegł przez pole daleko',5],
  ['instante vazio','en','She came home for the little cat','She came home for@1.5:1.5',5],
  ['moeda no fim','ru','Он оставил 2 000 000 рублей','Он оставил 2 000 000',5],
  ['percentual com algarismo','fr','Il reste 45% du gâteau','Il reste 45 pour cent du gâteau',5],
  ['número unido','pl','Kwota 2 000 000 złotych czeka','Kwota 2000000 złotych czeka',5],
]
function ouvir(s) {
  let t = 0
  return s.split(' ').map(x => {
    const [p, tempos] = x.split('@'), [start, end] = tempos ? tempos.split(':').map(Number) : [t, +(t+.4).toFixed(3)]
    t = +(end+.1).toFixed(3)
    return { word: p.replace(/!$/, ''), start, end, ...(p.endsWith('!') ? { sentenceEnd: true } : {}) }
  })
}
const normal = s => s.replace(/[«»]/gu, '').replace(/\.(?= |$)/gu,'').trim()
const texto = w => w.map(x => x.word).join(' ')
const json = o => JSON.parse(JSON.stringify(o))
const rota = ler('app/api/compose/route.ts'), unlock = ler('app/api/compose/unlock/route.ts')
const regra = rota.match(/captionWords: (legendaPelaGrafiaDoRoteiro[\s\S]*? : undefined),/)[1]
const escolher = new Function('legendaDoRoteiro3012','whisperWords','scaledScript','realAudioDuration','language','legendaWords','legendaPelaGrafiaDoRoteiro','filmeFalado2612','captionEvidence','return ' + regra)
assert.match(rota, /aplicarFaceless15\(source, faceless15, .*captionWords: composeInputs.captionWords/)
assert.match(rota, /legendaDoRoteiro3012\(m.words, m.text, Math.min\(m.dur/)
assert.match(unlock, /legendaDoRoteiro3012\(whisperWords, scaledScript, realAudioDuration/)
assert.match(unlock, /aplicarFaceless15\(source, faceless15, .*captionWords,/)
for (const args of [[false,false,{}],[true,true,{}],[true,false,{status:'mismatch'}]]) {
  assert.equal(escolher(assert.fail, [], 'texto', 10, 'en', [], ...args), undefined)
}
const env = { OPENAI_API_KEY:'offline' }
function montar(velho) {
  const load = createOfflineLoader({env, source:(p,s) => velho && ['lib/compose.ts','lib/filmes/faceless15.ts'].includes(p) ? antigo(p) : s})
  const C = load('lib/compose.ts'), F = load('lib/filmes/faceless15.ts'), G = load('lib/captionScriptSpelling.ts')
  const S = load('lib/ads/adStyle.ts'), {restaurarNumerosNaLegenda} = load('lib/falaNumeros.ts')
  const corrigir = !velho && load(modulo).legendaDoRoteiro3012
  return function executar([nome, language, esperado, asr, segundos, script = esperado], longa = false) {
    const bruto = ouvir(asr), copia = JSON.stringify(bruto)
    const lidas = load('lib/fimDaVoz2612.ts').repartirFim2612(script, bruto, segundos, 'public').palavras
    const w = restaurarNumerosNaLegenda(lidas,script,language)
    const anterior = load('lib/escritaDaLegenda.ts').legendaNaEscritaDoRoteiro(G.grafiaDoRoteiro(w,script), script)
    const evidencia = load('lib/captionEvidenceGuard.ts').assessOwnTtsCaptionEvidence({
      ownTts:true,language,script,words:lidas,quality:'cinematic_ai',duration:longa?30:15,
    })
    assert.notEqual(evidencia.status,'mismatch',nome)
    assert.notEqual(load('lib/vozConferida2212.ts').notaDaVoz2212(script,lidas,language).estado,'embolada',nome)
    const novo = !velho && escolher(corrigir,w,script,segundos,language,anterior,true,false,evidencia)
    assert.equal(JSON.stringify(bruto), copia)
    const words = novo || anterior
    C.setActiveCaptionFont(language)
    const tradicional = C.buildCaptionsFromWhisperWords(words,segundos,0,4), curto = F.agruparLegendaFaceless15(words,segundos)
    const entrada = {clipUrls:['a','b','c'],voiceoverUrl:'voz',voiceoverScript:script,captionLanguage:language,
      sceneCaptions:[],duration:longa?30:15,quality:'cinematic_ai',realAudioDuration:segundos,whisperWords:anterior,
      ...(novo ? {captionWords:novo} : {}), musicUrl:null, watermark:false, ...(longa ? {omniMultiBloco:true,clipSeconds:[10,10,10]} : {})}
    const filme = C.buildCreatomateSource(entrada)
    const f1 = json(filme)
    const aplicado = F.aplicarFaceless15(f1,{ativo:true,fases:['f1']},{whisperWords:anterior,captionWords:novo || undefined,captionLanguage:language})
    assert.equal(aplicado.f1?.chunker,'whisper')
    const estilos = S.AD_CAPTION_STYLES.map(({id}) => filme.elements.filter(S.isCaptionElement).map(e=>({...e,...S.captionStyleOverrides(id)})))
    return json({bruto,words,tradicional,curto,filme,f1,estilos})
  }
}
const antes = montar(true), depois = montar(false)
const semLegenda = s => s.elements.filter(e=>e.type !== 'text' || ![5,7].includes(e.track))
const formatar = w => w.map(x=>x.word + ' ' + x.start + '–' + x.end).join(' · ')
const docs = ['# Legenda do roteiro · 30/12/2026', '',
  '**TESTADO LOCALMENTE** · Entradas inventadas em `scripts/test-legenda-do-roteiro-3012.mjs`. A base é `211d63264`. Cada intervalo indica início e fim em segundos antes do agrupamento. Os blocos de 15 s aparecem abaixo dos tempos. A barra separa telas.', '',
  '**FATO CONFIRMADO** · Em `lib/captionScriptSpelling.ts:510–515,604–619`, a base já recupera letras em muitos casos, mas limita inícios ao último início ouvido. Repetir o tempo de uma palavra pode deixar as seguintes sem duração. O ensaio distingue texto recuperado de tempo útil.', '',
  '**IMPLEMENTADO** · `lib/legendaDoRoteiro3012.ts:30` recebe o roteiro da síntese. Em `app/api/compose/route.ts:3928–3929`, a correção fica separada da lista que guia cortes e conferência. Sem tempo livre, a palavra da borda divide seu intervalo com as que faltam. A regra de agrupamento continua a mesma. Novas palavras e pausas recuperadas podem mudar os grupos nos casos corrigidos.', '',
  '**TESTADO LOCALMENTE** · '+casos.length+' casos com sequência completa e tempos positivos, ordenados e dentro da janela. As duas montagens e os três estilos opcionais passaram pela conferência do texto na trilha 5. Se a base já escrevia a palavra certa, isso aparece nas duas colunas, como na troca de vogal em russo.', '',
  '**QUESTÃO PENDENTE** · Sem áudio, render ou revisão dos filmes citados. A duração medida delimita a cauda. Uma pausa e uma palavra omitida não se distinguem só pela transcrição.', '',
  '| Caso e áudio | O que o reconhecimento entregou | Antes | Depois |','|---|---|---|---|']
const saida = x => formatar(x.words) + '<br>**' + x.curto.map(c=>c.text).join(' / ') + '**'
function prova(c, d) {
  const [nome,lg,esperado,,fim] = c
  const alvo = normal(esperado)
  assert.equal(texto(d.words), alvo, nome + ' · texto')
  for (const grupo of [d.curto,d.tradicional]) assert.equal(texto(grupo.flatMap(g=>g.words)),alvo,nome + ' · tela')
  let t = 0
  for (const w of d.words) {
    assert.ok(w.start >= t && w.start < w.end && w.end <= fim,nome + ' · ' + formatar(d.words))
    t = w.end
  }
  for (const els of [d.filme.elements,d.f1.elements,...d.estilos]) {
    const tela = els.filter(e=>e.track===5 && e.type==='text')
    assert.ok(tela.length,nome)
    for (const [i,e] of tela.entries()) {
      assert.ok(e.time >= 0 && e.duration > 0 && e.time + e.duration <= (tela[i+1]?.time ?? fim) + 1e-6,
        nome+' · tempo da tela '+JSON.stringify([e.time,e.duration,tela[i+1]?.time,fim]))
    }
    const semCor = e => e.text.replace(/\[\/?color[^\]]*\]/g,'')
    const textoTela = tela.filter(e=>e.enter_transition).map(semCor).join(' ')
    assert.equal(textoTela,alvo.toUpperCase(),nome+' · elementos')
    if (['ar','he'].includes(lg)) assert.ok(tela.every(e=>e.text_direction==='rtl'))
  }
}
const falhas = []
const resultados = casos.map(c=>{
  try {
    const a = antes(c), d = depois(c)
    prova(c,d)
    for (const k of ['filme','f1']) assert.deepEqual(semLegenda(d[k]),semLegenda(a[k]))
    docs.push(['', c[0]+' · '+c[1]+' · '+c[4]+' s',formatar(d.bruto),saida(a),saida(d),''].join(' | ').trim())
    return d
  } catch (err) { falhas.push(c[0]+' · '+c[1]+' · '+err.stack) }
})
if (falhas.length) throw new Error(falhas.join('\n'))
const intervalo = (n,i,j,ini,fim) => {
  const {words:w} = resultados[n]
  assert.deepEqual([w[i].start,w[j].end],[ini,fim],casos[n][0])
}
intervalo(0,4,6,1.9,5)
intervalo(1,4,7,1.9,6)
intervalo(2,2,4,.9,2.5)
intervalo(3,5,5,2.4,3)
intervalo(4,1,1,.5,.9)
intervalo(9,2,3,.9,2)
intervalo(10,2,3,1,1.9)
intervalo(11,2,2,1,1.4)
intervalo(11,3,3,6,6.4)
intervalo(12,2,3,1,1.4)
intervalo(13,2,2,1,1.9)
intervalo(14,1,1,.5,1.4)
intervalo(15,1,1,.5,1.4)
intervalo(16,1,1,.5,2.4)
intervalo(17,2,2,1,3.4)
intervalo(18,2,2,1,1.9)
intervalo(19,1,1,.5,1.9)
intervalo(20,2,2,1,1.9)
intervalo(21,2,2,1,2.4)
intervalo(36,5,5,2.4,5)
intervalo(37,2,2,1,2.4)
intervalo(38,1,3,.5,.9)

const longas = ['We left the window open. The cat came back before the rain', 'O vento abriu a porta. O gato saiu para brincar']
for (const [i,s] of longas.entries()) {
  const c = ['controle',i?'pt':'en',s,s.replace('.','!'),14]
  for (const longa of [false,true]) assert.deepEqual(depois(c,longa),antes(c,longa))
  const semFim = [...c]
  semFim[3] = c[3].split(' ').slice(0,-3).join(' ')
  semFim[4] = 26
  const d = depois(semFim,true)
  prova(semFim,d)
  assert.deepEqual(semLegenda(d.filme),semLegenda(antes(semFim,true).filme))
}
const load = createOfflineLoader({env}), corrigir = load(modulo).legendaDoRoteiro3012
for (const [lg,s,a] of [['ja','小さな猫が眠る','駅 前'],['zh','小猫睡着了','晚 安'],['th','แมวน้อยหลับแล้ว','รถ ไฟ'],['en','The train left at dawn','water falls fast'],['en','The little cat was asleep','Le petit chat dormait']]) {
  const w = ouvir(a)
  assert.equal(corrigir(w,s,6,lg,w),undefined)
}
for (const w of [[],[{word:'cat',start:-1,end:0}], [{word:'cat',start:2,end:1}]]) assert.equal(corrigir(w,'cat sleeps',4,'en',w),undefined)
const reescrito = ouvir('She fed the')
assert.equal(texto(corrigir(reescrito,'She fed the cat',6,'en',reescrito)), 'She fed the cat')
const corte = 'The woodpecker flew '.repeat(190)
assert.equal(corte.length,3800)
const longo = ouvir(corte.trim()).map((w,i)=>({...w,start:i*.2,end:i*.2+.18}))
assert.equal(texto(corrigir(longo,corte+'never sent 25%',114,'en',[...longo,...ouvir('never sent 25%')]) ?? []).length,3799)
const mutantes = [
  [0,'if (nr && nf === nr','if (nr && !nf && r === a.length) return undefined\n    if (nr && nf === nr'],
  [1,'ws[f]?.start ?? segundos','ws[f]?.start ?? prev?.end ?? segundos'],
  [2,'} else if (nr) {','} else if (nr && !fi) {'],
  [3,'} else if (nr) {','} else if (nr && !/^[0-9]+$/.test(a[ri - 1])) {'],
  [4,'word: tokens[ri + i]','word: ws[fi + i].word'],
  [5,'if (r < a.length) out.push','if (!nr && nf) out.push(...ws.slice(fi,f))\n    if (r < a.length) out.push'],
  [16,'nf ? ws[f - 1].end','nf ? ws[fi].end'],
]
for (const [n,de,para] of mutantes) {
  assert.ok(ler(modulo).includes(de))
  const fn = createOfflineLoader({env,source:(p,s)=>p===modulo?s.replace(de,para):s})(modulo).legendaDoRoteiro3012
  const [,lg,s,asr,fim] = casos[n], w = ouvir(asr)
  const x = fn(w,s,fim,lg,antes(casos[n]).words) ?? antes(casos[n]).words
  assert.notDeepEqual(json(x.map(({word,start,end})=>[word,start,end])),resultados[n].words.map(({word,start,end})=>[word,start,end]),'mutante '+n)
}
docs.push('', '**TESTADO LOCALMENTE** · Controles sem erro em inglês e português com 15 s e em blocos. A comparação integral inclui o texto, as quebras, os tempos, as duas montagens e os estilos padrão, clean, yellow e boxed. Nos casos corrigidos também se comparam os elementos fora das trilhas de legenda.', '',
  'Os mutantes reabrem a perda no fim, a compressão da última frase, o corte no meio, a omissão depois de número, a troca de vogal, a palavra extra e o tempo incompleto da sigla. Para reproduzir, execute `node scripts/test-legenda-do-roteiro-3012.mjs`.', '')
if (process.argv.includes('--documentar')) writeFileSync('docs/semana-3/legenda-antes-depois-3012.md',docs.join('\n'))
console.log(casos.length+' casos, 4 controles idênticos, 2 longos corrigidos, '+mutantes.length+' mutantes detectados')

