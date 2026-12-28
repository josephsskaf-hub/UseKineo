// FILME-LONGO-2812 — no filme de 17 a 60 s nenhuma ação acontece duas vezes na virada de um bloco para o outro. Guardião sem rede e sem custo; as histórias são inventadas.
// Trava, com a voz medida (BLOCO-NA-TROCA-DE-CENA-2812): (a) o caso: seis cenas em 35 s, com a virada no meio de duas delas em 12 + 12 + 11; agora ela cai na troca de cena, na conta e no filme montado pela montagem de
// verdade; (b) 500 filmes sorteados com semente fixa, de 30, 35, 45 e 60 s, em prosa e em roteiro marcado: nenhum com mais cenas cortadas do que antes, nenhuma cena mais longe da voz do que já se aceitava, a mesma soma,
// 3 a 15 s por bloco, 2 s por plano, no máximo um bloco a mais e só quando a quantidade de hoje não basta; (c) a divisão escolhida é a melhor de todas, conferida uma a uma pelo planejador; (d) sem voz medida, sem cena
// cortada ou com a chave desligada: os blocos de antes, letra por letra; (e) quem lê o tamanho dos blocos lê o de verdade: o envio, o custo, o 1080p, o bloco refeito, o registro assinado, a montagem e a nota do filme.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', PLANO = 'lib/cinematic/falaXImagemBlocos0912.ts', VIRADA = 'lib/cinematic/blocoNaTroca2812.ts', DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ENSAIO = 'lib/cinematic/omniMultiBlocoRota0612.ts', NOTA = 'lib/regua95/coherenceV2.ts'
const lf = t => t.replace(/\r\n/g, '\n'), le = arq => lf(readFileSync(arq, 'utf8')), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), limpa = s => String(s ?? '').replace(/\s+/g, ' ').trim()
const troca = (de, para) => t => { if (t.split(de).length !== 2) throw new Error('contraprova sem alvo: ' + de.slice(0, 80)); return t.replace(de, () => para) }
const CHAVE = "BLOCO_NA_TROCA_DE_CENA_2812: 'public' | 'off' = 'public'", DESLIGA = { [VIRADA]: troca(CHAVE, CHAVE.replace(/'public'$/, "'off'")) }
const mundo = (mocks, mudar) => createOfflineLoader({ mocks: { '@fal-ai/client': { fal: {} }, ...mocks }, globals: { setTimeout, clearTimeout }, source: (rel, t) => (mudar[rel] ? mudar[rel](lf(t)) : lf(t)) })
// tudo o que a peça só usa é carregado uma vez; cada contraprova recarrega os arquivos dela
const real = mundo({}, {}), PECA = [BLOCO, PLANO, VIRADA, DESP, ENSAIO, NOTA], prontos = {}
for (const arq of PECA) for (const [, s] of le(arq).matchAll(/ from '((?:@\/|\.)[^']+)'/g)) { const alvo = (s.startsWith('.') ? path.posix.join(path.posix.dirname(arq), s) : s.slice(2)) + '.ts'; if (!PECA.includes(alvo)) prontos[s] = real(alvo) }
const carrega = (mudar = {}) => { const abre = mundo(prontos, mudar), feitos = {}; return arq => (feitos[arq] ??= abre(arq)) }
const C = real('lib/compose.ts'), K = real('lib/cinematic/klingShots.ts'), V = real('lib/vozDoFilmeLongo2612.ts'), P1080 = real('lib/cinematic/hd1080Omni2412.ts'), PERDIDO = real('lib/cinematic/blocoPerdido2612.ts')

// ── as histórias ──
/** A voz inventada: cada frase começa num segundo, as palavras andam no passo dela e a pausa fica no fim. */
const falada = (frases, inicios, fim) => frases.flatMap((f, k) => { const p = f.split(' '), passo = Math.min(0.42, ((inicios[k + 1] ?? fim) - inicios[k]) * 0.85 / p.length); return p.map((word, i) => ({ word, start: +(inicios[k] + i * passo).toFixed(2), end: +(inicios[k] + (i + 0.9) * passo).toFixed(2) })) })
/** `cenas` = as falas de cada cena. No marcado, cada fala é uma parte do autor, com a imagem dela. */
function filme(seg, cenas, inicios, fim, { marcado = false, casa = false, lingua = 'en' } = {}) {
  let n = 0
  const falas = cenas.flat(), palavras = falada(falas, inicios, fim), parte = v => ({ prompt: `Photoreal film. Picture ${++n} of the invented story, seen from the side. Mouth closed, no speaking.`, voiceover: v }), voz = { segundos: fim, alvoSegundos: seg, lingua, velocidade: 1, persona: 1, casa }
  return { modo: 'public', casaExata: casa, guias0812: true, manualShots: marcado, segundosAlvo: seg, aspecto: '9:16', narracaoCompleta: falas.join(' '), vozMedida: { segundos: fim, palavras, naImagem: b => V.vozNaImagem2612(voz, b, palavras) },
    cenas: cenas.map(l => { const ps = l.map(parte); return { prompt: ps[0].prompt, voiceover: l.join(' '), ...(marcado && l.length > 1 ? { partes: ps } : {}) } }) }
}
const GATO = ['A gray cat waits under the bridge.', 'The wind grows stronger and the cat pulls a long red scarf out of a broken wooden crate.', 'A little girl stops on the stairs and looks down at the two shining eyes in the dark.', 'She ties the scarf around both of them.', 'They walk slowly together across the long empty square to a yellow door.', 'Inside, a warm bowl of milk is already waiting for them beside the fire.'], GATO_COMECA = [0, 3.14, 9.24, 17.46, 21.8, 27.43], GATO_FIM = 33.41
const caso = (juntas, o) => filme(35, juntas.map(g => g.map(i => GATO[i])), GATO_COMECA, GATO_FIM, o), SEIS = [[0], [1], [2], [3], [4], [5]], QUATRO = [[0], [1, 2], [3, 4], [5]]

const sorte = semente => () => { semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const QUEM = ['The baker', 'A small fox', 'The old captain', 'Her brother', 'The night guard', 'A tall woman', 'The clockmaker', 'One quiet child'], FAZ = ['opens', 'carries', 'hides', 'finds', 'paints', 'lifts', 'follows', 'repairs'], OQUE = ['a wooden box', 'the blue lantern', 'an empty chair', 'the last letter', 'a silver bell', 'the broken clock', 'a paper boat', 'two warm loaves']
const ONDE = ['near the river', 'under the stairs', 'behind the mill', 'at the edge of town', 'in the snow', 'beside the window', 'on the old pier', 'inside the tower'], MAIS = ['while the wind gets stronger', 'and nobody says a word', 'before the lamps go out', 'as the train passes slowly', 'with both hands shaking a little', 'and waits for an answer']
/** Um filme sorteado: de 4 a 12 cenas, uma ou duas falas em cada, com pausas de tamanhos diferentes. */
function sorteado(r, seg, marcado) {
  const um = l => l[Math.floor(r() * l.length)], entre = (a, b) => a + r() * (b - a), quantas = 4 + Math.floor(r() * (Math.min(12, Math.floor(seg / 3.6)) - 3))
  let n = 0
  const frase = () => `${um(QUEM)} ${um(FAZ)} ${um(OQUE)} ${um(ONDE)}${r() < 0.55 ? ' ' + um(MAIS) : ''}${r() < 0.3 ? ', then ' + um(FAZ) + ' ' + um(OQUE) : ''}, number ${++n}.`
  const cenas = Array.from({ length: quantas }, () => Array.from({ length: quantas * 5 < seg && r() < 0.6 ? 2 : 1 }, frase)), falas = cenas.flat(), fim = +(seg * entre(0.955, 0.985)).toFixed(2), pesos = falas.map(f => f.split(' ').length + entre(0.5, 4)), soma = pesos.reduce((a, b) => a + b, 0)
  let t = 0
  const inicios = pesos.map(p => { const i = +(t * fim / soma).toFixed(2); t += p; return i })
  return { ...filme(seg, cenas, inicios, fim, { marcado }), inicios }
}

// ── o que se mede no filme ──
const continua = b => /^Continuation of the same moment/.test(b.planosCurtos[0].prompt), cortadas = q => q.blocos.filter(continua).length, tamanhos = q => q.blocos.map(b => b.duration)
/** O filme montado pela montagem de verdade: em que segundo cada bloco entra, e a velocidade da imagem. */
function montado(q, f) {
  const n = q.blocos.length, narracao = limpa(f.narracaoCompleta), s = C.buildCreatomateSource({ clipUrls: q.blocos.map((_, i) => `https://cdn.example/b${i}.mp4`), clipSeconds: tamanhos(q), clipSpeech: { narrationWords: narracao.split(' '), wordStarts: K.kling25SceneWordStarts(narracao, q.blocos.map(b => b.narracaoDoBloco)) }, whisperWords: f.vozMedida.palavras.map(w => ({ ...w })),
    voiceoverUrl: 'https://cdn.example/v.mp3', voiceoverScript: narracao, sceneCaptions: q.blocos.map(() => 'x'), duration: f.segundosAlvo, aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: f.vozMedida.segundos, kling4TrialEngine: null, omniMultiBloco: true })
  const videos = s.elements.filter(e => e.type === 'video' && e.track === 2), pecas = q.blocos.map((_, b) => videos.find(e => String(e.source).endsWith(`b${b}.mp4`)))
  return { entra: pecas.map(e => e?.time ?? NaN), corta: pecas[0]?.trim_start ?? 0, vel: pecas[0]?.speed ? parseFloat(pecas[0].speed) / 100 : 1, ordem: videos.map(e => /b(\d)\.mp4$/.exec(String(e.source))[1]).filter((x, i, l) => x !== l[i - 1]).join(''), esperada: q.blocos.map((_, i) => i).join('').slice(0, n) }
}
/** Quanto a imagem de cada cena se afasta da fala dela no filme montado. */
function longeNaTela(q, f, inicios) {
  const m = montado(q, f)
  return { m, desvios: q.corteNaFala2612.cortes.filter(c => !c[3]).map(([b, seg, dita]) => { const v = inicios.reduce((x, y) => (Math.abs(y - dita / m.vel) < Math.abs(x - dita / m.vel) ? y : x)); return Math.abs((seg === 0 ? m.entra[b] : m.entra[b] + (seg - m.corta) / m.vel) - v) }) }
}

const RESUMO = {}
async function problemas(mudar = {}, curta = false) {
  const p = [], mod = carrega(mudar), B = mod(BLOCO), T = mod(VIRADA), P = mod(PLANO), antes = carrega({ ...mudar, ...(mudar[VIRADA] ? {} : DESLIGA) })(BLOCO), basta = () => curta && p.length > 0
  const deAntes = f => (mudar[VIRADA] ? ORIGINAL : antes).montarBlocosOmni0612(f), custoSem = c => ({ ...c, blocos: null })

  // (a) o caso
  for (const [nome, juntas, o] of [['marcado, seis cenas', SEIS, { marcado: true }], ['marcado, quatro cenas', QUATRO, { marcado: true }], ['prosa', SEIS, {}], ['prosa, quatro cenas', QUATRO, {}], ['casa', SEIS, { casa: true }]]) {
    const f = caso(juntas, o), de = deAntes({ ...f }), para = B.montarBlocosOmni0612(f), { m, desvios } = longeNaTela(para, f, GATO_COMECA)
    if (!o.casa && (!igual(tamanhos(de), [12, 12, 11]) || cortadas(de) !== 2)) p.push(`(a) ${nome}: o caso não se repete, ${tamanhos(de).join('+')} com ${cortadas(de)} cortadas`)
    if (!igual(tamanhos(para), [9, 13, 13]) || cortadas(para) || para.blocos.some(b => b.planosCurtos.some(x => /Continuation/.test(x.prompt)))) p.push(`(a) ${nome}: ${tamanhos(para).join('+')} com ${cortadas(para)} cortadas`)
    if (Math.max(...desvios) > 0.55 || m.ordem !== m.esperada) p.push(`(a) ${nome}: no filme montado, ${desvios.map(d => d.toFixed(2)).join(' ')}, blocos ${m.ordem}`)
    if (!igual(custoSem(para.custo), custoSem(de.custo)) || !igual(para.custo.blocos, tamanhos(para)) || para.blocos.some(b => b.input.duration !== b.duration || b.planosCurtos.at(-1).end !== b.duration || !b.input.prompt.startsWith(`${b.duration}-second `))) p.push(`(a) ${nome}: o custo, ou o tamanho pedido ao motor, não é o do bloco`)
    if (!o.casa && !igual(para.corteNaFala2612.naTroca2812, { blocosDeAntes: [12, 12, 11], cortadasAntes: 2, cortadas: 0 })) p.push(`(a) ${nome}: o registro não diz o que mudou: ${JSON.stringify(para.corteNaFala2612.naTroca2812)}`)
    if (basta()) return p
  }

  // a foto que abre o bloco: a virada caiu na segunda parte de uma cena (na prosa, na segunda frase), e a foto da cena mostra a primeira, que acabou de passar. O bloco parte do texto. A cena de uma parte só abre com a foto dela
  for (const [juntas, abrem] of [[QUATRO, [1, 0, 0]], [SEIS, [1, 3, 5]]]) for (const marcado of [true, false]) {
    const comFoto = f => ({ ...f, cenas: f.cenas.map((c, i) => ({ ...c, stillUrl: `https://cdn.example/foto-${i + 1}.jpg` })) }), f = comFoto(caso(juntas, { marcado })), fotos = q => q.blocos.map(b => Number(/foto-(\d)/.exec(String(b.input.image_url ?? ''))?.[1] ?? 0))
    if (!igual(fotos(B.montarBlocosOmni0612(f)), abrem)) p.push(`(a) ${marcado ? 'marcado' : 'prosa'}: o bloco abre com a foto da ação que já passou: ${fotos(B.montarBlocosOmni0612(f))} em vez de ${abrem}`)
    if (!igual(B.montarBlocosOmni0612({ ...f, vozMedida: null }), deAntes({ ...f, vozMedida: null }))) p.push('(a) sem a voz medida, a foto que abre o bloco mudou')
  }
  // o pedido de 15 s cuja fala passou também vai em blocos, e ali a foto que abre cada bloco fica como sempre: a regra é só do filme pedido com mais de 16 s
  { const f = filme(20, [['The keeper opens the gate.'], ['A small goat waits beside the old wall.', 'She carries the goat over the frozen bridge while the wind keeps blowing hard.'], ['They sleep.']], [0, 3, 8, 17], 19.6), curto = { ...f, cenas: f.cenas.map((c, i) => ({ ...c, stillUrl: `https://cdn.example/foto-${i + 1}.jpg` })) }, abre = b => Number(/foto-(\d)/.exec(String((b.input ?? b).image_url ?? ''))?.[1] ?? 0), foram = []
    const longo = B.montarBlocosOmni0612(curto), de15 = B.montarBlocosOmni0612({ ...curto, pedidoDe15: true })
    if (!igual(tamanhos(de15), [8, 12]) || !igual(longo.blocos.map(abre), [1, 0]) || !igual(de15.blocos.map(abre), [1, 2])) p.push(`(a) pedido de 15 s com fala longa: ${tamanhos(de15).join('+')}, fotos ${de15.blocos.map(abre)}; no filme longo ${longo.blocos.map(abre)}`)
    await mod(DESP).despacharOmniMultiBloco0612({ ...curto, pedidoDe15: true, ehStandard: true, estrelaAtiva: false, submit: async (entrada, model) => { foram.push(entrada); return { requestId: 'r' + foram.length, model, submittedAt: 'x' } } })
    if (!igual(foram.map(abre), [1, 2])) p.push(`(a) o envio do pedido de 15 s: fotos ${foram.map(abre)}`)
    const rota = le('app/api/generate-video-cinematic/route.ts'), chamadas = rota.split('await despacharOmniMultiBloco0612({').slice(1).map(x => x.slice(0, x.indexOf('\n        })')))
    if (chamadas.length !== 2 || !/segundosAlvo: planoFalaLonga0712[^\n]*\n\s*pedidoDe15: true,/.test(chamadas[0]) || /pedidoDe15/.test(chamadas[1])) p.push('(a) a rota diz que o pedido é de 15 s só na chamada dele') }
  if (basta()) return p

  // o bloco a mais: quatro de 15 não têm folga nenhuma, e a virada cai no meio de três cenas. Com cinco, em nenhuma
  { const cenas = GATO.concat(GATO.slice(0, 4).map(x => 'Later, ' + x.toLowerCase())).map(x => [x]), ini = [0, 5.3, 11.2, 18.6, 24.1, 31.4, 36.9, 42.2, 49.3, 54.6], f = filme(60, cenas, ini, 58.3), de = deAntes(f), para = B.montarBlocosOmni0612(f)
    if (!igual(tamanhos(de), [15, 15, 15, 15]) || cortadas(de) < 2 || para.blocos.length !== 5 || cortadas(para) || tamanhos(para).reduce((a, b) => a + b, 0) !== 60) p.push(`(b) 60 s: ${tamanhos(de).join('+')} com ${cortadas(de)} cortadas, agora ${tamanhos(para).join('+')} com ${cortadas(para)}`)
    // com folga na quantidade de hoje, nenhum bloco a mais
    if (B.montarBlocosOmni0612(caso(SEIS)).blocos.length !== 3) p.push('(b) um bloco a mais sem precisar')
    // dez partes curtas: quase toda divisão põe num bloco mais planos do que ele comporta. A que o planejador recusa não gasta a vez da que serve: três blocos bastam
    const curtas = ['The keeper opens the gate.', 'A goat runs in.', 'Two girls laugh.', 'The bell rings twice.', 'One rope snaps.', 'The goat jumps over it.', 'A baker shouts.', 'Bread falls down.', 'The girls hide.', 'The gate closes again.']
    const c = B.montarBlocosOmni0612(filme(35, [[0], [1], [2], [3], [4, 5, 6], [7], [8], [9]].map(l => l.map(i => curtas[i])), [0, 8, 10, 20, 22, 24, 26, 28, 30, 32], 33.8, { marcado: true }))
    if (!igual(tamanhos(c), [10, 14, 11]) || cortadas(c)) p.push(`(b) dez partes curtas: ${tamanhos(c).join('+')} com ${cortadas(c)} cortadas`)
    // uma frase maior que um bloco é cortada de qualquer jeito: vale a divisão que corta menos, e o plano dela diz que continua
    const g = filme(35, [['A gray cat waits under the bridge.'], [Array(12).fill('The girl keeps walking up the hill with the lamp').join(' and ') + '.'], ['The door opens.', 'She smiles at the cat for a while.']], [0, 3.2, 24.9, 27.4], 33.5), h = B.montarBlocosOmni0612(g)
    if (!h.corteNaFala2612 || cortadas(h) !== 1 || !(cortadas(deAntes(g)) >= 1)) p.push(`(b) frase maior que o bloco: ${tamanhos(h).join('+')} com ${cortadas(h)} cortadas`) }
  if (basta()) return p

  // o empate: nenhuma cena cortada nas duas divisões, e vale a que não reparte a cena entre dois blocos; depois a que entra no segundo da fala; depois a de blocos mais parecidos
  { const l = { minimo: 3, maximo: 15 }, voz = (ini, fim, falas) => ({ segundos: fim, palavras: falada(falas, ini, fim), naImagem: () => fim }), frases = v => v.split(/(?<=\.)\s+/)
    const escolhe = (duracoes, cenas, ini, fim) => { const falas = cenas.flat(); return T.planejarNaTrocaDeCena2812({ cenas: cenas.map(x => ({ voiceover: x.join(' ') })), narracaoCompleta: falas.join(' '), duracoes, palavrasPorSegundo: null, frasesDaCena: frases, voz: voz(ini, fim, falas), juntar: () => null }, l)?.blocos.map(b => b.duracao).join('+') }
    const S = i => `The keeper number ${i} walks along the old wall.`, casos = [
      ['cena repartida', [10, 10], [[S(1), S(2)], [S(3)]], [0, 7.9, 12.9], 19.3, '13+7'], // 8 + 12 é mais parecida, mas separa as duas falas da mesma cena
      ['longe da fala', [12, 12, 11], SEIS.map(g => g.map(i => GATO[i])), GATO_COMECA, GATO_FIM, '9+13+13'], // 10 + 12 + 13 é mais parecida, mas a terceira cena entraria 0,6 s depois da fala
      ['blocos parecidos', [10, 10], [[S(1)], [S(2)], [S(3)], [S(4)]], [0, 4.86, 7.84, 12.84], 19.3, '8+12']] // 5 + 15, 8 + 12 e 13 + 7 entram no segundo certo: vale a mais parecida
    for (const [nome, d, cenas, ini, fim, esperada] of casos) { const saiu = escolhe(d, cenas, ini, fim); if (saiu !== esperada) p.push(`(b) empate, ${nome}: ${saiu} em vez de ${esperada}`) } }
  if (basta()) return p

  // (b) os filmes sorteados
  const r = sorte(28122026), QUANTOS = curta ? 12 : 125, conferir = curta ? 2 : 6
  for (const seg of [30, 35, 45, 60]) {
    const conta = { filmes: 0, antes: 0, depois: 0, aMais: 0, viradasAntes: 0, viradasDepois: 0 }
    let conferidos = 0
    for (let i = 0; i < QUANTOS; i++) {
      const f = sorteado(r, seg, i % 2 === 1), partes = (v, c) => f.cenas[c].partes?.map(x => x.voiceover) ?? [v], pedido = { cenas: f.cenas, narracaoCompleta: f.narracaoCompleta, duracoes: B.duracoesDosBlocosOmni0612(seg), palavrasPorSegundo: null, frasesDaCena: f.manualShots ? partes : B.frasesDeAcaoDaCena0612, voz: f.vozMedida, juntar: (_c, a, z) => (f.manualShots ? null : `${a} ${z}`) }
      const de = P.planejarFalaPorBloco0912(pedido), para = T.planejarNaTrocaDeCena2812(pedido, { minimo: B.OMNI_BLOCO_MIN_SEGUNDOS, maximo: B.OMNI_BLOCO_MAX_SEGUNDOS }), nome = `(b) ${seg} s, filme ${i}`
      if (!de) { if (para) p.push(`${nome}: a voz não servia, e serviu`); continue }
      const a = medida(de), z = medida(para), d = para.blocos.map(b => b.duracao)
      conta.filmes++; conta.antes += a.cortadas > 0; conta.depois += z.cortadas > 0; conta.viradasAntes += a.cortadas; conta.viradasDepois += z.cortadas; conta.aMais += d.length > de.blocos.length
      if (z.cortadas > a.cortadas || z.pior > Math.max(1, a.pior) + 1e-9) p.push(`${nome}: ${a.cortadas} cortadas e ${a.pior.toFixed(2)} s antes, ${z.cortadas} e ${z.pior.toFixed(2)} s depois`)
      if (a.cortadas === 0 ? !igual(de, para) : z.cortadas === a.cortadas && !igual(de, para)) p.push(`${nome}: mudou sem ganhar nada`)
      if (d.reduce((x, y) => x + y, 0) !== seg || d.some(x => !Number.isInteger(x) || x < 3 || x > 15) || d.length > de.blocos.length + 1 || para.blocos.some(b => b.planos.length > 5 || b.planos.some(x => x.end - x.start < 2))) p.push(`${nome}: blocos ${d.join('+')}`)
      if (limpa(para.blocos.map(b => b.narracao).join(' ')) !== limpa(f.narracaoCompleta) || para.blocos.length !== de.blocos.length && z.cortadas === a.cortadas) p.push(`${nome}: a narração mudou, ou veio um bloco a mais à toa`)
      // (c) uma a uma: não há divisão melhor, e o bloco a mais só vem quando nenhuma de hoje evita o corte
      if (a.cortadas && conferidos < conferir && seg < 45) {
        conferidos++
        const todas = n => T.divisoes2812(seg, n, 3, 15).map(b => P.planejarFalaPorBloco0912({ ...pedido, duracoes: b })).filter(Boolean).map(medida).filter(x => x.pior <= Math.max(1, a.pior)), menos = l => Math.min(9, ...l.map(x => x.cortadas)), hoje = menos(todas(de.blocos.length)), mais = hoje ? menos(todas(de.blocos.length + 1)) : 9
        if (z.cortadas !== Math.min(hoje, mais, a.cortadas) || (d.length > de.blocos.length) !== (hoje > mais)) p.push(`(c) ${seg} s, filme ${i}: ${d.join('+')} com ${z.cortadas} cortadas; a melhor com os blocos de hoje tem ${hoje}, com um a mais ${mais}`)
      }
      // e no filme montado, um em cada tanto
      if (z.cortadas < a.cortadas && i % (curta ? 6 : 12) < 2) { const q = B.montarBlocosOmni0612(f), { m, desvios } = longeNaTela(q, f, f.inicios); if (cortadas(q) !== z.cortadas || !igual(tamanhos(q), d) || Math.max(...desvios) > 1.15 || m.ordem !== m.esperada) p.push(`${nome}: montado, ${desvios.map(x => x.toFixed(2)).join(' ')}, blocos ${m.ordem}`) }
      if (basta()) return p
    }
    if (!curta) { RESUMO[seg] = conta; if (conta.antes < conta.filmes * 0.3 || conta.depois > conta.antes * 0.15) p.push(`(b) ${seg} s: ${conta.antes} de ${conta.filmes} filmes com cena cortada antes, ${conta.depois} depois`) }
  }

  // (d) os blocos de antes, letra por letra
  { const semCorte = filme(35, SEIS.map(g => g.map(i => GATO[i])), [0, 5.9, 11.9, 17.8, 23.7, 28.6], 33.4), sem = f => ({ ...f, vozMedida: null })
    for (const [nome, f] of [['sem voz medida', sem(caso(SEIS))], ['sem voz, marcado', sem(caso(QUATRO, { marcado: true }))], ['sem voz, casa', { ...sem(caso(SEIS, { casa: true })), palavrasPorSegundo: 2.85 }], ['nenhuma cena cortada', semCorte], ['texto que não casa', { ...caso(SEIS), vozMedida: { segundos: 20, palavras: falada(['Bread rises slowly in the warm kitchen while the baker hums an old song.'], [0], 20), naImagem: () => 20 } }]])
      if (!igual(B.montarBlocosOmni0612(f), deAntes(f))) p.push(`(d) ${nome}: os blocos mudaram`)
    const f = caso(SEIS), l = { minimo: 3, maximo: 15 }, pedido = { cenas: f.cenas, narracaoCompleta: f.narracaoCompleta, duracoes: [12, 12, 11], palavrasPorSegundo: null, frasesDaCena: B.frasesDeAcaoDaCena0612, voz: f.vozMedida }
    if (!igual(T.planejarNaTrocaDeCena2812(pedido, l, 'off'), P.planejarFalaPorBloco0912(pedido)) || T.BLOCO_NA_TROCA_DE_CENA_2812 !== 'public') p.push('(d) a chave') }
  if (basta()) return p

  // (e) quem lê o tamanho dos blocos
  { const D = mod(DESP), N = mod(ENSAIO), R = mod(NOTA), f = caso(QUATRO, { marcado: true }), q = B.montarBlocosOmni0612(f), foram = []
    const vai = hd1080 => D.despacharOmniMultiBloco0612({ ...f, ehStandard: true, estrelaAtiva: false, hd1080, submit: async (entrada, model) => { foram.push(entrada); return { requestId: 'r' + foram.length, model, submittedAt: 'x' } } }), e = await vai(false), hd = await vai(true)
    if (!e?.ok || !igual(e.clipSeconds, [9, 13, 13]) || !igual(foram.slice(0, 3).map(x => x.duration), e.clipSeconds) || !igual(e.narracoes, q.blocos.map(b => b.narracaoDoBloco)) || e.blocosQtd !== 3 || e.custoEstUsd !== q.custo.totalUsd) p.push(`(e) o envio: ${JSON.stringify(e?.clipSeconds)}`)
    if (!hd?.ok || !igual(foram.slice(3).map(x => [x.duration, x.resolution]), [[9, '1080p'], [13, '1080p'], [13, '1080p']]) || hd.custoEstUsd !== P1080.custoEm1080_2412(q.custo.totalUsd, 35, true)) p.push('(e) em 1080p')
    const registro = { fal_model: e.models[0], fal_models: e.models, scene_fal_inputs: e.inputs, clip_seconds: e.clipSeconds, voiceover_script: f.narracaoCompleta, clip_word_starts: K.kling25SceneWordStarts(f.narracaoCompleta, e.narracoes), omni_multibloco_0612: { blocos_segundos: e.clipSeconds } }, urls = ['u0', 'u1', 'u2']
    // o bloco refeito pede de novo o tamanho dele, e a fala de cada bloco começa na palavra dele
    if (e.clipSeconds.some((s, i) => PERDIDO.pedidoDoBloco2612(registro, i, e.models[i])?.input.duration !== s)) p.push('(e) o bloco refeito muda de tamanho')
    const plano = K.alignSignedClipPlanWith(registro, urls, urls, D.OMNI_MULTIBLOCO_SIGNED_STEPS), palavra = e.narracoes.map((_, i) => limpa(e.narracoes.slice(0, i).join(' ')).split(' ').filter(Boolean).length)
    if (!plano || !igual(plano.seconds, [9, 13, 13]) || !igual(plano.wordStarts, palavra)) p.push(`(e) a montagem não reconhece os blocos: ${JSON.stringify([plano?.seconds, plano?.wordStarts, palavra])}`)
    for (let s = B.OMNI_BLOCO_MIN_SEGUNDOS; s <= B.OMNI_BLOCO_MAX_SEGUNDOS; s++) if (!K.alignSignedClipPlanWith({ ...registro, clip_seconds: [s, 13, 13] }, urls, urls, D.OMNI_MULTIBLOCO_SIGNED_STEPS)) p.push(`(e) a montagem perderia o tamanho dos blocos com um de ${s} s`)
    const g = N.montarEnsaioOmniMultiBloco0612({ ...f, modo: 'internal', casaExata: true }), h = B.montarBlocosOmni0612({ ...f, casaExata: true })
    if (!igual(g.blocos_segundos, tamanhos(h)) || !igual(g.compose_preview.clipSeconds, tamanhos(h)) || !igual(g.custo.blocos, tamanhos(h)) || !igual(g.corte_na_fala_2612, h.corteNaFala2612)) p.push('(e) o ensaio mostra outros blocos')
    // a nota automática lê cada bloco plano por plano, seja qual for o tamanho e com um bloco a mais
    for (const [seg, blocos] of [[35, [9, 13, 13]], [30, [15, 15]], [30, [8, 10, 12]], [45, [15, 15, 15]], [45, [3, 15, 12, 15]], [60, [15, 15, 15, 15]], [60, [9, 15, 14, 13, 9]]]) {
      const cenas = blocos.map((d, i) => ({ scene: i + 1, spoken: 'x', prompt: `${d}-second vertical 9:16 film (Part ${i + 1} of ${blocos.length}${i ? ` of one continuous film, continuing seamlessly from Part ${i}` : ''}), 2 shots with hard cuts. ${'Style. '.repeat(260)}\n0-2 s (shot 1, hard cut): The lamp ${i} is lit.\n2-${d} s (shot 2, hard cut): The last picture ${i}.` }))
      if (blocos.reduce((a, b) => a + b, 0) !== seg || blocos.some((_, i) => !R.sceneLinesV2(cenas).includes(`The last picture ${i}.`))) p.push(`(e) a nota não lê os planos de ${blocos.join('+')}`)
      if (R.sceneLinesV2(cenas.map((c, i) => (i ? c : { ...c, prompt: c.prompt.replace(`2-${blocos[0]} s`, `2-${blocos[0] - 1} s`) }))).includes('The last picture 0.')) p.push('(e) a nota aceita um bloco que não fecha')
    } }
  return p
}
/** A conta do plano, feita aqui: a mesma frase nos dois blocos, e a distância entre a imagem e a fala. */
function medida(plano) {
  const longe = plano.blocos.flatMap(b => b.planos.filter(x => !x.continuacao).map(x => Math.abs(b.janelaInicio + (x.start > 0 ? x.start - 0.1 : 0) - x.falaInicio)))
  return { cortadas: plano.blocos.filter(b => b.planos[0].continuacao).length, pior: Math.max(...longe) }
}
const ORIGINAL = carrega(DESLIGA)(BLOCO)

const erros = await problemas()
if (erros.length) { console.error('FALHOU\n' + erros.slice(0, 30).join('\n')); process.exit(1) }
const MUTANTES = [
  ['chave desligada', DESLIGA],
  ['ninguém escolhe os blocos', { [BLOCO]: troca('planejarNaTrocaDeCena2812({ cenas', '((x: any, _l: unknown) => planejarFalaPorBloco0912(x))({ cenas') }],
  ['o tamanho escolhido não chega ao motor', { [BLOCO]: troca('if (medido2612?.naTroca) duracoes.splice(0, duracoes.length, ...medido2612.blocos.map((b) => b.duracao))', '') }],
  ['o custo mostra os blocos fixos', { [BLOCO]: troca('...(medido2612?.naTroca ? { blocos: duracoes } : {})', '') }],
  ['o registro não diz o que mudou', { [BLOCO]: troca('...(medido2612.naTroca ? { naTroca2812: medido2612.naTroca } : {})', '') }],
  ['a divisão recusada gasta a vez da que serve', { [VIRADA]: troca('servem < CONFERE', 'i < CONFERE') }],
  ['na prosa, o bloco abre com a foto da frase que já passou', { [BLOCO]: troca('(falado0912?.planos[0]?.ordem ?? 0) > 0', 'false') }],
  ['o pedido de 15 s perde a foto do bloco', { [BLOCO]: troca('!args.pedidoDe15 && ', '') }],
  ['o envio esquece que o pedido é de 15 s', { [DESP]: troca('    pedidoDe15: args.pedidoDe15,\n', '') }],
  ['o bloco abre com a foto da parte anterior', { [BLOCO]: troca('fora = (daParte2612 || !!medido2612?.naTroca ', 'fora = (daParte2612 ') }],
  ['bloco menor que o motor aceita', { [BLOCO]: troca('{ minimo: OMNI_BLOCO_MIN_SEGUNDOS, maximo', '{ minimo: 14, maximo') }],
  ['nunca um bloco a mais', { [VIRADA]: troca('for (const quantos of [pedido.duracoes.length, pedido.duracoes.length + 1])', 'for (const quantos of [pedido.duracoes.length])') }],
  ['um bloco a mais antes da hora', { [VIRADA]: troca('for (const quantos of [pedido.duracoes.length, pedido.duracoes.length + 1])', 'for (const quantos of [pedido.duracoes.length + 1, pedido.duracoes.length])') }],
  ['mexe no filme em que nada era cortado', { [VIRADA]: troca('  if (!deHoje.cortadas) return hoje\n', '  deHoje.conta = [9]\n') }],
  ['troca de divisão sem cortar menos', { [VIRADA]: t => troca('x.conta[0] < teto)', 'x.conta[0] <= teto)')(troca('dele.cortadas >= teto || ', '')(troca('compara(dele.conta, melhor.conta) < 0', 'compara(dele.conta, melhor.conta) !== 0')(t))) }],
  ['cena longe da voz', { [VIRADA]: t => troca(' || dele.pior > tolera', '')(troca('Math.min(passou, falta) >= FALA_X_IMAGEM_ENCOSTA_S_2612 || ', '')(t)) }],
  ['reparte a cena à toa', { [VIRADA]: t => troca('repartidas, longe(desvios)', '0, longe(desvios)')(troca('soma(viradas.map((v) => v[1])), longe', '0, longe')(t)) }],
  ['não olha o segundo da fala', { [VIRADA]: troca('desvios.filter((d) => d > NO_SEGUNDO_S + 1e-6).length', '0 * desvios.length') }],
  ['não olha o tamanho dos blocos', { [VIRADA]: troca('blocos.reduce((s, d) => s + d * d, 0)', '-blocos.reduce((s, d) => s + d * d, 0)') }],
  ['a fala que passa da virada não conta como corte', { [VIRADA]: troca('p.continuacao).length\n', 'p.continuacao && false).length\n') }],
  ['bloco de 3 s fora do registro assinado', { [DESP]: troca('readonly number[] = [3, 4, 5', 'readonly number[] = [4, 5') }],
  ['a nota só lê os tamanhos fixos', { [NOTA]: troca('isMultiBlockDuration(seconds) ? parts : null', '(count === 3 && seconds === 35) || seconds === count * 15 ? parts : null') }],
  ['a nota não lê cinco blocos', { [NOTA]: troca('count > 5', 'count > 4') }],
]
let vivos = 0
for (const [nome, mudar] of MUTANTES) { let r; try { r = await problemas(mudar, true) } catch (e) { if (/sem alvo/.test(e.message)) { console.error(nome + ' · ' + e.message); process.exit(1) } r = ['lançou: ' + e.message] } if (!r.length) { vivos++; console.error('contraprova viva:', nome) } else if (process.env.VERBOSO) console.log('morta:', nome, '·', r[0].slice(0, 160)) }
if (vivos) process.exit(1)
for (const [seg, c] of Object.entries(RESUMO)) console.log(`${seg} s: cena cortada em ${c.antes} de ${c.filmes} filmes antes, em ${c.depois} agora (viradas no meio de uma cena: ${c.viradasAntes} → ${c.viradasDepois}; com um bloco a mais: ${c.aMais})`)
console.log(`OK · filme longo: 500 filmes sorteados e ${MUTANTES.length} contraprovas`)
