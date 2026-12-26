// KINEO-LINGUA-DA-IDEIA-2612 — guardião sem rede: o filme sai na língua em que a pessoa escreveu. As frases são inventadas.
// A · o leitor acerta 23 línguas do catálogo em frase curta; B · texto em inglês com nome, título ou fala em outra língua continua inglês;
// C · a porta (linguaDoRoteiro) e quem pede inglês na própria língua; D · a linha do escritor, tirada da rota e executada; E · a voz; F · o endereço que a tela monta; G · as telas.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const LEITOR = 'lib/linguaDoTexto2612.ts', ROTA = 'app/api/generate-script/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const fonte = (rel) => lf(fs.readFileSync(rel, 'utf8'))
const abre = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, t) => (troca?.[rel] ? troca[rel](lf(t)) : t) })

const FRASES = {
  es: ['Cada mañana el viejo guardián del faro encuentra una carta en una botella, y su nombre está siempre en el sobre.', 'Un niño descubre que su perro habla cuando nadie más está en la casa.', 'El misterio de las catacumbas'],
  it: ['Ogni mattina il vecchio guardiano del faro trova una lettera in una bottiglia, e sulla busta c’è sempre il suo nome.', 'Un bambino scopre che il suo cane parla quando non c’è nessuno in casa.', 'Il segreto della casa sul lago'],
  pt: ['Toda manhã o velho faroleiro encontra uma carta dentro de uma garrafa, e o nome dele está sempre no envelope.', 'Um menino descobre que o cachorro fala quando não há mais ninguém em casa.'],
  fr: ['Chaque matin, le vieux gardien du phare trouve une lettre dans une bouteille, et son nom est toujours sur l’enveloppe.', 'Un garçon découvre que son chien parle quand il n’y a personne dans la maison.'],
  de: ['Jeden Morgen findet der alte Leuchtturmwärter einen Brief in einer Flasche, und auf dem Umschlag steht immer sein Name.', 'Ein Junge merkt, dass sein Hund spricht, wenn sonst niemand im Haus ist.'],
  nl: ['Een oude vuurtorenwachter vindt elke ochtend een brief in een fles, en op de envelop staat altijd zijn naam.', 'Een jongen ontdekt dat zijn hond praat als er niemand anders in het huis is.'],
  af: ['Elke oggend vind die ou vuurtoringwagter ’n brief in ’n bottel, en sy naam staan altyd op die koevert.', 'Die seun hoor hoe sy hond praat wanneer daar niemand anders in die huis is nie.'],
  sv: ['Varje morgon hittar den gamla fyrvaktaren ett brev i en flaska, och på kuvertet står alltid hans namn.', 'En pojke upptäcker att hans hund pratar när det inte är någon annan i huset.'],
  no: ['Hver morgen finner den gamle fyrvokteren et brev i en flaske, og på konvolutten står alltid navnet hans.', 'En gutt oppdager at hunden hans snakker når det ikke er noen andre i huset etter skolen.'],
  da: ['Hver morgen finder den gamle fyrpasser et brev i en flaske, og på kuverten står altid hans navn. Det bliver aldrig for sent.', 'En dreng opdager, at hans hund taler, når der ikke er nogen andre i huset efter skole.'],
  fi: ['Joka aamu vanha majakanvartija löytää kirjeen pullosta, ja kuoressa on aina hänen nimensä. Tänään niitä oli kaksi.', 'Poika huomaa, että hänen koiransa puhuu, kun talossa ei ole ketään muuta.'],
  hu: ['Az öreg világítótorony-őr minden reggel levelet talál egy palackban, és a borítékon mindig az ő neve áll.', 'Egy fiú rájön, hogy a kutyája beszél, amikor senki más nincs a házban.'],
  pl: ['Stary latarnik znajduje każdego ranka list w butelce, a na kopercie jest zawsze jego imię.', 'Chłopiec odkrywa, że jego pies mówi, gdy w domu nie ma nikogo innego.'],
  cs: ['Starý strážce majáku najde každé ráno dopis v lahvi a na obálce je vždy jeho jméno.', 'Chlapec zjistí, že jeho pes mluví, když v domě není nikdo jiný.'],
  hr: ['Stari svjetioničar svako jutro pronađe pismo u boci, a na omotnici je uvijek njegovo ime.', 'Dječak otkrije da njegov pas govori kad u kući nema nikoga drugog.'],
  ro: ['În fiecare dimineață, bătrânul paznic al farului găsește o scrisoare într-o sticlă, iar pe plic este mereu numele lui.', 'Un băiat descoperă că câinele lui vorbește când nu mai este nimeni în casă.'],
  tr: ['Yaşlı deniz feneri bekçisi her sabah şişenin içinde bir mektup buluyor ve zarfın üstünde hep kendi adı var.', 'Bir çocuk, evde başka kimse yokken köpeğinin konuştuğunu keşfeder.'],
  id: ['Setiap pagi penjaga mercusuar tua menemukan surat di dalam botol, dan namanya selalu tertulis di amplop itu.', 'Seorang anak menemukan bahwa anjingnya bisa bicara ketika tidak ada orang di rumah itu.'],
  vi: ['Mỗi buổi sáng người gác đèn biển già tìm thấy một lá thư trong chai, và trên phong bì luôn có tên của ông.'],
}
const INGLES = [
  'A lighthouse keeper finds a letter in a bottle every morning, and it is addressed to him by name.',
  'The legend of La Llorona, the weeping woman of Mexico, and the river where she lost her children.',
  'Día de los Muertos: why Mexico celebrates death with music, candles and orange flowers every November.',
  'Make a short about the Autobahn. The driver says: "Ich habe keine Angst, ich fahre nach Hause." Then he smiles.',
  'Los Angeles wildfires', 'La La Land', 'El Dorado explained', 'La casa de papel', 'La Llorona', 'Top 10 exercises', 'Mobile Loan Signing Agent',
  'THE DAY THE OCEAN STOPPED Cinematic horror, 60 seconds. Format: 9:16 vertical. Style: photoreal, 8K, moody. Scene 1: a beach, no waves. Scene 2: a child points. Scene 3: silence. Scene 4: a wall of water, slow zoom. Voice: deep male. Music: low drone.',
  'Create a funny 15-second cartoon. The boss shouts at the worker: "Neden geç kaldın? Bu ne? Benim çayım nerede?" The worker says: "Ben her zaman böyleyim, ne var?" Then they dance and the office claps.',
  'The Magic Pencil. Un niño dibuja una puerta en la pared y la puerta se abre hacia el mar; el niño cruza y encuentra a su abuelo con los peces. The door is always open for them.',
  'Raja sal mein ek baar aata hai, sal mein ek baar jaata hai, sal bhar sab intezaar karte hain, sal khatam.',
  'Crime series ranking: Narcos, Ozark, El Chapo, La Casa de Papel, Los Soprano, Breaking Bad, Better Call Saul, Peaky Blinders, Gomorra, Fauda, Snowfall, Top Boy, Mindhunter, Dexter, Godless, Bosch.',
  'Dragon story video in Hinglish. Goku: "Main haar nahi maanunga!" Ek din woh wapas aata hai aur sab dekhte hain.',
]
/** A linha da rota que decide a língua do roteiro, executada com o pedido de mentira. */
function linguaNoEscritor(rota, mods) {
  const m = /const pedida2612 = ([^\n]*?) \/\/[^\n]*\n\s*const language: Language = ([^\n]*)\n/u.exec(rota)
  if (!m) return null
  return (body, topic) => new Function('narrationLanguage', 'lerVoiceMode', 'linguaDoRoteiro', 'body', 'topic', `const pedida2612 = ${m[1]}; return ${m[2]}`)(mods.T.narrationLanguage, mods.V.lerVoiceMode, mods.R.linguaDoRoteiro, body, topic)
}
function checagens(troca, telas) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const ld = abre(troca), D = ld('@/lib/linguaDoTexto2612.ts'), T = ld('@/lib/textLanguage.ts'), R = ld('@/lib/linguaDoRoteiro.ts'), V = ld('@/lib/cinematic/escritorDeDialogo2511.ts'), P = ld('@/lib/linguaPelaEscrita3011.ts'), S = ld('@/lib/growth/studioSimples.ts')
  // A
  for (const [l, ts] of Object.entries(FRASES)) for (const t of ts) ok(D.linguaDoTexto2612(t) === l, `A ${l} virou ${D.linguaDoTexto2612(t)}: ${t.slice(0, 50)}`)
  // B
  for (const t of INGLES) ok(D.linguaDoTexto2612(t) === null, `B inglês virou ${D.linguaDoTexto2612(t)}: ${t.slice(0, 50)}`)
  ok(D.linguaDoTexto2612('') === null && D.linguaDoTexto2612(null) === null && D.linguaDoTexto2612('dikker') === null, 'B vazio ou uma palavra')
  // C
  const L = (texto, x = {}) => R.linguaDoRoteiro({ hint: 'en', texto, motor: 'seedance', ...x })
  for (const [l, ts] of Object.entries(FRASES)) ok(L(ts[0]).language === l && L(ts[0]).trocou, `C a porta não leva ${l}`)
  ok(L(FRASES.de[0], { motor: 'hollywood' }).language === 'en' && L(FRASES.es[0], { motor: 'hollywood' }).language === 'es', 'C motor de voz própria só fala en, pt e es')
  ok(L(FRASES.de[0], { explicita: true }).language === 'en', 'C a escolha da pessoa vence')
  for (const t of [
    'Erstelle ein Video über einen alten Leuchtturmwärter und seinen Hund. Der Erzähler spricht auf Englisch.', 'Erstelle einen Kurzfilm über die Titanic und den letzten Brief des Kapitäns. Sprache: Englisch.',
    'Crée une vidéo sur un gardien de phare et son chien, avec une narration en anglais et une musique douce.', 'Crea un video su un vecchio guardiano del faro e il suo cane, con la voce in inglese e una musica dolce.',
    'Maak een korte video over een oude vuurtorenwachter en zijn hond, met een stem in het Engels en zachte muziek.', 'Stwórz krótki film o starym latarniku i jego psie, z narracją po angielsku i spokojną muzyką w tle.',
    'Yaşlı bir deniz feneri bekçisi ve köpeği hakkında bir video yap. İngilizce seslendirme olsun ve müzik yumuşak olsun.', 'Crie um vídeo em inglês sobre a história de um menino que perdeu o cachorro na praia e depois encontrou.',
  ]) ok(L(t).language === 'en' && L(t).origem === 'nomeada_no_pedido', `C pediu inglês e virou ${L(t).language}: ${t.slice(0, 40)}`)
  ok(L('Eine Frau trifft am Bahnhof einen Fremden, der aus England kommt und kein Wort Deutsch versteht. Sie zeigt ihm den Weg nach Hause.').language === 'de', 'C o inglês da história não é pedido')
  ok(L('Un soldat anglais trouve une lettre dans la neige et marche toute la nuit pour la rendre à la femme qui l’attend.').language === 'fr', 'C o soldado inglês não é pedido')
  // D
  const escritor = linguaNoEscritor(telas.rota, { T, V, R })
  ok(!!escritor, 'D a linha do escritor mudou de forma')
  if (escritor) {
    ok(escritor({ language: 'en', engine: 'cinematic_ai' }, FRASES.de[0]) === 'de' && escritor({ engine: 'cinematic_ai' }, FRASES.tr[0]) === 'tr', 'D o padrão da tela venceu a língua da ideia')
    ok(escritor({ language: 'en', language_chosen: true, engine: 'cinematic_ai' }, FRASES.de[0]) === 'en', 'D o inglês escolhido não valeu')
    ok(escritor({ language: 'en', voice_mode: 'characters', engine: 'cinematic_ai' }, FRASES.de[0]) === 'en', 'D a fala dos personagens saiu do inglês')
    ok(escritor({ language: 'es', engine: 'cinematic_ai' }, INGLES[0]) === 'es' && escritor({ language: 'en', engine: 'cinematic_ai' }, INGLES[0]) === 'en', 'D a língua pedida ou o inglês mudou')
    ok(escritor({ language: 'en', engine: 'hollywood' }, FRASES.de[0]) === 'en', 'D motor de voz própria recebeu alemão')
  }
  // E · os marcadores em inglês do roteiro não contam
  const roteiro = `HOOK (0-2s): [Pexels: old man walking on the beach at sunset with his dog and the waves] ${FRASES.es[0]}\n\nPAYOFF: [Pexels: footprints in the sand and the waves washing them away at night] Hoy eran dos.`
  ok(T.resolveNarrationLanguage('en', roteiro).language === 'es' && P.linguaDaNarracao('en', roteiro, true).language === 'es', 'E a voz não leu o roteiro em espanhol')
  ok(P.linguaDaNarracao('en', `HOOK: [Pexels: starry sky] ${FRASES.af[0]}`, true).language === 'af', 'E africâner virou outra língua na voz')
  ok(T.resolveNarrationLanguage('es', FRASES.de[0]).language === 'es', 'E a língua pedida mudou')
  // F
  const url = (lingua, texto, x = {}) => new URL(S.pedidoDoStudioSimples({ motor: 'seedance', texto, duracao: 15, formato: '9:16', lingua, palavraPorPalavra: false, campanha: 'c', ...x }), 'https://x.test').searchParams
  ok(url('auto', FRASES.tr[0]).get('language') === 'tr' && url('auto', FRASES.it[1]).get('language') === 'it' && !url('auto', FRASES.it[1]).has('language_chosen'), 'F o endereço não leva a língua do texto')
  ok(!url('en', FRASES.de[0], { inglesEscolhido: true }).has('language') && url('en', FRASES.de[0], { inglesEscolhido: true }).get('language_chosen') === '1', 'F o inglês escolhido não viaja')
  ok(!url('en', INGLES[0], { inglesEscolhido: true }).has('language_chosen') && !url('en', FRASES.de[0]).has('language_chosen'), 'F marca sem precisar')
  // G
  ok(telas.caixa.includes("const inglesPadrao = (l: string) => l === 'en' && !linguaTocada.current && !dialoguePreset && effectiveVoice !== 'characters'") && telas.caixa.includes('|| inglesPadrao(lingua)\n') && telas.caixa.includes("&& !inglesPadrao(f.lingua) &&") && telas.caixa.includes('inglesEscolhido: linguaTocada.current,'), 'G a caixa trata o inglês padrão como escolha')
  ok(telas.studio.includes("else if (linguaTocadaRef.current) q.set('language_chosen', '1')"), 'G o Studio completo não diz que a pessoa escolheu inglês')
  ok(telas.gera.includes("searchParams.get('language_chosen') === '1' ? { language_chosen: true } : {}") && telas.gera.split('...inglesEscolhido2612,').length === 3, 'G a tela de criação não passa a escolha ao escritor')
  return f
}
const telas = { rota: fonte(ROTA), caixa: fonte('components/studio/StudioSimples.tsx'), studio: fonte('app/(dashboard)/studio/StudioClient.tsx'), gera: fonte('app/(dashboard)/generate/GenerateClient.tsx') }
const base = checagens(null, telas)
if (base.length) { console.error('FALHOU\n' + base.join('\n')); process.exit(1) }
const mut = (rel, de, para) => ({ [rel]: (t) => { if (t.split(de).length !== 2) throw new Error('mutante não aplicou: ' + de.slice(0, 60)); return t.replace(de, () => para) } })
const MUTANTES = [
  ['desligado', mut(LEITOR, "ModoLinguaDaIdeia2612 = 'public'", "ModoLinguaDaIdeia2612 = 'off'")],
  ['toda palavra vale 1', mut(LEITOR, 'pontos[l] += 1 / donas.length', 'pontos[l] += 1')],
  ['o inglês claro não manda', mut(LEITOR, 'pontos[a] < pontos.en * 3 || inglesas > palavras.length * 0.3 || ', '')],
  ['sem as três provas', mut(LEITOR, ' || achadas[a].size < 3) return null', ') return null')],
  ['sem o peso mínimo por palavra', mut(LEITOR, ' && pontos[a] >= palavras.length * 0.08', '')],
  ['os marcadores contam', mut(LEITOR, "  .replace(/\\[[^\\]]*\\]/gu, ' ')\n", '')],
  ['a frase curta não vale', mut(LEITOR, 'if (palavras.length < 8) return inglesas === 0', 'if (palavras.length < 8) return false && inglesas === 0')],
  ['letra própria não é prova', mut(LEITOR, 'if (linguas.length === 1) achadas[l].add(w)', 'if (false) achadas[l].add(w)')],
  ['quem pede inglês não é ouvido', mut('lib/linguaDoRoteiro.ts', "pedeIngles2612(t) ? 'en' : null", 'null')],
  ['a voz não usa o leitor', mut('lib/textLanguage.ts', '  if (lida2612) return {', '  if (false && lida2612) return {')],
]
let vivos = 0
for (const [nome, troca] of MUTANTES) { let f; try { f = checagens(troca, telas) } catch (e) { f = String(e?.message).includes('não aplicou') ? [] : ['erro'] } if (!f.length) { vivos++; console.error('MUTANTE VIVO: ' + nome) } }
for (const [nome, de, para] of [['a rota ignora a escolha', ' && body.language_chosen !== true', ''], ['a rota mexe na fala dos personagens', " && lerVoiceMode(body.voice_mode) !== 'characters'", ''], ['a rota não lê a ideia', "linguaDoRoteiro({ hint: 'en', texto: topic, motor: body.engine }).language", "'en'"]]) {
  const rota = telas.rota.replace(de, () => para)
  if (rota === telas.rota || !checagens(null, { ...telas, rota }).length) { vivos++; console.error('MUTANTE VIVO: ' + nome) }
}
if (vivos) { console.error(`FALHOU: ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`ok: língua da ideia (${Object.values(FRASES).flat().length} frases em ${Object.keys(FRASES).length} línguas, ${INGLES.length} em inglês, ${MUTANTES.length + 3} contraprovas reprovadas)`)
