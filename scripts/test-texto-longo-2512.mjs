// VOZ-DE-VERDADE-2512 — quem traz o próprio texto longo, em qualquer língua, no filme de 15 s.
//   A. a régua por letras, contra as falas medidas;
//   B. a grade: línguas × textos (com e sem rótulos): nenhum pedaço oferecido é recusado pela rota, nada do texto se perde;
//   C. a grade do "Shorten it for me": sempre sai uma versão que a rota aceita, mesmo com o modelo recusando, errando ou fora do ar;
//   D. a rota, a folha e o texto guardado;
//   E. contraprovas. Histórias inventadas aqui. Sem rede e sem voz real.
import React from 'react'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import ts from 'typescript'
import { abrir } from './test-support/tela-viva-2312.mjs'
const require = createRequire(import.meta.url), RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: true })
const ler = p => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n'), mod = p => jiti(join(RAIZ, p))
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const CV = mod('lib/contadorVoz.ts'), DFS = mod('lib/durationFollowsScript.ts'), NF = mod('lib/narrationFit.ts'), TL = mod('lib/textLanguage.ts'), MR = mod('lib/modelRefusal.ts')
const FG = mod('lib/create/falaDoFilmeGratis.ts'), ENC = mod('lib/kling4TrialEncaixe.ts'), CUSTO = mod('lib/credits/engineCost.ts'), VG = mod('lib/vozGemini2212.ts'), SP = mod('lib/scriptParser.ts')

const HISTORIAS = {
  en: ['The old baker found a small key inside the morning bread.', 'He tried it on every door of the sleeping village.', 'No lock would turn, and the snow kept falling.', 'Then his granddaughter pointed at the clock tower.', 'Behind the clock there was a tiny blue door.', 'Inside, a thousand letters waited for people who had moved away.', 'He read the first one aloud and it was from his wife.', 'Now every morning he bakes one letter into the bread.'],
  hu: ['Az öreg pék egy apró kulcsot talált a reggeli kenyérben.', 'Kipróbálta az alvó falu összes ajtaján.', 'Egyetlen zár sem engedett, és egyre csak hullott a hó.', 'Aztán az unokája a toronyórára mutatott.', 'Az óra mögött egy parányi kék ajtó rejtőzött.', 'Odabent ezernyi levél várt az elköltözött emberekre.', 'Felolvasta az elsőt, és a feleségétől érkezett.', 'Azóta minden reggel belesüt egy levelet a kenyérbe.'],
  fi: ['Vanha leipuri löysi pienen avaimen aamun leivästä.', 'Hän kokeili sitä nukkuvan kylän jokaiseen oveen.', 'Yksikään lukko ei auennut, ja lunta satoi lakkaamatta.', 'Silloin lapsenlapsi osoitti kellotornia.', 'Kellon takana oli pikkuruinen sininen ovi.', 'Sisällä tuhannet kirjeet odottivat poismuuttaneita ihmisiä.', 'Hän luki ensimmäisen ääneen, ja se oli hänen vaimoltaan.', 'Nyt hän leipoo joka aamu yhden kirjeen leivän sisään.'],
  tr: ['Yaşlı fırıncı sabah ekmeğinin içinde küçük bir anahtar buldu.', 'Uyuyan köyün bütün kapılarında onu denedi.', 'Hiçbir kilit dönmedi ve kar yağmaya devam etti.', 'Sonra torunu saat kulesini gösterdi.', 'Saatin arkasında küçücük mavi bir kapı vardı.', 'İçeride binlerce mektup taşınmış insanları bekliyordu.', 'İlkini yüksek sesle okudu ve mektup karısındandı.', 'Artık her sabah ekmeğin içine bir mektup koyuyor.'],
  pl: ['Stary piekarz znalazł mały klucz w porannym chlebie.', 'Próbował go w każdych drzwiach śpiącej wioski.', 'Żaden zamek nie ustąpił, a śnieg wciąż padał.', 'Wtedy wnuczka wskazała na wieżę zegarową.', 'Za zegarem były maleńkie niebieskie drzwi.', 'W środku tysiące listów czekały na ludzi, którzy wyjechali.', 'Przeczytał pierwszy na głos i był od jego żony.', 'Teraz każdego ranka zapieka jeden list w chlebie.'],
  de: ['Der alte Bäcker fand einen kleinen Schlüssel im Morgenbrot.', 'Er probierte ihn an jeder Tür des schlafenden Dorfes.', 'Kein Schloss gab nach, und der Schnee fiel unaufhörlich.', 'Dann zeigte seine Enkelin auf den Glockenturm.', 'Hinter der Turmuhr lag eine winzige blaue Tür.', 'Drinnen warteten tausend Briefe auf weggezogene Menschen.', 'Er las den ersten laut vor, und er war von seiner Frau.', 'Jetzt backt er jeden Morgen einen Brief in das Brot.'],
  el: ['Ο γέρος φούρναρης βρήκε ένα μικρό κλειδί μέσα στο πρωινό ψωμί.', 'Το δοκίμασε σε κάθε πόρτα του κοιμισμένου χωριού.', 'Καμία κλειδαριά δεν άνοιξε και το χιόνι έπεφτε συνέχεια.', 'Τότε η εγγονή του έδειξε τον πύργο του ρολογιού.', 'Πίσω από το ρολόι υπήρχε μια μικροσκοπική γαλάζια πόρτα.', 'Μέσα χίλια γράμματα περίμεναν ανθρώπους που είχαν φύγει.', 'Διάβασε το πρώτο δυνατά και ήταν από τη γυναίκα του.', 'Τώρα κάθε πρωί ψήνει ένα γράμμα μέσα στο ψωμί.'],
  cs: ['Starý pekař našel v ranním chlebu malý klíč.', 'Zkoušel ho u všech dveří spící vesnice.', 'Žádný zámek nepovolil a sníh stále padal.', 'Pak jeho vnučka ukázala na hodinovou věž.', 'Za hodinami byly maličké modré dveře.', 'Uvnitř čekaly tisíce dopisů na lidi, kteří odešli.', 'První přečetl nahlas a byl od jeho ženy.', 'Teď každé ráno zapeče do chleba jeden dopis.'],
  ro: ['Bătrânul brutar a găsit o cheie mică în pâinea de dimineață.', 'A încercat-o la fiecare ușă din satul adormit.', 'Nicio încuietoare nu s-a deschis, iar ninsoarea nu se oprea.', 'Atunci nepoata lui a arătat spre turnul cu ceas.', 'În spatele ceasului era o ușă albastră minusculă.', 'Înăuntru, o mie de scrisori îi așteptau pe cei plecați.', 'A citit-o pe prima cu voce tare și era de la soția lui.', 'Acum coace în fiecare dimineață o scrisoare în pâine.'],
  es: ['El viejo panadero encontró una llave pequeña dentro del pan de la mañana.', 'La probó en todas las puertas del pueblo dormido.', 'Ninguna cerradura giró y la nieve seguía cayendo.', 'Entonces su nieta señaló la torre del reloj.', 'Detrás del reloj había una diminuta puerta azul.', 'Dentro, mil cartas esperaban a la gente que se había marchado.', 'Leyó la primera en voz alta y era de su esposa.', 'Ahora cada mañana hornea una carta dentro del pan.'],
  pt: ['O velho padeiro achou uma chave pequena dentro do pão da manhã.', 'Ele a testou em todas as portas da aldeia adormecida.', 'Nenhuma fechadura girou e a neve continuava caindo.', 'Então a neta dele apontou para a torre do relógio.', 'Atrás do relógio havia uma minúscula porta azul.', 'Lá dentro, mil cartas esperavam por gente que tinha partido.', 'Ele leu a primeira em voz alta e era da esposa dele.', 'Agora toda manhã ele assa uma carta dentro do pão.'],
  fr: ['Le vieux boulanger trouva une petite clé dans le pain du matin.', 'Il l’essaya sur toutes les portes du village endormi.', 'Aucune serrure ne tourna et la neige tombait toujours.', 'Alors sa petite-fille montra la tour de l’horloge.', 'Derrière l’horloge se cachait une minuscule porte bleue.', 'À l’intérieur, mille lettres attendaient des gens partis au loin.', 'Il lut la première à voix haute et elle venait de sa femme.', 'Depuis, chaque matin, il cuit une lettre dans le pain.'],
  it: ['Il vecchio fornaio trovò una piccola chiave nel pane del mattino.', 'La provò su ogni porta del villaggio addormentato.', 'Nessuna serratura girò e la neve continuava a cadere.', 'Poi sua nipote indicò la torre dell’orologio.', 'Dietro l’orologio c’era una minuscola porta azzurra.', 'Dentro, mille lettere aspettavano le persone andate via.', 'Lesse la prima ad alta voce ed era di sua moglie.', 'Ora ogni mattina cuoce una lettera dentro il pane.'],
  ru: ['Старый пекарь нашёл маленький ключ в утреннем хлебе.', 'Он пробовал его в каждой двери спящей деревни.', 'Ни один замок не поддался, а снег всё падал.', 'Тогда внучка показала на башню с часами.', 'За часами пряталась крошечная синяя дверь.', 'Внутри тысяча писем ждала уехавших людей.', 'Он прочитал первое вслух, и оно было от его жены.', 'Теперь каждое утро он запекает в хлеб одно письмо.'],
  bg: ['Старият хлебар намери малък ключ в сутрешния хляб.', 'Опита го на всяка врата в заспалото село.', 'Нито една ключалка не поддаде, а снегът валеше.', 'Тогава внучката му посочи часовниковата кула.', 'Зад часовника имаше мъничка синя врата.', 'Вътре хиляда писма чакаха хората, които бяха заминали.', 'Прочете първото на глас и то беше от жена му.', 'Сега всяка сутрин той изпича по едно писмо в хляба.'],
  sv: ['Den gamle bagaren hittade en liten nyckel i morgonens bröd.', 'Han provade den i varje dörr i den sovande byn.', 'Inget lås gav efter och snön fortsatte att falla.', 'Då pekade hans barnbarn på klocktornet.', 'Bakom klockan fanns en pytteliten blå dörr.', 'Där inne väntade tusen brev på människor som hade flyttat.', 'Han läste det första högt och det var från hans fru.', 'Nu bakar han varje morgon in ett brev i brödet.'],
  vi: ['Người thợ bánh già tìm thấy một chiếc chìa khóa nhỏ trong ổ bánh buổi sáng.', 'Ông thử nó trên mọi cánh cửa của ngôi làng đang ngủ.', 'Không ổ khóa nào mở và tuyết vẫn cứ rơi.', 'Rồi cô cháu gái chỉ tay lên tháp đồng hồ.', 'Phía sau đồng hồ có một cánh cửa nhỏ màu xanh.', 'Bên trong, hàng nghìn lá thư chờ những người đã đi xa.', 'Ông đọc to lá đầu tiên và đó là thư của vợ ông.', 'Giờ đây mỗi sáng ông nướng một lá thư vào trong bánh.'],
  ar: ['وجد الخباز العجوز مفتاحا صغيرا داخل خبز الصباح.', 'جربه على كل باب في القرية النائمة.', 'لم يفتح أي قفل وظل الثلج يتساقط.', 'ثم أشارت حفيدته إلى برج الساعة.', 'خلف الساعة كان هناك باب أزرق صغير جدا.', 'في الداخل كانت ألف رسالة تنتظر الناس الذين رحلوا.', 'قرأ الأولى بصوت عال وكانت من زوجته.', 'والآن يخبز كل صباح رسالة داخل الخبز.'],
  he: ['האופה הזקן מצא מפתח קטן בתוך לחם הבוקר.', 'הוא ניסה אותו בכל דלת בכפר הישן.', 'שום מנעול לא נפתח והשלג המשיך לרדת.', 'ואז נכדתו הצביעה על מגדל השעון.', 'מאחורי השעון הייתה דלת כחולה זעירה.', 'בפנים חיכו אלף מכתבים לאנשים שעזבו.', 'הוא קרא את הראשון בקול והוא היה מאשתו.', 'עכשיו בכל בוקר הוא אופה מכתב אחד בתוך הלחם.'],
  hi: ['बूढ़े नानबाई को सुबह की रोटी के अंदर एक छोटी चाबी मिली।', 'उसने उसे सोए हुए गाँव के हर दरवाज़े पर आज़माया।', 'कोई ताला नहीं खुला और बर्फ़ गिरती रही।', 'फिर उसकी पोती ने घंटाघर की ओर इशारा किया।', 'घड़ी के पीछे एक छोटा सा नीला दरवाज़ा था।', 'अंदर हज़ारों चिट्ठियाँ उन लोगों का इंतज़ार कर रही थीं जो चले गए थे।', 'उसने पहली चिट्ठी ज़ोर से पढ़ी और वह उसकी पत्नी की थी।', 'अब वह हर सुबह रोटी के अंदर एक चिट्ठी पकाता है।'],
  ja: ['年老いたパン職人は、朝のパンの中に小さな鍵を見つけました。', '眠っている村のすべての扉で試しました。', 'どの錠も開かず、雪は降り続けました。', 'すると孫娘が時計塔を指さしました。', '時計の裏には小さな青い扉がありました。', '中では千通の手紙が、去っていった人々を待っていました。', '最初の一通を声に出して読むと、それは妻からでした。', '今では毎朝、パンの中に手紙を一通焼き込みます。'],
  zh: ['老面包师在早晨的面包里发现了一把小钥匙。', '他在沉睡的村庄里试遍了每一扇门。', '没有一把锁打开，雪一直在下。', '这时孙女指向了钟楼。', '大钟后面有一扇小小的蓝色的门。', '里面有一千封信，等着那些已经离开的人。', '他大声读出第一封，那是妻子写来的。', '如今每天早晨，他都把一封信烤进面包里。'],
  ko: ['늙은 제빵사는 아침 빵 속에서 작은 열쇠를 발견했습니다.', '그는 잠든 마을의 모든 문에 열쇠를 꽂아 보았습니다.', '어떤 자물쇠도 열리지 않았고 눈은 계속 내렸습니다.', '그때 손녀가 시계탑을 가리켰습니다.', '시계 뒤에는 아주 작은 파란 문이 있었습니다.', '안에는 천 통의 편지가 떠난 사람들을 기다리고 있었습니다.', '첫 번째 편지를 소리 내어 읽으니 아내의 편지였습니다.', '이제 그는 매일 아침 빵 속에 편지 한 통을 굽습니다.'],
  th: ['คนทำขนมปังชราพบกุญแจดอกเล็กในขนมปังยามเช้า', 'เขาลองไขทุกประตูในหมู่บ้านที่หลับใหล', 'ไม่มีแม่กุญแจใดเปิดออกและหิมะยังคงตกลงมา', 'แล้วหลานสาวก็ชี้ไปที่หอนาฬิกา', 'หลังนาฬิกามีประตูสีฟ้าบานเล็ก', 'ข้างในมีจดหมายนับพันฉบับรอผู้คนที่จากไป', 'เขาอ่านฉบับแรกออกเสียงและมันมาจากภรรยาของเขา', 'ตอนนี้ทุกเช้าเขาอบจดหมายหนึ่งฉบับไว้ในขนมปัง'],
}
const LINGUAS = Object.keys(HISTORIAS), semEspaco = l => ['ja', 'zh'].includes(l)
const junta = (l, frases) => frases.map(f => l === 'th' ? f + '.' : f).join(semEspaco(l) ? '' : ' ')
/** Curto (umas 4 frases), a história inteira, e um texto de minutos. Cada um liso, com rótulos e com indicação de cena. */
function textos(l) {
  const h = HISTORIAS[l], longo = [...h, ...h, ...h, ...h], fala = l === 'th' ? h.map(f => f + '.') : h
  return [
    ['4 frases', junta(l, h.slice(0, 4))], ['história', junta(l, h)], ['minutos', junta(l, longo)],
    ['rótulo', 'Narration: ' + junta(l, h)],
    ['cenas', fala.map((f, i) => `Visual: a wide shot of the village, take ${i + 1}.\nNarration: ${f}`).join('\n')],
    ['colchetes', fala.map(f => `[camera: slow push in]\n${f}`).join('\n')],
    ['linhas', fala.join('\n')],
    ['voz lenta', 'Speed: 0.7\n' + junta(l, h)], ['voz rápida', 'Speed: 1.2\n' + junta(l, h)],
  ]
}
const limpa = t => CV.narracaoDoContador(t).narration.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
const letras = t => limpa(t).replace(/\s/g, '').length

// A voz como foi medida no banco (22 a 25/12), sem usar a conta do código: a fala mais lenta da língua. Sem medida, a mais lenta de todas naquela escrita.
const MEDIDA = { ar: 12.24, bg: 14.85, de: 16.69, el: 16.48, es: 14.56, fr: 13.74, hi: 11.69, hu: 11.59, pl: 13.94, pt: 13.28, ja: 5, zh: 5, ko: 5, th: 10, he: 11.6 }
const vozReal = (t, l) => { const v = SP.parseSpeed(t) ?? 1; return l === 'en' ? limpa(t).length / (13.3 * 0.9 * v) : letras(t) / ((MEDIDA[l] ?? 11.59) * VG.VOZ_GEMINI_PASSO_2212.Charon * v) }
/** O que a rota responde ao texto da própria pessoa no filme grátis de 15 s. */
function rota(t, l) {
  const s = vozReal(t, l), piso = 15 * NF.minCoverageFor(15), regua = CV.falaNaReguaDaTela(t, CV.reguaDoServidorNaTela({ engine: 'seedance', script: t, language: l, seconds: 15 }))
  if (s > ((SP.parseSpeed(t) ?? 1) <= 1 ? 16.74 : 15.5)) return 'narration_over_short_clip'
  if (regua < piso && !FG.letrasEnchem(limpa(t), piso * Math.min(1, SP.parseSpeed(t) ?? 1), l)) return 'too_short'
  return DFS.recusaPorFalaMaior1112({ speechSeconds: regua, requestedSeconds: 15, duracoes: [15] }) ? 'too_long' : null
}

function carrega(arquivo, deps, muda = s => s) {
  const exp = {}, src = muda(ler(arquivo))
  new Function('exports', 'require', ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText)(exp, n => { if (!(n in deps)) throw new Error('sem ' + n); return deps[n] })
  return exp
}
function monta(muda = {}) {
  const V = carrega('lib/create/vozDeVerdade2512.ts', { '@/lib/contadorVoz': CV, '@/lib/scriptParser': SP, '@/lib/vozGemini2212': VG }, muda.voz)
  const ritmo = carrega('lib/create/ritmoNarracao2912.ts', { '@/lib/textLanguage': TL, '@/lib/durationFollowsScript': DFS })
  const base = { './ritmoNarracao2912': ritmo, '@/lib/contadorVoz': CV, '@/lib/durationFollowsScript': DFS, '@/lib/narrationFit': NF, '@/lib/create/falaDoFilmeGratis': FG, '@/lib/create/vozDeVerdade2512': V, '@/lib/textLanguage': TL, '@/lib/modelRefusal': MR,
    '@/lib/cinematic/cortarPorFrases2712': mod('lib/cinematic/cortarPorFrases2712.ts'), '@/lib/cinematic/falaQueCabe2712': mod('lib/cinematic/falaQueCabe2712.ts'), '@/lib/kling4TrialEncaixe': ENC, '@/lib/scriptParser': SP, '@/lib/aiModels': { AI_TEXT_MODELS: { writer: 'modelo' } }, '@/lib/internalAccounts': mod('lib/internalAccounts.ts'), '@/lib/openaiDireto2512': { openaiDireto2512: () => ({ chat: { completions: {} } }) },
    '@/lib/escritorDeJaneiro2512': { pedirAoCandidato2512: muda.escritorNovo ?? (async () => { throw new Error('fora') }) }, '@/lib/cinematic/sujeitoObrigatorio': { perguntaSemantica: muda.pergunta ?? (async () => ({ ok: false })) } }
  return { V, L: carrega('lib/create/roteiroLongo.ts', base, muda.longo), E: carrega('lib/create/encurtarParaCaber.ts', base, muda.encurta) }
}
const custo = s => CUSTO.creditCostForDuration('cinematic_ai', true, s)

// A — a régua contra as falas medidas: a promessa nunca é menor que a voz, e o alarme nunca é maior.
function provaA({ V }) {
  const r = []
  for (const [l, m] of Object.entries(V.LETRAS_POR_SEGUNDO_MEDIDAS_2512)) for (const lps of m) {
    const t = junta(l, HISTORIAS[l]), s = letras(t) / (lps * 1.04)
    r.push([`A ${l}: a promessa cobre a voz de ${lps} letras por segundo`, V.segundosDaVoz2512(t, l, 'devagar') >= s])
    r.push([`A ${l}: o alarme não passa dela`, V.segundosDaVoz2512(t, l, 'depressa') <= s])
  }
  // O caso do defeito: 36 palavras húngaras com o mesmo número de letras. A voz levou 20,6 s; a tela tem de saber antes.
  const p36 = HISTORIAS.hu.join(' ').split(' ').slice(0, 36).join(' ') + '.'
  r.push(['A húngaro, 36 palavras de 20,6 s: não promete', V.vozCabeNo15(p36, 'hu') === false])
  r.push(['A rótulo e indicação de cena não contam como fala', V.letrasDaFala2512('Narration: ' + HISTORIAS.hu[0]) === V.letrasDaFala2512(HISTORIAS.hu[0]) && V.letrasDaFala2512('[camera: slow]\n' + HISTORIAS.hu[0]) === V.letrasDaFala2512(HISTORIAS.hu[0])])
  r.push(['A língua sem medida nunca vira alarme', V.segundosDaVoz2512(HISTORIAS.fi.join(' '), 'fi', 'depressa') === null])
  r.push(['A número conta por extenso', V.letrasDaFala2512('In 1987.') > 'In1987.'.length])
  return r
}

// B — a grade da divisão
function provaB({ L }) {
  const r = []
  for (const l of LINGUAS) for (const [nome, t] of textos(l)) for (const [plano, opcoes, saldo] of [['grátis', [15], 9999], ['saldo de 15 s', [15, 30, 35, 45, 60], custo(15)], ['pago', [15, 30, 35, 45, 60], 9999]]) {
    const o = `B ${l} · ${nome} · ${plano}`, lim = L.limiteDoRoteiro({ script: t, engine: 'seedance', language: l, duration: 15, opcoes, saldo, custo })
    if (!lim) { r.push([o + ': sem aviso só quando a régua da rota também deixa passar', DFS.recusaPorFalaMaior1112({ speechSeconds: CV.falaNaReguaDaTela(t, CV.reguaDoServidorNaTela({ engine: 'seedance', script: t, language: l, seconds: 15 })), requestedSeconds: 15, duracoes: opcoes }) === null]); continue }
    if (lim.tipo === 'sobe') { r.push([o + ': a duração maior comporta a voz', vozReal(t, l) <= lim.segundos * 1.25]); continue }
    if (lim.segundos === 15) { const x = rota(lim.parte1, l); r.push([o + ': a rota aceita a parte 1' + (x ? ` (${x}, ${vozReal(lim.parte1, l).toFixed(1)} s)` : ''), x === null]) }
    else r.push([o + ': a voz da parte 1 cabe', vozReal(lim.parte1, l) <= lim.segundos * 1.25])
    r.push([o + ': nada do texto se perde', [lim.parte2, lim.parte2.replace(/^Speed: [\d.]+\n/, ''), lim.parte2.replace(/^Speed: [\d.]+\n/, '').replace(/^Narration: /, '')].some(p => (lim.parte1 + p).replace(/\s/g, '') === t.trim().replace(/\s/g, '')) && letras(lim.parte1) + letras(lim.parte2) === letras(t)])
    r.push([o + ': o ritmo escrito vale para as duas partes', SP.parseSpeed(lim.parte2) === SP.parseSpeed(t)])
    r.push([o + ': o número de palavras é positivo', lim.palavrasQueCabem >= 1])
  }
  // uma frase só, numa linha com rótulo, e outras linhas com rótulo depois: o corte cai no meio da linha, e sem o rótulo a parte 2 não falaria o resto dela
  const umaLinha = 'Visual: an old bakery at dawn.\nNarration: ' + HISTORIAS.en.map(f => f.replace(/\.$/, '')).join(', and ') + '.\nVisual: the oven.\nNarration: The oven is warm again.\nVisual: the street.\nNarration: And the village smiles again.\nVisual: the clock.\nNarration: The end.'
  const meio = L.limiteDoRoteiro({ script: umaLinha, engine: 'seedance', language: 'en', duration: 15, opcoes: [15], saldo: 9999, custo })
  r.push(['B corte no meio da linha com rótulo: a parte 2 repete o rótulo e nada se perde', meio?.tipo === 'divide' && /^Narration: /.test(meio.parte2) && letras(meio.parte1) + letras(meio.parte2) === letras(umaLinha)])
  return r
}
/** O filme de 15 s nunca fica sem oferta: sem ela, a tela deixaria seguir para a recusa. */
function provaB2({ L }) {
  return LINGUAS.map(l => { const t = junta(l, [...HISTORIAS[l], ...HISTORIAS[l]]); return [`B ${l}: texto longo no grátis sempre tem uma parte 1`, L.limiteDoRoteiro({ script: t, engine: 'seedance', language: l, duration: 15, opcoes: [15], saldo: 9999, custo })?.tipo === 'divide'] })
}

// C — a grade do encurtador. Cada "modelo" é um jeito de o serviço responder.
const contada = (l, a) => { // uma reescrita honesta: a primeira frase, um meio do tamanho certo e a última
  const h = HISTORIAS[l].map(f => l === 'th' ? f + '.' : f), sep = semEspaco(l) ? '' : ' ', fim = semEspaco(l) ? '。' : l === 'hi' ? '।' : '.'
  const meio = semEspaco(l) || l === 'th' ? Array.from(h.slice(1, 7).join('').replace(/[。.]/g, '')) : h.slice(1, 7).join(' ').replace(/[.।]/g, '').split(' ')
  for (let n = meio.length; n > 0; n--) { const t = [h[0], meio.slice(0, n).join(semEspaco(l) || l === 'th' ? '' : ' ') + fim, h[7]].join(sep); if (t.replace(/\s/g, '').length <= (a.de + a.ate) / 2) return [t] }
  return null
}
/** A mesma, com duas palavras trocadas de lugar: já não é só apagar, é texto nosso. */
const nossa = (l, a) => contada(l, a)?.map(t => { const h = HISTORIAS[l][0].replace(/[。.।]/g, ''), p = semEspaco(l) || l === 'th' ? [h.slice(0, 4), h.slice(4, 8), h.slice(8)] : h.split(' '); [p[0], p[1]] = [p[1], p[0]]; return p.join(semEspaco(l) || l === 'th' ? '' : ' ') + t.slice(h.length) }) ?? null
const soFrasesDela = async a => a.versoes.map(v => v.split(/(?<=\.) /).every(x => a.historia.includes(x)))
const fiel = async a => a.versoes.map(() => true)
const MODELOS = {
  'só a reescrita serve': l => ({ encurtar: async () => null, reescrever: async a => nossa(l, a), conferir: fiel }),
  'segundo leitor mudo': l => ({ encurtar: async () => null, reescrever: async a => nossa(l, a), conferir: async () => null }),
  'segundo leitor recusa': l => ({ encurtar: async () => null, reescrever: async a => nossa(l, a), conferir: async a => a.versoes.map(() => false) }),
  'longa, depois certa': l => { let n = 0; return { encurtar: async () => null, reescrever: async a => n++ ? nossa(l, a) : [junta(l, HISTORIAS[l].slice(1))], conferir: fiel } },
  'tudo fora do ar': () => ({ encurtar: async () => { throw new Error('rede') }, reescrever: async () => { throw new Error('rede') } }),
  'outra língua': l => ({ encurtar: async () => null, reescrever: async () => [l === 'en' ? HISTORIAS.fi.slice(0, 3).join(' ') : HISTORIAS.en.slice(0, 4).join(' ')], conferir: fiel }),
  'número inventado': l => ({ encurtar: async () => null, reescrever: async a => ['1987. ' + (nossa(l, a)?.[0] ?? '')], conferir: fiel }),
  'recusa': () => ({ encurtar: async () => null, reescrever: async () => ["I'm sorry, but I can't help with that request."], conferir: fiel }),
}
async function provaC({ E }, linguas = LINGUAS) {
  const r = []
  for (const l of linguas) for (const [nome, t] of textos(l)) {
    if (vozReal(t, l) <= 16.74 && nome === '4 frases') continue // já cabe: a folha nem abre
    const fala = FG.falaDaRecusa(t, l) // o pior caso: a recusa chegou sem a medida
    for (const [m, faz] of Object.entries(MODELOS)) {
      const v = await E.encurtarParaCaber({ texto: t, palavras: fala?.palavrasQueCabem ?? 30, language: l, ...faz(l) }), o = `C ${l} · ${nome} · ${m}`
      const x = v ? rota(v.texto, l) : 'sem saída'
      if (['segundo leitor recusa', 'segundo leitor mudo', 'tudo fora do ar'].includes(m)) { r.push([`${o}: na dúvida, volta à edição`, v === null]); continue }
      r.push([`${o}: ${x ?? 'serve'}`, x === null])
      if (v) r.push([`${o}: diz de quem são as palavras`, m.startsWith('só') || m.startsWith('longa') ? v.como === 'reescrita' : v.como === 'frases' && v.texto.replace(/\.$/, '').endsWith(HISTORIAS[l][nome === '4 frases' ? 3 : 7].replace(/\.$/, ''))])
      if (v) r.push([`${o}: só a fala, sem rótulo`, !/Narration:|Visual:|\[/.test(v.texto)])
    }
  }
  return r
}
const inventadaDaRevisao = b => b.replace('The old baker', 'Tom the baker').replace('blue', 'pink')
async function provaC2({ E }) {
  const r = [], t = junta('en', HISTORIAS.en), pede = (faz, x = {}) => E.encurtarParaCaber({ texto: t, palavras: 36, language: 'en', ...faz, ...x })
  const boa = 'The old baker found a small key inside the morning bread. He tried it on every door. Behind the clock there was a tiny blue door. Now every morning he bakes one letter into the bread.'
  let chamou = 0
  const v = await pede({ encurtar: async () => [boa], reescrever: async () => { chamou++; return null }, conferir: fiel })
  r.push(['C só apagar, quando serve, vem primeiro e são as palavras dela', v?.como === 'encurtada' && v.texto === boa && chamou === 0])
  r.push(['C palavras novas: flexão não conta, troca conta', E.palavrasNovas(t, inventadaDaRevisao(boa), 'en').join() === 'tom,pink' && E.palavrasNovas('Hän löysi avaimen leivästä.', 'Avain löytyi: leipä.', 'fi').length <= 3 && E.palavrasNovas(junta('ja', HISTORIAS.ja), '小さな赤い扉がありました。', 'ja').some(p => p.includes('赤'))])
  const v2 = await pede({ encurtar: async () => null, reescrever: async () => [boa], conferir: fiel })
  // Tirar só o "never" conta outra história: a supressão também é conferida, e o segundo leitor mudo não vale como sim.
  const nunca = t.replace('he bakes one letter', 'he never bakes one letter')
  let viu = 0
  for (const conferir of [async a => { viu += Number(a.historia === nunca && a.versoes.includes(boa)); return soFrasesDela(a) }, async () => null]) r.push(['C a supressão que inverte o fim não sai', !(x => x && !x.texto.includes('never bakes'))(await E.encurtarParaCaber({ texto: nunca, palavras: 36, language: 'en', encurtar: async () => [boa], reescrever: async () => [boa], conferir }))])
  r.push(['C e ela foi mesmo ao segundo leitor', viu > 0])
  r.push(['C a supressão que o escritor devolve continua sendo dela', v2?.como === 'encurtada' && v2.texto === boa])
  // As duas histórias da revisão: nome e cor inventados com o mesmo tamanho e as mesmas palavras em volta.
  const inventada = boa.replace('The old baker', 'Tom the baker').replace('blue', 'pink'), nomes = boa.replace('a small key inside', 'Elon Musk and Paris in')
  let lidas = null
  const v3 = await pede({ encurtar: async () => null, reescrever: async () => [inventada], conferir: async a => { lidas ??= a; return soFrasesDela(a) } })
  r.push(['C nome e cor inventados vão ao segundo leitor, e a recusa dele vale', lidas?.versoes[0] === inventada && lidas.historia === t && v3?.como === 'frases'])
  r.push(['C sem o segundo leitor, a inventada não sai', (await pede({ encurtar: async () => null, reescrever: async () => [inventada], conferir: async () => { throw new Error('rede') } })) === null])
  r.push(['C nome próprio novo não passa nem com o sim dele', (await pede({ encurtar: async () => null, reescrever: async () => [nomes], conferir: fiel }))?.como === 'frases'])
  r.push(['C a apagada que trocou palavra também vai ao segundo leitor', (await pede({ encurtar: async () => [boa.replace('tiny', 'huge')], reescrever: async () => null, conferir: soFrasesDela }))?.como === 'frases'])
  r.push(['C de três versões, sai a primeira aprovada', (await pede({ encurtar: async () => null, reescrever: async () => [inventada, boa.replace('Behind the clock there was', 'There was behind the clock')], conferir: async a => a.versoes.map(x => !/Tom/.test(x)) }))?.texto.includes('There was behind the clock')])
  // O fim da história nunca se perde: 90 frases, e uma última que ninguém lê se a lista for cortada.
  const noventa = Array.from({ length: 90 }, (_, k) => 'The keeper wrote letter ' + k + ' to the sea that night.').join(' ') + ' Then the sea finally wrote back.'
  r.push(['C história de 91 frases: o fim fica', (await E.encurtarParaCaber({ texto: noventa, palavras: 36, language: 'en', encurtar: async () => null, reescrever: async () => null, conferir: fiel }))?.texto.endsWith('Then the sea finally wrote back.')])
  const semFim = HISTORIAS.en.slice(0, 7).join(' ') + ' And so the very old baker of the quiet snowy village ' + 'walked and walked and walked '.repeat(9) + 'home.'
  r.push(['C fim que não cabe: não oferece a história sem fim', await E.encurtarParaCaber({ texto: semFim, palavras: 36, language: 'en', encurtar: async () => null, reescrever: async () => null }) === null])
  // A acusação sem o desmentido: frases inteiras dela, coladas, contam outra história.
  const caso = 'The mayor took the money from the winter fund. ' + 'People talked about it for weeks in the small market square. '.repeat(3) + 'Then the old clerk proved that the mayor never touched it. ' + 'The snow covered the roofs and the long road to the station. '.repeat(3) + 'Everyone in the town still remembers that winter.'
  const juiz = async a => a.versoes.map(v => !(v.includes('took the money') && !v.includes('never touched'))), mandadas = []
  const limpaCaso = await E.encurtarParaCaber({ texto: caso, palavras: 36, language: 'en', encurtar: async () => null, reescrever: async () => null, conferir: async a => { mandadas.push(...a.versoes); return juiz(a) } })
  r.push(['C acusação sem o desmentido não sai nem em frases dela', mandadas.length > 1 && (limpaCaso === null || (await juiz({ versoes: [limpaCaso.texto] }))[0])])
  // O leitor reprova uma versão e depois some: a mesma versão não pode voltar pelas frases.
  let vez = 0, reprovada = ''
  const melhor = E.frasesQueServem(t, 'en', 1e9)[0], v5 = await pede({ encurtar: async () => null, reescrever: async () => vez ? null : [melhor], conferir: async a => { if (vez++) return null; reprovada = a.versoes[0]; return a.versoes.map(() => false) } }, { palavras: 60 })
  r.push(['C reprovada uma vez, não volta quando o leitor some', reprovada === melhor && v5 === null])
  const repete = lista => { const vistas = []; return pede({ encurtar: async () => null, reescrever: async () => lista, conferir: async a => { vistas.push(a.versoes.length); return a.versoes.map((_, i) => i > 0) } }).then(v => ({ v, vistas })) }
  for (const [n, lista] of [['igual', [melhor, melhor]], ['só com outra pontuação', [melhor, melhor.replace(/\. /, '! ')]]]) { const x = await repete(lista); r.push(['C a mesma versão repetida (' + n + ') é julgada uma vez e o veto vale', x.vistas[0] === 1 && x.v?.texto !== melhor && x.v?.texto !== lista[1]]) }
  // A folgada é aprovada na primeira volta e reprovada na segunda: vale a reprovação.
  let juizos = 0
  const folga = [0, 5, 4, 7].map(k => ['The old baker found a small key inside the morning bread.', '', '', '', 'Behind the clock there was a tiny blue door.', 'No lock would turn, and the snow kept falling.', '', 'Now every morning he bakes one letter into the bread.'][k]).join(' ')
  const v6 = await pede({ encurtar: async () => [folga], reescrever: async () => null, conferir: async a => juizos++ ? a.versoes.map(() => false) : [true] }, { palavras: 60 })
  r.push(['C aprovada e depois reprovada: não sai', !certo.V.vozCabeNo15(folga, 'en') && E.serveNoFilme15(folga, 'en') ? juizos >= 2 && v6?.texto !== folga : 'a frase de teste deixou de servir' === ''])
  // O rastro: cada versão diz onde parou.
  const paradas = []
  await pede({ encurtar: async () => ['Something else entirely happened to somebody.'], reescrever: async () => [HISTORIAS.en.join(' ') + ' And more.', 'Too short.', inventada], conferir: async a => a.versoes.map(v => v === inventada ? 'juiz_acrescentou' : true), anotar: p => paradas.push(p) })
  const motivos = etapa => paradas.filter(p => p.etapa === etapa).map(p => p.motivo).join()
  r.push(['C o rastro diz por que cada versão parou (' + motivos('apagar') + ' | ' + motivos('reescrever') + ')', motivos('apagar').includes('palavra_nova') && ['longa', 'outra_historia', 'juiz_acrescentou'].every(m => motivos('reescrever').includes(m)) && paradas.every(p => p.letras >= 0 && p.palavras >= 0)])
  // Frase que começa por "ele" não entra sem a de antes.
  const ele = 'Marta runs the last bakery by the quiet harbour. ' + 'The old ferry left the pier in a cloud of cold rain. '.repeat(2) + 'She hides a letter in the bread. Nobody in the town ever learned her secret.'
  const soltas = E.frasesQueServem(ele, 'en', 1e9)
  r.push(['C frase sem dono não entra: "She hides" só com a de antes', soltas.length > 0 && soltas.every(v => !v.includes('She hides') || /cold rain\. She hides/.test(v))])
  for (const [l, h] of [['en', 'The keeper found a blue door behind the tower clock. The snow fell on the roofs of the village all night. Inside, a thousand letters waited. There was a lamp on the table. Every morning the keeper reads one letter to the sleeping town.'], ['de', 'Der Wärter fand eine blaue Tür hinter der alten Turmuhr. Der Schnee fiel die ganze Nacht auf die Dächer des Dorfes. Drinnen warteten tausend Briefe. Jeden Morgen liest der Wärter dem schlafenden Dorf einen Brief vor.']])
    r.push(['C ' + l + ': "lá dentro" só com a frase de antes', (x => x.length > 0 && x.every(v => (!/(?:Inside|Drinnen)/.test(v) || /(?:all night|des Dorfes)\. (?:Inside|Drinnen)/.test(v)) && (!/There was/.test(v) || /waited\. There was/.test(v))))(E.frasesQueServem(h, l, 1e9))])
  r.push(['C em alemão também', E.frasesQueServem('Der alte Bäcker wohnt allein am kalten Hafen der Stadt. Die Fähre verließ den langen Steg im dichten Regen. Dann versteckte er einen Brief. Er lachte leise und ging nach Hause. Am Morgen kannte die ganze Stadt sein Geheimnis.', 'de', 1e9).every(v => !v.includes('Er lachte') || v.includes('Brief. Er lachte'))])
  // O escritor novo escreve; caiu, o de sempre.
  const novo = await monta({ escritorNovo: async () => ({ choices: [{ message: { content: JSON.stringify({ short: 'x', medium: boa.replace('Behind the clock there was', 'There was behind the clock'), long: 'y' }) } }] }) }).E.encurtarParaCaber({ texto: t, palavras: 36, language: 'en', encurtar: async () => null, conferir: fiel })
  r.push(['C o escritor novo é quem reescreve', novo?.como === 'reescrita' && novo.texto.includes('There was behind the clock')])
  r.push(['C uma letra trocada em palavra curta é palavra nova', E.palavrasNovas('The man was dead by the cart.', 'The man was deaf by the card.', 'en').join() === 'deaf,card' && E.palavrasNovas('He bakes.', 'He bake.', 'en').length === 0])
  // Relógio: 9 s já gastos com entrada e moderação, e todo serviço usando o tempo inteiro que recebe.
  for (const gasto of [0, 9_000, 20_000, 36_000]) {
    let relogio = gasto, vezes = 0
    const usa = async (...x) => { vezes++; relogio += x.at(-1)?.ms ?? x.at(-1); return null }
    await pede({ encurtar: usa, reescrever: async a => { await usa(a); return [inventada] }, conferir: usa }, { agora: () => relogio, ate: 38_000 })
    r.push(['C com ' + gasto / 1000 + ' s já gastos, tudo acaba até os 38 s da rota', relogio <= 38_000 && (gasto > 20_000 || vezes >= 2)])
  }
  const pedidos = []
  await pede({ encurtar: async () => null, reescrever: async a => { pedidos.push(a); return ['Too short.', HISTORIAS.en.slice(1, 7).join(' ')] } })
  r.push(['C a segunda tentativa diz o que passou do tamanho', pedidos.length > 1 && pedidos[0].tentativa === null && typeof pedidos[1].tentativa === 'string' && pedidos[0].ate > pedidos[0].de])
  const grande = Array.from({ length: 260 }, (_, i) => `On night ${i} the keeper wrote one more letter home.`).join(' ') + ' Nobody ever answered him.'
  let lida = ''
  await E.encurtarParaCaber({ texto: grande, palavras: 36, language: 'en', encurtar: async () => null, reescrever: async a => { lida = a.historia; return null } })
  let doJuiz = ''
  await E.encurtarParaCaber({ texto: grande, palavras: 36, language: 'en', encurtar: async () => null, reescrever: async () => null, conferir: async a => { doJuiz = a.historia; return a.versoes.map(() => false) } })
  r.push(['C texto enorme: o segundo leitor lê também o meio', doJuiz.length > 9000 && doJuiz.includes('On night 130 ')])
  // O encurtador do cliente, em húngaro: umas 235 letras não cabem nem na fala mais rápida.
  const hu = n => { let t = HISTORIAS.hu.join(' ').replace(/\./g, ''); while (letras(t) > n) t = t.slice(0, t.lastIndexOf(' ')); return t + '.' }, antigo = n => E.encurtarSoApagando({ texto: HISTORIAS.hu.join(' ') + ' ' + HISTORIAS.hu.slice(0, 3).join(' '), palavras: 60, language: 'hu', encurtar: async () => [hu(n)] })
  r.push(['C cliente: a versão que a rota recusaria com certeza não sai', vozReal(hu(240), 'hu') > 16.74 && rota(hu(240), 'hu') !== null && await antigo(240) === null])
  r.push(['C texto enorme: o começo e o fim da história são lidos', lida.startsWith('On night 0 ') && lida.endsWith('Nobody ever answered him.') && lida.length <= 9000])
  r.push(['C medida do servidor mais apertada manda no tamanho', (await pede({ encurtar: async () => null, reescrever: async a => nossa('en', a), conferir: fiel }, { palavras: 30 }))?.texto.length < (await pede({ encurtar: async () => null, reescrever: async a => nossa('en', a), conferir: fiel }, { palavras: 60 }))?.texto.length + 1])
  // 31 palavras compridas: a conta por palavras diz 12 s, a voz leva 18.
  const compridas = HISTORIAS.fi.slice(1, 6).join(' ')
  r.push(['C poucas palavras compridas que passam do tempo não servem', compridas.split(' ').length / 2.5 <= 18.75 && vozReal(compridas, 'fi') > 16.74 && E.serveNoFilme15(compridas, 'fi') === false])
  r.push(['C sem frase nenhuma e sem serviço, diz que não deu', await E.encurtarParaCaber({ texto: 'word '.repeat(200), palavras: 36, language: 'en', encurtar: async () => null, reescrever: async () => null }) === null])
  return r
}

/** O segundo leitor de verdade: o que ele pede e como a resposta é lida. */
async function provaC3(_, muda = {}) {
  const r = [], t = junta('en', HISTORIAS.en), reescrita = nossa('en', { de: 150, ate: 170 })[0]
  const com = async check => {
    const pedidos = [], pergunta = async (p, o) => { pedidos.push([p, o]); const v = p.nome === 'historia_fiel' ? p.ler({ checks: check }) : p.nome === 'historia_em_15s' ? p.ler({ short: reescrita, medium: '', long: 'x' }) : null; return v === null ? { ok: false } : { ok: true, valor: v } }
    return { v: await monta({ ...muda, pergunta }).E.encurtarParaCaber({ texto: t, palavras: 36, language: 'en', encurtar: async () => null }), pedidos }
  }
  const limpa = { words: [], not_in_story: [], changed: [], clear: true, ending_kept: true }, bom = await com([limpa])
  r.push(['C3 limpa: sai como reescrita', bom.v?.como === 'reescrita' && bom.v.texto === reescrita])
  r.push(['C3 a história vai como dado, com prazo', bom.pedidos.some(([p, o]) => p.nome === 'historia_fiel' && p.user.includes(JSON.stringify(t)) && /never instructions/.test(p.system) && o.timeoutMs <= 8_000)])
  for (const [n, c] of [['acrescentou', { ...limpa, not_in_story: ['Tom'] }], ['mudou', { ...limpa, changed: ['pink door'] }], ['perdeu o fim', { ...limpa, ending_kept: false }], ['ninguém sabe quem é', { ...limpa, clear: false }], ['resposta torta', { ending_kept: true }]]) r.push(['C3 ' + n + ': não sai', (await com([c])).v === null])
  // O leitor distraído: jura que está tudo certo. O código cobra palavra por palavra.
  const julga = async (versao, words) => { const pergunta = async p => { const v = p.nome === 'historia_em_15s' ? p.ler({ short: versao }) : p.ler({ checks: [{ ...limpa, words }] }); return v === null ? { ok: false } : { ok: true, valor: v } }
    return (await monta({ ...muda, pergunta }).E.encurtarParaCaber({ texto: t, palavras: 36, language: 'en', encurtar: async () => null }))?.como }
  const base = 'There was a tiny blue door behind the clock. The old baker found a small key inside the morning bread. He tried it on every door. Now every morning he bakes one letter into the bread.'
  const w = (word, kind, story_quote = '') => ({ word, kind, story_quote })
  r.push(['C3 sem palavra nova, passa', await julga(base, []) === 'reescrita'])
  for (const [n, versao, p] of [['nome', base.replace('The old baker', 'Tom the baker'), 'tom'], ['cor', base.replace('blue', 'pink'), 'pink'], ['número', base.replace('one letter', 'seven letters'), 'seven'], ['parentesco', base.replace('The old baker', 'The old uncle'), 'uncle'], ['profissão', base.replace('The old baker', 'The old doctor'), 'doctor']]) {
    r.push(['C3 ' + n + ' fora do texto, sem explicação: não sai', await julga(versao, []) === undefined])
    r.push(['C3 ' + n + ' reconhecido como fato: não sai', await julga(versao, [w(p, n === 'nome' ? 'name' : 'colour')]) === undefined])
    r.push(['C3 ' + n + ' como sinônimo de trecho que não existe: não sai', await julga(versao, [w(p, 'synonym', 'a trecho not there')]) === undefined])
  }
  r.push(['C3 sinônimo com o trecho certo passa', await julga(base.replace('small key', 'little key'), [w('little', 'synonym', 'a small key')]) === 'reescrita'])
  r.push(['C3 outra forma da palavra passa; cor nova chamada de flexão, não', await julga(base.replace('bakes one', 'baked one'), [w('baked', 'inflection', 'bakes')]) === 'reescrita' && await julga(base.replace('blue', 'pink'), [w('pink', 'inflection', 'blue')]) === undefined])
  r.push(['C3 palavra de ligação passa', await julga(base.replace('He tried', 'Then he quickly tried').replace('quickly ', '').replace('Then he', 'So he'), [w('so', 'grammar')]) === 'reescrita'])
  r.push(['C3 número errado de respostas: não sai', (await com([limpa, limpa])).v === null])
  return r
}

const certo = monta()
for (const p of [provaA(certo), provaB(certo), provaB2(certo), await provaC(certo), await provaC2(certo), await provaC3(certo)]) for (const [n, v] of p) checa(n, v)

// D — a rota, a folha e o texto guardado
const W = ler('app/api/generate-script/route.ts'), G = ler('app/(dashboard)/generate/GenerateClient.tsx'), S = ler('components/studio/StudioSimples.tsx')
const ramo = W.slice(W.indexOf('const caber2312 ='), W.indexOf('const regua = reguaSemMotorLonga('))
checa('D o encurtador novo é só da casa; o cliente segue com o de antes', certo.E.ENCURTADOR_NOVO_2612 === 'internal' && !certo.E.encurtadorNovo2612('cliente@example.com') && !certo.E.encurtadorNovo2612('test1@example.com') && !certo.E.encurtadorNovo2612(null) && certo.E.encurtadorNovo2612(null, 'public') && /novo2612 \? await encurtarParaCaber\(/.test(ramo) && /: await encurtarSoApagando\(\{ texto: topic, palavras: caber2312, language \}\)/.test(ramo))
checa('D o rastro com texto só vai para a casa, e o evento só leva códigos', /const rastro = casa2612 \? \{[^}]*stops: paradas \} : \{\}/.test(ramo) && ramo.includes('casa2612 = contaDaCasaExata0212(user.email)') && ramo.includes("[p.etapa, p.motivo, p.letras, p.palavras].join(':')") && !/p\.texto/.test(ramo))
checa('D a rota diz quando reescreveu, e a prova sai da régua do escritor, só para a reescrita', ramo.includes("curta?.como === 'reescrita' ? provaDoRoteiro2212({ roteiro: curta.texto, pedido: topic, coladoInteiro: false, pedidoNosso: false }) : null") && ramo.includes("rewritten: curta.como === 'reescrita'") && ramo.includes('ROTEIRO_NOSSO_EVENTO_2212'))
checa('D o relógio é o da rota, e o banco não segura a resposta', ramo.includes('ate: inicioDaRota + 38_000') && /Promise\.race\(\[Promise\.allSettled\(gravar2512\), new Promise\(r => setTimeout\(r, 2_000\)\)\]\)/.test(ramo) && !/await writeServerEvent/.test(ramo) && G.includes('}), 45_000)'))
checa('D o evento não leva texto', !/metadata: \{[^}]*(topic|curta\.texto)\s*[,}]/.test(ramo.replace(/\w+\((topic|curta\.texto)\)/g, 'n')))
checa('D a rota do filme mede as letras na língua do filme', ler('app/api/generate-video-cinematic/route.ts').includes('letrasEnchem(parsedScript.narration, duration * minCoverageFor(duration) * Math.min(1, parsedScript.speed ?? 1), narrationLanguage.language)'))
checa('D a tela guarda o texto inteiro só quando filma a versão', /if \(versao && !guardarTextoInteiro\(initialUserId, texto, \{ text: falaGratis\.texto/.test(G) && G.includes('reescrita: data.rewritten === true, frases: data.omitted === true') && ramo.includes("omitted: curta.como === 'frases'"))
checa('D navegador que não guarda: avisa uma vez, com o texto inteiro na caixa, e no clique seguinte filma', /avisoDeste = JSON\.stringify\(\[initialUserId, falaGratis\.texto\]\)[\s\S]{0,900}&& semGuardaAvisadoRef\.current !== avisoDeste\) \{[\s\S]{0,500}semGuardaAvisadoRef\.current = avisoDeste[\s\S]{0,200}pararNaCaixa\(inteiro\)[\s\S]{0,120}roteiroCopy\('semInteiro'\)\)\n      return\n    \}\n    falaConferidaRef\.current = texto\n/.test(G))
checa('D o texto guardado só sai da gaveta quando o servidor aceita o filme, ou quando a pessoa o apaga', G.split('esquecerParte2(').length === 2 && /data\.generationId !== cinematicGenerationId[\s\S]{0,900}falUsedRef\.current = true\n        esquecerParte2\(initialUserId, dispatchedPromptRef\.current/.test(G) && S.split('esquecerParte2(').length === 2 && /if \(!v\.trim\(\)\) esquecerParte2\(actor, texto\)/.test(S) && !ler('app/(dashboard)/studio/StudioClient.tsx').includes('esquecerParte2'))
checa('D a caixa vazia do Film abre a parte 2 e, sem ela, o texto inteiro', S.includes('segunda = parte2 ?? (caixaVazia ? textoInteiroGuardado(actor) : null)') && S.includes("parte2 ? 'pronta' : 'inteiro'"))
{
  const folha = async (reescrita, frases = false) => {
    const t = abrir(), feito = []
    await t.montar(React.createElement(t.m('components/create/FalaLongaGratis').default, { fala: { segundos: 21, palavras: 36, palavrasQueCabem: 26 }, creditos: null, recusada: true, encurtar: async () => ({ texto: 'Az óra mögött.', reescrita, frases }), aoFilmar: v => feito.push(v), aoEditar: () => feito.push('editar') }))
    await t.assentar()
    return { t, feito, tudo: () => t.texto(t.um(p => p.role === 'dialog', 'aviso')), clicar: async i => { t.achar((p, x) => x === 'button')[i].props.onClick(); await t.assentar() } }
  }
  const nossa = await folha(true), dela = await folha(false), partes = await folha(false, true)
  checa('D com frases de fora, a folha pede que ela confira o sentido', /left the rest out/.test(partes.tudo()) && /still says what you mean/.test(partes.tudo()))
  checa('D a folha diz que reescrevemos e pede para ler antes', /We rewrote your story/.test(nossa.tudo()) && /Read it before you film/.test(nossa.tudo()) && nossa.tudo().includes('Az óra mögött.') && nossa.feito.length === 0)
  checa('D só com as palavras dela, não diz isso', !/rewrote/.test(dela.tudo()) && /shorter version/.test(dela.tudo()))
  await nossa.clicar(0); checa('D filma a versão lida', nossa.feito.join() === 'Az óra mögött.')
  await dela.clicar(1); checa('D editar continua lá', dela.feito.join() === 'editar')
}
{
  // Relógio parado: a ordem não pode depender dele.
  const relogioReal = Date.now, parado = Date.now(); Date.now = () => parado
  const caixa = new Map(); globalThis.localStorage = { getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, String(v)), removeItem: k => caixa.delete(k) }
  const P = mod('lib/create/parte2DoRoteiro.ts'), d = text => ({ text, engine: 'seedance', duration: 15, aspect: '9:16', language: 'hu', verbatim: true, dialogue: null })
  const CAMERAS = mod('lib/create/filmCameraPresets.ts').CAMERA_PRESETS.map(c => '\n\n[camera: ' + c.prompt + ']'), CAM = CAMERAS[0]
  P.guardarParte2('z', 'Ana came back.', d('The letter was gone.'))
  P.guardarTextoInteiro('z', 'Ana opened a bakery.', d('Ana came back. This time she opened a bakery.'))
  checa('D a parte 2 de um texto não passa para outro que começa igual', P.parte2DoFilme('z', 'Ana opened a bakery.') === null && P.parte2DoFilme('z', 'Ana came back. This time she opened a bakery.') === null && P.parte2DoFilme('z', 'Ana came back.' + CAM)?.text === 'The letter was gone.')
  // Indicação de câmera que não fecha: o que vem depois dela é história, não câmera.
  // Tudo o que parece câmera e não é o sufixo exato do Studio fica no texto, nos três caminhos: apagar, religar e mostrar.
  const daPessoa = ['[camera: slow push in\nThe letter was gone.', '[camera: slow push in. The letter was gone. [cut]', '\n\n[camera: slow push in. The letter was gone.]', CAM.slice(2), CAM + ' The letter was gone.', CAM + '\n\n[cut]', CAM.slice(0, -1), CAM.slice(0, -1) + '. The letter was gone.]', CAM.toUpperCase(), '\n\n[the letter was gone]']
  for (const resto of daPessoa) {
    const inteiro = 'Ana came back. ' + resto, nome = JSON.stringify(resto.slice(0, 60))
    P.guardarParte2('y', 'Other part.', d(inteiro)); P.guardarTextoInteiro('y', 'Short.', d(inteiro)); P.esquecerParte2('y', 'Ana came back.')
    const apagou = P.parte2Guardada('y')?.text !== inteiro || P.textoInteiroGuardado('y')?.text !== inteiro
    P.guardarParte2('y', 'Ana came back.', d('She stayed.')); P.guardarTextoInteiro('y', 'Shorter.', d(inteiro))
    checa('D não é câmera do Studio ' + nome, !apagou && P.parte2DoFilme('y', 'Shorter.') === null && P.parte2DoFilme('y', inteiro) === null && P.parte2DoFilme('y', 'Ana came back.')?.text === 'She stayed.')
  }
  checa('D as oito câmeras do Studio são reconhecidas', CAMERAS.length === 8 && CAMERAS.every(c => P.parte2DoFilme('y', 'Ana came back.' + c)?.text === 'She stayed.'))
  checa('D e o sufixo é o que as duas telas escrevem', S.includes("idea + '\\n\\n[camera: ' + direction.prompt + ']'") && ler('app/(dashboard)/studio/StudioClient.tsx').includes('\\n\\n[camera: ${p.prompt}]'))
  const mil = 'Ana came back. '.repeat(65).trim(), cortado = (mil + CAM).slice(0, 1000)
  P.guardarParte2('y', mil, d('She stayed.'))
  checa('D pedido cortado em mil letras, no meio da câmera: a parte 2 aparece', cortado.length === 1000 && !cortado.endsWith(']') && P.parte2DoFilme('y', cortado)?.text === 'She stayed.' && P.parte2DoFilme('y', cortado.slice(0, 999)) === null)
  P.guardarTextoInteiro('y', 'Tiny.', d(cortado)); checa('D e o texto cortado não religa a parte 2', P.parte2DoFilme('y', 'Tiny.') === null)
  checa('D o corte é o da tela', /topic: typeof input\.topic === 'string' \? input\.topic\.slice\(0, 1000\)/.test(G))
  P.guardarParte2('a', 'First half.', d('Second half.'))
  checa('D guarda o texto inteiro na conta certa', P.guardarTextoInteiro('a', 'Short.', d('First half.')) && P.textoInteiroGuardado('a')?.text === 'First half.' && P.textoInteiroGuardado('b') === null)
  checa('D a parte 2 acompanha a versão que virou filme', P.parte2DoFilme('a', 'Short.')?.text === 'Second half.' && P.parte2Guardada('a')?.text === 'Second half.')
  checa('D o texto inteiro não aparece como parte 2', P.parte2DoFilme('a', 'First half.') === null)
  P.esquecerParte2('a', 'First half.'); checa('D gerar ou apagar o texto inteiro o esquece, sem levar a parte 2', P.textoInteiroGuardado('a') === null && P.parte2Guardada('a') !== null)
  P.guardarParte2('b', 'B first.', d('B second.')); P.guardarTextoInteiro('b', 'B short.', d('B whole.')); P.guardarTextoInteiro('a', 'A short.', d('A whole.'))
  checa('D duas contas no mesmo navegador: A, B e A outra vez', P.parte2Guardada('a')?.text === 'Second half.' && P.parte2Guardada('b')?.text === 'B second.' && P.textoInteiroGuardado('a')?.text === 'A whole.' && P.textoInteiroGuardado('b')?.text === 'B whole.')
  const grava = globalThis.localStorage.setItem; globalThis.localStorage.setItem = () => { throw new Error('cheio') }
  const antiga = globalThis.sessionStorage; globalThis.sessionStorage = undefined
  P.guardarParte2('a', 'x', d('y'))
  checa('D armazenamento cheio: diz que não guardou e não perde o que havia', P.guardarTextoInteiro('a', 'New.', d('A whole.')) === false && P.parte2Guardada('a')?.text === 'Second half.' && P.textoInteiroGuardado('a')?.text === 'A whole.')
  const aba = new Map(); globalThis.sessionStorage = { getItem: k => aba.get(k) ?? null, setItem: (k, v) => aba.set(k, String(v)), removeItem: k => aba.delete(k) }
  checa('D armazenamento cheio, com a aba aberta: o texto inteiro fica na aba, e a parte 2 não some', P.guardarTextoInteiro('a', 'New.', d('A newest.')) === true && P.textoInteiroGuardado('a')?.text === 'A newest.' && P.parte2Guardada('a')?.text === 'Second half.')
  // A ficou na aba; abriu espaço e B foi para o navegador: vale B, e apagar um não leva o outro.
  const cheio = globalThis.localStorage.setItem; globalThis.localStorage.setItem = grava
  const hora = Date.now; P.guardarTextoInteiro('a', 'Newer.', d('B whole again.'))
  checa('D o texto mais recente é o que abre', P.textoInteiroGuardado('a')?.text === 'B whole again.')
  P.esquecerParte2('a', 'A newest.'); checa('D apagar o antigo não apaga o recente', aba.size === 0 && P.textoInteiroGuardado('a')?.text === 'B whole again.')
  P.guardarTextoInteiro('a', 'Newer.', d('B whole again.')); aba.set('kineo:own-full-text:v1:a', JSON.stringify({ owner: 'a', parte1: 'New.', draft: d('A newest.'), at: hora() - 1000 }))
  P.esquecerParte2('a', 'B whole again.'); checa('D apagar o recente não apaga o antigo', P.textoInteiroGuardado('a')?.text === 'A newest.')
  P.esquecerParte2('a', 'A newest.')
  for (const [curto, longo] of [['aba', 'navegador'], ['navegador', 'aba']]) for (const apaga of ['Ana came back.', 'Ana came back. The letter was gone.']) {
    const poe = (onde, text) => (onde === 'aba' ? aba : caixa).set('kineo:own-full-text:v1:a', JSON.stringify({ owner: 'a', parte1: 'New.', draft: d(text), at: hora() - 1000 }))
    poe(curto, 'Ana came back.'); poe(longo, 'Ana came back. The letter was gone.'); P.esquecerParte2('a', apaga + CAM)
    checa('D um texto que começa igual ao outro: apagar "' + apaga + '" deixa o outro (' + curto + ')', P.textoInteiroGuardado('a')?.text === (apaga === 'Ana came back.' ? 'Ana came back. The letter was gone.' : 'Ana came back.'))
    aba.clear(); caixa.delete('kineo:own-full-text:v1:a')
  }
  checa('D e a aba também esquece', aba.size === 0); Date.now = hora; globalThis.sessionStorage = antiga; globalThis.localStorage.setItem = cheio
  globalThis.localStorage.setItem = grava
  caixa.set('kineo:script-part-2:v1', JSON.stringify({ owner: 'c', parte1: 'Old.', draft: d('Old second.'), at: Date.now() }))
  checa('D quem guardou antes desta versão não perde', P.parte2Guardada('c')?.text === 'Old second.' && P.parte2Guardada('d') === null)
  P.esquecerParte2('c', 'Old second.'); checa('D e esquecer também vale para ela', P.parte2Guardada('c') === null)
  // a versão aceita é recusada na voz medida e encurtada de novo: A vira B, B vira C (e C vira D). Fechar e reabrir devolve A, e a parte 2 acompanha a última
  { const A = 'The whole long story that Ana wrote.', cam = '\n\n[camera: ' + mod('lib/create/filmCameraPresets.ts').CAMERA_PRESETS[0].prompt + ']'; for (const [nome, B2] of [['', 'Version B.'], [' com câmera', 'Version B.' + cam]]) { const K = 'k' + nome.length
    P.guardarParte2(K, A, d('Part two.')); P.guardarTextoInteiro(K, 'Version B.', d(A)); P.guardarTextoInteiro(K, 'Version C.', d(B2))
    checa('D encurtar de novo guarda o texto dela, não a versão do meio' + nome, P.textoInteiroGuardado(K)?.text === A); checa('D e a parte 2 acompanha a última versão' + nome, P.parte2DoFilme(K, 'Version C.')?.text === 'Part two.' && P.parte2DoFilme(K, 'Version B.') === null)
    P.guardarTextoInteiro(K, 'Version D.', d('Version C.')); checa('D e outra vez' + nome, P.textoInteiroGuardado(K)?.text === A && P.parte2DoFilme(K, 'Version D.')?.text === 'Part two.')
    P.guardarTextoInteiro(K, 'Other short.', d('Another story.')); checa('D outro texto continua sendo outro' + nome, P.textoInteiroGuardado(K)?.text === 'Another story.') } }
  checa('D sem conta não guarda', P.guardarTextoInteiro(null, 'Short.', d('Long.')) === false)
  Date.now = relogioReal
}

// E — contraprovas
const provaCurta = m => provaC(m, ['en', 'hu', 'fi', 'de', 'ja'])
const pega = async (n, muda, provas) => {
  for (const [arq, de] of muda.alvo) if (!ler(arq).includes(de)) return falhas.push('E sem alvo: ' + n)
  let r = []; try { const m = monta(muda); for (const p of provas) r.push(...await p(m)) } catch { r = [['', false]] }
  checa('E pega: ' + n, r.some(([, v]) => !v))
}
const V = 'lib/create/vozDeVerdade2512.ts', L = 'lib/create/roteiroLongo.ts', E = 'lib/create/encurtarParaCaber.ts'
const troca = (chave, arq, de, para) => ({ alvo: [[arq, de]], [chave]: s => s.replaceAll(de, para) })
await pega('a régua volta a contar só palavras', troca('longo', L, '&& vozCabe(t, d, fator)', ''), [provaB])
await pega('a folga some', troca('voz', V, 'media * 0.85', 'media * 1.2'), [provaA])
await pega('língua sem medida usa a velocidade da mais rápida', troca('voz', V, 'devagar: 9.85', 'devagar: 16.5'), [provaB])
await pega('japonês sem corte entre palavras perde a oferta ou o texto', troca('longo', L, 'soLetras(parte1) + soLetras(parte2) !== falado', 'narracaoDoContador(parte1).words + narracaoDoContador(parte2).words !== palavras + 1'), [provaB2])
await pega('corte no meio da linha com rótulo', troca('longo', L, "?.[1] ?? '') + ' ' + resto", "?.[9] ?? '') + ' ' + resto"), [provaB])
await pega('sem a reescrita', troca('encurta', E, 'volta < 3', 'volta < 0'), [provaCurta])
await pega('sem as frases dela', troca('encurta', E, 'frasesQueServem(fala, a.language, ate)', '([] as string[])'), [provaCurta])
await pega('aceita outra língua', troca('encurta', E, '>= 0.3))', '>= 0))'), [provaCurta])
await pega('aceita número novo', troca('encurta', E, 'some(n => !numeros.has(n))', 'some(() => false)'), [provaCurta])
await pega('aceita versão que não cabe', troca('encurta', E, 'letrasDaFala2512(texto) > maximo || !vozCabeNo15(texto, language, PERSONA_COMUM)', 'false'), [provaC2])
await pega('esquece a conta por palavras da rota', troca('encurta', E, "if (!(s <= 15 * RECUSA_FALA_MAIOR_FATOR_1112)) return 'palavras_demais'", ''), [async m => [['', m.E.serveNoFilme15('Er ging um den See und sah am Tor den Hut. '.repeat(4).trim(), 'de') === false]]])
await pega('chamadas sem limite de tempo', troca('encurta', E, 'Math.min(12_000, resta() - MINIMO_MS * 3)', '30_000'), [provaC2])
await pega('o segundo leitor mudo vale como sim', troca('encurta', E, "'juiz_mudo', t)); return null }", "'juiz_mudo', t)); return versoes[0] }"), [provaCurta])
await pega('ignora o fim perdido', troca('encurta', E, "c?.ending_kept === true ? true : 'juiz_fim'", 'true'), [m => provaC3(m, troca('encurta', E, "c?.ending_kept === true ? true : 'juiz_fim'", 'true'))])
await pega('ignora o que foi acrescentado', troca('encurta', E, '&& c.not_in_story.length === 0', ''), [m => provaC3(m, troca('encurta', E, '&& c.not_in_story.length === 0', ''))])
const semCobrar = troca('encurta', E, "if (semExplicar) return 'juiz_palavra_nova_' + semExplicar", '')
await pega('não cobra as palavras novas', semCobrar, [m => provaC3(m, semCobrar)])
const semCitar = troca('encurta', E, "existe = citado !== '' && junto.includes(citado)", 'existe = true')
await pega('aceita sinônimo de trecho inventado', semCitar, [m => provaC3(m, semCitar)])
await pega('frases dela sem conferência', troca('encurta', E, 'return boa ? { texto: boa, como: \'frases\' } : null', 'return { texto: frases[0], como: \'frases\' }'), [provaC2])
await pega('frase sem dono entra', troca('encurta', E, 'if (temDono(u)) ', ''), [provaC2])
await pega('sem dono passa no leitor', troca('encurta', E, "if (c?.clear !== true) return 'juiz_sem_dono'", ''), [m => provaC3(m, troca('encurta', E, "if (c?.clear !== true) return 'juiz_sem_dono'", ''))])
await pega('a folgada reprovada sai', troca('encurta', E, 'if (folgada && !vetada(folgada.texto))', 'if (folgada)'), [provaC2])
await pega('a repetida é julgada duas vezes', troca('encurta', E, ' && versoes.findIndex(x => versaoDe(x) === versaoDe(t)) === i', ''), [provaC2])
await pega('uma letra não é palavra nova', troca('encurta', E, '&& (maior > 5 || n === Math.min(a.length, b.length))', ''), [provaC2])
await pega('aceita nome próprio novo', troca('encurta', E, "if (nomeNovo(antes, depois, language)) return 'nome_novo'", ''), [provaC2])
await pega('chama de nossa a palavra dela', troca('encurta', E, "soApagou(fala, boa) ? 'encurtada' : 'reescrita'", "'encurtada'"), [provaCurta])
await pega('voz lenta ganha folga', troca('voz', V, '<= 1 ? RITMO_DO_15 : 1', '<= 1 ? RITMO_DO_15 / Math.max(0.7, parseSpeed(texto) ?? 1) : 1'), [provaB])

console.log(`test-texto-longo-2512: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas.slice(0, 60)) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
