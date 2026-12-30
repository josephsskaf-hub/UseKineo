// PARTE-DO-AUTOR-2612 — nenhuma parte que o autor escreveu fica sem a imagem dela, e a parte longa não fica num plano só. Guardião sem rede e sem custo; as histórias são nossas.
// Trava: (a) a imagem da cena é achada no plano pronto mesmo reescrita, e nunca leva junto a moldura; (b) o plano de cada parte guarda o mesmo entorno, e o que já saía certo sai igual; (c) sem achar, a parte nasce do
// construtor; (d) as palavras do autor voltam, as do nosso escritor não; (e) a fala longa é cortada em frases, sem perder palavra, em oito línguas; (f) nos blocos, com e sem a voz medida, toda parte tem plano, o
// plano a mais é o primeiro a sair, e a foto da cena só abre a parte que ela mostra; (g) a rota inteira: elenco com um ser que não é gente, só bichos, sem gente nenhuma, texto maior que 10 s por cena e falas com o
// nome de quem fala; (h) a fala da cena que não é a das partes letra por letra ainda diz de quem é; (i) as duas chaves: 'internal' é só a casa, e o pedido do cliente sai igual ao de antes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { comParteDoAutor2612 } from './test-support/parte-do-autor-2612.mjs'

const MOD = 'lib/cinematic/parteDoAutor2612.ts', PARTE = 'lib/cinematic/planoPorParte2412.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', FALA = 'lib/cinematic/falaXImagemBlocos0912.ts', FOTOS = 'lib/cinematic/fotosDasCenas2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const troca = (de, para) => (t) => { if (t.split(de).length !== 2) throw new Error('contraprova sem alvo único: ' + de.slice(0, 80)); return t.replace(de, () => para) }
// tudo aqui roda com as chaves em 'public', seja qual for a do repositório; (i) prova os outros estados
const fonte = (mudar, chaves = ['public']) => (rel, t) => { const lida = comParteDoAutor2612(...chaves)(rel, lf(t)); return mudar[rel] ? mudar[rel](lida) : lida }
const carrega = (mudar = {}, chaves) => { const L = createOfflineLoader({ mocks: { '@fal-ai/client': { fal: {} } }, globals: { setTimeout, clearTimeout }, source: fonte(mudar, chaves) }); return { M: L(MOD), P: L(PARTE), B: L(BLOCO), F: L(FOTOS) } }
const limpa = (s) => String(s ?? '').replace(/\s+/g, ' ').trim(), plano = (x) => { assert.ok(x, 'nada saiu'); return JSON.parse(JSON.stringify(x)) }
/** Uma volta do relógio entre um filme e outro: cada um carrega a rota inteira de novo, e é aqui que a memória do anterior é devolvida. */
const folga = () => new Promise((r) => setTimeout(r, 0))
let passou = 0
const certo = (nome, f) => { f(); passou++; if (process.env.VERBOSO) console.log('ok ' + nome) }

// ═══ a história ═══
const NILO = [
  ['En una colina vivía Nilo, un zorro diminuto que jugaba cada noche junto a un lago de plata.', 'Nilo, a tiny fox cub with orange fur, plays with fireflies beside a silver lake at night', /fireflies/],
  ['Una noche levantó la cabeza y vio que el cielo estaba muy oscuro.', 'Nilo looks up with wide eyes at a dark sky above the tall trees', /dark sky/],
  ['"Tengo sueño y no puedo brillar", susurró la luna desde una nube.', 'a small round moon with a sleepy face rests alone on a soft cloud', /soft cloud/],
  ['"Yo te acompaño hasta la cima", dijo Nilo, y la abrazó con cuidado.', 'Nilo hugs the small round moon between his front paws and smiles at it', /hugs the small round moon between/],
  ['Nilo avanzó entre los pinos con una vieja linterna que iluminaba todo el sendero.', 'Nilo walks along a forest path at night with a lantern in his mouth', /forest path/],
  ['Cruzó un río frío, paso a paso y piedra a piedra, sin soltarla nunca.', 'Nilo crosses a shallow river stepping from stone to stone in the dark', /shallow river/],
  ['Y subió una colina muy alta, aunque ya estaba muy cansado.', 'Nilo climbs a steep rocky hill, tired, the small round moon floating beside him', /climbs a steep/],
  ['De pronto la luna se encendió poco a poco, muy blanca, sobre el valle.', 'on the hill top the small round moon glows brighter and brighter', /brighter and brighter/],
  ['"¡Gracias, Nilo!", dijo la luna, y subió despacio hacia el cielo de invierno.', 'the small round moon floats up into the night sky while Nilo waves one paw', /waves one paw/],
  ['Desde aquella noche Nilo busca su luz y sonríe. Cuidar de una amiga vale más que el oro, y él no lo olvida.', 'Nilo sits on the hill top and smiles at the full moon in the sky', /sits on the hill top/],
]
const partesDe = (h) => h.map(([voiceover, pexelsQuery]) => ({ voiceover, pexelsQuery }))
const ESTILO = 'stylized 3D animated film look, soft rounded shapes'
const moldura = (visual) => `Film visual medium: ${ESTILO}. ${ESTILO}. ${visual} The same main character appears in this scene, consistent design: Nilo, the tiny fox. 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, same 3D animated art style in every scene`
const semRosto = (visual) => `Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. ${visual}, faceless cinematic b-roll, focus on the described subject and its environment, no foreground human faces, photorealistic, ultra-detailed, smooth camera motion, no watermark`

// ═══ (a) a imagem reescrita é achada ═══
function achar({ M }) {
  const acha = (texto, cena, esperado) => { const l = M.lugarDaImagem2612(texto, cena); assert.ok(l, 'não achou: ' + cena.slice(0, 60)); assert.equal(texto.slice(l.de, l.ate), esperado) }
  const CENA = 'Nilo looks up with wide eyes as a tiny silver moon hides above the tall trees, soft light all around.'
  acha(moldura(CENA), CENA, CENA) // inteira: o lugar exato
  for (const veste of [moldura, semRosto]) {
    // no meio, no começo e no fim; uma palavra tirada, uma descrição posta, um nome no lugar do apelido
    for (const [cena, reescrita] of [
      [CENA, 'Nilo looks up with wide eyes as the moon hides above the tall trees, soft light all around'],
      ['A tiny silver moon floats over the frozen lake while Nilo waves.', 'the moon floats over the frozen lake while Nilo waves'],
      ['Nilo waves at the frozen lake under a tiny silver moon.', 'Nilo waves at the frozen lake under the moon'],
      ['Nilo pours warm tea for the tired young man.', 'Nilo pours warm tea for the lighthouse keeper'],
      ['Nilo opens the wooden box and finds an old brass key.', 'Nilo, a small orange 3D fox wearing a green scarf and brown boots, opens the wooden box and finds an old brass key'],
      ['Nilo pulls the heavy rope while the owl guards the lantern and the storm shakes the pier.', 'Nilo pulls the heavy rope while the owl, an old gray owl with round amber eyes and a torn left wing, guards the lantern and the storm, a wall of black clouds with white lightning and sideways rain, shakes the pier'],
      ['The young man pours tea for the old sailor at the counter.', 'the lighthouse keeper pours tea for the old sailor at the counter'],
      ['A quiet harbor at dawn. A tiny silver boat leaves the pier.', 'A quiet harbor at dawn. the boat leaves the pier'],
    ]) acha(veste(veste === semRosto ? reescrita : reescrita + '.'), cena, reescrita)
  }
  // outra cena, ou a mesma duas vezes: não dá para saber
  assert.equal(M.lugarDaImagem2612(moldura('Two sailors repair a torn net on the deck.'), CENA), null)
  assert.equal(M.lugarDaImagem2612(moldura(`${CENA} ${CENA}`), CENA), null)
  assert.equal(M.lugarDaImagem2612(moldura('Nilo looks up with wide eyes.'), CENA), null) // só o começo dela: o resto virou outra coisa
  assert.equal(M.lugarDaImagem2612(moldura(''), ''), null)
  // 400 reescritas sorteadas: o trecho achado é a cena reescrita, e a moldura sai inteira
  let s = 7
  const sorte = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * n) }
  const QUEM = ['Nilo', 'an old sailor', 'the baker', 'two sisters', 'a gray cat', 'the clockmaker'], FAZ = ['lifts a cracked teacup toward the window', 'follows wet footprints across the wooden floor', 'folds a yellow map beside the lamp', 'counts seven brass keys on the table'], ONDE = ['inside a narrow kitchen at dusk', 'near the frozen harbor before sunrise', 'under a stone bridge in the rain', 'behind the empty theater at midnight']
  for (let i = 0; i < 400; i++) {
    const cena = `${QUEM[sorte(6)]} ${FAZ[sorte(4)]} as a tiny silver moon hangs ${ONDE[sorte(4)]}, thin mist drifting past.`, w = cena.slice(0, -1).split(' ')
    const op = sorte(4), k = 1 + sorte(w.length - 2)
    if (op === 0) w.splice(w.indexOf('a', 3), 4, 'the', 'moon'); else if (op === 1) w.splice(k, 1); else if (op === 2) w.splice(k, 0, 'slowly', 'and', 'quietly'); else w[k] = 'something'
    const nova = w.join(' '), veste = i % 2 ? moldura : semRosto, texto = veste(veste === moldura ? nova + '.' : nova), l = M.lugarDaImagem2612(texto, cena)
    assert.ok(l, `sorteio ${i}: não achou`)
    // uma palavra trocada bem na ponta pode ficar de fora da moldura ou dentro do trecho; nunca uma frase da moldura
    assert.ok(Math.abs(l.de - texto.indexOf(nova)) <= 12 && Math.abs(l.ate - texto.indexOf(nova) - nova.length) <= 12, `sorteio ${i}: "${texto.slice(l.de, l.ate)}" x "${nova}"`)
  }
}

// ═══ (h) de quem é a fala de cada cena ═══
function donos({ M }) {
  const de = (partes, falas) => { const r = M.partesNasCenas2612(partes, falas); return r && plano(r).map((c) => c.map((t) => [t.parte, t.fala])) }
  const DIALOGO = ['Nilo jugaba junto al lago.', 'Luna: —¡Tengo sueño y no puedo brillar!', 'Nilo: —¡Yo te acompaño hasta la cima!', 'La luna brilló sobre el valle.']
  // o nome de quem fala saiu da cena e ficou nas partes
  assert.deepEqual(de(DIALOGO, ['Nilo jugaba junto al lago. —¡Tengo sueño y no puedo brillar!', '—¡Yo te acompaño hasta la cima! La luna brilló sobre el valle.']), [[[0, 'Nilo jugaba junto al lago.'], [1, '—¡Tengo sueño y no puedo brillar!']], [[2, '—¡Yo te acompaño hasta la cima!'], [3, 'La luna brilló sobre el valle.']]])
  // a fala de antes da primeira marca fica com a primeira parte; a palavra que só a cena tem, com quem fala antes dela
  assert.deepEqual(de(['The bell rings at noon.', 'Nobody opens the door.'], ['Listen to this. The bell rings at noon, again. Nobody opens the door.']), [[[0, 'Listen to this. The bell rings at noon, again.'], [1, 'Nobody opens the door.']]])
  // a cena dividida: cada pedaço continua da mesma parte
  assert.deepEqual(de(['The bell rings at noon and the whole street stops to listen.', 'Nobody opens the door.'], ['The bell rings at noon', 'and the whole street stops to listen. Nobody opens the door.']), [[[0, 'The bell rings at noon']], [[0, 'and the whole street stops to listen.'], [1, 'Nobody opens the door.']]])
  // o nome de quem fala sai das partes só quando é assim que as cenas ficaram; com a fala de antes da primeira marca também
  const como = (partes, semNome, cenas) => { const r = M.partesComoAsCenas2612(partes, semNome, cenas); return r && plano(r) }, SEM_NOME = DIALOGO.map((v) => v.replace(/^(?:Luna|Nilo): /, ''))
  assert.deepEqual(como(DIALOGO, SEM_NOME, [`${SEM_NOME[0]} ${SEM_NOME[1]}`, `${SEM_NOME[2]}  ${SEM_NOME[3]}`]), SEM_NOME); assert.deepEqual(como(DIALOGO, SEM_NOME, [`Escucha. ${SEM_NOME[0]} ${SEM_NOME[1]}`, `${SEM_NOME[2]} ${SEM_NOME[3]}`]), SEM_NOME)
  assert.equal(como(DIALOGO, SEM_NOME, [`${DIALOGO[0]} ${DIALOGO[1]}`, `${DIALOGO[2]} ${DIALOGO[3]}`]), null) // as cenas guardaram o nome: a conta já bate
  assert.equal(como(['The boy asks', 'Dad: Where is the lamp?', 'Mom: Under the stairs!'], ['The boy asks', 'Where is the lamp?', 'Under the stairs!'], ['The boy asks Dad: Where is the lamp?', 'Under the stairs!']), null) // só um dos dois saiu da cena
  assert.equal(como(DIALOGO, DIALOGO, [DIALOGO.join(' ')]), null)
  assert.equal(como(['Dad: light the lamp.'], ['light the lamp.'], ['By daylight the lamp.']), null); assert.equal(como(['Dad: light the lamp.'], ['light the lamp.'], ['By day-light the lamp.']), null) // o fim é em palavra inteira
  // outro texto, ou uma cena que não fala nada das partes: não dá para saber
  assert.equal(de(['The bell rings at noon.', 'Nobody opens the door.'], ['Two sailors repair a torn net.', 'The wind is cold.']), null); assert.equal(de(['The bell rings at noon.', 'Nobody opens the door.'], ['The bell rings at noon. Nobody opens the door.', 'Subscribe now']), null)
}

// ═══ (b)(c) o plano de cada parte ═══
const CENA23 = 'Nilo looks up with wide eyes as a tiny silver moon hides above the tall trees, soft light all around.'
const REESCRITA23 = 'Nilo looks up with wide eyes as the moon hides above the tall trees, soft light all around.'
/** Como a casa montava antes, copiado da versão de 24/12: a prova de que o que já saía certo sai igual. */
const antigo = (partes, grupo, visual, pronto) => { const onde = pronto.indexOf(visual); return grupo.map((k) => { const { voiceover: fala, pexelsQuery: marca } = partes[k], bruto = marca.split(' ').length >= 8 ? marca : /[?？]\s*["”’']?$/u.test(fala) ? visual : `Depict this exact action and setting: ${fala}${marca ? ` Surroundings: ${marca}` : ''}`; return pronto.slice(0, onde) + bruto.replace(/[.\s]+$/u, '') + (/[.]$/.test(visual) ? '.' : '') + pronto.slice(onde + visual.length) }) }
function partes({ P }) {
  const partes10 = partesDe(NILO), faz = (extra = {}) => P.planosDasPartes2412({ partes: partes10, grupo: [1, 2], visualDaCena: CENA23, planoPronto: moldura(CENA23), ...extra })
  // plano inteiro: igual ao de antes, letra por letra
  assert.deepEqual(plano(faz()).map((p) => p.prompt), antigo(partes10, [1, 2], CENA23, moldura(CENA23)))
  const curtas = partes10.map((p, i) => ({ ...p, pexelsQuery: ['silver lake', 'dark sky', 'sleepy moon'][i] ?? p.pexelsQuery }))
  assert.deepEqual(plano(P.planosDasPartes2412({ partes: curtas, grupo: [1, 2], visualDaCena: CENA23, planoPronto: moldura(CENA23) })).map((p) => p.prompt), antigo(curtas, [1, 2], CENA23, moldura(CENA23)))
  // plano reescrito: as duas partes aparecem, cada uma com a sua imagem, no MESMO entorno, e nada da cena sobra
  const r = plano(faz({ planoPronto: moldura(REESCRITA23) })), [antes, depois] = moldura('@@.').split('@@')
  assert.equal(r.length, 2)
  r.forEach((p, i) => { assert.equal(p.prompt, antes + NILO[1 + i][1] + depois); assert.equal(p.voiceover, NILO[1 + i][0]); assert.equal(p.parte, 1 + i) })
  // a cena sumiu do plano: sem construtor, como antes; com ele, a parte nasce dele
  const outro = moldura('Two sailors repair a torn net on the deck.')
  assert.equal(faz({ planoPronto: outro }), null)
  assert.deepEqual(plano(faz({ planoPronto: outro, planoNovo: (i) => `STYLE. ${i} CAST.` })).map((p) => p.prompt), [`STYLE. ${NILO[1][1]}. CAST.`, `STYLE. ${NILO[2][1]}. CAST.`])
  // pergunta de marca curta: a imagem é a da cena quando ela mostra a marca, e a da marca quando não mostra
  const pergunta = (marca) => { const ps = [{ voiceover: 'The bakery opens before dawn on market day.', pexelsQuery: 'old bakery' }, { voiceover: 'But who left the ring inside the bread?', pexelsQuery: marca }]; return plano(P.planosDasPartes2412({ partes: ps, grupo: [0, 1], visualDaCena: 'An old bakery at dawn, warm ovens glowing.', planoPronto: moldura('An old bakery at dawn, warm ovens glowing.') }))[1].prompt }
  assert.match(pergunta('silver ring inside bread'), /only subject of the shot: silver ring inside bread/); assert.match(pergunta('warm ovens'), /An old bakery at dawn/)
  // uma parte por cena só interessa quando há parte longa
  assert.equal(P.partesPorCena2412(partes10, partes10.map((p) => p.voiceover)), null)
  assert.deepEqual(plano(P.partesPorCena2412(partes10, partes10.map((p) => p.voiceover), true)), partes10.map((_, i) => [i]))
  assert.equal(P.planosDasPartes2412({ partes: partes10, grupo: [4], visualDaCena: CENA23, planoPronto: moldura(CENA23), segundos: () => 5 }), null)
}

// ═══ (d) as palavras do autor ═══
function palavras({ M }) {
  const marcas = NILO.map(([, v]) => v), ponto = (v) => v + '.'
  const dele = ponto(NILO[7][1]), nosso = 'on the hill top a tiny silver moon glows.'
  assert.equal(M.comAsPalavrasDoAutor2612(moldura('on the hill top the moon glows brighter and brighter.'), dele, ['fox', 'moon'], marcas), moldura(dele))
  assert.equal(M.comAsPalavrasDoAutor2612(moldura('on the hill top the moon glows.'), nosso, ['fox', 'moon'], marcas), moldura('on the hill top the moon glows.')) // o nosso escritor inventou "silver": continua fora
  assert.equal(M.comAsPalavrasDoAutor2612(moldura('on the hill top the moon shines.'), dele, ['fox', 'moon'], marcas), moldura('on the hill top the moon shines.')) // outra regra também mexeu: fica como ela deixou
  assert.equal(M.comAsPalavrasDoAutor2612(moldura(dele), dele, ['moon'], marcas), moldura(dele))
}

// ═══ (e) a fala longa ═══
const LONGAS = {
  en: ['The ship left the harbor with nobody at the wheel. Dr. Rose Hale watched it from the pier until the lamp on the mast went out, and wrote the hour in her notebook.', 2],
  es: ['El barco salió del puerto sin nadie al timón. La doctora lo miró desde el muelle hasta que la lámpara del mástil se apagó, y anotó la hora en su cuaderno.', 2],
  pt: ['O barco saiu do porto sem ninguém no leme. A doutora olhou do cais até a lâmpada do mastro apagar, e anotou a hora no caderno que levava no bolso do casaco.', 2],
  fr: ['Le bateau a quitté le port sans personne à la barre. La docteure l’a regardé depuis le quai jusqu’à ce que la lampe du mât s’éteigne, puis elle a noté l’heure.', 2],
  de: ['Das Schiff verließ den Hafen, und niemand stand am Steuer. Die Ärztin sah ihm vom Pier aus nach, bis die Lampe am Mast erlosch, und schrieb die Uhrzeit auf.', 2],
  tr: ['Gemi, dümende kimse yokken limandan ayrıldı. Doktor, direkteki lamba sönene kadar rıhtımdan onu izledi ve saati paltosunun cebindeki deftere yazdı.', 2],
  ar: ['غادرت السفينة الميناء ولم يكن أحد على الدفة. راقبتها الطبيبة من الرصيف حتى انطفأ المصباح على الصاري، ثم كتبت الساعة في دفترها القديم.', 2],
  hi: ['जहाज़ बंदरगाह से निकला और पतवार पर कोई नहीं था। डॉक्टर उसे घाट से देखती रही जब तक मस्तूल की बत्ती बुझ नहीं गई, फिर उसने समय अपनी कॉपी में लिखा।', 2],
}
function falaLonga({ M }) {
  const s = M.segundosDaFala2612
  for (const [lingua, [fala, n]] of Object.entries(LONGAS)) {
    const p = M.pedacosDaFala2612(fala, s, false)
    assert.equal(p.length, n, lingua); assert.equal(p.join(' '), fala, lingua); assert.ok(p.every((x) => s(x) >= 2 && s(x) <= 9), `${lingua}: ${p.map(s)}`)
    if (!['hi'].includes(lingua)) assert.match(p[0], /[.]$/, lingua) // corta no fim da frase, e não na vírgula mais perto do meio
  }
  assert.equal(M.pedacosDaFala2612(LONGAS.en[0], s, false)[1].startsWith('Dr. Rose'), true) // "Dr." não fecha frase
  // curta: inteira; a última do filme com duas frases, a partir de 6 s: uma por plano; com uma frase só: inteira
  const DUAS = 'From that night on Nilo always looks up and smiles. Helping a friend is the brightest light of all.', UMA = 'From that night on Nilo looks up at the sky above the hill and he always smiles at his old friend.'
  assert.equal(M.pedacosDaFala2612(DUAS, s, false).length, 1); assert.equal(M.pedacosDaFala2612(DUAS, s, true).length, 2); assert.equal(M.pedacosDaFala2612(UMA, s, true).length, 1)
  // a segunda frase curta também ganha o plano dela, até o piso de 2 s; e o texto curto para o filme conta mais tempo de tela para cada parte
  const FECHO = 'The harbor keeps its secret under the ice, and nobody has asked about it since 1931. The story continues here very soon.'
  assert.deepEqual(plano(M.pedacosDaFala2612(FECHO, s, true)), [FECHO.slice(0, FECHO.indexOf(' The story')), 'The story continues here very soon.'])
  const NOVE = 'x'.repeat(120), curto = M.segundosNoFilme2612('y'.repeat(400), 35), cheio = M.segundosNoFilme2612('y'.repeat(700), 35)
  assert.ok(s(NOVE) < 9 && curto(NOVE) > 9 && cheio(NOVE) === s(NOVE)); assert.ok(M.segundosNoFilme2612('y'.repeat(40), 60)(NOVE) <= s(NOVE) * 1.3 + 1e-9); assert.equal(M.segundosNoFilme2612('y'.repeat(700), 35, 2)(NOVE) < s(NOVE), true)
  // muito longa: até quatro pedaços, nenhuma palavra perdida
  const LONGUISSIMA = Object.values(LONGAS).slice(0, 5).map(([f]) => f).join(' ')
  const q = M.pedacosDaFala2612(LONGUISSIMA, s, true); assert.equal(q.length, 4); assert.equal(q.join(' '), LONGUISSIMA)
  // reticências no meio da frase não abrem outra
  assert.ok(M.pedacosDaFala2612('The old door will open again tonight... but only for the one who kept the key for forty years, and only once, on the longest night of the whole winter of that year.', s, false).every((x) => !x.startsWith('but')))
  // o que dá para mostrar
  assert.equal(M.oQueMostrar2612('The tower rang again at noon. Follow for more stories.', true), 'The tower rang again at noon.')
  assert.equal(M.oQueMostrar2612('Follow for part two.', true), null); assert.equal(M.oQueMostrar2612('Who left the ring inside the bread?', true), null)
  assert.equal(M.oQueMostrar2612('only for the one who kept the key.', true), null); assert.equal(M.oQueMostrar2612('The tower rang again at noon.', false), null)
  assert.equal(M.oQueMostrar2612('🎙️ Luna: —Gracias por traerme a casa, Nilo.', true), '—Gracias por traerme a casa, Nilo.')
}
/** De onde se olha, dito pelo autor em marcas de poucas palavras. */
const COM_CAMERA = ['fixed camera on the empty pier', 'static shot of the pier', 'hands typing closeup', 'aerial view of the city', 'top-down map on a table', 'POV walking in the woods', 'one continuous take of the dancer', 'the street, no cuts', 'the lake from above', 'cámara fija en el muelle vacío', 'primer plano de las manos', 'plano general del puerto', 'câmera parada no cais vazio', 'plano-sequência no corredor', 'o porto visto de cima',
  'gros plan sur les mains', "vue d'en haut du port", 'caméra fixe sur le quai', 'Nahaufnahme der Hände', 'feste Kamera am leeren Steg', 'der Hafen von oben', 'primo piano delle mani', "il porto dall'alto", 'zbliżenie na dłonie', 'sabit kamera boş iskele', 'yakın plan eller', 'крупный план рук', 'неподвижная камера на пустом причале', 'σταθερή κάμερα στην προβλήτα', 'كاميرا ثابتة على الرصيف', 'खाली घाट पर स्थिर कैमरा', 'מצלמה קבועה על המזח', '空の桟橋を固定カメラで', '空荡码头的固定镜头', '빈 부두 고정 카메라']
const SEM_CAMERA = ['empty pier at dawn', 'Istanbul skyline', 'old map of the city', 'frying pan with eggs', 'pan recién horneado', 'ajo picado en la tabla', 'vista de la ciudad de noche', 'éclipse totale', 'plano antiguo del barco', 'the long road home', 'mulher na cozinha', 'ein leerer Steg', 'пустой причал', 'ميناء فارغ', 'खाली घाट', 'boş iskele', 'takes the bread']
function olhares({ P, M }) {
  const longa = [{ voiceover: 'A bell cracks in the tower.', pexelsQuery: 'old bell tower' }, { voiceover: LONGAS.en[0], pexelsQuery: 'ship leaving harbor' }], cena = 'A dark ship drifts out of a foggy harbor.'
  const faz = (partes, grupo = [1], visual = cena) => plano(P.planosDasPartes2412({ partes, grupo, visualDaCena: visual, planoPronto: moldura(visual), segundos: M.segundosDaFala2612 }))
  // marca curta: o primeiro plano é o da cena, sem tirar nem pôr; o segundo mostra a frase seguinte, no lugar da marca e com o mesmo entorno
  const r = faz(longa), [antes, depois] = moldura('@@.').split('@@')
  assert.equal(r.length, 2); assert.equal(r[0].prompt, moldura(cena)); assert.equal(r[0].daCena, true); assert.equal(r[1].olhar, 1)
  assert.equal(r[1].prompt, `${antes}Depict this exact action and setting: ${r[1].voiceover} Surroundings: ship leaving harbor${depois}`)
  assert.equal(`${r[0].voiceover} ${r[1].voiceover}`, LONGAS.en[0])
  // plano escrito: a mesma imagem do autor, de outro ponto; se ele disse de onde se olha, a câmera é dele e fica um plano só
  const escrito = (marca) => [longa[0], { ...longa[1], pexelsQuery: marca }]
  const e = faz(escrito('a dark ship drifts out of a foggy harbor with nobody on deck'), [0, 1])
  assert.equal(e.length, 3); assert.ok(e[2].prompt.includes(`${M.OUTRO_OLHAR_2612} a dark ship drifts out of a foggy harbor with nobody on deck.`)); assert.equal(e[2].parte, 1)
  assert.equal(faz(escrito('close-up of the empty wheel of a dark ship leaving the harbor'), [0, 1]).length, 2)
  // e a marca curta também: a câmera escrita em qualquer língua deixa um plano só, seja afirmação ou pergunta
  const CAIS = 'The last boat slipped away from the empty pier. Would anyone ever come back to this quiet harbor?', caes = (marca) => P.planosDasPartes2412({ partes: [longa[0], { voiceover: CAIS, pexelsQuery: marca }], grupo: [1], visualDaCena: cena, planoPronto: moldura(cena), segundos: M.segundosDaFala2612 })
  for (const marca of COM_CAMERA) { assert.equal(M.cameraDoAutor2612(marca), true, 'câmera não lida: ' + marca); assert.equal(caes(marca), null, 'a câmera do autor virou dois planos: ' + marca) }
  for (const marca of SEM_CAMERA) assert.equal(M.cameraDoAutor2612(marca), false, 'câmera onde não há: ' + marca)
  // sem câmera escrita, a pergunta do fim mostra o lugar da marca um instante depois: não vira ação, não repete o gesto e não manda olhar de outro lado
  const pergunta = plano(caes('empty pier at dawn')); assert.equal(pergunta.length, 2)
  assert.equal(pergunta[1].prompt, `${antes}${M.DEPOIS_2612} empty pier at dawn${depois}`); assert.doesNotMatch(M.DEPOIS_2612, /side|angle|closer|wider|view|camera/i)
  // o meio da frase não vira ação: o lugar da marca, um instante depois
  const semPonto = faz([longa[0], { ...longa[1], voiceover: 'the ship left the harbor with nobody at the wheel and the doctor watched it from the pier until the lamp on the mast went out forever behind the gray rocks' }])
  assert.ok(semPonto[1].prompt.includes(`${M.DEPOIS_2612} ship leaving harbor.`))
  // numa cena de duas partes, a frase cortada no meio não vira ação pela metade: o primeiro plano mostra a fala inteira
  const inteira = 'the ship left the harbor with nobody at the wheel and the doctor watched it from the pier until the lamp on the mast went out forever behind the gray rocks', m = faz([longa[0], { voiceover: inteira, pexelsQuery: 'ship leaving harbor' }], [0, 1])
  assert.equal(m.length, 3); assert.ok(m[1].prompt.includes(`Depict this exact action and setting: ${inteira} Surroundings: ship leaving harbor`))
  // o fecho do filme fica só no último plano
  const FECHO = 'final moment of the story, a different angle from the opening shot, showing how it ends, ', fim = plano(P.planosDasPartes2412({ partes: escrito('a dark ship drifts out of a foggy harbor with nobody on deck'), grupo: [0, 1], visualDaCena: cena, planoPronto: moldura(FECHO + cena), segundos: M.segundosDaFala2612 }))
  assert.deepEqual(fim.map((p) => p.prompt.includes(FECHO)), [false, false, true])
}

// ═══ (f) os blocos ═══
const DURA = { 30: [15, 15], 35: [12, 12, 11], 45: [15, 15, 15], 60: [15, 15, 15, 15] }
const voz = (texto, segundos) => { const w = limpa(texto).split(' '), peso = w.map((x) => x.replace(/[^\p{L}\p{N}]/gu, '').length + 1.2), pausa = w.map((x) => (/[.!?…]["”»)]*$/.test(x) ? 7 : /[,;:—]$/.test(x) ? 3 : 0)), passo = segundos / (peso.reduce((a, b) => a + b, 0) + pausa.reduce((a, b) => a + b, 0)); let c = 0
  return { segundos, naImagem: () => segundos, palavras: w.map((word, i) => { const start = c * passo, end = (c + peso[i]) * passo; c += peso[i] + pausa[i]; return { word, start, end } }) } }
/** O filme em blocos de um roteiro marcado: `grupos` = as partes de cada cena; a foto da cena i é foto<i>. */
const emBlocos = ({ P, B, M }, historia, grupos, seg, { vozS = null, foto = false, olhar = true, refs = null, casa = false, extra = {} } = {}) => {
  const ps = partesDe(historia), cenas = grupos.map((grupo, i) => { const visual = `${ps[grupo[0]].pexelsQuery}, soft light all around.`, r = P.planosDasPartes2412({ partes: ps, grupo, visualDaCena: visual, planoPronto: moldura(visual), casa, segundos: olhar ? M.segundosDaFala2612 : null }); return { prompt: moldura(visual), voiceover: grupo.map((k) => ps[k].voiceover).join(' '), ...(foto ? { stillUrl: `https://fotos.example/foto${i}.jpg` } : {}), ...(r ? { partes: r } : {}) } }), narracao = cenas.map((c) => c.voiceover).join(' ')
  return B.montarBlocosOmni0612({ modo: 'public', casaExata: casa, guias0812: true, manualShots: true, segundosAlvo: seg, aspecto: '9:16', cenas, narracaoCompleta: narracao, estiloVisual: ESTILO, ...(refs ? { referencias: refs } : {}), ...(vozS ? { vozMedida: voz(narracao, vozS) } : {}), ...extra })
}
const planosDe = (f) => plano(f.blocos.flatMap((b) => b.planosCurtos.map((p) => ({ ...p, bloco: b.indice })))), GRUPOS = [[0], [1, 2], [3, 4], [5, 6], [7], [8], [9]]
const todasTemPlano = (f, historia, nome) => { const ps = planosDe(f); ps.forEach((p) => assert.ok(p.end - p.start >= 2, `${nome}: plano de ${p.end - p.start} s`)); historia.forEach(([, , sinal], k) => assert.ok(ps.some((p) => sinal.test(p.prompt)), `${nome}: a parte ${k + 1} não tem plano`)); assert.equal(f.partesDoAutor2612.partes, historia.length, nome); assert.equal(f.partesDoAutor2612.comPlano, historia.length, nome) }
function blocos(T) {
  for (const seg of [30, 35, 45, 60]) for (const comVoz of [false, true]) {
    const f = emBlocos(T, NILO, seg === 60 ? GRUPOS : seg === 45 ? [[0], [1, 2], [3, 4], [5, 6, 7], [8, 9]] : [[0, 1], [2, 3, 4], [5, 6, 7], [8, 9]], seg, comVoz ? { vozS: DURA[seg].length * (DURA[seg][0] - 0.3) - 1 } : {})
    todasTemPlano(f, NILO, `${seg} s${comVoz ? ' com a voz' : ''}`)
    assert.equal(!!f.corteNaFala2612, comVoz, `${seg} s: o corte vem da voz`)
    for (const b of f.blocos) assert.ok(b.planosCurtos.length * 2 <= b.duration)
    // a ordem é a do autor, e cada parte com a sua imagem
    const ordem = planosDe(f).map((p) => NILO.findIndex(([, , sinal]) => sinal.test(p.prompt))); assert.deepEqual([...ordem].sort((a, b) => a - b), ordem, `${seg} s: ordem`)
  }
  // a última parte, com duas frases, tem dois planos; e o segundo não repete o fecho nem inventa ação
  const f60 = emBlocos(T, NILO, GRUPOS, 60, { vozS: 57 }), fim = planosDe(f60).filter((p) => /sits on the hill top/.test(p.prompt))
  assert.ok(fim.length >= 2, 'a última parte ficou num plano só'); assert.equal(fim.filter((p) => p.prompt.includes(T.M.OUTRO_OLHAR_2612)).length >= 1, true); assert.ok(f60.partesDoAutor2612.aMais >= 1)
  // bloco cheio: sai o plano a mais, nunca a parte
  const cheio = NILO.map((p, i) => (i === 9 ? [`${LONGAS.es[0]} ${LONGAS.es[0]}`, p[1], p[2]] : p)), apertado = emBlocos(T, cheio, [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9]], 30, { vozS: 29 })
  todasTemPlano(apertado, cheio, 'bloco cheio com a voz'); todasTemPlano(emBlocos(T, cheio, [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9]], 30), cheio, 'bloco cheio sem a voz')
  const aberturaLonga = NILO.map((p, i) => (i === 0 ? [`${LONGAS.es[0]} ${LONGAS.es[0]}`, p[1], p[2]] : p)); todasTemPlano(emBlocos(T, aberturaLonga, [[0], [1, 2, 3], [4, 5, 6], [7, 8, 9]], 30), aberturaLonga, 'abertura longa num bloco cheio')
  // mais partes que cinco num bloco de 15 s: todas têm plano
  const curtas = NILO.concat(NILO.slice(0, 2).map(([v], i) => [v, ['a wooden boat drifts across the silver water at first light', 'a heron stands alone on one leg in the tall grass'][i], [/wooden boat/, /heron stands/][i]])).map((p, i) => (i === 1 ? ['Y miró.', p[1], p[2]] : p)) // uma parte de duas palavras também não fica com 1 s
  todasTemPlano(emBlocos(T, curtas, [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]], 30, { vozS: 29 }), curtas, '12 partes em 30 s, com a voz')
  todasTemPlano(emBlocos(T, curtas, [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]], 30), curtas, '12 partes em 30 s')
  // sem a voz medida: a parte longa divide o tempo dela pelas letras, e o fecho de quatro palavras compridas fica com o que a voz leva para dizer; nenhum plano tem menos de 2 s
  const BOSFORO = [['One old ferry leaves at six in the morning, long before the city is awake, with a light on its deck.', 'an old ferry crosses a dark strait before sunrise', /old ferry/], ['Eu vi a luz do sol se apagar no mar e ouvi a voz do meu pai. Relâmpagos iluminaram Constantinopla inteira.', 'Istanbul skyline', /Istanbul skyline/]]
  const estreito = emBlocos(T, [...BOSFORO, ...BOSFORO], [[0], [1], [2], [3]], 30), ultimos = planosDe(estreito).filter((p) => p.bloco === 1)
  assert.equal(ultimos.length, 3); assert.ok(ultimos.every((p) => p.end - p.start >= 2)); assert.ok(ultimos[2].end - ultimos[2].start >= 3, 'o fecho ficou com ' + (ultimos[2].end - ultimos[2].start) + ' s')
  assert.deepEqual(plano(T.M.pesosDosOlhares2612([{ voiceover: 'aa' }, { voiceover: 'bbbb' }, { voiceover: 'cc', olhar: 1 }], [5, 6, 3])), [5, 6, 3]); assert.deepEqual(plano(T.M.pesosDosOlhares2612([{ voiceover: 'aa' }, { voiceover: 'cc' }], [5, 1])), [5, 1])
  // duas partes com a MESMA marca escrita: cada plano sabe de qual parte é, e o registro conta as três
  const GEMEAS = [NILO[1], NILO[2], [NILO[3][0], NILO[2][1], NILO[2][2]]], gemeas = emBlocos(T, [...GEMEAS, NILO[4], NILO[5]], [[0, 1, 2], [3], [4]], 30)
  assert.equal(gemeas.partesDoAutor2612.comPlano, 5); assert.deepEqual(planosDe(gemeas).map((p) => p.foraDaFoto === true), [false, true, true, false, false])
  // o plano de uma palavra, com vizinhas compridas: 2 s, e os outros cortes não saem do lugar mais que 1 s
  const BREVE = NILO.map((p, i) => (i === 1 ? ['Silencio.', p[1], p[2]] : p)).slice(0, 4), breve = planosDe(emBlocos(T, BREVE, [[0], [1], [2], [3]], 30))
  assert.ok(breve.every((p) => p.end - p.start >= 2)); assert.equal(breve.length, 4)
  // a foto da cena só abre o bloco que começa na parte que ela mostra
  let outras = 0
  for (const vozS of [null, 44, 47, 50, 53, 56, 58]) for (const b of emBlocos(T, NILO, GRUPOS, 60, { vozS, foto: true }).blocos) {
    const [p] = b.planosCurtos, parte = NILO.findIndex(([, , sinal]) => sinal.test(p.prompt)), cena = GRUPOS.findIndex((g) => g.includes(parte)), daFoto = GRUPOS[cena][0] === parte
    assert.equal(b.input.image_url ?? null, daFoto ? `https://fotos.example/foto${cena}.jpg` : null, `bloco ${b.indice} (${vozS} s de voz) abre na parte ${parte + 1}`); if (!daFoto) outras++
    b.planosCurtos.forEach((q) => { const k = NILO.findIndex(([, , sinal]) => sinal.test(q.prompt)), g = GRUPOS.find((x) => x.includes(k)); assert.equal(q.foraDaFoto === true, g[0] !== k) })
  }
  assert.ok(outras > 0, 'nenhum bloco abriu numa segunda parte: a prova da foto não vale')
  // e, quando as fotos vão como referência, a frase das fotos também só fala da parte que ela mostra
  const input = { prompt: 'HEAD.\n0-7 s (shot 1, hard cut): a\n7-15 s (shot 2, hard cut): b', image_urls: ['https://fotos.example/rosto.jpg'] }, cenas = [{ stillUrl: 'https://fotos.example/foto1.jpg' }]
  assert.match(T.F.comFotosDasCenas2512(input, [{ cenaIndice: 0 }, { cenaIndice: 0 }], cenas).prompt, /shots 1 and 2 look/); assert.match(T.F.comFotosDasCenas2512(input, [{ cenaIndice: 0 }, { cenaIndice: 0, foraDaFoto: true }], cenas).prompt, /shot 1 looks/)
  // em prosa nada disto existe
  const prosa = emBlocos(T, NILO, GRUPOS, 60, { extra: { manualShots: false } }); assert.equal(prosa.partesDoAutor2612, undefined); assert.equal(planosDe(prosa).some((p) => p.foraDaFoto), false)
}

// ═══ (g) a rota inteira ═══
const RAPOSA = [
  ['The fox wakes in its hollow log before the first light.', 'a red fox opens its eyes inside a hollow log at dawn', /hollow log/], ['The snow fell all night, slow and thick, over the valley.', 'fresh snow covers a quiet valley under a pale pink sky', /quiet valley/],
  ['An owl calls two times from the oldest pine.', 'a gray owl turns its head on a branch of an old pine', /gray owl/], ['The fox listens without moving, one paw in the air.', 'the red fox stands still in the snow with one paw raised', /one paw raised/],
  ['A small and bright thing moves under the thin ice.', 'a silver fish glides under clear ice in a narrow stream', /silver fish/], ['The fox waits, then leaps, and misses by very little.', 'the red fox leaps over the frozen stream, snow flying around it', /leaps over/],
  ['The owl drops a pine cone right beside it.', 'a pine cone lands in the snow beside the red fox', /pine cone lands/], ['By sunset they share the same warm hill, side by side.', 'the red fox and the gray owl rest on a sunny hill at sunset', /sunny hill/],
]
const MAQUETE = [
  ['This whole harbor fits on top of one wooden table.', 'a low-poly diorama of a small harbor stands on a wooden table', /wooden table/], ['Every single roof was folded from red and blue paper.', 'rows of tiny paper roofs in red and blue, seen across the diorama', /paper roofs/],
  ['The lighthouse turns exactly once a minute, day and night.', 'a tiny lighthouse sweeps a warm beam over the paper sea', /warm beam/], ['The sea is made of blue glass, poured in layers.', 'layers of blue glass form still waves around the tiny pier', /blue glass/],
  ['A green train circles the hill without ever stopping.', 'a tiny green train circles a felt hill behind the harbor', /green train/], ['Its little windows light up one by one at dusk.', 'the windows of the tiny train glow yellow as the room darkens', /glow yellow/],
  ['The rain is made of three hundred silver threads.', 'silver threads hang above the diorama like falling rain', /silver threads/], ['And the storm over the harbor lasts exactly nine minutes.', 'the diorama harbor shines wet and calm under a soft lamp', /soft lamp/],
]
// 189 palavras em 7 cenas: mais fala que os 10 s de cada uma. Era aí que a rota dividia uma cena em duas, com a mesma imagem
const NILO_LONGO = NILO.map(([v, m, s], i) => [`${v} ${['Era muy feliz con sus amigas.', 'Nada brillaba allí arriba.', 'Casi no se oía su voz.', 'Nadie debe quedarse solo.', 'Los búhos lo miraban pasar.', 'El agua estaba helada.', 'El viento soplaba más fuerte.', 'Todo se llenó de luz blanca.', 'Las estrellas la esperaban.', ''][i]}`.trim(), m, s])
const NILO_COM_NOMES = NILO.map(([v, m, s], i) => [{ 2: '🎙️ Luna: —¡Tengo mucho sueño, tengo frío y hoy no puedo brillar aquí sola!', 3: '🎙️ Nilo: —¡No llores más! Yo te llevo esta noche hasta la cima de la colina.', 8: '🎙️ Luna: —¡Gracias, Nilo! Ya puedo volver a mi lugar en el cielo de invierno.' }[i] ?? v, m, s])
const ser = (o) => ({ name: null, role_text: null, role_en: null, kind: 'animal', species: null, species_en: null, appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true, ...o })
const ELENCO_NILO = { protagonist: ser({ name: 'Nilo', species: 'zorro', species_en: 'fox', appearance_from_text: 'diminuto', appearance_en: 'tiny' }), supporting: [ser({ role_text: 'la luna', role_en: 'the moon', kind: 'creature', species: 'luna', species_en: 'moon' })], places_and_orgs: [] }
const { partesPorCena2412 } = createOfflineLoader()(PARTE), { seedanceShortMarkedScenes } = createOfflineLoader()('lib/durationByEngine.ts')
/** O filme de um roteiro marcado, pela rota de verdade, até o pedido ao gerador. O escritor de planos descreve a primeira parte de cada cena e, na história da luna, põe uma lua com OUTRO desenho. */
async function filme(historia, { seg, lingua = 'en', ideia, marca = 'Pexels', elenco = { protagonist: null, supporting: [], places_and_orgs: [] }, lua = false, mudar = {}, chaves = ['public'], email = 'a@example.org' }) {
  const partes = partesDe(historia), narracao = partes.map((p) => p.voiceover).join(' ')
  const r = await pedirFilme({ email, perfil: { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }, script: partes.map((p, i) => `PART ${i + 1}: [${marca}: ${p.pexelsQuery}] ${p.voiceover}`).join('\n\n'), idea: ideia,
    source: fonte(mudar, chaves),
    corpo: { duration: seg, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'ai', engine: 'seedance', language: lingua },
    iaAntes: (t) => { const n = /EXACTLY (\d+) items/.exec(t); if (!n) return /return its CAST/.test(t) ? JSON.stringify(elenco) : null
      const grupos = partesPorCena2412(partes, seedanceShortMarkedScenes({ segments: partes, narration: narracao }, Number(n[1]), { alinharFatias: true }).map((c) => c.voiceover), true)
      return JSON.stringify({ descriptions: grupos.map((g) => `${partes[g[0]].pexelsQuery}${lua && g.length > 1 ? ' while a tiny silver moon watches' : ''}, soft light all around.`) }) } })
  const pedidos = r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST' && /google\/gemini-omni/.test(x.url)).map((x) => (typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo))
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); assert.ok(pedidos.length >= 2, 'o filme não saiu em blocos')
  const linhas = pedidos.flatMap((p) => p.prompt.split('\n').filter((l) => /^\d+-\d+ s \(shot/.test(l)))
  await folga()
  if (process.env.VERBOSO === '2') for (const l of linhas) console.log('   ' + l.slice(0, Number(process.env.LARG || 260)))
  return { linhas, faltam: historia.flatMap(([, , sinal], k) => (linhas.some((l) => sinal.test(l)) ? [] : [k + 1])), conta: r.json.omni_multibloco_0612.partes_do_autor_2612, pedidos }
}
const NILO_NA_ROTA = { seg: 60, lingua: 'es', ideia: 'Un cortometraje animado en 3D sobre un pequeño zorro llamado Nilo y la luna.', elenco: ELENCO_NILO, lua: true }
const BICHOS_NA_ROTA = { seg: 30, marca: 'pexels' /* "Pexels" com maiúscula já lia como nome de gente, e o filme não contava como só de bicho */, ideia: 'A short nature film about a red fox and a gray owl in the snow.', elenco: { protagonist: ser({ role_text: 'the fox', role_en: 'the fox', species: 'fox', species_en: 'fox' }), supporting: [ser({ role_text: 'an owl', role_en: 'the owl', species: 'owl', species_en: 'owl' })], places_and_orgs: [] } }
const MAQUETE_NA_ROTA = { seg: 30, ideia: 'A low-poly 3D diorama of a small harbor, no people.' }

const inteira = carrega()
certo('a imagem reescrita é achada', () => achar(inteira)); certo('de quem é a fala', () => donos(inteira)); certo('o plano de cada parte', () => partes(inteira)); certo('as palavras do autor', () => palavras(inteira))
certo('a fala longa', () => falaLonga(inteira)); certo('o segundo plano', () => olhares(inteira)); certo('os blocos', () => blocos(inteira))

const nilo = await filme(NILO, NILO_NA_ROTA)
certo('rota: um ser que não é gente no elenco', () => {
  assert.deepEqual(nilo.faltam, []); assert.deepEqual(plano(nilo.conta), { escritas: 10, partes: 10, comPlano: 10, aMais: nilo.conta.aMais })
  const de = (k) => nilo.linhas.filter((l) => NILO[k][2].test(l))
  for (const k of [7, 8]) assert.ok(de(k)[0].includes('the small round moon'), 'a lua do autor perdeu o desenho na parte ' + (k + 1)) // a cena de uma parte só fica com as palavras dele
  assert.ok(nilo.linhas.every((l) => !/tiny silver moon/.test(l))) // e a lua que o nosso escritor inventou continua fora
  assert.ok(de(9).length >= 2 && de(9).some((l) => l.includes(inteira.M.OUTRO_OLHAR_2612)), 'a última parte ficou num plano só')
  assert.ok(nilo.linhas.every((l) => /^\d+-\d+ s \(shot \d+, hard cut\): (?:Continuation[^:]+: )?3D animated film\./.test(l)), 'um plano saiu sem o estilo do filme')
  for (const k of [4, 5, 6]) assert.match(de(k)[0], /Identity: Nilo/) // o elenco acompanha a parte juntada
})
const soConstrutor = await filme(NILO, { ...NILO_NA_ROTA, mudar: { [PARTE]: troca('ligada && visual.length >= 12 ? lugarDaImagem2612(pronto, visual) : null', 'null') } })
certo('rota: sem achar a cena, a parte nasce do construtor', () => { assert.deepEqual(soConstrutor.faltam, []); assert.ok(soConstrutor.linhas.every((l) => /3D animated film\./.test(l))) })
const SETE_CENAS = troca('const WORDS_PER_SECOND = 2.5 // ~ElevenLabs', 'const WORDS_PER_SECOND = 3.2 // ~ElevenLabs') // o texto fica em 7 cenas, e a divisão de 10 em 10 s tem o que dividir
const longo = await filme(NILO_LONGO, { ...NILO_NA_ROTA, mudar: { [ROTA]: SETE_CENAS } })
certo('rota: texto maior que 10 s por cena', () => { assert.deepEqual(longo.faltam, []); assert.equal(longo.conta.comPlano, 10); assert.ok(longo.linhas.every((l) => !/A different camera angle from the previous shot/.test(l))) })
// a fala com o nome de quem fala: o nome sai da voz, e as partes continuam sendo achadas; também sem a limpeza das partes, só pelas palavras
const semLimpar = troca('if (semNome2612) parsedScript.segments.forEach(', 'if (false) parsedScript.segments.forEach(')
for (const [nome, mudar] of [['com as partes limpas', {}], ['só pelas palavras', { [ROTA]: semLimpar }]]) { const r = await filme(NILO_COM_NOMES, { ...NILO_NA_ROTA, mudar }); certo('rota: o nome de quem fala, ' + nome, () => { assert.deepEqual(r.faltam, []); assert.equal(r.conta.comPlano, 10); assert.equal(r.conta.escritas, 10) }) }
// e a limpeza das partes vale para o cliente mesmo com a chave só na casa: o nome já sai da voz de todos
const NOMES_NO_CLIENTE = { ...NILO_NA_ROTA, elenco: { ...ELENCO_NILO, supporting: [] }, lua: false, chaves: ['internal'] }, noCliente = await filme(NILO_COM_NOMES, NOMES_NO_CLIENTE)
certo('rota: o nome de quem fala, no cliente', () => { assert.deepEqual(noCliente.faltam, []); assert.equal(noCliente.conta.comPlano, 10); assert.equal(noCliente.conta.aMais, 0) })
// o autor escreveu o tempo da cena: nenhum plano a mais; sem essa trava, haveria
const COM_TEMPO = { ...NILO_NA_ROTA, ideia: NILO_NA_ROTA.ideia + ' Hold the last scene for 12 seconds.' }, comTempo = await filme(NILO, COM_TEMPO), semTrava = await filme(NILO, { ...COM_TEMPO, mudar: { [ROTA]: troca('segundoOlharLigado2612(casaDaParte2612) && !mandaNoPlano2612', 'segundoOlharLigado2612(casaDaParte2612)') } })
const COM_CAMERA_PARADA = { ...NILO_NA_ROTA, ideia: NILO_NA_ROTA.ideia + ' La cámara queda fija en cada escena.' }, comCamera = await filme(NILO, COM_CAMERA_PARADA)
certo('rota: o tempo e a câmera do autor', () => { for (const r of [comTempo, comCamera]) { assert.deepEqual(r.faltam, []); assert.equal(r.conta.aMais, 0) } assert.ok(semTrava.conta.aMais >= 1); assert.ok(nilo.conta.aMais >= 1) })
const bichos = await filme(RAPOSA, BICHOS_NA_ROTA)
certo('rota: só bichos', () => { assert.deepEqual(bichos.faltam, []); assert.ok(bichos.linhas.filter((l) => /Natural animal anatomy/.test(l)).length >= 6, 'a frase do filme de bicho sumiu dos planos') })
const maquete = await filme(MAQUETE, MAQUETE_NA_ROTA)
certo('rota: sem gente', () => { assert.deepEqual(maquete.faltam, []); assert.ok(maquete.linhas.every((l) => /No human characters/.test(l)), 'um plano ficou sem a frase de "sem gente"'); assert.ok(maquete.linhas.every((l) => (l.match(/3D animated film/g) ?? []).length === 1), 'o estilo entrou duas vezes e tirou a cena') })

// ═══ (i) as chaves ═══
const CASA = createOfflineLoader()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], pedidosDe = (r) => JSON.stringify(r.pedidos.map((p) => [p.prompt, p.duration, p.image_url ?? null, p.image_urls ?? null]))
const semChave = await filme(NILO, { ...NILO_NA_ROTA, chaves: ['off'] }), cliente = await filme(NILO, { ...NILO_NA_ROTA, chaves: ['internal'] }), casa = await filme(NILO, { ...NILO_NA_ROTA, chaves: ['internal'], email: CASA }), soParte = await filme(NILO, { ...NILO_NA_ROTA, chaves: ['public', 'off'] })
/** Cada estado das duas chaves, para a casa e para o cliente: a parte, a última parte longa, outra parte longa. */
const estados = (mudar = {}) => {
  for (const [estado, esperado] of [[['public'], '111 111'], [['internal'], '111 000'], [['off'], '000 000'], [['public', 'internal'], '111 100'], [['public', 'ultima'], '110 110'], [['off', 'public'], '000 000'], [['internal', 'public'], '111 000']]) {
    const { M } = carrega(mudar, estado)
    assert.equal([true, false].map((c) => [M.parteDoAutorLigada2612(c), M.segundoOlharLigado2612(c, true), M.segundoOlharLigado2612(c, false)].map(Number).join('')).join(' '), esperado, estado.join('+'))
  }
  // os blocos: em 'internal' o cliente fica com o pedido de 'off', e a casa com o de 'public'
  const pedido = (estado, casa) => JSON.stringify(emBlocos(carrega(mudar, [estado]), NILO, [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9]], 30, { casa, foto: true }).blocos.map((b) => b.input))
  assert.equal(pedido('internal', false), pedido('off', false)); assert.equal(pedido('internal', true), pedido('public', true)); assert.notEqual(pedido('public', false), pedido('off', false))
}
certo('as chaves', () => estados())
certo('rota: as chaves', () => {
  assert.deepEqual(semChave.faltam.length > 0, true); assert.equal(pedidosDe(cliente), pedidosDe(semChave)); assert.equal(cliente.conta.aMais, 0); assert.ok(cliente.conta.comPlano < cliente.conta.escritas) // o cliente segue como estava, e o registro já conta a parte que falta
  assert.deepEqual(casa.faltam, []); assert.ok(casa.conta.aMais >= 1); assert.deepEqual(soParte.faltam, []); assert.equal(soParte.conta.aMais, 0)
})

// ═══ contraprovas: cada uma tira uma peça, e a prova dela tem de reprovar ═══
const PARA_O_CLIENTE = { [MOD]: troca("modo: ModoParteDoAutor2612 = PARTE_DO_AUTOR_2612): boolean => modo === 'public' || (modo === 'internal' && casa)", "modo: ModoParteDoAutor2612 = PARTE_DO_AUTOR_2612): boolean => modo === 'public' || modo === 'internal'") }
const BLOCOS_DO_CLIENTE = { [BLOCO]: troca('parteDoAutorLigada2612(args.casaExata === true)', 'parteDoAutorLigada2612(true)') }, SO_O_OLHAR = { [MOD]: troca('boolean => parteDoAutorLigada2612(casa) && (', 'boolean => (') }
const MUTANTES = [
  ['o nome sai da parte mesmo quando ficou na cena', { [MOD]: troca('fecha(semNome) ? [...semNome] : null', 'true ? [...semNome] : null') }, donos],
  ['o fim da fala no meio da palavra', { [MOD]: troca('` ${fala}`.endsWith(` ${junta(v)}`)', 'fala.endsWith(junta(v))') }, donos],
  ['de quem é a fala: a primeira palavra solta fica sem dono', { [MOD]: troca('let de: number = primeira.parte', 'let de: number = -1') }, donos],
  ['uma parte pela metade basta', { [MOD]: troca('achadas[k] * 2 < Math.max(1,', 'achadas[k] * 99 < Math.max(0,') }, ({ M }) => assert.equal(M.partesNasCenas2612(['The bell rings at noon.', 'Nobody opens the door for seven years.'], ['The bell rings at noon.', 'Nobody cares.']), null)],
  ['a cena reescrita não é achada', { [PARTE]: troca('ligada && visual.length >= 12 ? lugarDaImagem2612(pronto, visual) : null', 'null') }, partes],
  ['a ponta trocada fica de fora', { [MOD]: troca('if (a0 > 0) {', 'if (false) {') }, achar],
  ['o fim trocado fica de fora', { [MOD]: troca('if (a1 < a.length - 1) {', 'if (false) {') }, achar],
  ['meia cena basta', { [MOD]: troca('achado.parte < 0.5', 'achado.parte < 0') }, achar],
  ['duas vezes também vale', { [MOD]: troca('return outra && outra.parte >= achado.parte * 0.9 ? null : achado.lugar', 'return achado.lugar'), [PARTE]: (t) => t }, ({ M }) => { const c = 'Nilo looks up with wide eyes as a tiny silver moon hides.', d = 'Nilo looks up with wide eyes as the moon hides.'; assert.equal(M.lugarDaImagem2612(moldura(`${d} ${d}`), c), null) }],
  ['o vão longo custa caro', { [MOD]: troca('SEGUE_VAO = -0.12', 'SEGUE_VAO = -2') }, achar],
  ['sobra a moldura da cena', { [PARTE]: troca('+ pronto.slice(lugar.ate)', "+ ''") }, partes],
  ['o plano inteiro perde o ponto', { [PARTE]: troca("(inteira && /[.]$/.test(visual) ? '.' : '')", "''") }, partes],
  ['a pergunta mostra a cena vizinha', { [PARTE]: troca('ligada && marca && !mostraAMarca(daCena, marca)', 'false') }, partes],
  ['as palavras do autor não voltam', { [MOD]: troca('plano.slice(0, onde) + dela + plano.slice(onde + tirada.length)', 'plano') }, palavras],
  ['as nossas também voltam', { [MOD]: troca('!doAutor.includes(m[1].toLowerCase())', 'false') }, palavras],
  ['a vírgula vale o ponto', { [MOD]: troca('PAUSA.test(ws[i - 1]) ? 3 : 5', 'PAUSA.test(ws[i - 1]) ? 0 : 5') }, falaLonga],
  ['"Dr." fecha a frase', { [MOD]: troca('!ABREVIACAO.test(antes) && ', '') }, falaLonga],
  ['a última de duas frases fica inteira', { [MOD]: troca('|| (ultima && total >= FECHO_DE_DUAS_FRASES_S_2612)', '') }, falaLonga],
  ['a frase curta fica sem plano', { [MOD]: troca('FRASE_MIN_S = 2,', 'FRASE_MIN_S = 2.5,') }, falaLonga],
  ['o filme com pouco texto conta só a fala', { [MOD]: troca('Math.min(1.3, Math.max(1, (duracao * 0.97) / voz))', '1') }, falaLonga],
  ['a chamada vira ação', { [MOD]: troca("!isSocialCta(f) && !/^\\P{L}*(?:follow|subscribe|stay tuned|comment|share|like)\\b/iu.test(f)", 'true') }, falaLonga],
  ['a pergunta vira ação', { [MOD]: troca('!unconfirmedClaim(f) && ', '') }, falaLonga],
  ['a câmera do autor é trocada', { [PARTE]: troca('!cameraDoAutor2612(e.partes[k].pexelsQuery)', 'true') }, olhares],
  ['só a marca de oito palavras tem câmera', { [PARTE]: troca('!cameraDoAutor2612(e.partes[k].pexelsQuery)', '!(escrita(k) && cameraDoAutor2612(e.partes[k].pexelsQuery))') }, olhares],
  ['câmera só em inglês', { [MOD]: troca(' || CAMERA_DITA.test(nua) || CAMERA_DITA_SEM_ESPACO.test(t)', '') }, olhares],
  ['a pergunta manda olhar de outro lado', { [PARTE]: troca("escrita(k) ? `${OUTRO_OLHAR_2612} ${primeira}` : ", "true ? `${OUTRO_OLHAR_2612} ${primeira}` : ") }, olhares],
  ['o segundo plano repete a cena', { [PARTE]: troca('acao ? mostra(acao) : ', '') }, olhares],
  ['a frase cortada vira ação pela metade', { [PARTE]: troca('fechaFrase(pedacos[g][0]) ? pedacos[g][0] : falaDe(g)', 'pedacos[g][0]') }, olhares],
  ['o fecho em todos', { [PARTE]: troca('(ultimo ? antes : semFecho2612(antes))', 'antes') }, olhares],
  ['o segundo plano desligado', { [MOD]: troca("SEGUNDO_OLHAR_2612: ModoParteDoAutor2612 | 'ultima' = 'public'", "SEGUNDO_OLHAR_2612: ModoParteDoAutor2612 | 'ultima' = 'off'") }, blocos],
  ['o plano a mais tira a vez da parte', { [BLOCO]: troca('comOlhares = quantas(false) <= Math.floor(duracaoBloco / 3)', 'comOlhares = true') }, blocos],
  ['sem espaço, a parte perde o plano', { [BLOCO]: troca('daParte2612 ? Math.min(quantas(true), Math.floor(duracaoBloco / 2)) : 0', '0') }, blocos],
  ['com a voz, só cinco por bloco', { [BLOCO]: troca('medido2612 ??= pelaVoz2612(Math.floor(OMNI_BLOCO_MAX_SEGUNDOS / 2))', '') }, blocos],
  ['plano de 1 s', { [BLOCO]: troca('daParte2612 ? comPisoDeDois2612(planosExpandidos.map((g) => g.peso), porPeso2612, duracao) : porPeso2612', 'porPeso2612') }, blocos],
  ['a parte longa dividida pelas palavras', { [BLOCO]: troca('pesosDosOlhares2612(partes, partes.map((p) => Math.max(1, palavras(p.voiceover).length)))', 'partes.map((p) => Math.max(1, palavras(p.voiceover).length))') }, blocos],
  ['em internal, o cliente também leva', PARA_O_CLIENTE, () => estados(PARA_O_CLIENTE)],
  ['em internal, os blocos do cliente mudam', BLOCOS_DO_CLIENTE, () => estados(BLOCOS_DO_CLIENTE)],
  ['a chave de cima não desliga o segundo plano', SO_O_OLHAR, () => estados(SO_O_OLHAR)],
  ['a foto abre outra parte', { [BLOCO]: troca('planosCurtos[0]?.foraDaFoto ? null', 'false ? null') }, blocos],
  ['a frase das fotos fala de outra parte', { [FOTOS]: troca("p.foraDaFoto ? '' : ", '') }, blocos],
]
let mortas = 0
for (const [nome, mudar, prova] of MUTANTES) { await folga(); let viva = true; const alvo = carrega(mudar); try { prova(alvo) } catch (e) { if (!(e instanceof assert.AssertionError)) throw e; viva = false } assert.equal(viva, false, 'contraprova sobreviveu: ' + nome); mortas++ }
// A deixa completa agora também chega pela imagem da cena. Isole a proteção da divisão
// antiga no controle e no mutante para que esse segundo caminho não esconda a perda.
const semImagemDireta = troca('const escritas2912 = parsedScript.hasMarkers', 'const escritas2912 = false')
const controleLongo = await filme(NILO_LONGO, { ...NILO_NA_ROTA, mudar: { [ROTA]: t => SETE_CENAS(semImagemDireta(t)) } })
assert.deepEqual(controleLongo.faltam, [])
// Isole o corte de 26/12 da reposição da deixa inteira, como no controle longo.
const controleMaquete = await filme(MAQUETE, { ...MAQUETE_NA_ROTA, mudar: { [ROTA]: semImagemDireta } })
assert.deepEqual(controleMaquete.faltam, [])
const semAnatomia = await filme(RAPOSA, { ...BICHOS_NA_ROTA, mudar: { [ROTA]: troca('so2612 ? planoSoDeBichos(protegido, KLING4_PROMPT_MAX) : protegido','protegido') } })
assert.ok(semAnatomia.linhas.filter(l => /Natural animal anatomy/.test(l)).length < 6)
const NA_ROTA = [
  ['como estava em 26/12: a cena reescrita perde a parte', NILO, { ...NILO_NA_ROTA, chaves: ['off'] }],
  ['a cena é dividida de 10 em 10 s', NILO_LONGO, { ...NILO_NA_ROTA, mudar: { [ROTA]: (t) => SETE_CENAS(troca("if (!(typeof emBlocosMarcado2612 !== 'undefined' && emBlocosMarcado2612) && !hollywoodPath", 'if (!hollywoodPath')(semImagemDireta(t))) } }],
  ['o nome só nas partes', NILO_COM_NOMES, { ...NILO_NA_ROTA, mudar: { [ROTA]: (t) => troca('daParte2612 ? partesNasCenas2612(parsedScript.segments.map((s) => s.voiceover), falas2612) : null', 'null')(semLimpar(t)) } }],
  ['o nome só nas partes, no cliente', NILO_COM_NOMES, { ...NOMES_NO_CLIENTE, mudar: { [ROTA]: semLimpar } }],
  ['só bichos fica de fora', RAPOSA, { ...BICHOS_NA_ROTA, mudar: { [ROTA]: troca('(daParte2612 || (!semGente0112 && !soBichos0112))', '!soBichos0112') } }],
  ['sem gente, o corte tira a cena', MAQUETE, { ...MAQUETE_NA_ROTA, mudar: { [ROTA]: (t) => troca('if (semGente0112 && typeof semFraseSemGente2612', 'if (false && typeof semFraseSemGente2612')(troca(': semFraseSemGente2612(p.prompt)', ': p.prompt')(semImagemDireta(t))) } }],
  ['sem gente fica de fora', MAQUETE, { ...MAQUETE_NA_ROTA, mudar: { [ROTA]: troca('(daParte2612 || (!semGente0112 && !soBichos0112))', '!semGente0112') } }],
]
for (const [nome, historia, opcoes] of NA_ROTA) { const r = await filme(historia, opcoes); assert.ok(r.faltam.length > 0, 'contraprova da rota sobreviveu: ' + nome); mortas++ }
// e a rota que trata todo cliente como a casa muda o pedido dele
const semConta = await filme(NILO, { ...NILO_NA_ROTA, chaves: ['internal'], mudar: { [ROTA]: troca('const casaDaParte2612 = contaDaCasaExata2511(user.email)', 'const casaDaParte2612 = true') } }); assert.notEqual(pedidosDe(semConta), pedidosDe(semChave), 'contraprova da rota sobreviveu: o cliente como a casa'); mortas++
console.log(`ok: parte do autor (${passou} grupos, ${mortas}/${MUTANTES.length + NA_ROTA.length + 1} contraprovas reprovadas)`)
