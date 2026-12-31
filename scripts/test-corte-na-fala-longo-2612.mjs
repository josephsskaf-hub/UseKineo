// CORTE-NA-FALA-LONGO-2612 — no filme em blocos (17 a 60 s) cada plano começa quando a voz começa a frase dele. Guardião sem rede e sem custo; as histórias são nossas.
// Trava: (a) o piloto de 26/12: a última cena entrava 2,5 s depois da fala; com a voz medida, nenhum plano passa de 1 s; (b) seis línguas e quatro durações, no filme montado pelas funções reais do lib/compose;
// (c) sem voz, texto que não casa, tempo quebrado ou chave desligada = os blocos de antes, letra por letra, na casa e no cliente; (d) blocos, segundos, custo e narração iguais, 2 s por plano, 5 por bloco;
// (e) roteiro marcado: os mesmos planos do autor, na mesma ordem, nenhum some, só o segundo muda; (f) o plano que continua no bloco seguinte guarda a ação inteira, o vínculo e a boca fechada;
// (g) a voz: uma gravação só, prazo próprio, nunca lança, só a chave principal, e no inglês já sai no ritmo final; (h) as contas da montagem, as de cliente e as da casa, pela montagem de verdade;
// (i) a rota, o envio e o ensaio; (j) o autor escreveu o tempo da cena: o dele manda, e o corte não mexe.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { comParteDoAutor2612 } from './test-support/parte-do-autor-2612.mjs'

const BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', PLANO = 'lib/cinematic/falaXImagemBlocos0912.ts', LONGO = 'lib/cinematic/corteNaFalaLongo2612.ts', VOZ = 'lib/vozDoFilmeLongo2612.ts', DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ENSAIO = 'lib/cinematic/omniMultiBlocoRota0612.ts', TEMPO = 'lib/cinematic/tempoDoAutor2612.ts', VIRADA = 'lib/cinematic/blocoNaTroca2812.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts', MONTAGEM = 'app/api/compose/route.ts', TELA = 'app/(dashboard)/generate/GenerateClient.tsx'
const lf = t => t.replace(/\r\n/g, '\n'), le = arq => lf(readFileSync(arq, 'utf8'))
// As peças do fim do filme têm chave própria ('off' | 'casa' | 'public'), e esta peça as lê. As provas abaixo separam a casa do cliente: valem com as chaves em 'casa', seja qual for a do repositório; (k) prova o 'public'
// E os blocos têm o tamanho fixo: é nele que uma frase atravessa a virada, e o que ela pede ao motor quando atravessa se prova aqui. O tamanho que a troca de cena escolhe tem prova própria (test-filme-longo-2812)
const poe = (t, modo) => t.replace(/((?:FOLGA_NO_FIM|ORDEM_DO_FIM|BLOCO_PERDIDO|FIM_DA_VOZ)_2612: Modo\w+ = )'(?:off|casa|public)'/, `$1'${modo}'`).replace(/(BLOCO_NA_TROCA_DE_CENA_2812: 'public' \| 'off' = )'\w+'/, "$1'off'")
const mundo = (mocks, mudar, modo = 'casa') => createOfflineLoader({ mocks: { '@fal-ai/client': { fal: {} }, ...mocks }, globals: { setTimeout, clearTimeout }, source: (rel, t) => (mudar[rel] ? mudar[rel](lf(t)) : comParteDoAutor2612('public')(rel, poe(t, modo))) })
// a montagem de verdade e tudo o que esta peça só usa: carregado uma vez; cada contraprova recarrega só os arquivos da peça
const real = mundo({}, {}), PECA = [BLOCO, PLANO, LONGO, VOZ, DESP, ENSAIO, TEMPO, VIRADA], prontos = {}
for (const arq of PECA) for (const [, s] of le(arq).matchAll(/ from '((?:@\/|\.)[^']+)'/g)) { const alvo = (s.startsWith('.') ? path.posix.join(path.posix.dirname(arq), s) : s.slice(2)) + '.ts'; if (!PECA.includes(alvo)) prontos[s] = real(alvo) }
const carrega = (mudar = {}) => mundo(prontos, mudar)
const troca = (de, para) => t => { if (t.split(de).length !== 2) throw new Error('mutante sem alvo: ' + de.slice(0, 70)); return t.replace(de, () => para) }
const DESLIGA_MARCADO = troca("CORTE_NA_FALA_ROTEIRO_MARCADO_2612: 'off' | 'public' = 'public'", "CORTE_NA_FALA_ROTEIRO_MARCADO_2612: 'off' | 'public' = 'off'")
const limpa = s => String(s ?? '').replace(/\s+/g, ' ').trim(), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// a voz de mentira: cada frase começa num segundo; dentro dela as palavras andam num passo próprio e a pausa fica no fim
const fala = (frases, inicios, fim) => frases.flatMap((f, k) => { const p = f.split(/\s+/).filter(Boolean), passo = Math.min(0.42, ((inicios[k + 1] ?? fim) - inicios[k]) * 0.8 / p.length); return p.map((word, i) => ({ word, start: +(inicios[k] + i * passo).toFixed(2), end: +(inicios[k] + (i + 0.9) * passo).toFixed(2) })) })
const vozParada = (palavras, segundos) => ({ segundos, palavras, naImagem: () => segundos })
const cenaDe = (falas, i) => ({ prompt: `Photoreal film. Scene ${i + 1} of the invented story, seen from the side. Mouth closed, no speaking.`, voiceover: falas.join(' ') })
const filmeDe = (seg, cenas, extra = {}) => ({ modo: 'public', casaExata: false, guias0812: true, manualShots: false, segundosAlvo: seg, aspecto: '9:16', cenas: cenas.map(cenaDe), narracaoCompleta: cenas.flat().join(' '), ...extra })

// o piloto da casa de 26/12 (Letters from the Deep): os começos são os do filme entregue, 29,09 s de voz; a gravação tinha 26,8 s
const CARTA = [['1931. Every morning, the sea brings Marin a letter from a captain who died before she was born.'], ['He describes her red scarf, her braid, the window where she sleeps.', 'She hides the bottles in the lighthouse, and lies to her father.'], ['Tonight, the storm throws one more onto the rocks.', 'Marin unrolls the page and touches the first word.', 'The ink is still wet.'], ['She runs to the window.', 'Far out on the black water, a light blinks. It spells her name.']]
const CARTA_NO_FILME = [0, 7.29, 11.25, 14.9, 17.9, 21.4, 22.95, 24.6], GRAVADA = 26.8, NO_FILME = 29.09
const CARTA_VOZ = fala(CARTA.flat(), CARTA_NO_FILME.map(t => t * GRAVADA / NO_FILME), GRAVADA)

const HISTORIAS = {
  portugues: [30, 'pt', [['O faroleiro subiu a escada antes da chuva.', 'Lá em cima a lâmpada estava apagada.'], ['Ele acendeu um fósforo e esperou.', 'Um navio respondeu com três luzes.'], ['Ninguém navegava ali fazia dez anos.', 'A luz chegou mais perto da pedra.'], ['No convés havia um menino com a mesma lanterna.', 'Ele levantou a mão e sorriu.']], [0, 3.1, 7.9, 10.4, 15.6, 18.2, 20.3, 26.4], 28.9],
  espanhol: [35, 'es', [['La niña encontró una llave dorada bajo el puente.', 'La llave todavía estaba muy tibia.'], ['Caminó hasta la puerta que nadie abría.', 'Adentro alguien tocaba un piano muy despacio.'], ['La música se detuvo cuando ella entró.', 'Sobre la silla quedaba un abrigo mojado.'], ['El reloj marcaba la hora de mañana.', 'Entonces la llave empezó a cantar sola.']], [0, 5.6, 7.6, 13.9, 16.4, 21.2, 23.3, 29.7], 34],
  arabe: [30, 'ar', [['وجدت الفتاة خريطة قديمة تحت حجر أبيض.'], ['سارت نحو الجبل وحدها قبل شروق الشمس.'], ['هناك كان الباب مفتوحا منذ زمن بعيد جدا.'], ['دخلت ورأت اسمها مكتوبا على الجدار الأخير.']], [0, 6.1, 9.4, 21.8], 29],
  hindi: [30, 'hi', [['लड़की को पुराने पुल के नीचे एक नक्शा मिला।'], ['वह अकेली पहाड़ की ओर चल पड़ी थी।'], ['वहाँ एक दरवाज़ा सालों से खुला हुआ था।'], ['अंदर दीवार पर उसका अपना नाम लिखा था।']], [0, 9.2, 12.7, 17.6], 28.8],
  polones: [45, 'pl', [['Zegar na wieży stanął dokładnie o północy.', 'Nikt w mieście nie słyszał kroków na schodach.'], ['Rano ktoś zostawił świeże ślady na śniegu.', 'Prowadziły tylko w jedną stronę do rzeki.'], ['Stary rybak znał te buty bardzo dobrze.', 'Należały do jego brata sprzed trzydziestu lat.'], ['Lód na rzece był gładki i czysty.', 'Pod lodem świeciło małe żółte światło.'], ['Rybak ukląkł i położył dłoń na lodzie.', 'Z drugiej strony ktoś zrobił to samo.']], [0, 3.4, 9.8, 12.6, 19.9, 22.8, 27.1, 30.2, 36.8, 39.9], 43.8],
  ingles: [60, 'en', [['The last train leaves the station without a driver.', 'Only one passenger sits in the back.'], ['She counts the lights as they go out.', 'At the ninth light the train slows down.'], ['The doors open on a field of snow.', 'A man in a gray hat waits outside.'], ['He holds a ticket with her name.', 'The date on the ticket is tomorrow.'], ['She steps down and the train is gone.', 'The rails end right behind her heels.'], ['The man points at a small warm house.', 'Smoke rises, but there is no chimney.'], ['Inside, a table is set for two people.', 'Her own coat already hangs by the door.']], [0, 5.2, 8.1, 11.4, 19.6, 22.3, 25.2, 28.4, 36.9, 40.1, 42.6, 45.3, 52.2, 55.1], 58.4],
}

const C = real('lib/compose.ts'), K = real('lib/cinematic/klingShots.ts'), A = real('lib/audioNoCliqueServer.ts'), W = real('lib/vozDoFilmeCurto.ts'), R = real('lib/narration/elevenlabs.ts')
/** O filme montado pela montagem de verdade: em que segundo cada bloco entra com esta voz, e a velocidade da imagem. */
function montado(blocos, narracoes, narracao, palavras, voz, casa = false) {
  const s = C.buildCreatomateSource({ clipUrls: blocos.map((_, i) => `https://cdn.example/b${i}.mp4`), clipSeconds: [...blocos], clipSpeech: { narrationWords: limpa(narracao).split(' '), wordStarts: K.kling25SceneWordStarts(narracao, narracoes) }, whisperWords: palavras, voiceoverUrl: 'https://cdn.example/v.mp3', voiceoverScript: narracao,
    sceneCaptions: blocos.map(() => 'x'), duration: blocos.reduce((a, b) => a + b, 0), aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: voz, kling4TrialEngine: null, omniMultiBloco: true, fimDaCasa2612: casa })
  const pecas = blocos.map((_, b) => s.elements.find(e => e.type === 'video' && e.track === 2 && String(e.source).endsWith(`b${b}.mp4`)))
  return { entra: pecas.map(e => e?.time ?? NaN), corta: pecas[0]?.trim_start ?? 0, vel: pecas[0]?.speed ? parseFloat(pecas[0].speed) / 100 : 1, total: s.duration }
}
/** Quanto cada imagem se afasta da voz (s), plano a plano. `inicios` = o segundo de cada frase na voz que toca no filme. */
function desvios(plano, frases, inicios, palavras, voz, narracao, casa = false) {
  const m = montado(plano.blocos.map(b => b.duration), plano.blocos.map(b => b.narracaoDoBloco), narracao, palavras, voz, casa), porCena = new Map(), saida = []
  // o filme pela voz traz um corte por plano: o começo da frase é o da voz inventada, e não o que o planejador anotou
  if (plano.corteNaFala2612) return plano.corteNaFala2612.cortes.filter(c => !c[3]).map(([b, seg, dita]) => { const v = inicios.reduce((x, y) => (Math.abs(y - dita / m.vel) < Math.abs(x - dita / m.vel) ? y : x)); return Math.abs(v - dita / m.vel) > 0.2 ? 99 : +((seg === 0 ? m.entra[b] : m.entra[b] + (seg - m.corta) / m.vel) - v).toFixed(2) })
  plano.blocos.forEach((b, bi) => b.planosCurtos.forEach(p => { if (/^Continuation of the same moment/.test(p.prompt)) return; const k = porCena.get(p.cenaIndice) ?? 0; porCena.set(p.cenaIndice, k + 1); const i = frases.findIndex((f, n) => f.cena === p.cenaIndice && frases.slice(0, n).filter(x => x.cena === f.cena).length === k); if (i >= 0) saida.push(+((p.start === 0 ? m.entra[bi] : m.entra[bi] + (p.start - m.corta) / m.vel) - inicios[i]).toFixed(2)) }))
  return saida
}
const pior = l => Math.max(...l.map(Math.abs))

const frasesDe = cenas => cenas.flatMap((c, cena) => c.map(texto => ({ cena, texto })))
const janelas = q => q.blocos.map(b => b.planosCurtos.map(x => x.start).join(' ')).join(' | ')
const carta = filmeDe(30, CARTA), texto = carta.narracaoCompleta, noFilme = { segundos: GRAVADA, alvoSegundos: 30, lingua: 'en', velocidade: 1, persona: 1 }
/** Todas as provas; nas contraprovas, `so` = o grupo do arquivo mexido, com menos histórias, e para no primeiro erro. */
async function problemas(mudar = {}, fontes = {}, so = null) {
  const p = [], abre = carrega(mudar), pronto = {}, mod = arq => (pronto[arq] ??= abre(arq))
  for (const [nome, faz] of [['blocos', provaDosBlocos], ['voz', provaDaVoz], ['rota', provaDaRota]]) if (!so || so === nome) await faz(p, mod, { mudar, fontes, curta: so !== null, basta: () => so !== null && p.length > 0 })
  return p
}

async function provaDosBlocos(p, mod, { mudar, curta, basta }) {
  const B = mod(BLOCO), P = mod(PLANO), V = mod(VOZ), L = mod(LONGO)
  // (a) o piloto: a gravação de 26,8 s seria refeita a 0,921 na montagem, então não serve de régua; os cortes são pedidos para a voz de 29,1 s, a que toca no filme
  const naVoz = fala(CARTA.flat(), CARTA_NO_FILME, NO_FILME), final = { ...noFilme, segundos: NO_FILME, velocidade: 0.921 }, vozCarta = { segundos: NO_FILME, palavras: naVoz, naImagem: b => V.vozNaImagem2612(final, b, naVoz) }, crua = { segundos: GRAVADA, palavras: CARTA_VOZ, naImagem: b => V.vozNaImagem2612(noFilme, b, CARTA_VOZ) }
  const antes = B.montarBlocosOmni0612(carta), agora = B.montarBlocosOmni0612({ ...carta, vozMedida: vozCarta })
  if (V.ritmoNaMontagem2612(noFilme) !== 0.921 || !igual(B.montarBlocosOmni0612({ ...carta, vozMedida: crua }), antes) || V.vozNaImagem2612(final, [15, 15], naVoz) !== NO_FILME) p.push(`(a) a voz que a montagem ainda refaria virou régua: ${V.ritmoNaMontagem2612(noFilme)}`)
  const med = q => desvios(q, frasesDe(CARTA), CARTA_NO_FILME, naVoz, NO_FILME, carta.narracaoCompleta)
  if (!agora.corteNaFala2612 || antes.corteNaFala2612 || pior(med(agora)) > 0.75) p.push(`(a) piloto: ${JSON.stringify(med(agora))} em ${janelas(agora)}`)
  if (janelas(agora) !== '0 7 11 | 0 3 6 8 10') p.push(`(a) cortes do piloto: ${janelas(agora)}`)

  if (basta()) return
  // (b) + (d)
  let errava = 0
  for (const [nome, [seg, lingua, cenas, inicios, fim]] of Object.entries(HISTORIAS).slice(curta ? -1 : 0)) {
    const palavras = fala(cenas.flat(), inicios, fim), f = filmeDe(seg, cenas), v = { segundos: fim, palavras, naImagem: b => V.vozNaImagem2612({ segundos: fim, alvoSegundos: seg, lingua, velocidade: 1, persona: 1 }, b) }
    const hoje = B.montarBlocosOmni0612(f), novo = B.montarBlocosOmni0612({ ...f, vozMedida: v }), dv = desvios(novo, frasesDe(cenas), inicios, palavras, fim, f.narracaoCompleta)
    if (!novo.corteNaFala2612) { p.push(`(b) ${nome}: a voz não montou os blocos`); continue }
    if (dv.length + novo.corteNaFala2612.juntas !== cenas.flat().length || pior(dv) > 1) p.push(`(b) ${nome}: ${JSON.stringify(dv)} em ${janelas(novo)}`)
    if (pior(desvios(hoje, frasesDe(cenas), inicios, palavras, fim, f.narracaoCompleta)) > 1.5) errava++
    if (!igual(novo.blocos.map(b => b.duration), hoje.blocos.map(b => b.duration)) || !igual(novo.custo, hoje.custo) || novo.blocos.map(b => b.narracaoDoBloco).join(' ') !== limpa(f.narracaoCompleta)) p.push(`(d) ${nome}: duração, custo ou narração mudaram`)
    for (const b of novo.blocos) if (b.planosCurtos.length > 5 || b.planosCurtos[0].start !== 0 || b.planosCurtos.at(-1).end !== b.duration || b.planosCurtos.some((x, i) => !Number.isInteger(x.start) || x.end - x.start < 2 || (i && x.start !== b.planosCurtos[i - 1].end))) p.push(`(d) ${nome}: ${JSON.stringify(b.planosCurtos.map(x => [x.start, x.end]))}`)
  }
  if (!curta && errava < 5) p.push(`(b) os blocos de antes já acertavam em ${6 - errava} histórias: o exemplo não prova nada`)
  // voz maior que a imagem, no filme de cliente e no da casa (que ainda ganha meio segundo no fim): a imagem toca mais devagar, a velocidade é a da montagem de verdade, e o corte acompanha
  for (const casa of [false, true]) for (const nome of curta ? ['portugues'] : ['portugues', 'polones', 'hindi']) for (const f of [1.02, 1.18]) {
    const [seg, lingua, cenas, ini, fim] = HISTORIAS[nome], inicios = ini.map(t => t * f), voz = +(fim * f).toFixed(2), palavras = fala(cenas.flat(), inicios, voz), base = filmeDe(seg, cenas, { casaExata: casa }), a = { segundos: voz, alvoSegundos: seg, lingua, velocidade: 1, persona: 1, casa }
    const novo = B.montarBlocosOmni0612({ ...base, vozMedida: { segundos: voz, palavras, naImagem: b => V.vozNaImagem2612(a, b, palavras) } }), blocos = novo.blocos.map(b => b.duration), dv = novo.corteNaFala2612 ? desvios(novo, frasesDe(cenas), inicios, palavras, voz, base.narracaoCompleta, casa) : [99]
    const imagem = montado(blocos, novo.blocos.map(b => b.narracaoDoBloco), base.narracaoCompleta, palavras, voz, casa).vel, minha = V.vozNaImagem2612(a, blocos, palavras) / voz
    if (V.ritmoNaMontagem2612(a) !== 1 || Math.abs(imagem - minha) > 0.004 || pior(dv) > 1.15) p.push(`(b) voz maior que a imagem, ${casa ? 'casa' : 'cliente'}, ${nome} ×${f}: imagem a ${imagem}, na conta ${minha.toFixed(3)}, ${JSON.stringify(dv)}`)
  }
  // bloco cheio: no máximo cinco planos de 2 s ou mais, e nenhuma ação perde a imagem dela. As seis frases do 1º bloco cabem em cinco planos: as duas vizinhas mais curtas da mesma cena dividem um, com o texto das duas
  { const curtas = [['One bell rings in the fog.', 'Two boats turn back home.', 'Three gulls land on deck.'], ['Four men look up slowly.', 'Five candles burn very low.', 'Six doors close at once.'], ['Then the whole harbor waits for the tide to come back in again.'], ['And the sea finally answers with one long and very quiet wave.']], ini = [0, 2.4, 4.8, 7.2, 9.6, 12, 15.2, 22], f = filmeDe(30, curtas), novo = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala(curtas.flat(), ini, 29), 29) })
    const ditas = novo.blocos[0].planosCurtos.map(x => x.prompt).join(' ')
    if (novo.corteNaFala2612?.juntas !== 1 || novo.blocos.some(b => b.planosCurtos.length > 5 || b.planosCurtos.some(x => x.end - x.start < 2)) || curtas.slice(0, 2).flat().some(x => !ditas.includes(x)) || !/setting: [^.]+\. [^.]+\. Mouth/.test(ditas)) p.push(`(d) frases curtas no bloco cheio: ${janelas(novo)}, juntas ${novo.corteNaFala2612?.juntas}`) }
  // a cena do GPT (26/12): a quarta frase atravessa a virada por 1,16 s e as cinco seguintes enchem o bloco. A vez é das cinco ações novas, e não da continuação, que já foi vista
  { const cenas = [['A menina atravessa a ponte antiga.', 'O rio corre alto e escuro.'], ['Um homem acena da outra margem.', 'Ela aperta a chave contra o peito.'], ['O vento derruba a placa da estrada.', 'A porta do moinho se abre sozinha.', 'O menino deixa a chave cair.'], ['A roda do moinho começa a girar.', 'A menina chama pelo nome do irmão.']], ini = [0, 3.9, 7.8, 11.6, 16, 19.3, 22.5, 24.6, 27.2], f = filmeDe(30, cenas), novo = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala(cenas.flat(), ini, 29.3), 29.3) }), dois = novo.blocos[1].planosCurtos.map(x => x.prompt)
    if (!novo.corteNaFala2612 || novo.corteNaFala2612.juntas || dois.length !== 5 || dois.some(x => /^Continuation/.test(x)) || cenas.slice(2).flat().some((x, i) => !dois[i].includes(x)) || pior(desvios(novo, frasesDe(cenas), ini, fala(cenas.flat(), ini, 29.3), 29.3, f.narracaoCompleta)) > 1.5) p.push(`(d) a continuação tirou a vez de uma ação nova: ${janelas(novo)} · ${dois.map(x => x.slice(0, 40)).join(' / ')}`)
    // a última frase do filme nunca divide o plano: o fecho é só dela, e a frase junta sumiria. Aqui o par mais curto é o das duas últimas, e quem divide é outro
    const fecho = [['The girl crosses the old bridge.', 'The river runs high and dark.'], ['A man waves from the far bank.', 'She holds the key against her chest.'], ['The wind drops the road sign on the grass.', 'The mill door opens by itself.', 'The boy walks slowly toward it.'], ['The old wheel starts to turn again.', 'The girl calls her brother by name.']], cedo = [0, 3.9, 7.8, 11.6, 17.6, 20.4, 23.2, 26, 27.6], g = filmeDe(30, fecho), fim = B.montarBlocosOmni0612({ ...g, vozMedida: vozParada(fala(fecho.flat(), cedo, 29.3), 29.3) }), ultimos = fim.blocos[1].planosCurtos.map(x => x.prompt)
    if (fim.corteNaFala2612?.juntas !== 1 || fecho.slice(2).flat().some(x => !ultimos.join(' ').includes(x)) || !ultimos.at(-1).includes('The girl calls her brother by name.') || ultimos.at(-1).includes('wheel')) p.push(`(d) o fecho dividiu o plano: ${janelas(fim)} · ${ultimos.at(-1)}`)
    // quem divide o plano é da mesma época: com datas diferentes nas duas frases mais curtas, o par é outro; e da pergunta, que não tem ação, vale o texto da vizinha
    const cheio = (falas, epocas) => { const h = { ...f, narracaoCompleta: falas.flat().join(' '), cenas: falas.map((l, i) => ({ ...cenaDe(l, i), ...(epocas?.[i] ? { epocaDasFrases: l.map((x, k) => ({ texto: x, data: epocas[i][k] })) } : {}) })) }; return B.montarBlocosOmni0612({ ...h, vozMedida: vozParada(fala(falas.flat(), [0, 3.9, 7.8, 11.6, 18.2, 20.6, 22.8, 25, 27.2], 29.3), 29.3) }) }
    const datas = cheio(cenas, { 2: ['1912', '1912', '2024'] }), comData = datas.blocos[1].planosCurtos.map(x => x.prompt), chave = comData.find(x => x.includes('O menino deixa a chave cair.'))
    if (datas.corteNaFala2612?.juntas !== 1 || !chave || chave.includes('moinho se abre') || !comData.some(x => x.includes('placa da estrada. A porta do moinho'))) p.push(`(d) duas épocas no mesmo plano: ${comData.map(x => x.slice(-90)).join(' / ')}`)
    const duvida = cheio(cenas.map((l, i) => (i === 2 ? [l[0], l[1], 'Foi mesmo o vento da serra?'] : l))), comDuvida = duvida.blocos[1].planosCurtos.map(x => x.prompt).join(' ')
    if (duvida.corteNaFala2612?.juntas !== 1 || !comDuvida.includes('A porta do moinho se abre sozinha.') || comDuvida.includes('Foi mesmo')) p.push(`(d) a pergunta apagou a ação da vizinha: ${comDuvida.slice(0, 400)}`)
    // a última frase começa antes da virada e enche o último bloco sozinha: ele é a continuação dela, e o fecho não pede o gesto outra vez
    const so = [['The girl crosses the old bridge at night.', 'The river runs high and dark below her.'], ['At the far bank she lifts the lamp above her head and holds it there until the whole valley can see that somebody has finally come home.']], s = filmeDe(30, so), q = B.montarBlocosOmni0612({ ...s, vozMedida: vozParada(fala(so.flat(), [0, 5, 10.5], 29.3), 29.3) }), sobra = q.blocos[1].planosCurtos
    if (!q.corteNaFala2612 || sobra.length !== 1 || !/^Continuation/.test(sobra[0].prompt) || /Final shot/.test(sobra[0].prompt)) p.push(`(d) o fecho do filme pediu o gesto outra vez: ${sobra.map(x => x.prompt.slice(0, 120)).join(' / ')}`)
    // a voz passa do fim da imagem e a última frase ficaria sem plano nenhum: valem os blocos de antes
    const alem = vozParada(fala(cenas.flat(), [0, 4, 8, 12, 16, 20, 23, 26, 30.5], 34), 34); if (!igual(B.montarBlocosOmni0612({ ...f, vozMedida: alem }), B.montarBlocosOmni0612(f))) p.push('(d) uma frase ficou sem plano, e o corte valeu')
    // com a continuação longa ela fica: sem ela, a imagem seguinte entraria muito antes da fala. Aí duas frases da mesma cena dividem um plano
    const tarde = [0, 3.9, 7.8, 11.6, 18.2, 20.6, 22.8, 25, 27.2], longo = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala(cenas.flat(), tarde, 29.3), 29.3) }), textos = longo.blocos[1].planosCurtos.map(x => x.prompt)
    if (!/^Continuation/.test(textos[0]) || /Depict this exact action/.test(textos[0]) || longo.corteNaFala2612?.juntas !== 1 || cenas.slice(2).flat().some(x => !textos.join(' ').includes(x)) || pior(desvios(longo, frasesDe(cenas), tarde, fala(cenas.flat(), tarde, 29.3), 29.3, f.narracaoCompleta)) > 1) p.push(`(d) continuação longa no bloco cheio: ${janelas(longo)}, juntas ${longo.corteNaFala2612?.juntas}`) }

  if (basta()) return
  // (c) — cliente e casa
  for (const casa of [false, true]) {
    const f = { ...carta, casaExata: casa, palavrasPorSegundo: 2.85 }, base = JSON.stringify(B.montarBlocosOmni0612(f))
    if (casa !== /fala_x_imagem_blocos_0912/.test(base)) p.push('(c) a casa deixou de usar a régua, ou o cliente passou a usar')
    const ruins = [['nula', null], ['sem palavras', vozParada([], GRAVADA)], ['outro texto', vozParada(fala(['Bread rises slowly in the warm kitchen while the baker hums an old song about the sea.', 'Outside, two children wait for the first loaf with cold hands and empty pockets again.'], [0, 9], 20), 20)], ['voz cortada no meio', vozParada(CARTA_VOZ.slice(0, 30), GRAVADA)], ['voz que a montagem refaria', crua], ['tempo quebrado', vozParada(CARTA_VOZ.map((x, i) => (i === 9 ? { ...x, start: NaN } : x)), GRAVADA)], ['duração quebrada', { ...vozCarta, naImagem: () => NaN }], ['ritmo impossível', { ...vozParada(fala(CARTA.flat(), CARTA_NO_FILME.map(t => t / 2.4), NO_FILME / 2.4), NO_FILME / 2.4), naImagem: () => NO_FILME }], ['voz que acaba no 1º bloco', vozParada(CARTA_VOZ.map(x => ({ ...x, start: +(x.start / 2.2).toFixed(2) })), GRAVADA / 2.2)]]
    for (const [nome, v] of ruins) if (JSON.stringify(B.montarBlocosOmni0612({ ...f, vozMedida: v })) !== base) p.push(`(c) ${casa ? 'casa' : 'cliente'}, ${nome}: saiu dos blocos de antes`)
    if (!B.montarBlocosOmni0612({ ...f, vozMedida: vozCarta }).corteNaFala2612) p.push('(c) a voz boa não vale para todas as contas')
  }
  if (P.planejarFalaPorBloco0912({ cenas: carta.cenas, narracaoCompleta: carta.narracaoCompleta, duracoes: [15, 15], palavrasPorSegundo: 2.85, frasesDaCena: B.frasesDeAcaoDaCena0612, voz: vozParada([], GRAVADA) }) !== null) p.push('(c) voz que não casa virou estimativa sem avisar')
  if (L.CORTE_NA_FALA_LONGO_2612 !== 'public' || L.corteNaFalaLongoVale2612(false, 'off') || !L.corteNaFalaLongoVale2612(false, 'public') || L.corteNaFalaLongoVale2612(true, 'public', 'off') || L.CORTE_NA_FALA_ROTEIRO_MARCADO_2612 !== 'public' || !L.corteNaFalaLongoVale2612(true)) p.push('(c) as chaves')

  if (basta()) return
  // (e) o roteiro marcado: os mesmos planos do autor, na mesma ordem, no segundo da voz; com a chave dele desligada, os blocos de antes
  const parte = (texto, i, visual) => ({ prompt: `Photoreal film. ${visual}. Mouth closed, no speaking.`, inteiro: `Photoreal film. ${visual}, with every detail the author wrote down for shot ${i}. Mouth closed, no speaking.`, voiceover: texto })
  const VISTO = ['Marin kneels on a gray beach', 'Marin reads a yellowed letter', 'Marin hides a bottle', 'Marin steps in from the storm', 'Marin unrolls a small page', 'Marin stares at one fingertip', 'Marin at the tall window', 'A light blinks far out at sea']
  const marcadas = [[0, 1], [2], [3, 4, 5], [6, 7]].map(g => { const l = g.map(i => parte(CARTA.flat()[i], i, VISTO[i])); return { ...l[0], voiceover: l.map(x => x.voiceover).join(' '), ...(l.length > 1 ? { partes: l } : {}) } })
  const marcado = { ...carta, manualShots: true, cenas: marcadas }
  if (!mudar[LONGO]) { const X = carrega({ ...mudar, [LONGO]: DESLIGA_MARCADO })(BLOCO); if (!igual(X.montarBlocosOmni0612({ ...marcado, vozMedida: vozCarta }), X.montarBlocosOmni0612(marcado))) p.push('(e) os planos do autor mudaram com a chave desligada') }
  { const de = B.montarBlocosOmni0612(marcado), para = B.montarBlocosOmni0612({ ...marcado, vozMedida: vozCarta }), textos = q => q.blocos.flatMap(b => b.planosCurtos.map(x => x.prompt)).filter(x => !/^Continuation/.test(x))
    if (!para.corteNaFala2612 || !igual(textos(de), textos(para)) || !igual(textos(para), VISTO.map(v => `Photoreal film. ${v}. Mouth closed, no speaking.`))) p.push(`(e) marcado: ${JSON.stringify(textos(para))}`)
    if (pior(desvios(para, CARTA.flat().map((texto, i) => ({ cena: [0, 0, 1, 2, 2, 2, 3, 3][i], texto })), CARTA_NO_FILME, naVoz, NO_FILME, carta.narracaoCompleta)) > 0.75) p.push(`(e) marcado fora da voz: ${janelas(para)}`)
    if (para.blocos.some(b => (b.trocas2612 ?? []).length !== b.planosCurtos.length)) p.push('(e) o plano do autor perdeu o texto inteiro da câmera')
    // fala escrita antes da primeira marca: fica com a imagem da primeira parte
    const ouve = 'Listen to this one. ', antesDaMarca = { ...marcado, narracaoCompleta: ouve + texto, cenas: marcadas.map((c, i) => (i ? c : { ...c, voiceover: ouve + c.voiceover })) }
    const comAntes = B.montarBlocosOmni0612({ ...antesDaMarca, vozMedida: vozParada([...fala([ouve.trim()], [0], 0.3), ...naVoz.map(w => ({ ...w, start: w.start + 0.3 }))], NO_FILME + 0.3) })
    if (!comAntes.corteNaFala2612 || !igual(textos(comAntes), textos(de))) p.push('(e) a fala antes da primeira marca trocou as imagens')
    // a cena do GPT (26/12, 21:45): o autor prende a câmera ("keep the same framing throughout") e a parte atravessa a virada. A continuação pede o instante depois, e não mexe no enquadramento dele, nem no texto inteiro
    { const trem = ['The night train leaves the valley in the snow.', 'It crosses the long iron bridge while the whole village holds its breath below.', 'Then the last lamp disappears behind the hill.'], ini = [0, 9, 20], quadro = 'Locked wide shot of the train crossing the bridge, keep the same framing throughout', ps = trem.map((v, i) => parte(v, i, i === 1 ? quadro : `The valley, view ${i + 1}`)), f = { ...filmeDe(30, []), manualShots: true, cenas: ps, narracaoCompleta: trem.join(' ') }
      const q = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala(trem, ini, 29), 29) }), c = q.blocos[1].planosCurtos[0]?.prompt ?? '', t = (q.blocos[1].trocas2612 ?? []).find(x => x.plano === 0)?.para ?? ''
      if (!q.corteNaFala2612 || [c, t].some(x => !/^Continuation of the same moment.*the gesture already done/.test(x) || !x.includes(quadro) || /closer|angle|close-up|zoom/i.test(x))) p.push(`(e) a continuação mexeu na câmera do autor: ${c.slice(0, 260)}`) }
    // cinco planos do autor no segundo bloco e uma parte que atravessa a virada: por 1,2 s, a vez é dos cinco; por 3,4 s, ela continua ali e o bloco leva seis (PARTE-DO-AUTOR-2612: antes, valiam os blocos sem a voz)
    for (const [cruza, continua] of [[1.2, false], [3.4, true]]) {
      const falas = ['The pier is quiet and the lamps are all lit tonight.', 'Nobody walks there after the last boat has gone home.', ...Array.from({ length: 5 }, (_, i) => `Lantern number ${i + 1} goes dark now.`)], passo = (29 - 14.84 - cruza) / 5, ini = [0, 8, ...Array.from({ length: 5 }, (_, i) => +(14.84 + cruza + i * passo).toFixed(2))], ps = falas.map((v, i) => parte(v, i, `The pier, view ${i + 1}`))
      const cenas = [{ ...ps[0], voiceover: falas.slice(0, 2).join(' '), partes: ps.slice(0, 2) }, { ...ps[2], voiceover: falas.slice(2).join(' '), partes: ps.slice(2) }], f = { ...filmeDe(30, []), manualShots: true, cenas, narracaoCompleta: falas.join(' ') }, comVoz = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala(falas, ini, 29), 29) })
      if (!comVoz.corteNaFala2612 || textos(comVoz).length !== 7 || comVoz.blocos[1].planosCurtos.some(x => /^Continuation/.test(x.prompt)) !== continua || comVoz.blocos[1].planosCurtos.some(x => x.end - x.start < 2)) p.push(`(e) cinco planos do autor depois de uma parte que atravessa ${cruza} s: ${janelas(comVoz)}, pela voz: ${!!comVoz.corteNaFala2612}`)
    }
    // cinco planos do autor no mesmo bloco: ficam os cinco, na ordem; seis também (PARTE-DO-AUTOR-2612); oito não cabem em 15 s nem com 2 s cada um, e plano do autor não se junta com outro: valem os blocos de antes, sem tirar nem pôr
    for (const [quantos, passo, pelaVoz] of [[5, 2.9, true], [6, 2.4, true], [8, 1.8, false]]) {
      const falas = Array.from({ length: quantos }, (_, i) => `Lantern number ${i + 1} goes dark tonight.`), fecho = ['The whole pier listens to the sea without a single light now.', 'Then one small lantern answers from very far away.'], ini = [...falas.map((_, i) => +(i * passo).toFixed(2)), 15.2, 22.4]
      const partes = falas.map((v, i) => parte(v, i, `Lantern ${i + 1} on the pier`)), finais = fecho.map((v, i) => parte(v, 20 + i, `The dark pier, view ${i + 1}`)), cenas = [{ ...partes[0], voiceover: falas.join(' '), partes }, ...finais], f = { ...filmeDe(30, []), manualShots: true, cenas, narracaoCompleta: [...falas, ...fecho].join(' ') }
      const semVoz = B.montarBlocosOmni0612(f), comVoz = B.montarBlocosOmni0612({ ...f, vozMedida: vozParada(fala([...falas, ...fecho], ini, 29), 29) })
      if (!!comVoz.corteNaFala2612 !== pelaVoz || (pelaVoz ? !igual(textos(comVoz), textos(semVoz)) || new Set(textos(comVoz)).size !== quantos + 2 || comVoz.corteNaFala2612.juntas !== 0 : !igual(comVoz, semVoz))) p.push(`(e) ${quantos} planos do autor num bloco: ${textos(comVoz).length} ficaram, pela voz: ${!!comVoz.corteNaFala2612}`)
    } }

  // o registro do filme: um corte por plano, no segundo pedido e no segundo da voz, e quantas frases dividem o plano com a vizinha. Só números
  { const c = agora.corteNaFala2612, planos = agora.blocos.flatMap((b, bi) => b.planosCurtos.map(x => [bi, x.start]))
    if (!igual(c.cortes.map(x => x.slice(0, 2)), planos) || c.juntas !== 0 || c.cortes.some(x => x.length !== 4 || x.some(n => typeof n !== 'number')) || c.cortes.filter(x => !x[3]).some((x, i) => Math.abs(x[2] - CARTA_NO_FILME[[0, 1, 2, 3, 4, 5, 6, 7][i]]) > 0.1)) p.push(`(d) o registro dos cortes: ${JSON.stringify(c)}`) }

  if (basta()) return
  // (f) a frase que atravessa a virada
  { const cheia = i => `Photoreal film. period piece set strictly in the year 1931. Ida crosses platform ${i} against the wind, past the empty benches and the brass lamps that swing above every door, lifting a small blue tin box. Snow blows across the rails and gathers on the water tower, the wooden bench and the iron fence behind the platform. The lamps flicker twice and stay on. no readable text, letters or numbers anywhere in the frame. Ida keeps walking. Mouth closed, no speaking.`
    const falas = ['Ida waits on the platform every Friday before the gulls wake up.', 'She hides each box under the floor and tells nobody at home about it.', 'Tonight Ida runs beside the slow train while the snow covers every window of the station.', 'Ida finds the last box still warm.'], ini = [0, 5.8, 11.9, 23.4]
    const cenas = falas.map((v, i) => ({ prompt: cheia(i), inteiro: cheia(i).replace('small blue tin box', 'small blue tin box with a paper ticket inside'), voiceover: v }))
    for (const referencias of [[], [{ url: 'https://example.invalid/ida.jpg', tipo: 'humano', descricao: 'Ida, tall young woman' }]]) {
      const q = B.montarBlocosOmni0612({ ...filmeDe(30, []), cenas, narracaoCompleta: falas.join(' '), referencias, vozMedida: vozParada(fala(falas, ini, 29), 29) }), c = q.blocos[1].planosCurtos[0].prompt, t = (q.blocos[1].trocas2612 ?? []).find(x => x.plano === 0)?.para ?? ''
      if (!/^Continuation of the same moment/.test(c) || q.blocos[1].planosCurtos[0].cenaIndice !== 2) p.push(`(f) sem continuação: ${c.slice(0, 60)}`)
      // o auditor de vídeo (26/12): com "the action keeps going" e o mesmo verbo atrás, o motor fazia o gesto duas vezes. Pede-se o instante depois dele, e quem lê as cenas reconhece o rótulo
      if ([c, t].some(x => !/the gesture already done/.test(x) || /the action keeps going/.test(x)) || /gesture|moment|steady/.test(real('lib/cinematic/cenaComAcao1112.ts').palavrasDeCena1112(c).join(' '))) p.push(`(f) a continuação pede o gesto outra vez: ${c.slice(0, 150)}`)
      if ([...c].length > 512 || !c.endsWith('Mouth closed, no speaking.') || !t.endsWith('Mouth closed, no speaking.')) p.push(`(f) a boca fechada caiu no corte: …${c.slice(-60)}`)
      if (!/^Continuation of the same moment/.test(t) || !t.includes('with a paper ticket inside')) p.push('(f) a câmera não recebe a ação inteira na continuação')
      if (referencias.length && !(/first reference image/.test(c) && /first reference image/.test(t))) p.push('(f) a continuação perdeu o vínculo com a foto')
    } }
}

async function provaDaVoz(p, mod, { basta }) {
  const V = mod(VOZ)
  // (g) a voz
  const VOZ_16 = 'mystery', pedido = extra => ({ ligada: true, verbatim: true, velocidadeDoRoteiro: undefined, vertical: ' Mystery ', lingua: 'en', qualidade: 'cinematic_ai', alvoSegundos: 30, ...extra })
  const estudio = (dura, extra = {}) => { const feitas = []; return { feitas, deps: { persona: () => 1, aquecivel: a => ({ chave: 'k' + a.speed, produzir: async () => { feitas.push(a); if (extra.erro) throw new Error('rede'); return extra.falha !== true } }), lookup: async k => (extra.soReserva ? null : { audioDuration: dura(Number(k.slice(1))), words: CARTA_VOZ.map(x => ({ ...x, start: x.start * dura(Number(k.slice(1))) / GRAVADA })) }) } } }
  { const e = estudio(v => GRAVADA / v), a = V.abrirVozDoLongo2612(pedido(), e.deps); a.comecar(texto); a.comecar('  ' + texto.replace(/ /g, '  ')); const v = await a.esperar(texto), s = a.assinada()
    if (!igual(e.feitas.map(x => x.speed), [1, 0.921]) || e.feitas.some(x => x.vertical !== VOZ_16 || x.script !== texto)) p.push(`(g) gravações: ${JSON.stringify(e.feitas.map(x => [x.speed, x.vertical]))}`)
    if (!v || Math.abs(v.segundos - 29.1) > 0.02 || Math.abs(v.naImagem([15, 15]) - v.segundos) > 1e-9) p.push('(g) a voz não saiu no ritmo final')
    if (s?.speed !== 0.921 || s?.narration_voice?.vertical !== VOZ_16 || s?.narration_voice?.speed_factor !== 1) p.push(`(g) assinado: ${JSON.stringify(s)}`)
    const r = JSON.stringify(a.relato()); if (a.relato().estado !== 'medida' || a.relato().ritmo !== 0.921 || /[Mm]arin|letter/.test(r)) p.push(`(g) relato ${r}`)
    if (!basta() && !mod(BLOCO).montarBlocosOmni0612({ ...carta, vozMedida: v }).corteNaFala2612) p.push('(g) a voz no ritmo final não serve ao planejador') }
  { const e = estudio(v => (v === 1 ? 29.74 : 29.74 / v)), a = V.abrirVozDoLongo2612(pedido(), e.deps), v = await a.esperar(texto); if (!igual(e.feitas.map(x => x.speed), [1, 1.02]) || a.assinada()?.speed !== 1.02 || !(v.segundos < 29.18)) p.push(`(g) voz longa: ${JSON.stringify(e.feitas.map(x => x.speed))}`) }
  { const e = estudio(() => 29), a = V.abrirVozDoLongo2612(pedido(), e.deps); await a.esperar(texto); if (e.feitas.length !== 1 || 'speed' in (a.assinada() ?? {})) p.push('(g) a voz que já cabe foi refeita') }
  // curta ou longa demais: nem no ritmo que a montagem pede ela caberia, e a montagem gravaria outra tomada. Nada é medido nem assinado, os cortes são os de antes, e nada é gravado à toa
  for (const dura of [24, 40]) { const e = estudio(v => dura / v), a = V.abrirVozDoLongo2612(pedido(), e.deps), v = await a.esperar(texto); if (v !== null || a.assinada() !== null || a.relato().estado !== 'ritmo' || !igual(e.feitas.map(x => x.speed), [1])) p.push(`(g) voz de ${dura} s em 30 s: ${JSON.stringify([!!v, a.relato(), e.feitas.map(x => x.speed)])}`) }
  // e quando a voz refeita não sai do tamanho previsto, também não serve
  { const e = estudio(v => (v === 1 ? GRAVADA : 27)), a = V.abrirVozDoLongo2612(pedido(), e.deps), v = await a.esperar(texto); if (v !== null || a.assinada() !== null || a.relato().estado !== 'ritmo') p.push('(g) a voz refeita saiu de outro tamanho e serviu de régua') }
  // com os blocos na mão a conta é de novo a da montagem: o filme de 15 s que virou dois blocos tem a duração de 15 s no registro, e a voz que ela não mexe continua valendo
  { const c = (segundos, blocos) => V.vozNaImagem2612({ segundos, alvoSegundos: 15, lingua: 'en', velocidade: 1, persona: 1 }, blocos); if (c(16.4, [9, 8]) !== 16.4 || c(18, [10, 10]) !== 18 || !Number.isNaN(c(17.5, [9, 8])) || !Number.isNaN(c(14, [9, 8]))) p.push('(g) a conta do filme de 15 s em blocos') }
  { const e = estudio(() => 36), a = V.abrirVozDoLongo2612(pedido({ lingua: 'pt', vertical: undefined }), e.deps), v = await a.esperar(texto); if (e.feitas.length !== 1 || !v || !(v.naImagem([15, 15]) < 36 * 0.85) || a.assinada()?.narration_voice?.vertical !== null) p.push('(g) fora do inglês a voz fica como foi gravada') }
  for (const [nome, extra, ped, estado] of [['só a reserva', { soReserva: true }, {}, 'sem_voz'], ['gravação falhou', { falha: true }, {}, 'sem_voz'], ['rede caiu', { erro: true }, {}, 'sem_voz'], ['roteiro que a montagem reescreve', {}, { verbatim: false }, 'sem_voz'], ['desligada', {}, { ligada: false }, 'fora']]) {
    const e = estudio(() => 29, extra), a = V.abrirVozDoLongo2612(pedido(ped), e.deps); a.comecar(texto); const v = await a.esperar(texto)
    if (v !== null || a.assinada() !== null || a.relato().estado !== estado || ((ped.ligada === false || ped.verbatim === false) && e.feitas.length)) p.push(`(g) ${nome}: ${JSON.stringify(a.relato())}`)
  }
  // a voz que a montagem gravaria de novo não serve de régua: a fala embolada, em qualquer conta, e a que perdeu a última palavra, no filme da casa
  { const troca = (words, casa) => V.abrirVozDoLongo2612(pedido({ casa }), { persona: () => 1, aquecivel: () => ({ chave: 'k1', produzir: async () => true }), lookup: async () => ({ audioDuration: 29, words }) }), semFim = CARTA_VOZ.slice(0, -2), embolada = CARTA_VOZ.map((w, i) => ({ ...w, word: ['bla', 'umm', 'krr', 'zoo'][i % 4] + i % 7 }))
    for (const [nome, words, casa, serve] of [['embolada', embolada, false, false], ['embolada', embolada, true, false], ['sem a última palavra', semFim, true, false], ['sem a última palavra', semFim, false, true], ['inteira', CARTA_VOZ, true, true]]) { const a = troca(words, casa), v = await a.esperar(texto); if (!!v !== serve || !!a.assinada() !== serve) p.push(`(g) voz ${nome}, ${casa ? 'casa' : 'cliente'}: ${v ? 'serviu' : 'não serviu'}`) } }
  // no filme da casa a imagem cede antes da voz, em toda língua; no de cliente a voz inglesa acelera antes, e nas outras ninguém mexe nela
  { const r = (segundos, lingua, casa) => V.ritmoNaMontagem2612({ segundos, alvoSegundos: 30, lingua, velocidade: 1, persona: 1, casa }, [15, 15]), dito = [r(31, 'en', false) > 1.02, r(31, 'en', true), r(31, 'pt', false), r(31, 'pt', true), r(45, 'pt', false), r(45, 'pt', true) > 1.1, r(26.8, 'en', true)]
    if (!igual(dito, [true, 1, 1, 1, 1, true, 0.921])) p.push(`(g) quem cede primeiro: ${JSON.stringify(dito)}`) }
  { const e = estudio(() => 29), a = V.abrirVozDoLongo2612(pedido({ verbatim: false, velocidadeDoRoteiro: 1.1 }), e.deps); if (!(await a.esperar(texto)) || e.feitas[0].speed !== 1.1) p.push('(g) a velocidade escrita no roteiro') }
  { const lenta = { persona: () => 1, aquecivel: () => ({ chave: 'k1', produzir: () => new Promise(r => setTimeout(() => r(true), 400)) }), lookup: async () => ({ audioDuration: 29, words: CARTA_VOZ }) }, a = V.abrirVozDoLongo2612(pedido(), lenta); a.comecar(texto); const v = await a.esperar(texto, 30); if (v !== null || a.relato().estado !== 'prazo' || a.assinada() !== null) p.push('(g) o prazo não segurou'); if (!(await a.esperar(texto, 2_000)) || a.relato().estado !== 'medida') p.push('(g) a voz que chegou depois se perdeu') }
  { const e = estudio(() => 29), a = V.abrirVozDoLongo2612(pedido(), e.deps); a.comecar('Another text that was changed later on the way to the film.'); await a.esperar(texto); if (e.feitas.at(-1).script !== texto) p.push('(g) mediu o texto velho') }

  if (basta()) return
  // (h) a montagem calcula a mesma chave com o que foi assinado, e não refaz a voz
  { const chaves = []
    const deps = { persona: () => 1, aquecivel: x => { const g = A.vozClassicaAquecivel(x); chaves.push(g.chave); return { chave: g.chave, produzir: async () => true } }, lookup: async k => ({ audioDuration: chaves.indexOf(k) === 0 ? GRAVADA : 29.1, words: CARTA_VOZ }) }
    const a = V.abrirVozDoLongo2612(pedido({ genero: 'female' }), deps); await a.esperar(texto)
    const claim = { ...a.assinada() }, dita = W.vozAssinadaDoClaim(claim), modelo = R.ttsModelForTier('cinematic'), id = C.resolveTtsVoiceIdentity(texto, dita?.speed ?? 1, dita?.vertical, 'cinematic', 'en', modelo, 'female')
    if (chaves.length !== 2 || C.computeVoiceoverCacheKey({ script: texto, voice: id.voice, speed: id.speed, model: `${modelo}|engine=${C.VOICEOVER_ENGINE_VERSION}` }) !== chaves[1]) p.push('(h) a montagem procuraria outra voz')
    if (V.ritmoNaMontagem2612({ ...noFilme, segundos: 29.1, velocidade: dita?.speed ?? 1 }, [15, 15]) !== 1) p.push('(h) a montagem refaria a voz assinada')
  }
}

async function provaDaRota(p, mod, { fontes }) {
  // (h) as contas da montagem que ritmoNaMontagem2612 repete
  { const c = fontes.montagem ?? le(MONTAGEM)
    for (const trecho of ['if (vozAssinada) { body.vertical = vozAssinada.vertical; body.speed = vozAssinada.speed }', 'if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode && !hasUserVoice) {', "const emBlocos2612 = vale2612(ORDEM_DO_FIM_2612, casa2612) && composeRate.family === 'classic' &&", 'const casa2612 = contaDaCasaExata(user.email) ||',
      'const claimDurationRaw = Number(cinematicBirthClaim.response?.duration)', "aceleracaoNaOrdem2612({ vozSegundos: realAudioDuration, blocos: blocos2612, modo: emBlocos2612 ? 'public' : 'off' })", 'ordem2612 ?? aceleracaoDaVozNoMultiBloco0912({ vozSegundos: realAudioDuration, imagemUtilSegundos: util0912 })', 'if (!acel0912.precisa && multiBlocoNaMontagem0912) {', 'await conferirVoz2212<Buffer, WhisperWord>({', 'modo: modoPara2612(FIM_DA_VOZ_2612, casa2612), roteiro: scaledScript', 'desaceleracaoDaVoz1112({ vozSegundos: realAudioDuration, alvoSegundos: duration, imagemUtilSegundos: util0912, velocidadeAtual: velocidadeDoAudio0912, personaSpeed: personaDaTts1112'])
      if (!c.includes(trecho)) p.push(`(h) a montagem mudou a conta da voz; confira ritmoNaMontagem2612: ${trecho.slice(0, 60)}`) }

  // (i) o envio, o ensaio e a rota
  if (!Object.keys(fontes).length) { const B = mod(BLOCO), D = mod(DESP), N = mod(ENSAIO), vozCarta = vozParada(fala(CARTA.flat(), CARTA_NO_FILME, NO_FILME), NO_FILME), agora = B.montarBlocosOmni0612({ ...carta, vozMedida: vozCarta })
    const vai = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 30, aspecto: '9:16', cenas: carta.cenas, narracaoCompleta: texto, manualShots: false, guias0812: true, vozMedida: vozCarta, submit: async (i, model) => ({ requestId: 'r' + i.duration, model, submittedAt: 'x' }) })
    const e = N.montarEnsaioOmniMultiBloco0612({ modo: 'internal', casaExata: true, segundosAlvo: 30, aspecto: '9:16', cenas: carta.cenas, narracaoCompleta: texto, manualShots: false, guias0812: true, vozMedida: vozCarta, palavrasPorSegundo: 2.85 }), real = B.montarBlocosOmni0612({ ...carta, casaExata: true, vozMedida: vozCarta, palavrasPorSegundo: 2.85 })
    const segundos = t => [...String(t).matchAll(/^(\d+)-\d+ s \(shot/gm)].map(x => x[1]).join(' ')
    if (!vai?.ok || !vai.corteNaFala2612 || vai.falaXImagem0912 || vai.prompts.map(segundos).join(' | ') !== janelas(agora) || !igual(vai.narracoes, agora.blocos.map(b => b.narracaoDoBloco))) p.push('(i) o envio não leva os cortes da voz')
    if (!e?.corte_na_fala_2612 || !igual(e.blocos.map(b => b.planos_curtos.map(x => [x.start, x.end])), real.blocos.map(b => b.planosCurtos.map(x => [x.start, x.end])))) p.push('(i) o ensaio mostra outros cortes')
    const semVoz = N.montarEnsaioOmniMultiBloco0612({ modo: 'internal', casaExata: true, segundosAlvo: 30, aspecto: '9:16', cenas: carta.cenas, narracaoCompleta: texto, manualShots: false, guias0812: true, vozMedida: null, palavrasPorSegundo: 2.85 }), casa = B.montarBlocosOmni0612({ ...carta, casaExata: true, palavrasPorSegundo: 2.85 })
    if (!igual(semVoz.blocos.map(b => b.planos_curtos), casa.blocos.map(b => b.planosCurtos))) p.push('(i) sem a voz, o ensaio da casa mostra outros cortes') }
  const r = fontes.rota ?? le(ROTA), tela = fontes.tela ?? le(TELA), onde = s => r.indexOf(s), vezes = s => r.split(s).length - 1
  for (const [v, quando] of [['vozMedida0712', "typeof vozDoLongo2612 !== 'undefined' ?"], ['vozMedida2612', "typeof vozDoLongo2612 !== 'undefined' && vaiEmBlocos2612 ?"]]) if (vezes(`const ${v} = ${quando} await vozDoLongo2612.esperar(narracaoDoFilme2612()) : null`) !== 1 || vezes(`{ vozMedida: ${v} }`) !== 1 || onde(`const ${v} = `) > onde(`{ vozMedida: ${v} }`)) p.push(`(i) um dos envios não espera pela voz: ${v}`)
  const medir = 'await vozDoLongo2612.esperar(narracaoDoFilme2612(), PRAZO_DA_VOZ_LONGA_2612_MS)'
  const medida = onde('const medida3012 = lerPlanos3012 && casaExata0212 ? ' + medir + ' : null')
  const ensaio = onde('const ensaioOmniMultiBloco0612 = montarEnsaioOmniMultiBloco0612({')
  const voz = onde('vozMedida: lerPlanos3012 ? medida3012 : (casaExata0212 || contaDaCasaNoEnsaio2412) && vaiEmBlocos2612 ? ' + medir + ' : null')
  if (!(medida > 0 && medida < onde('juntar3012(buscarPessoas3012(medida3012))') &&
    onde('juntar3012(buscarPessoas3012(medida3012))') < ensaio && ensaio < voz &&
    voz < r.indexOf('\n      })', ensaio))) p.push('(i) o ensaio não mede a voz nas duas vias ou não reutiliza a medida dos planos')
  if (!(onde('if (vaiEmBlocos2612) vozDoLongo2612.comecar(narracaoDoFilme2612())') > onde('dry_run: true,\n') && onde('if (vaiEmBlocos2612) vozDoLongo2612.comecar(narracaoDoFilme2612())') < onde('const STILL_POOL = 3'))) p.push('(i) a voz não começa ao lado das fotos')
  // quem entra: a condição da rota, executada
  const ligada = /\n\s+ligada: (.+),\n\s+verbatim,/.exec(r)?.[1]?.replace(/\(body as \{[^}]*\}\)/g, 'body')
  const entra = ligada && new Function('corteNaFalaLongoVale2612', 'autorMarcouTempo2612', 'vozPedida2511', 'manualShots', 'faladoPedido2511', 'privatePair', 'body', `return ${ligada}`), vale = mod(LONGO).corteNaFalaLongoVale2612, modoDe = b => (b.voice_mode === 'characters' ? 'personagens' : 'narrador')
  const quem = [[false, false, null, {}, true], [false, false, null, { own_voiceover: false }, true], [false, false, null, { own_voiceover: true }, false], [false, false, null, { voice_mode: 'characters' }, false], [false, true, null, {}, false], [false, false, { id: 1 }, {}, false], [true, false, null, {}, true]]
  if (!entra || quem.some(([manual, falado, dupla, corpo, sim]) => entra(vale, false, modoDe, manual, falado, dupla, corpo) !== sim) || !tela.includes('...(myVoiceUrl ? { own_voiceover: true } : {}),')) p.push('(i) diálogo, dupla ou voz da pessoa entrariam no corte medido, ou o roteiro marcado ficou fora')
  if (!r.includes('alvoSegundos: duration, casa: contaDaCasaExata2511(user.email),')) p.push('(i) a rota não diz à voz que o filme é da casa')

  // (j) o autor escreveu o tempo da cena: o dele manda. A conta é a da rota, executada: os três textos dele, a condição, e então nada é gravado e os blocos são os de antes
  const T = mod(TEMPO).tempoDoAutor2612, conta = /\n\s+const autorMarcouTempo2612 = (tempoDoAutor2612\(.+\))\n/.exec(r)?.[1], marcou = conta && new Function('tempoDoAutor2612', 'promptDoPedido', 'body', 'pedidoTodo2512', `return ${conta}`)
  const NOSSO = 'HOOK (0-2s): [Pexels: a lighthouse in the rain] The keeper climbs the stairs again.\n\nMICRO REWARD 1: [Pexels: a dead lamp in the tower] The lamp has been dark since 1931.\n\nPAYOFF: [Pexels: one light far out at sea] Tonight, at 5:30 AM, somebody answers in 9 seconds.'
  const COM_TEMPO = ['0:00–0:04 The keeper climbs the stairs.\n0:04–0:09 The lamp dies.', '[0-4s] The keeper climbs the stairs.', 'Scene 2 (5 seconds): the lamp dies.', '[Pexels: wide shot of the tower, 5 seconds] The keeper climbs.', 'SCENE 1 — 0–7 sec\nThe tower at night.', 'Cena 1 (de 0 a 5 segundos): a torre', 'Cena 2: a lâmpada apaga. Duração: 5 segundos', 'Escena 1: de 0 a 5 segundos', 'Szene 1 (5 Sekunden)', 'Сцена 1 — 0–5 сек', '٠–٥ ثوان: المنارة', '०-५ सेकंड: मीनार', '[0〜5秒] 灯台', '0:05 the lamp dies', '[0-4] The keeper', 'Hold the shot for 5 seconds.', NOSSO.replace('MICRO REWARD 1:', 'MICRO REWARD 1 (2-9s):')]
  const SEM_TEMPO = [NOSSO, 'HOOK (0-4s): [Pexels: Marin kneels on a gray beach] 1931. Every morning, the sea brings Marin a letter.', 'Create a 30-second vertical 9:16 video about a lighthouse.', 'Target duration: 35 seconds. Dark mood.', 'Create a 60–75 second vertical short.', 'In 5 seconds, the bridge falls.', 'At 5:30 AM the phone rings in room 12.', '[Pexels: a 1920s jazz club] The 50s diner closed in 1961.', '[Pexels: second floor window] Seconds later, the light goes out.', 'O segundo farol apagou em 1931.', '', null, undefined, 7]
  for (const t of COM_TEMPO) if (!T([t])) p.push(`(j) não viu o tempo do autor em ${JSON.stringify(t.slice(0, 60))}`)
  for (const t of SEM_TEMPO) if (T([t])) p.push(`(j) viu tempo do autor em ${JSON.stringify(String(t).slice(0, 60))}`)
  for (const t of COM_TEMPO.slice(0, 3)) for (const [pedido, body, todo] of [[t, {}, null], [NOSSO, { original_idea: t }, null], [NOSSO, {}, t]]) {
    const fora = marcou?.(T, pedido, body, todo) === true && entra(vale, true, modoDe, true, false, null, body) === false, gravadas = [], a = mod(VOZ).abrirVozDoLongo2612({ ligada: !fora, verbatim: true, velocidadeDoRoteiro: null, vertical: null, lingua: 'en', qualidade: 'cinematic_ai', alvoSegundos: 30 }, { persona: () => 1, aquecivel: x => ({ chave: 'k', produzir: async () => { gravadas.push(x); return true } }), lookup: async () => ({ audioDuration: 29, words: CARTA_VOZ }) })
    a.comecar(texto); const v = await a.esperar(texto), B = mod(BLOCO)
    if (!fora || gravadas.length || v !== null || a.assinada() !== null || !igual(B.montarBlocosOmni0612({ ...carta, vozMedida: v }), B.montarBlocosOmni0612(carta))) p.push(`(j) o autor escreveu ${JSON.stringify(t.slice(0, 20))} e o corte mexeu`)
  }
  if (marcou?.(T, NOSSO, { original_idea: 'A story about a lighthouse keeper, 30 seconds.' }, null) !== false) p.push('(j) o rótulo do nosso escritor tirou o filme do corte')
  if (!r.includes('...(autorMarcouTempo2612 ? { tempo_do_autor: true } : {})')) p.push('(j) o filme não registra que o tempo era do autor')
  if (!r.includes('despachoMultiBloco0612.corteNaFala2612) Object.assign(response, vozDoLongo2612.assinada() ?? {})') || !r.includes('voz: vozDoLongo2612.relato(), ')) p.push('(i) a voz medida não vai assinada, ou o filme não registra o que houve')
}

// (k) as peças do fim abertas a todos: a conta da voz do cliente é a mesma da casa, em toda língua, e o filme montado também
{ const abertas = mundo({}, {}, 'public'), Vp = abertas(VOZ), Vc = real(VOZ), Cp = abertas('lib/compose.ts'), difs = []
  for (const lingua of ['en', 'pt']) for (const alvoSegundos of [30, 45, 60]) for (const f of [0.8, 0.95, 0.985, 1, 1.02, 1.1, 1.3]) {
    const a = { segundos: alvoSegundos * f, alvoSegundos, lingua, velocidade: 1, persona: 1 }, blocos = Array(alvoSegundos / 15).fill(15), conta = (V, casa) => [V.ritmoNaMontagem2612({ ...a, casa }), String(V.vozNaImagem2612({ ...a, casa }, blocos))]
    if (!igual(conta(Vp, false), conta(Vc, true)) || !igual(conta(Vp, false), conta(Vp, true))) difs.push([lingua, alvoSegundos, f, conta(Vp, false), conta(Vc, true)])
  }
  const filme = (C, casa) => { const falas = CARTA.map(c => c.join(' ')), blocos = [falas.slice(0, 2).join(' '), falas.slice(2).join(' ')]; return C.buildCreatomateSource({ clipUrls: ['https://cdn.example/b0.mp4', 'https://cdn.example/b1.mp4'], clipSeconds: [15, 15], clipSpeech: { narrationWords: texto.split(' '), wordStarts: K.kling25SceneWordStarts(texto, blocos) }, whisperWords: CARTA_VOZ, voiceoverUrl: 'https://cdn.example/v.mp3', voiceoverScript: texto, sceneCaptions: ['x', 'x'], duration: 30, aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: 29.74, kling4TrialEngine: null, omniMultiBloco: true, fimDaCasa2612: casa }) }
  if (!igual(filme(Cp, false), filme(C, true)) || igual(filme(C, false), filme(C, true))) difs.push('a montagem')
  if (difs.length) { console.error('FALHOU\n(k) com as peças abertas, o cliente não tem a conta da casa: ' + JSON.stringify(difs).slice(0, 600)); process.exit(1) } }

const erros = await problemas()
if (erros.length) { console.error('FALHOU\n' + erros.join('\n')); process.exit(1) }
const MUTANTES = [
  ['chave desligada', { [LONGO]: troca("CORTE_NA_FALA_LONGO_2612: 'off' | 'public' = 'public'", "CORTE_NA_FALA_LONGO_2612: 'off' | 'public' = 'off'") }],
  ['a chave do roteiro marcado não vale', { [LONGO]: troca("&& (!planosDoAutor || marcado === 'public')", '') }],
  ['roteiro marcado fica fora', { [LONGO]: DESLIGA_MARCADO }],
  ['dois planos do autor viram um', { [BLOCO]: troca('(args.manualShots || epoca2612(c, a) !== epoca2612(c, z) ? null', '(epoca2612(c, a) !== epoca2612(c, z) ? null') }],
  ['duas épocas dividem um plano', { [BLOCO]: troca('(args.manualShots || epoca2612(c, a) !== epoca2612(c, z) ? null', '(args.manualShots ? null') }],
  ['a pergunta apaga a ação da vizinha', { [BLOCO]: troca('!canDirect(c, z) ? a : !canDirect(c, a) ? z : ', '') }],
  ['a continuação passa na frente da ação nova', { [PLANO]: troca('FALA_X_IMAGEM_CONTINUA_CURTA_S_2612 = 1.5', 'FALA_X_IMAGEM_CONTINUA_CURTA_S_2612 = 0') }],
  ['a continuação longa sai e a imagem seguinte adianta', { [PLANO]: troca('FALA_X_IMAGEM_CONTINUA_CURTA_S_2612 = 1.5', 'FALA_X_IMAGEM_CONTINUA_CURTA_S_2612 = 9') }],
  ['a última frase divide o plano com outra', { [PLANO]: troca(' || pecas[i + 1].k === frases.length - 1', '') }],
  ['uma frase pode ficar sem plano', { [PLANO]: troca('if (medidos && comImagem.size < frases.length) return null', '') }],
  ['o fecho pede de novo o gesto da continuação', { [BLOCO]: troca('medido2612 ? !falado0912.planos[falado0912.planos.length - 1]?.continuacao', 'medido2612 ? true') }],
  ['a frase junta some do texto', { [PLANO]: troca('frase: junto,', 'frase: a.frase,') }],
  ['bloco cheio perde a frase mais curta', { [PLANO]: troca('      if (medidos) {\n        const continua', '      if (medidos && !args.voz) {\n        const continua') }],
  ['a continuação aproxima a câmera do autor', { [BLOCO]: troca('a moment later, the gesture already done, any steady motion going on:', 'a moment later from a closer angle, the gesture already done, any steady motion going on:') }],
  ['a continuação manda fazer a ação exata', { [BLOCO]: troca("${abre2612 ? '' : 'Depict this exact action and setting: '}", 'Depict this exact action and setting: ') }],
  ['a continuação pede o gesto de novo', { [BLOCO]: troca('medido2612 && plano.continuacao ? `${CONTINUACAO_2612} `', 'medido2612 && plano.continuacao ? `${CONTINUACAO_0912} `') }],
  ['o registro perde os cortes', { [BLOCO]: troca('[b.indice, p.start, p.falaInicio, p.continuacao ? 1 : 0]', '[b.indice, p.start, p.start, 0]') }],
  ['piso de 2 s em fila', { [PLANO]: troca('const daVoz = medidos ? cortesDeMenorErro2612(pecas.map((p) => p.ini), duracaoDoBloco, FALA_X_IMAGEM_PLANO_MIN_S) : null', 'const daVoz = null') }],
  ['régua no lugar da voz', { [PLANO]: troca('(medidos ? medidos.palavras[i] ?? medidos.fim : (i + P', '((i + P') }],
  ['texto que não casa cai na régua', { [PLANO]: troca('if (args.voz && (!medidos || medidos.palavras.length !== N)) return null', '') }],
  ['frase some na virada', { [PLANO]: troca('if (ov < FALA_X_IMAGEM_ENCOSTA_S_2612 && casaDaFrase[k].bloco !== b) continue', 'if (ov < 3) continue') }],
  ['mais de cinco planos', { [PLANO]: troca('export const FALA_X_IMAGEM_MAX_PLANOS = 5', 'export const FALA_X_IMAGEM_MAX_PLANOS = 6') }],
  ['sem a escala da montagem', { [LONGO]: troca('escala = fim / voz.segundos', 'escala = 1') }],
  ['escala quebrada aceita', { [LONGO]: troca('if (!(escala > 0.5 && escala < 2)) return null', '') }],
  ['só o cliente fica de fora', { [BLOCO]: troca('const pelaVoz2612 = (teto?: number) => args.vozMedida && ', 'const pelaVoz2612 = (teto?: number) => args.casaExata === true && args.vozMedida && ') }],
  ['continuação cortada no fim', { [BLOCO]: troca("const abre2612 = medido2612 && plano.continuacao ? `${CONTINUACAO_2612} ` : ''", "const abre2612 = ''") }],
  ['a câmera perde a ação inteira', { [BLOCO]: troca('const inteiro2612 = !medido2612 ? null : parte2612 ? parte2612.inteiro : plano.frasesNaCena <= 1 ? cena.inteiro : null', 'const inteiro2612 = null') }],
  ['parte errada do roteiro marcado', { [BLOCO]: troca('cena.partes?.[plano.ordem ?? 0]', 'cena.partes?.[0]') }],
  ['a voz mais lenta fora da conta', { [VOZ]: troca('return lenta.precisa ? lenta.fator : 1', 'return 1') }],
  ['a voz mais rápida fora da conta', { [VOZ]: troca('if (rapida.precisa) return rapida.fator', 'if (rapida.precisa) return 1') }],
  ['mexe no ritmo fora do inglês', { [VOZ]: troca('language: a.lingua }) !== null', "language: 'en' }) !== null") }],
  ['imagem lenta esquecida', { [VOZ]: troca('  return voz * velocidade\n', '  return voz\n') }, 'blocos'],
  ['a folga da casa esquecida', { [VOZ]: troca('modoPara2612(FOLGA_NO_FIM_2612, a.casa)', "'off'") }, 'blocos'],
  ['a folga da casa também no cliente', { [VOZ]: troca('modoPara2612(FOLGA_NO_FIM_2612, a.casa)', "'public'") }, 'blocos'],
  ['a ordem da casa esquecida', { [VOZ]: troca('naOrdem = modoPara2612(ORDEM_DO_FIM_2612, a.casa)', "naOrdem = 'off' as 'off' | 'public'") }],
  ['a ordem da casa também no cliente', { [VOZ]: troca('naOrdem = modoPara2612(ORDEM_DO_FIM_2612, a.casa)', "naOrdem = 'public' as 'off' | 'public'") }],
  ['a fala embolada serve de régua', { [VOZ]: troca("notaDaVoz2212(a.roteiro, ouvidas, a.lingua).estado === 'embolada' || ", '') }],
  ['a voz sem a última palavra serve, na casa', { [VOZ]: troca(" || (vale2612(FIM_DA_VOZ_2612, a.casa) && fimDaVoz2612(a.roteiro, ouvidas, a.segundos, a.lingua).estado === 'falta')", '') }],
  ['a reserva vale como a voz do filme', { [VOZ]: troca('if (!pronta?.words?.length ||', 'if (!pronta) return { palavras: [{ word: "x", start: 0 }], noFilme: { segundos: 29, alvoSegundos: p.alvoSegundos, lingua: p.lingua, velocidade, persona, casa: false } }\n    if (!pronta?.words?.length ||') }],
  ['assina um ritmo que a montagem refaria', { [VOZ]: troca('noRitmo && ritmoNaMontagem2612(noRitmo.noFilme) === 1 ?', 'noRitmo ?') }],
  ['a primeira gravação serve mesmo quando a montagem grava outra', { [VOZ]: troca("? medida(noRitmo, ritmo) : 'ritmo'", '? medida(noRitmo, ritmo) : medida(natural, null)') }],
  ['mede a voz que a montagem refaria com esses blocos', { [VOZ]: troca('if (ritmoNaMontagem2612(a, blocos) !== 1) return NaN', '') }],
  ['grava à toa a voz que não vai caber', { [VOZ]: troca('velocidade: ritmo }) === 1 ? await gravar(ritmo) : null', 'velocidade: ritmo }) !== 0 ? await gravar(ritmo) : null') }],
  ['roteiro reescrito é medido', { [VOZ]: troca('if (explicita === null && !p.verbatim) return null', '') }],
  ['grava duas vezes o mesmo texto', { [VOZ]: troca('|| curso?.texto === texto) return', ') return') }],
  ['sem prazo', { [VOZ]: troca("relogio = setTimeout(() => passou('prazo'), resta)", "relogio = setTimeout(() => passou('prazo'), 5_000)") }],
  ['lança quando a rede cai', { [VOZ]: troca('return null }) }\n  }\n  const esperar', 'throw e }) }\n  }\n  const esperar') }],
  ['o ritmo não vai assinado', { [VOZ]: troca('...(relato.ritmo !== null ? { speed: relato.ritmo } : {})', '') }],
  ['o vertical não vai assinado', { [VOZ]: troca("const vertical = verticalComoOCompose(p.vertical) ?? null\n    const voz", 'const vertical = null\n    const voz') }],
  ['o envio larga a voz', { [DESP]: troca('vozMedida: args.vozMedida ?? null,', '') }],
  ['o ensaio larga a voz', { [ENSAIO]: troca('vozMedida: args.vozMedida ?? null,', '') }],
  ['o ensaio larga a régua', { [ENSAIO]: troca('palavrasPorSegundo: args.palavrasPorSegundo ?? null, vozMedida', 'vozMedida') }],
  ['o tempo do autor não é lido', { [TEMPO]: troca('return textos.some((bruto) => {', 'return textos.slice(9).some((bruto) => {') }],
  ['o rótulo do nosso escritor conta como tempo', { [TEMPO]: troca(".replace(ROTULO_DA_CASA, '$1')", '') }],
  ['só o relógio conta como tempo', { [TEMPO]: troca('return DA_CENA.some((r) => r.test(t))', 'return DA_CENA.slice(0, 2).some((r) => r.test(t))') }],
  ['algarismo de outra escrita não conta', { [TEMPO]: troca('.replace(/\\p{Nd}/gu, algarismo)', '') }],
  ['o tamanho do filme conta como tempo', { [TEMPO]: troca('(numero(m[1]) < 15 ||', '(true ||') }],
]
const FONTES = [
  ['rota sem a voz no envio', { rota: t => t.replace('{ vozMedida: vozMedida2612 }', '{ vozMedida: null }') }],
  ['rota sem a voz na fala longa de 15 s', { rota: t => t.replace('{ vozMedida: vozMedida0712 }', '{ vozMedida: null }') }],
  ['ensaio como cliente sem medição', { rota: t => t.replace('medida3012 : (casaExata0212 || contaDaCasaNoEnsaio2412)', 'medida3012 : casaExata0212') }],
  ['ensaio sem a voz na via antiga', { rota: t => t.replace('medida3012 : (casaExata0212 || contaDaCasaNoEnsaio2412) && vaiEmBlocos2612 ?', 'medida3012 : false ?') }],
  ['ensaio descarta a medida dos planos', { rota: t => t.replace('vozMedida: lerPlanos3012 ? medida3012', 'vozMedida: lerPlanos3012 ? null') }],
  ['ensaio sem a voz', { rota: t => t.replace('await vozDoLongo2612.esperar(narracaoDoFilme2612(), PRAZO_DA_VOZ_LONGA_2612_MS)', 'null') }],
  ['rota começa depois das fotos', { rota: t => t.replace('    if (vaiEmBlocos2612) vozDoLongo2612.comecar(narracaoDoFilme2612())', '') }],
  ['rota não assina a voz', { rota: t => t.replace('Object.assign(response, vozDoLongo2612.assinada() ?? {})', 'void 0') }],
  ['diálogo entra', { rota: t => t.replace("vozPedida2511(body) === 'narrador' && !faladoPedido2511 && !privatePair", 'true') }],
  ['a rota esquece o tempo do autor', { rota: t => t.replace('&& !autorMarcouTempo2612 &&', '&&') }],
  ['a rota só olha o roteiro, e não a ideia', { rota: t => t.replace('tempoDoAutor2612([promptDoPedido, body.original_idea, pedidoTodo2512])', 'tempoDoAutor2612([promptDoPedido])') }],
  ['a rota esquece a ideia inteira', { rota: t => t.replace('tempoDoAutor2612([promptDoPedido, body.original_idea, pedidoTodo2512])', 'tempoDoAutor2612([promptDoPedido, body.original_idea])') }],
  ['a rota não diz que o filme é da casa', { rota: t => t.replace('casa: contaDaCasaExata2511(user.email), ', '') }],
  ['a tela não avisa da voz própria', { tela: t => t.replace('...(myVoiceUrl ? { own_voiceover: true } : {}),', '') }],
  ['a montagem muda a conta', { montagem: t => t.replace('alvoSegundos: duration, imagemUtilSegundos: util0912, velocidadeAtual', 'alvoSegundos: duration - 1, imagemUtilSegundos: util0912, velocidadeAtual') }],
]
let vivos = 0
const morre = async (nome, faz) => { let r; try { r = await faz() } catch (e) { r = ['lançou: ' + e.message]; if (/sem alvo/.test(e.message)) { console.error(nome + ' · ' + e.message); process.exit(1) } } if (!r.length) { vivos++; console.error('contraprova viva:', nome) } }
for (const [nome, mudar, grupo] of MUTANTES) await morre(nome, () => problemas(mudar, {}, grupo ?? (mudar[VOZ] ? 'voz' : mudar[DESP] || mudar[ENSAIO] || mudar[TEMPO] ? 'rota' : 'blocos')))
const ARQ = { rota: ROTA, tela: TELA, montagem: MONTAGEM }
for (const [nome, quais] of FONTES) await morre(nome, () => { const f = {}; for (const [k, muda] of Object.entries(quais)) { const de = le(ARQ[k]); f[k] = muda(de); if (f[k] === de) throw new Error('mutante sem alvo: ' + nome) } return problemas({}, f, 'rota') })
if (vivos) process.exit(1)
console.log(`OK · corte na fala, filme em blocos: 10 grupos de provas, ${Object.keys(HISTORIAS).length} línguas e ${MUTANTES.length + FONTES.length} contraprovas`)
