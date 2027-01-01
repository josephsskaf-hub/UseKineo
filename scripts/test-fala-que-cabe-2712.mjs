// FALA-QUE-CABE-2712 — a fala que passa de 15 s cabe no filme grátis sem a pessoa fazer nada: mede no passo natural, aperta as pausas, acelera, encurta só o que é nosso, e só então recusa, com um botão que devolve
// uma versão. Sem rede, sem custo: o áudio é sintético e a conta das pausas e do ritmo é a de verdade. Histórias nossas.
// Local, em pedaços: SO=frases | SO=voz | SO=encaixe | SO=autoria | SO=botao | SO=doze DE=0 ATE=3 | SO=fica | SO=mutantes DE=0 ATE=8.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), SO = process.env.SO ?? '', DE = Number(process.env.DE ?? 0), ATE = Number(process.env.ATE ?? 99), faz = (nome) => !SO || SO === nome
const CHAVE = 'lib/cinematic/falaQueCabe2712.ts', CORTE = 'lib/cinematic/cortarPorFrases2712.ts', GRATIS = 'lib/cinematic/falaLongaGratis2212.ts', ENCAIXE = 'lib/kling4TrialEncaixe.ts', VOZ = 'lib/vozGeminiServidor2212.ts', MEDE = 'lib/kling4TrialScript.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts', ESCRITOR = 'app/api/generate-script/route.ts', BOTAO = 'lib/create/encurtarParaCaber.ts', TELA = 'lib/create/falaDoFilmeGratis.ts', FECHADO = 'lib/cinematic/pedidoFechado2412Server.ts', MONTAGEM = 'app/api/compose/route.ts'
const DESLIGA = { [CHAVE]: ["FALA_QUE_CABE_2712: 'off' | 'public' = 'public'", "FALA_QUE_CABE_2712: 'off' | 'public' = 'off'"] }
const muda = (m) => (rel, t) => { if (!m?.[rel]) return t; const x = lf(t), [de, para] = m[rel]; assert.equal(x.split(de).length, 2, `alvo único em ${rel}: ${de.slice(0, 80)}`); return x.replace(de, () => para) }
const carrega = (m, extra = {}) => createOfflineLoader({ source: muda(m), globals: { setTimeout, clearTimeout }, ...extra }), palavras = (t) => t.split(/\s+/).filter(Boolean)
const FAROL = ['The old lighthouse had been dark for twenty years.', 'One night a cat climbed the stairs. The lamp was still warm.', 'By morning thirty ships had found their way home.']

// ═══ 1. As frases inteiras ═══
function frases(m) {
  const { frasesDaFala2712: F, cortarPorFrases2712: C, falasDasCenas2712: R } = carrega(m)(CORTE)
  // na dúvida, não divide
  assert.deepEqual([...F('She met Dr. Moss at noon. He smiled... Then he left! "Wait," she said. They paid $3.50 for tea. No. 7 was empty.')], ['She met Dr. Moss at noon.', 'He smiled...', 'Then he left!', '"Wait," she said.', 'They paid $3.50 for tea.', 'No. 7 was empty.'])
  assert.deepEqual([...F('Am 3. Mai kommt die Katze. „Wer ist da?“, fragt sie. Niemand.', 'de')], ['Am 3. Mai kommt die Katze.', '„Wer ist da?“, fragt sie.', 'Niemand.'])
  assert.deepEqual([...F('The guard shouts: “Stop there. Drop the map. Now.” The cat only yawns at him and walks away slowly.')], ['The guard shouts: “Stop there. Drop the map. Now.”', 'The cat only yawns at him and walks away slowly.'])
  assert.equal(F('古い灯台に明かりがともる。猫が階段を上る。', 'ja').length, 2); assert.equal(F('등대에 불이 켜진다. 고양이가 올라간다.', 'ko').length, 2); assert.equal(F('أضاءت المنارة القديمة. صعدت القطة الدرج؟', 'ar').length, 2); assert.equal(F('पुराना दीपघर जल उठा। बिल्ली चढ़ती है।', 'hi').length, 2)
  // guarda o começo, o fim e o máximo de história; a frase que sai é uma só
  assert.deepEqual([...C({ falas: FAROL, segundos: 19 })], [FAROL[0], 'One night a cat climbed the stairs.', FAROL[2]])
  // "He…" não fica sem dono à toa, e a pergunta fica com a resposta
  assert.deepEqual([...C({ falas: ['A key hangs on the old gate. Who left it there?', 'Nobody knows. The baker tries it at noon. The gate opens with a sigh.', 'Behind it waits a garden full of bread ovens.'], segundos: 19 })], ['A key hangs on the old gate. Who left it there?', 'Nobody knows. The gate opens with a sigh.', 'Behind it waits a garden full of bread ovens.'])
  assert.equal(C({ falas: ['A key hangs on the old gate. Who left it up there?', 'Nobody in the whole town knows. The baker turns it twice.', 'Behind the gate waits a garden full of bread ovens.'], segundos: 17 }).join(' '), 'A key hangs on the old gate. Who left it up there? Nobody in the whole town knows. Behind the gate waits a garden full of bread ovens.')
  // a prosa que o divisor cortou no meio da frase: a frase sai ou fica inteira
  const prosa = C({ falas: ['A baker finds a key inside his bread. It fits no door', 'in the whole town. The clock tower has a tiny lock.', 'He turns it twice. Every clock starts running backwards.'], segundos: 18.5 }); assert.ok(prosa.join(' ').includes('It fits no door in the whole town.') || !/It fits|whole town/.test(prosa.join(' ')))
  // uma frase por cena: só cala a do meio quando deixam, e a cena calada recebe a parte dela
  const tres = ['The old lighthouse had been dark for twenty long years.', 'One night a small gray cat climbed all the way up the stairs.', 'By morning thirty ships had found their way back home.']; assert.equal(C({ falas: tres, segundos: 19 }), null)
  const calada = C({ falas: tres, segundos: 19, calaCena: true }); assert.equal(calada.join(' '), `${tres[0]} ${tres[2]}`); assert.ok(calada.every((f) => f))
  // a fala da pessoa com frases nossas em volta: só as nossas saem, mesmo sendo a primeira ou a última
  const dela = ['Un barco de papel duerme en el charco de mi calle.', 'La lluvia lo despierta y lo lleva hasta el río.'], misto = C({ falas: ['Nadie mira los charcos, pero hoy uno guarda un secreto.', dela.join(' '), 'Allí espera su primer amigo. Y así, lo pequeño también llega muy lejos.'], segundos: 19.5, language: 'es', nossa: (f) => !dela.includes(f) && !/amigo/.test(f) })
  assert.ok(misto && dela.every((f) => misto.join(' ').includes(f)) && misto.join(' ').includes('Allí espera su primer amigo.')); assert.equal(C({ falas: dela, segundos: 19.5, nossa: () => false }), null)
  // japonês: a cena que o divisor cortou depois da vírgula não deixa um espaço no meio da frase
  assert.ok(C({ falas: ['古い灯台は二十年も消えていた。ある夜、', '小さな猫が長い階段を上った。ランプはまだ温かかった。猫はスイッチを押した。', '朝になると三十隻の船が家に帰ってきた。'], segundos: 17.5, language: 'ja' }).join('').includes('ある夜、小さな猫が'))
  assert.equal(C({ falas: FAROL, segundos: 14 }), null, 'o que já cabe não perde nada'); assert.equal(C({ falas: FAROL, segundos: 60, calaCena: true }), null, 'curto demais também não serve')
  // a cena que perdeu a linha em maiúsculas volta a ter fala
  const lista = 'TENT. ROPE. LAMP. MAP. BOOTS. SCARF. KETTLE. MATCHES. COMPASS.'; const r = R(['', '', ''], lista); assert.equal(r.join(' '), lista); assert.ok(r.every((f) => f)); assert.deepEqual([...R(FAROL, FAROL.join(' '))], FAROL); assert.equal(R([FAROL[0], '', FAROL[2]], `${FAROL[0]} ${FAROL[2]}`).join(' '), `${FAROL[0]} ${FAROL[2]}`)
  // sorteio em sete línguas: nada é escrito, nada muda de ordem, as pontas ficam, e a conta fica entre 10,5 e 16,2 s
  let s = 11; const sorteia = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648
  const BANCO = { en: ['A baker finds a key.', 'It fits no door in town.', 'Who left it there?', 'Nobody ever asks.', 'He turns it twice in the clock tower.', 'Every clock runs backwards.', 'His bread is young again.', 'Mr. Reed laughs.'], pt: ['O padeiro acha uma chave.', 'Ela não abre porta nenhuma.', 'Quem deixou ali?', 'Ninguém pergunta.', 'Ele gira duas vezes.', 'Todos os relógios andam para trás.'], es: ['El faro lleva años apagado.', 'Una gata sube la escalera.', 'La lámpara sigue tibia.', '¿Quién la encendió?', 'Treinta barcos vuelven a casa.'], de: ['Der Leuchtturm ist dunkel.', 'Eine Katze steigt hinauf.', 'Die Lampe ist noch warm.', 'Am 3. Mai kehrt das Licht zurück.', 'Alle Schiffe finden heim.'],
    ja: ['古い灯台は消えていた。', '猫が階段を上る。', 'ランプは温かい。', '誰がつけたのか？', '船が帰ってくる。'], ko: ['등대는 꺼져 있었다.', '고양이가 계단을 오른다.', '램프는 아직 따뜻하다.', '누가 켰을까?', '배가 돌아온다.'], ar: ['كانت المنارة مظلمة.', 'صعدت القطة الدرج.', 'كان المصباح دافئا.', 'من أشعله؟', 'عادت السفن إلى البيت.'] }
  let feitos = 0
  for (let k = 0; k < 420; k++) {
    const l = Object.keys(BANCO)[k % 7], um = () => BANCO[l][Math.floor(sorteia() * BANCO[l].length)], falas = Array.from({ length: 3 }, () => Array.from({ length: 1 + Math.floor(sorteia() * 4) }, um).join(l === 'ja' ? '' : ' ')), segundos = 15.6 + sorteia() * 14, x = C({ falas, segundos, language: l, calaCena: true })
    if (!x) continue
    feitos++; const antes = F(falas.join(' '), l), depois = F(x.join(' ').replace(/(?<=[\u3000-\u9fff]) /g, ''), l); let i = 0; for (const f of depois) { while (i < antes.length && antes[i].replace(/\s/g, '') !== f.replace(/\s/g, '')) i++; assert.ok(i < antes.length, `${l}: frase que não estava lá ou fora de ordem: ${f} · ${falas.join(' ')}`); i++ }
    assert.equal(depois[0].replace(/\s/g, ''), antes[0].replace(/\s/g, '')); assert.equal(depois.at(-1).replace(/\s/g, ''), antes.at(-1).replace(/\s/g, '')); assert.ok(x.length === 3 && x.every((f) => f.trim()), 'cena muda')
    const P = carregaPeso(), conta = segundos * depois.reduce((n, f) => n + P(f), 0) / antes.reduce((n, f) => n + P(f), 0); assert.ok(conta >= 10.4 && conta <= 16.3, `${conta.toFixed(1)} s`)
  }
  assert.ok(feitos > 250, 'poucos cortes: ' + feitos); return feitos
}
let peso = null; const carregaPeso = () => (peso ??= carrega()(CORTE).pesoDaFrase2712)

// ═══ 2. A voz de verdade, com áudio sintético ═══
const TAXA = 24_000, FIM = /[.!?…।؟。！？]["”»)]*$/u, VIRGULA = /[,;:—،、，]["”»)]*$/u
const letras = (p) => p.replace(/[^\p{L}\p{M}\p{N}$]/gu, '').length + (p.match(/\p{Nd}/gu)?.length ?? 0) * 3, pausa = (p) => (FIM.test(p) ? 0.7 : VIRGULA.test(p) ? 0.3 : 0.03)
/** Quanto leva uma letra nesta voz para que ESTE texto dure `s` segundos, com as pausas já em até meio segundo. */
const letraPara = (texto, s) => { const p = palavras(texto); return Math.max(0.02, (s - p.slice(0, -1).reduce((n, x) => n + Math.min(0.5, pausa(x)), 0)) / p.reduce((n, x) => n + letras(x), 0)) }
function wavDaFala(texto, letraS) {
  const trechos = palavras(texto).flatMap((x) => [[letras(x) * letraS, 1], [pausa(x), 0]]), n = trechos.reduce((k, [s]) => k + Math.round(s * TAXA), 0), b = Buffer.alloc(44 + n * 2); let o = 44
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(TAXA, 24); b.writeUInt32LE(TAXA * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(n * 2, 40)
  for (const [s, som] of trechos) for (let i = 0, k = Math.round(s * TAXA); i < k; i++, o += 2) if (som) b.writeInt16LE(Math.round(8000 * Math.sin(i * 0.06)), o)
  return b
}
const som = (wav) => { let n = 0; for (let o = 44; o + 1 < wav.length; o += 2) if (Math.abs(wav.readInt16LE(o)) > 2000) n++; return n }, dura = (wav) => (wav.length - 44) / 2 / TAXA
async function voz(m) {
  let gravadas = 0, cru = null; const LISTA = 'Zelt. Seil. Lampe. Karte. Stiefel. Schal. Kessel. Decke. Brot. Honig. Radio. Spiegel. Nadel. Faden.'
  const { narrarComGemini2212: narra, esquecerTomadas2212: esquece } = carrega(m, { env: { FAL_KEY: 'k' }, globals: { fetch: async () => new Response(cru), AbortSignal, setTimeout, clearTimeout }, mocks: { '@fal-ai/client': { fal: { config() {}, subscribe: async () => { gravadas++; return { data: { audio: { url: 'https://fal.media/voz.wav' } } } } } }, '@/lib/serverEvents': { writeServerEvent: async () => true }, '@/lib/falAlert': { alertFalExhausted: async () => {}, looksExhausted: () => false } } })(VOZ)
  const pede = async (texto, s, x = {}) => { esquece(); cru = wavDaFala(texto, letraPara(texto, s)); return narra({ texto, vozDaCasa: 'onyx', velocidade: 1, lingua: 'de', saida: 'wav', ...x }) }
  const TEXTO = 'Der alte Leuchtturm war zwanzig Jahre lang dunkel. Eines Nachts stieg eine kleine Katze die Treppe hinauf. Die Lampe war noch warm. Am Morgen fanden dreißig Schiffe nach Hause.'
  // passou por pouco: só as pausas encurtam, e todo som continua lá. Sem o pedido, a voz sai como saía.
  const normal = await pede(TEXTO, 16.4), justa = await pede(TEXTO, 16.4, { caberEm: 15.5 }); assert.ok(dura(normal) > 15.6, 'normal ' + dura(normal)); assert.ok(dura(justa) <= 15.5 && dura(justa) > 14.9, 'justa ' + dura(justa)); assert.ok(Math.abs(som(normal) - som(justa)) < som(normal) * 0.01, 'cortou som')
  // a que já cabe é a mesma, amostra por amostra; a lista de palavras soltas perde só pausa, e fica no mínimo quando nem assim cabe
  assert.ok((await pede(TEXTO, 13)).equals(await pede(TEXTO, 13, { caberEm: 15.5 }))); const lista = await pede(LISTA, 22), menor = await pede(LISTA, 22, { caberEm: 15.5 }); assert.ok(dura(menor) < dura(lista) - 2 && dura(menor) > 15.5, `${dura(lista)} → ${dura(menor)}`); assert.ok(Math.abs(som(lista) - som(menor)) < som(lista) * 0.01)
  // mudar o ritmo não grava de novo; e o inglês, que já aperta na gravação, não aperta outra vez
  esquece(); cru = wavDaFala(TEXTO, letraPara(TEXTO, 16.6)); gravadas = 0; for (const velocidade of [1, 1.08, 1.15]) await narra({ texto: TEXTO, vozDaCasa: 'onyx', velocidade, lingua: 'de', saida: 'wav', caberEm: 15.5 }); assert.equal(gravadas, 1, 'uma gravação só')
  // duas chaves: o filme pago do mesmo texto não herda a voz apertada, e o grátis não herda a comprida, em qualquer ordem
  // e a tomada nova que já nasce curta (14,9 s), sem apertar nada, serve ao grátis sem trocar a do pago
  for (const [ordem, curta] of [[['pago', 'gratis', 'pago'], 0], [['gratis', 'pago', 'gratis'], 0], [['pago', 'gratis', 'pago', 'gratis'], 149]]) {
    const guardadas = new Map(), apertadas = new WeakSet(), lib = carrega(m, { mocks: { '@fal-ai/client': { fal: {} }, openai: { __esModule: true, default: class {} }, '@supabase/supabase-js': { createClient: () => ({}) }, '@/lib/compose': { ttsModelForTier: () => 'm', resolveTtsVoiceIdentity: () => ({ voice: 'v', speed: 1 }), computeVoiceoverCacheKey: () => 'chave', VOICEOVER_ENGINE_VERSION: '1', lookupCachedVoiceover: async (k) => guardadas.get(k) ?? null, estimateMp3DurationSeconds: (b) => b.length / 10, transcribeTTSWithTimestamps: async () => [], foiApertada2712: (b) => apertadas.has(b),
      generateTTS: async (...x) => { const b = Buffer.alloc(x[6]?.caberEm ? curta || 154 : 163); if (x[6]?.caberEm && !curta) apertadas.add(b); return b }, storeCachedVoiceover: async (k, b, w, s) => { guardadas.set(apertadas.has(b) && !k.endsWith('-justa') ? k + '-justa' : k, { audioDuration: s, words: w }); return 'url' } } } }), K = lib(MEDE), voz = lib('lib/vozDoFilmeCurto.ts').vozDoFilmeCurto({ engine: 'seedance', seconds: 15, narration: TEXTO, vertical: null, language: 'de' })
    for (const quem of ordem) { const r = await K.medirFalaDoKling4Trial({ voiceoverScript: TEXTO, verbatim: true, scriptSpeed: 1, voz, language: 'de', quality: 'cinematic_ai', ...(quem === 'gratis' ? { caberEm: 15.5 } : {}) }); assert.deepEqual([r.seconds, r.cabe, r.justa ?? false, r.reserva ?? false], quem === 'gratis' ? [curta ? 14.9 : 15.4, true, true, false] : [16.3, false, false, false], `${ordem.join(' → ')}: ${quem} ouviu ${JSON.stringify(r)}`) }
    assert.equal(K.tempoDaVozJusta2712({ kling4_trial: { narration_fit: { justa: true, maxSeconds: 15.5 } } }), 15.5); assert.equal(K.tempoDaVozJusta2712({ kling4_trial: { narration_fit: { seconds: 14 } } }), null)
  }
  // a montagem lê o pedido assinado: a mesma chave, e toda regravação no mesmo tempo
  const fonte = muda(m)(MONTAGEM, lf(fs.readFileSync(MONTAGEM, 'utf8'))), i = fonte.indexOf('          const justa2712 ='), trecho = fonte.slice(i, fonte.indexOf('\n', fonte.indexOf('if (justa2712 !== null)', i))); assert.ok(i > 0 && fonte.indexOf('cachedVoiceover = await lookupCachedVoiceover(voiceoverCacheKey)', i) > i, 'antes de procurar a guardada')
  for (const [resposta, quer] of [[{ kling4_trial: { narration_fit: { justa: true, maxSeconds: 15.5 } } }, ['chave-justa', 15.5]], [{ kling4_trial: { narration_fit: {} } }, ['chave', null]], [null, ['chave', null]]]) { let preso = null; const L = carrega(m); assert.deepEqual([new Function('tempoDaVozJusta2712', 'chaveApertada2712', 'prenderNoTempo2712', 'cinematicBirthClaim', `let voiceoverCacheKey = 'chave';\n${trecho}\nreturn voiceoverCacheKey`)(L(MEDE).tempoDaVozJusta2712, L('lib/vozGemini2212.ts').chaveApertada2712, (s) => { preso = s }, resposta && { response: resposta }), preso], quer) }
  const EN = 'The old lighthouse had been dark for twenty years and nobody in the town could say why it was so. One night the cat went up the stairs with a very small lamp. The light was back, and all the ships that had been lost were on their way home before the bakery was open.'
  assert.ok((await pede(EN, 21, { lingua: 'en' })).equals(await pede(EN, 21, { lingua: 'en', caberEm: 15.5 })), 'inglês')
}

// ═══ 3. O encurtador que não desiste ═══
async function encaixe(m) {
  const lib = carrega(m), { encaixarFalaNoKling4: E } = lib(ENCAIXE), { cortarPorFrases2712: C } = lib(CORTE), { pesoDaFrase2712: P, frasesDaFala2712: F } = lib(CORTE), inteiro = FAROL.join(' '), pesa = (t) => F(t).reduce((n, f) => n + P(f), 0)
  const mede = (s) => (t) => { let x = Math.round(19 * pesa(t) / pesa(inteiro) * s * 1000) / 1000; if (x > 15.5 && x <= 16.74) x /= 1.08 /* a rota já tenta 1,08x em cada medida */; return { seconds: x, maxSeconds: 15.5, cabe: x <= 15.5, reason: x <= 15.5 ? 'fits' : 'narration_over_kling4_15s' } }
  const roda = async (o = {}) => { const motivos = [], pedidos = []; const r = await E({ falas: FAROL, fala: { seconds: 19, maxSeconds: 15.5, cabe: false, reason: 'narration_over_kling4_15s' }, language: 'en', insiste: true, medir: async (t) => mede(o.passo ?? 0.97)(t), semModelo: (falas, segundos, ultima) => C({ falas, segundos, calaCena: ultima }), aoFalhar: (x) => motivos.push(x), ...o.args, encurtar: async (f, alvo) => { pedidos.push(alvo); return o.modelo?.(f, pedidos.length) ?? null } }); return { r, motivos, pedidos } }
  const BOA = ['The old lighthouse had been dark for years.', 'One night a cat climbed the stairs.', 'By morning thirty ships had found home.']
  const a = await roda({ modelo: () => BOA }); assert.deepEqual([...a.r.falas], BOA, 'a resposta boa do modelo vale'); assert.ok(!('por_frases' in a.r.rastro))
  const b = await roda(); assert.equal(b.r.falas.join(' '), `${FAROL[0]} One night a cat climbed the stairs. ${FAROL[2]}`); assert.equal(b.r.rastro.por_frases, true); assert.equal(b.pedidos.length, 1, 'sem resposta, as frases inteiras entram na mesma volta')
  const c = await roda({ modelo: () => ['A brand new story about dragons.', 'Dragons eat 900 lamps.', 'The end of everything.'] }); assert.equal(c.r.rastro.por_frases, true, 'resposta inventada não entra')
  // o modelo encurta pouco nas duas primeiras voltas: a última é por frases, sem outra chamada
  const d = await roda({ passo: 1.02, modelo: (f, n) => (n === 1 ? ['The old lighthouse had been dark for twenty years.', 'One night a cat climbed the stairs. The lamp was warm.', FAROL[2]] : ['The old lighthouse had been dark twenty years.', 'One night a cat climbed the stairs. The lamp was warm.', FAROL[2]]) }); assert.ok(d.r?.rastro.por_frases && d.pedidos.length === 2 && d.r.rastro.rodadas === 3, JSON.stringify(d))
  // uma frase por cena: o modelo tenta de novo antes de calar uma cena
  const tres = ['The old lighthouse had been dark for twenty long years.', 'One night a small gray cat climbed all the way up the stairs.', 'By morning thirty ships had found their way back home.'], e = await roda({ args: { falas: tres, medir: async () => ({ seconds: 14, maxSeconds: 15.5, cabe: true, reason: 'fits' }) }, modelo: (f, n) => (n === 2 ? ['The old lighthouse had been dark for years.', 'One night a cat climbed the stairs.', 'By morning ships had found their way home.'] : null) }); assert.equal(e.pedidos.length, 2); assert.ok(!('por_frases' in e.r.rastro))
  // o modelo falhou nas duas voltas: na última a cena do meio se cala, e recebe a parte dela do que sobrou
  const i = await roda({ args: { falas: tres } }); assert.equal(i.r.falas.join(' '), `${tres[0]} ${tres[2]}`); assert.ok(i.r.rastro.por_frases && i.r.rastro.rodadas === 3 && i.pedidos.length === 2)
  // prazo absoluto: a voz que chega depois dele não entra, nem a que nunca chega
  let t = 0; const tarde = await roda({ args: { agora: () => t, prazoMs: 30_000, medir: async () => { t += 32_000; return { seconds: 14, maxSeconds: 15.5, cabe: true, reason: 'fits' } } } }); assert.deepEqual([tarde.r, tarde.motivos.join()], [null, 'prazo'])
  const cedo = performance.now(), nunca = await roda({ args: { prazoMs: 60, medir: () => new Promise(() => {}) } }); assert.deepEqual([nunca.r, nunca.motivos.join()], [null, 'prazo']); assert.ok(performance.now() - cedo < 2_000)
  // texto com a fala da pessoa: o modelo nem é chamado. E sem a rede nova, desiste como antes.
  const f = await roda({ args: { soSemModelo: true } }); assert.equal(f.pedidos.length, 0); assert.ok(f.r.rastro.por_frases); const h = await roda({ args: { soSemModelo: true, semModelo: () => null }, modelo: () => BOA }); assert.deepEqual([h.r, h.pedidos.length], [null, 0], 'sem frase nossa para tirar, a fala dela fica inteira'); const g = await roda({ args: { semModelo: undefined, insiste: undefined } }); assert.equal(g.r, null); assert.deepEqual([g.motivos.join(), g.pedidos.length], ['encurtar_sem_texto', 1])
}

// ═══ 4. De quem é cada frase ═══
const UID = '11111111-1111-4111-8111-111111111111', PEDIDO_ES = 'Quiero un video de un barco de papel. Narración: "Un barco de papel duerme en el charco de mi calle. La lluvia lo despierta y lo lleva hasta el río. Allí encuentra a su primer amigo."'
const DELA_ES = ['Un barco de papel duerme en el charco de mi calle.', 'La lluvia lo despierta y lo lleva hasta el río.', 'Allí encuentra a su primer amigo.'], FALAS_ES = ['Nadie mira los charcos, pero hoy uno guarda un secreto.', DELA_ES[0], DELA_ES[1], `${DELA_ES[2]} Y así, lo pequeño también llega muy lejos.`]
const roteiro = (falas) => falas.map((f, i) => `${(falas.length === 3 ? ['HOOK (0-4s)', 'MICRO REWARD 1', 'PAYOFF'] : ['HOOK (0-2s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF'])[i]}: [Pexels: harbor scene ${i + 1}] ${f}`).join('\n\n')
async function autoria(m) {
  const G = carrega(m)(GRATIS), ROT = roteiro(FALAS_ES), prova = G.provaDoRoteiro2212({ roteiro: ROT, pedido: PEDIDO_ES, coladoInteiro: false, pedidoNosso: false }), marca = G.marcaDaFrase2712
  assert.deepEqual([...prova.nossas], [FALAS_ES[0], 'Y así, lo pequeño también llega muy lejos.'].map(marca), 'só as frases que nós pusemos'); assert.ok(/^[0-9a-f]{64}$/.test(prova.sha256) && prova.nossas.every((x) => /^[0-9a-f]{10}$/.test(x)), 'nenhum texto na prova')
  assert.equal(marca('Un barco de papel, duerme!'), marca('un barco de papel duerme'))
  // tudo dela, colado inteiro, ou tudo nosso
  assert.equal(G.provaDoRoteiro2212({ roteiro: roteiro(DELA_ES), pedido: PEDIDO_ES, coladoInteiro: false, pedidoNosso: false }), null); assert.equal(G.provaDoRoteiro2212({ roteiro: ROT, pedido: PEDIDO_ES, coladoInteiro: true, pedidoNosso: false }), null)
  assert.deepEqual(Object.keys(G.provaDoRoteiro2212({ roteiro: ROT, pedido: 'un barco de papel', coladoInteiro: false, pedidoNosso: false })), ['sha256']); assert.deepEqual(Object.keys(G.provaDoRoteiro2212({ roteiro: ROT, pedido: PEDIDO_ES, coladoInteiro: false, pedidoNosso: true })), ['sha256'])
  // na dúvida a frase é dela: arrumada, juntada a outra, ou curta e igual
  const D = G.fraseDaPessoa2712(PEDIDO_ES); for (const f of [...DELA_ES, 'Un barco de papel duerme en un charco de la calle.', 'Duerme en el charco de mi calle y la lluvia lo lleva hasta el río.', /* duas frases dela numa só, com as palavras trocadas no meio */ 'Duerme en ese charco de aquella calle, la lluvia pronto lo lleva hasta un río.', 'Con la voz quebrada, el viento por fin le susurra muy despacio: allí encuentra a su primer amigo.', 'Todos en el barrio cuentan que un barco de papel duerme cada noche en algún lugar secreto.']) assert.ok(D(f), 'é dela: ' + f); for (const f of [FALAS_ES[0], 'Y así, lo pequeño también llega muy lejos.', 'Un secreto.']) assert.ok(!D(f), 'é nossa: ' + f)
  // a fala dela citada no pedido, com qualquer aspa: a nossa frase que a embrulha de outro jeito fica
  for (const [a, b] of ['‘’', '“”', '«»', "''", '""', '„“']) { const E = G.fraseDaPessoa2712(`Uma menina perdida na estação. Ela disse ${a}Volte para casa!${b} e o trem partiu.`); assert.ok(E('Com lágrimas nos olhos, a menina finalmente sussurra: volte para casa!'), 'citação com ' + a); assert.ok(!E('Com lágrimas nos olhos, a menina finalmente sussurra um segredo.')) }
  // “Pare!”: uma palavra só, entre duas frases dela que ficaram
  const TREM = ['A menina esperou sozinha na velha estação de trem até o amanhecer.', 'Com lágrimas nos olhos, a menina finalmente grita: Pare!', 'O último trem parou devagar e abriu a porta para ela.', 'E assim nasceu uma lenda que a cidade conta até hoje.']
  assert.deepEqual([...G.provaDoRoteiro2212({ roteiro: roteiro(TREM), pedido: `Narração: ${TREM[0]} Ela disse “Pare!” ${TREM[2]}`, coladoInteiro: false, pedidoNosso: false }).nossas], [marca(TREM[3])])
  const banco = (linhas) => ({ from: () => { const f = [], q = { select: () => q, eq: (c, v) => { f.push([c.replace('metadata->>', ''), v]); return q }, limit: () => q, then: (ok) => ok({ data: linhas.filter((l) => f.every(([c, v]) => (l[c] ?? l.metadata[c]) === v)).map((l) => ({ metadata: l.metadata })), error: null }) }; return q } }), linha = (metadata, user_id = 'a', name = 'script_proof_2212') => ({ user_id, name, metadata })
  assert.deepEqual([...(await G.frasesNossas2712(banco([linha(prova)]), 'a', ROT))], [...prova.nossas]); assert.equal(await G.roteiroEscritoPorNos2212(banco([linha(prova)]), 'a', ROT), false, 'o roteiro misto não é todo nosso')
  for (const l of [[linha(prova, 'b')], [linha(prova, 'a', 'script_written')], [linha({ sha256: prova.sha256 })], []]) assert.equal(await G.frasesNossas2712(banco(l), 'a', ROT), null); assert.equal(await G.frasesNossas2712(banco([linha(prova)]), 'a', ROT + ' x'), null); assert.equal(await G.frasesNossas2712({ from: () => { throw new Error('fora') } }, 'a', ROT), null)
  // 1,15x só quando a outra saída é recusar, e a conta é a da fala no passo 1,0
  const fala = (seconds) => ({ seconds, maxSeconds: 15.5, cabe: seconds <= 15.5, reason: seconds <= 15.5 ? 'fits' : 'narration_over_kling4_15s' }); assert.deepEqual([[17.8, 1], [17.9, 1], [15.4, 1], [16.4, 1.08], [16.6, 1.08], [16, 1.15], [19.7, 0.9]].map(([s, v]) => G.passoForteDoGratis2712(fala(s), v)), [1.15, null, null, 1.15, null, null, 1.15])
  assert.ok(G.falaDoGratis2212({ candidato: true, porta: 'gratis_repetido', personagens: false, cartoon: false, literal: true })); for (const porta of ['pago', 'casa']) assert.ok(!G.falaDoGratis2212({ candidato: true, porta, personagens: false, cartoon: false, literal: true }))
}

// ═══ 5. O botão "Shorten it for me" devolve uma versão ═══
const HU = 'A régi világítótorony húsz éve sötétben állt a sziklán. Egy viharos éjszakán egy kicsi szürke macska felmászott a hosszú csigalépcsőn. Megnyomta a poros kapcsolót, és a lámpa újra felragyogott. Reggelre harminc eltévedt hajó talált biztonságosan haza.'
const COMPRIDOS = [['en', 'My grandfather planted an impossible orange orchard beside the frozen harbor. The neighbors laughed for seventeen winters. He only smiled and watered the snow. My mother kept every seed in a tin box. This morning, every single branch was covered with oranges.'], ['hu', HU], ['pt', 'O farol da ilha ficou apagado por mais de vinte anos. Ninguém na vila de pescadores sabia dizer por quê. O velho faroleiro tinha ido embora sem avisar. Uma noite de tempestade a gata subiu a escada inteira. A lâmpada, coberta de poeira, ainda estava morna. De manhã, trinta barcos perdidos tinham voltado para casa.'],
  ['ja', '古い灯台は二十年も消えていた。町の人は理由を知らなかった。ある夜、小さな猫が階段を上った。ランプはまだ温かかった。朝になると三十隻の船が家に帰ってきた。'], ['ar', 'كانت المنارة القديمة على الجزيرة مظلمة منذ أكثر من عشرين عاما. لم يعرف أحد في قرية الصيادين السبب. رحل الحارس العجوز دون أن يخبر أحدا. في ليلة عاصفة صعدت قطة صغيرة الدرج الطويل. كان المصباح المغطى بالغبار لا يزال دافئا. وفي الصباح وجدت ثلاثون سفينة ضائعة طريقها إلى البيت.'],
  ['en', 'TENT. ROPE. LAMP. MAP. BOOTS. SCARF. KETTLE. MATCHES. COMPASS. WHISTLE. BLANKET. TORCH. SPOON. KNIFE. BREAD. CHEESE. WATER. SUGAR. COFFEE. SOCKS. GLOVES. RADIO. BATTERY. SMILE.']]
async function botao(m) {
  const lib = carrega(m), B = lib(BOTAO), T = lib(TELA), W = lib('lib/textLanguage.ts').narrationWordCount, S = lib('lib/create/vozDeVerdade2512.ts')
  for (const [l, texto] of COMPRIDOS) {
    const n = W(texto, l), cabem = Math.round(n * 0.72), r = B.frasesInteiras2712({ texto, palavras: cabem, language: l }); assert.ok(r, `${l}: o botão não devolveu nada`); assert.equal(r.como, 'frases')
    assert.ok(W(r.texto, l) <= n * 0.8 && W(r.texto, l) >= n * 0.45, `${l}: ${n} → ${W(r.texto, l)}`); const antes = texto.split(/(?<=[.。])\s*/).filter(Boolean), depois = r.texto.split(/(?<=[.。])\s*/).filter(Boolean); assert.ok(depois.every((f) => antes.includes(f)) && depois[0] === antes[0] && depois.at(-1) === antes.at(-1), 'só frases dela, na ordem, com a primeira e a última')
  }
  assert.equal(B.frasesInteiras2712({ texto: 'Only one very long sentence that never seems to end at all.', palavras: 5, language: 'en' }), null); assert.equal(B.frasesInteiras2712({ texto: HU, palavras: 99, language: 'hu' }), null)
  // o número que vai ao encurtador é o que cabe na voz de verdade: em 25/12 a tela pediu 33 palavras onde cabiam 25
  const longo = `${HU} A macska azóta is ott alszik a lámpa mellett.`, a = T.falaLongaDoGratis(longo, 'hu'); assert.ok(a && longo.split(' ').length > a.palavrasQueCabem); const curta = longo.split(' ').slice(0, a.palavrasQueCabem).join(' '); assert.ok(S.segundosDaVoz2512(curta, 'hu', 'meio') <= 16.4, 'a versão pedida não caberia: ' + S.segundosDaVoz2512(curta, 'hu', 'meio'))
  // a lista curta que o botão devolve não é "curta demais": 15 palavras soltas levam 14 s. Quinze palavras de prosa são curtas.
  const quinze = 'Tent. Rope. Lamp. Kettle. Blanket. Compass. Whistle. Matches. Lantern. Biscuits. Honey. Radio. Mirror. Notebook. Smile.'; assert.ok(T.letrasEnchem(quinze, 11.25, 'en')); assert.ok(!T.letrasEnchem('The old cat climbed the stairs and pressed the switch of the lamp again.', 11.25, 'en')); assert.ok(!T.letrasEnchem('Tent. Rope. Lamp. Map. Boots.', 11.25, 'en'))
  // a rota do botão, com o modelo fora do ar
  const [, texto] = COMPRIDOS[0], eventos = [], POST = carrega(m, { env: { OPENAI_API_KEY: 'k', NEXT_PUBLIC_SUPABASE_URL: 'x', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k' }, globals: { fetch: async () => new Response('{}', { status: 500 }), AbortSignal, AbortController, setTimeout, clearTimeout, Response, Request, Headers, performance }, mocks: { 'next/server': { NextResponse: { json: (body, i) => ({ body, status: i?.status ?? 200 }) } }, 'next/headers': {}, openai: { __esModule: true, default: class { constructor() { this.chat = { completions: { create: async () => { throw new Error('fora') } } }; this.moderations = { create: async () => ({ results: [{ flagged: false }] }) } } } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: UID, email: 'a@example.org' } }, error: null }) } }) }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } }, '@/lib/cinematic/sujeitoObrigatorio': { perguntaSemantica: async () => ({ ok: false, erro: 'prazo' }) } } })(ESCRITOR).POST
  const r = await POST({ json: async () => ({ topic: texto, language: 'en', targetSeconds: 15, engine: 'cinematic_ai', shorten_to_words: 30 }), headers: new Headers() }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.ok(r.body.script && r.body.script.length < texto.length && r.body.omitted === true && !r.body.rewritten, JSON.stringify(r.body)); const e = eventos.find((x) => x.name === 'free_speech_shortened').metadata; assert.equal(e.ok, true); assert.equal(e.how, 'frases')
}

// ═══ 6. Os doze pedidos recusados de 13 a 27/12, com histórias nossas: mesma língua, mesmo tamanho, mesmo tipo de texto. O modelo está fora do ar em todos: é o pior caso. ═══
// `s`: quanto a voz leva no passo dela. `dono`: roteiro nosso aceito com um clique, escrito no modo da IA, misto (a fala da pessoa com frases nossas) ou só dela.
const LISTA = ['TENT. ROPE. LAMP. MAP. BOOTS. SCARF. KETTLE. MATCHES.', 'COMPASS. WHISTLE. BLANKET. TORCH. SPOON. KNIFE. BREAD. CHEESE.', 'WATER. SUGAR. COFFEE. SOCKS. GLOVES. HAT. RADIO. BATTERY.', 'MIRROR. NEEDLE. THREAD. BUTTON. TAPE. PENCIL. NOTEBOOK. SMILE.']
const DOZE = [
  { nome: 'russo, nosso, aceito com um clique', lingua: 'ru', s: 17, dono: 'nosso', fim: 'encurtada', falas: ['Старый маяк молчал двадцать лет.', 'Однажды ночью по лестнице поднялась маленькая серая кошка и тронула холодный выключатель.', 'Лампа вспыхнула над чёрной водой.', 'К утру тридцать кораблей вернулись домой.'] },
  { nome: 'inglês com reticências, nosso', lingua: 'en', s: 17.2, dono: 'nosso', falas: ['The lighthouse went dark... and nobody asked why.', 'Then one night... a small gray cat climbed the stairs.', 'She pressed the old switch...', 'By morning... all thirty lost ships were safely home.'] },
  { nome: 'espanhol, a fala dela com frases nossas', lingua: 'es', s: 19.8, dono: 'misto', pedido: PEDIDO_ES, dela: DELA_ES, fim: 'encurtada', falas: FALAS_ES,
    modelo: JSON.stringify({ scenes: [FALAS_ES[0], 'Un barco duerme en el charco. La lluvia lo lleva hasta el río.', 'Allí encuentra a su amigo. Lo pequeño también llega muy lejos.'] }) /* encurtaria a fala dela: não pode nem ser chamado */ },
  { nome: 'português com valor em reais, nosso', lingua: 'pt', s: 18.2, dono: 'nosso', falas: ['Ninguém olhava para a barraquinha azul da praça.', 'Um dia a menina gastou os últimos R$ 30,00 em tinta e pintou uma baleia na parede.', 'As crianças pararam primeiro.', 'No sábado a fila dobrava a esquina só para ver a baleia.'] },
  { nome: 'coreano, nosso', lingua: 'ko', s: 17, dono: 'ia', fim: 'encurtada', falas: ['오래된 등대는 이십 년 동안 꺼져 있었다.', '어느 밤 작은 회색 고양이가 긴 계단을 올라갔다.', '고양이는 먼지 쌓인 스위치를 살며시 눌렀다.', '아침이 되자 길 잃은 배 서른 척이 집으로 돌아왔다.'] },
  { nome: 'inglês de 40 palavras, uma frase por cena, nosso', lingua: 'en', s: 19.1, dono: 'nosso', fim: 'ritmo', falas: ['Every night, the baker left one warm loaf on the back step.', 'Nobody knew who took it, until the snow came and left small footprints.', 'He followed them to the old station, where a lost dog was feeding three kittens.'] },
  { nome: 'hebraico, nosso', lingua: 'he', s: 17.4, dono: 'nosso', falas: ['המגדלור הישן היה חשוך במשך עשרים שנה.', 'לילה אחד טיפס חתול אפור קטן במדרגות הארוכות ומצא את המנורה.', 'הוא לחץ בעדינות על המתג הישן, והאור חזר אל הים.', 'בבוקר שלושים ספינות אבודות מצאו את הדרך הביתה.'] },
  { nome: 'inglês de 58 palavras, nosso', lingua: 'en', s: 24.4, dono: 'ia', antes: 200, falas: ['The clock tower in Marlow stopped at nine, and for a week nobody noticed.', 'The baker noticed first, because his bread kept coming out warm at the wrong hour.', 'He climbed two hundred steps with a lantern, a sandwich and a very small screwdriver.', 'Inside the bell sat a sleepy owl, hugging the missing gear like an egg.'] },
  { nome: 'inglês, texto dela', lingua: 'en', s: 16.8, dono: 'dela', fim: 'ritmo', falas: ['My grandfather planted an impossible orange orchard beside the frozen harbor.', 'Neighbors laughed throughout seventeen disappointing winters.', 'This morning, every single branch was wonderfully, ridiculously covered with oranges.'] },
  { nome: 'húngaro, texto dela, 22 s', lingua: 'hu', s: 23.1, dono: 'dela', depois: 422, falas: HU.split(/(?<=\.)\s/) },
  { nome: 'turco, segundo filme, nosso', lingua: 'tr', s: 17.25, dono: 'ia', segundo: true, falas: ['Eski deniz feneri yirmi yıldır karanlıktaydı ve kimse nedenini sormuyordu.', 'Bir gece küçük gri bir kedi uzun merdivenleri tek tek çıktı.', 'Tozlu düğmeye bastı ve ışık yeniden siyah suya düştü.', 'Sabah olduğunda otuz kayıp gemi evinin yolunu bulmuştu, kedi ise lambanın yanında uyuyordu.'] },
  { nome: 'lista de 32 palavras soltas, nossa', lingua: 'en', s: 29.8, dono: 'ia', fim: 'encurtada', falas: LISTA },
]
// o MP3 é mudo e tem a duração certa: só a compressão não roda
const LEVE = (t) => { const x = lf(t).replace(/export async function gravarMp32212\(\{ amostras, taxa \}: Pcm2212\): Promise<Buffer> \{[\s\S]*?\n\}/, 'export async function gravarMp32212({ amostras, taxa }: Pcm2212): Promise<Buffer> { const q = Math.round(amostras.length / taxa / (1152 / 44100)), b = Buffer.alloc(q * 417); for (let i = 0; i < q; i++) b.set([0xff, 0xfb, 0x90, 0x00], i * 417); return b }'); assert.ok(x.includes('Buffer.alloc(q * 417)')); return x }
let libGratis = null
// O horário entra na assinatura do aviso. Compare a URL inteira no mesmo instante.
const instanteAviso = Date.now()
async function pede(c, { m, tabelas = {}, texto, jobId, perfil } = {}) {
  const inteiro = c.falas.join(' '), letraS = letraPara(inteiro, c.s), script = texto ?? roteiro(c.falas), idea = c.pedido ?? 'a small story about a place by the sea', gravadas = [], agora = new Date().toISOString(), J = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } })
  const prova = c.dono === 'nosso' || c.dono === 'misto' ? (libGratis ??= carrega()(GRATIS)).provaDoRoteiro2212({ roteiro: script, pedido: idea, coladoInteiro: false, pedidoNosso: false }) : null, desligada = m?.[CHAVE] === DESLIGA[CHAVE], troca = muda(m)
  const r = await pedirFilme({ email: 'a@example.org', script, idea, perfil, jobId, source: (rel, t) => {
      const x = troca(rel, t)
      if (rel === 'lib/cinematic/aviso3112.ts') return x.replace('const t = String(Date.now())', 'const t = String(' + instanteAviso + ')')
      return rel === 'lib/audioPcm2212.ts' ? LEVE(x) : x
    },
    tabelas: { events: prova && !(desligada && prova.nossas) ? [{ id: 'p1', user_id: UID, name: 'script_proof_2212', created_at: agora, metadata: prova }] : [], ...(c.segundo ? { videos: [{ id: 'v1', user_id: UID, status: 'completed', created_at: agora, render_id: 'cinematic-antes' }], credit_debits: [{ render_id: 'cinematic-antes', user_id: UID, amount: 10, cost: 10, kind: 'video', created_at: agora, refunded_at: null }] } : {}), ...tabelas },
    corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, language: c.lingua, script_mode: c.dono === 'ia' ? 'ai' : 'verbatim' }, iaAntes: (t) => (/You shorten film narration/.test(t) ? c.modelo ?? '{"nada":1}' : /\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: ['Wide shot. An old stone lighthouse stands dark above the harbor at dusk.', 'Medium shot. A small gray cat climbs the spiral stairs of the lighthouse.', 'Wide shot. The lamp of the lighthouse shines over thirty small ships at dawn.'] }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : undefined),
    redeAntes: async (url, init) => { if (/fal\.run\/.*tts/i.test(url)) { gravadas.push(init.corpo.prompt); return J({ audio: { url: `https://fal.media/voz-${gravadas.length}.wav` } }) } const x = /voz-(\d+)\.wav/.exec(url); return x ? new Response(wavDaFala(gravadas[x[1] - 1], letraS), { status: 200 }) : null }, escuta: () => ({ text: gravadas.at(-1) ?? '', words: [], segments: [] }) })
  return { r, gravadas, ev: r.evento('free_film_speech_2212').at(-1) ?? null, dito: r.json.voiceover_script ?? '' }
}
const conta = { antes: 0, depois: 0 }
async function doze(m, de = 0, ate = DOZE.length, so = false) {
  for (const c of DOZE.slice(de, ate)) {
    if (!so) { const a = await pede(c, { m: DESLIGA }); assert.equal(a.r.status, c.antes ?? 422, `${c.nome}: antes, ${JSON.stringify(a.r.json).slice(0, 200)}`); if (a.r.status === 200) conta.antes++ }
    const d = await pede(c, { m }), { r, ev } = d; assert.equal(r.status, c.depois ?? 200, `${c.nome}: ${JSON.stringify(r.json).slice(0, 300)} ${JSON.stringify(ev)}`)
    if (r.status !== 200) { // o texto só dela que não cabe nem a 1,15x: para antes das imagens, com o crédito de volta e a medida certa
      assert.equal(r.json.reason, 'narration_over_short_clip'); assert.deepEqual(r.credito, [-10, 10]); assert.ok(!r.envios.some((x) => /flux|nano|omni|kling/i.test(x)), 'nenhuma imagem paga'); assert.ok(r.json.narrationSeconds > 17.8 && r.json.suggestedWords >= 20 && r.json.suggestedWords < 34, JSON.stringify(r.json))
      // a tela reconecta: a resposta guardada traz os mesmos números
      const de_novo = await pede(c, { m, tabelas: { events: r.tabelas.events, credit_debits: r.tabelas.credit_debits } }); assert.equal(de_novo.r.status, 422); assert.deepEqual([de_novo.r.json.narrationSeconds, de_novo.r.json.suggestedWords], [r.json.narrationSeconds, r.json.suggestedWords], 'a reconexão perdeu a medida: ' + JSON.stringify(de_novo.r.json))
      // e o botão, com o modelo fora do ar, devolve uma versão que vira filme
      const curta = carrega(m)(BOTAO).frasesInteiras2712({ texto: roteiro(c.falas), palavras: r.json.suggestedWords, language: c.lingua }); assert.ok(curta); const b = await pede(c, { m, texto: curta.texto, jobId: '33333333-3333-4333-8333-333333333333' }); assert.equal(b.r.status, 200, JSON.stringify(b.r.json).slice(0, 300)); assert.equal(b.dito, curta.texto); console.log(`${c.nome}: recusado sem imagem; o botão devolve ${palavras(curta.texto).length} palavras e o filme sai (${b.ev.segundos} s)`); continue
    }
    if (!so) conta.depois++
    const tirou = r.evento('voz_gemini_2212').at(-1)?.pausas_tiradas > 0; assert.equal(r.json.kling4_trial?.narration_fit?.justa ?? false, tirou, 'o pedido assinado não diz qual voz foi medida')
    assert.ok(ev.segundos <= 15.5 && ev.segundos >= 10 && r.json.fal_model.includes('gemini-omni'), JSON.stringify(ev)); if (c.fim) assert.equal(ev.desfecho, c.fim, JSON.stringify(ev)); assert.ok(ev.velocidade <= 1.15); assert.equal(r.json.speed ?? 1, ev.velocidade, 'a montagem fala no ritmo medido'); assert.deepEqual(r.credito, [-10])
    // do texto dela nenhuma palavra sai; do nosso, só frases inteiras, e o começo e o fim ficam
    const inteiro = c.falas.join(' '); if (c.dono === 'dela') assert.equal(d.dito, inteiro); for (const f of c.dela ?? []) assert.ok(d.dito.includes(f), 'perdeu a frase dela: ' + f); if (ev.desfecho === 'encurtada') { assert.equal(ev.por_frases, true); assert.ok(d.dito.length < inteiro.length && d.dito.startsWith(palavras(inteiro).slice(0, 1)[0])) }
    if (!so) console.log(`${c.nome}: ${ev.desfecho}, ${ev.segundos} s a ${ev.velocidade}x, ${ev.palavras_antes ?? ev.palavras} → ${ev.palavras} palavras`)
  }
}

// ═══ 7. O que não muda ═══
const PAGO = { plan: 'pro', has_paid: true, trial_status: null, trial_ends_at: null, trial_credits_granted: 0, video_credits: 200 }
const igualMenosPasso = (x) => [x.r.status, x.gravadas, x.r.envios, x.r.json.scenes ?? null, x.dito, x.r.credito]
async function fica(m) {
  const conto = { nome: 'cabe', lingua: 'pt', s: 14, dono: 'dela', falas: ['Um barquinho de papel dorme na poça enquanto a rua inteira espera a chuva.', 'A água sobe devagar e leva o barquinho até a esquina da padaria.', 'De manhã ele chega ao rio, e o padeiro acena da janela.'] }
  // a fala que cabe no passo natural não é apressada: era a conta por palavras que mandava a 1,08x. O resto do filme é o mesmo.
  const [liga, desl] = [await pede(conto, { m }), await pede(conto, { m: DESLIGA })]; assert.deepEqual(igualMenosPasso(liga), igualMenosPasso(desl)); assert.deepEqual([liga.r.json.speed ?? null, desl.r.json.speed ?? null, liga.ev.desfecho], [null, 1.08, 'inteira'])
  // assinante: letra por letra, com a fala que cabe e com a que passa por pouco ou muito
  for (const s of [14, 16.6, 19]) { const [a, b] = [await pede({ ...conto, s }, { m, perfil: PAGO }), await pede({ ...conto, s }, { m: DESLIGA, perfil: PAGO })]; assert.deepEqual([...igualMenosPasso(a), a.r.json.speed ?? null], [...igualMenosPasso(b), b.r.json.speed ?? null], `assinante, ${s} s`); assert.equal(a.ev, null) }
  // o modelo respondeu bem: vale a versão dele
  const c = DOZE[4], boa = ['오래된 등대는 꺼져 있었다.', '어느 밤 작은 고양이가 계단을 올라가 스위치를 눌렀다.', '아침이 되자 배 서른 척이 집으로 돌아왔다.'], com = await pede({ ...c, falas: c.falas, modelo: JSON.stringify({ scenes: boa }) }, { m }); assert.equal(com.r.status, 200); assert.ok(com.ev.desfecho === 'encurtada')
}

// ═══ 8. Contraprovas: cada peça tirada derruba a parte dela ═══
const MUTANTES = [
  [frases, CORTE, "NAO_FECHA.test(antes) || ", ''], [frases, CORTE, 'citacoes.some(([a, b]) => a < ini && b >= ini) || ', ''], [frases, CORTE, 'i > 0 && i < n - 1', 'i < n - 1'], [frases, CORTE, "|| s < PISO_S ", ''], [frases, CORTE, '(caladas && !a.calaCena)', 'false'], [frases, CORTE, ' || PERGUNTA.test(frases[i - 1].texto)', ' && false'], [frases, CORTE, "if (falas.every((f) => f.trim()) && letras(falas.join(' ')) === letras(narracao)) return [...falas]", 'return [...falas]'],
  [frases, CORTE, 'a.nossa ? a.nossa(f.texto) : ', ''], [frases, CORTE, 'TETO_S = 16.2', 'TETO_S = 18'], [frases, CORTE, "partes.some((p) => SEM_ESPACO.test(p)) ? '' : ' '", "' '"],
  [voz, VOZ, 'if (caberEm === undefined || ', 'if (true || '], [voz, VOZ, 'pcm.passo !== undefined || ', ''], [voz, VOZ, 'const { amostras, taxa } = caberNoTempo2612(pcm, (caberEm - 0.1) * ritmo, 0.3, 1)\n  return { amostras, taxa }', 'return caberNoTempo2612(pcm, (caberEm - 0.1) * ritmo, 0.3, 1)'],
  [encaixe, ENCAIXE, 'if (!inteiras && !a.soSemModelo && !ultima && (!doModelo || !encaixeServe(atuais, doModelo, a.language))) inteiras = porFrases()', ''], [encaixe, ENCAIXE, 'let inteiras = a.soSemModelo || ultima ? porFrases() : null', 'let inteiras = a.soSemModelo ? porFrases() : null'], [encaixe, ENCAIXE, 'const doModelo = inteiras || a.soSemModelo ? null', 'const doModelo = inteiras ? null'], [encaixe, ENCAIXE, 'if (!inteiras && !encaixeServe(', 'if (!encaixeServe('], [encaixe, ENCAIXE, 'a.semModelo?.(atuais, segundos, ultima)', 'a.semModelo?.(atuais, segundos, true)'], [encaixe, ENCAIXE, 'if (agora() - inicio >= prazo) throw PASSOU_DO_PRAZO; ', ''], [voz, MEDE, 'const pronta = justa ?? principal ?? (', 'const pronta = principal ?? justa ?? ('], [voz, MONTAGEM, 'voiceoverCacheKey = chaveApertada2712(voiceoverCacheKey); ', ''], [voz, 'lib/audioNoCliqueServer.ts', 'await lookupCachedVoiceover(chaveApertada2712(chave))', 'guardada'],
  [autoria, GRATIS, '.filter((x) => !dela(x))', ''], [autoria, GRATIS, '|| f.coladoInteiro) return null', ') return null'], [autoria, GRATIS, '.some((p) => p.nossas === undefined)', '.length > 0'], [autoria, GRATIS, ' || (f.length > 2 && naMesmaOrdem(f, tudo) >= f.length * 0.7)', ''], [autoria, GRATIS, 'falas.some((l) => inteira.includes(l)) || ', ''], [autoria, GRATIS, ' || quatro(f).some((x) => seguidas.has(x))', ''], [autoria, GRATIS, ', ...citadas] //', '] //'], [autoria, GRATIS, ', ...citadas] //', ', ...citadas.filter((l) => l.length > 1)] //'], [voz, 'lib/audioNoCliqueServer.ts', 'comprida === null ? chave : chaveApertada2712(chave), audio', 'chave, audio'], [voz, 'lib/audioNoCliqueServer.ts', ' && duration > comprida - 0.05', ''], [autoria, GRATIS, 'fala.seconds * atual <= ASSINANTE_15S_RITMO_FORTE_TETO_S', 'fala.seconds <= ASSINANTE_15S_RITMO_FORTE_TETO_S'], [autoria, GRATIS, "f.porta === 'gratis_repetido' && ", ''],
  [botao, ESCRITOR, 't === null ? frasesInteiras2712({ texto: topic, palavras: caber2312, language })', 't === null ? null'], [botao, TELA, ' + pontos * 0.4', ''], [botao, TELA, "falaQueCabeLigada2712() ? Math.max(s, segundosDaVoz2512(texto, language, 'meio') ?? 0) : s", 's'], [botao, BOTAO, 'segundos: 15.5 * total / a.palavras', 'segundos: 15.5 * a.palavras / total'],
  // na rota inteira: o pedido que cada peça salva
  [(m) => doze(m, 5, 6, true), ROTA, "calaCena: ultima && passoForteDoGratis2712(fala, speedMedido0612) === null", 'calaCena: ultima'], [(m) => doze(m, 8, 9, true), ROTA, 'const r = aberta2212 ? await acelerarNoGratis2212({ fala: medida, forte: true,', 'const r = false ? await acelerarNoGratis2212({ fala: medida, forte: true,'], [(m) => doze(m, 2, 3, true), ROTA, 'soSemModelo: !!soEstas2712', 'soSemModelo: false'],
  [(m) => doze(m, 9, 10, true), FECHADO, "if (m.desfecho !== 'recusada' ||", "if (true ||"], [(m) => doze(m, 10, 11, true), GRATIS, "(!f.porta || (f.porta === 'gratis_repetido' && falaQueCabeLigada2712()))", '!f.porta'], [(m) => doze(m, 11, 12, true), ROTA, 'falasDasCenas2712(kling4Timing.voiceovers, a.voiceoverScript)', 'kling4Timing.voiceovers'],
]
export { pede, DOZE }
if (faz('frases')) console.log(`frases inteiras: ${frases()} cortes sorteados em 7 línguas, nenhuma palavra escrita`)
if (faz('voz')) { await voz(); console.log('voz: aperta só pausa, uma gravação só, inglês e fala que cabe iguais') }
if (faz('encaixe')) { await encaixe(); console.log('encurtador: a resposta boa vale; a ruim, a vazia e a terceira volta viram frases inteiras') }
if (faz('autoria')) { await autoria(); console.log('autoria: do roteiro misto só saem as frases que nós pusemos') }
if (faz('botao')) { await botao(); console.log(`botão: devolve uma versão em ${COMPRIDOS.length} de ${COMPRIDOS.length} textos, com o modelo fora do ar`) }
if (faz('doze')) { await doze(undefined, DE, Math.min(ATE, DOZE.length)); console.log(`pedidos ${DE + 1} a ${Math.min(ATE, DOZE.length)}: com filme na primeira tentativa, antes ${conta.antes}, agora ${conta.depois}`) }
if (faz('fica')) { await fica(); console.log('o que não muda: assinante letra por letra; a fala que cabe só deixa de ser apressada') }
if (faz('mutantes')) {
  const vivos = [], lista = MUTANTES.slice(DE, ATE)
  for (const [parte, arquivo, de, para] of lista) { let caiu = null; try { await parte({ [arquivo]: [de, para] }) } catch (e) { caiu = e } if (!caiu) vivos.push(`${arquivo}: ${de.slice(0, 90)}`); else if (/alvo único/.test(caiu.message)) throw caiu }
  assert.deepEqual(vivos, [], 'contraprova sobreviveu'); console.log(`${lista.length}/${lista.length} contraprovas reprovadas`)
}
