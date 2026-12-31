// KINEO-LINGUA-DA-IDEIA-2612 — guardião sem rede: o filme sai na língua em que a pessoa escreveu. As frases são inventadas.
// A · o leitor em 20 línguas do catálogo; B · inglês com nome, título ou fala em outra língua continua inglês; C · a porta (linguaDoRoteiro), quem pede inglês na
// própria língua e "in Spanish class"; D · a linha do escritor, tirada da rota e executada, com a pergunta ao modelo só na dúvida; E · a voz; F · o endereço da tela; G · as telas.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const LEITOR = 'lib/linguaDoTexto2612.ts', DUVIDA = 'lib/linguaNaDuvida2612.ts', ROTA = 'app/api/generate-script/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), fonte = (rel) => lf(fs.readFileSync(rel, 'utf8'))
const abre = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, t) => (troca?.[rel] ? troca[rel](lf(t)) : t) })

const FRASES = {
  es: ['Cada mañana el viejo guardián del faro encuentra una carta en una botella, y su nombre está siempre en el sobre.', 'Un viejo pescador rema solo por el lago tranquilo buscando un tesoro perdido.', 'Cinco animales raros del océano profundo que parecen sacados de otro planeta.', 'Una niña encuentra un dragón en el jardín de su abuela y lo cuida en secreto.', 'Haz un video sobre la historia del chocolate'],
  it: ['Ogni mattina il vecchio guardiano del faro trova una lettera in una bottiglia, e sulla busta c’è sempre il suo nome.', 'Bambina curiosa trova una chiave dorata sotto le radici del grande albero.', 'Fai un video su un gatto che vuole diventare astronauta.', 'Il segreto della casa sul lago'],
  pt: ['Toda manhã o velho faroleiro encontra uma carta dentro de uma garrafa, e o nome dele está sempre no envelope.', 'Um velho pescador rema sozinho pelo lago procurando um tesouro perdido.', 'Três curiosidades sobre polvos que ninguém conta'],
  fr: ['Chaque matin, le vieux gardien du phare trouve une lettre dans une bouteille, et son nom est toujours sur l’enveloppe.', 'Une petite fille découvre une porte secrète derrière la vieille bibliothèque.', 'Trois faits étonnants sur les pieuvres'],
  de: ['Jeden Morgen findet der alte Leuchtturmwärter einen Brief in einer Flasche, und auf dem Umschlag steht immer sein Name.', 'Kleiner Hund findet im dunklen Wald einen geheimnisvollen leuchtenden Schlüssel.', 'Mach ein Video über einen Jungen, der mit Tieren sprechen kann.'],
  nl: ['Een oude vuurtorenwachter vindt elke ochtend een brief in een fles, en op de envelop staat altijd zijn naam.', 'Klein meisje vindt een gouden sleutel in het donkere bos achter huis.', 'Maak een video over een jongen die met dieren kan praten.'],
  af: ['Elke oggend vind die ou vuurtoringwagter ’n brief in ’n bottel, en sy naam staan altyd op die koevert.', 'Die seun hoor hoe sy hond praat wanneer daar niemand anders in die huis is nie.'],
  sv: ['Varje morgon hittar den gamla fyrvaktaren ett brev i en flaska, och på kuvertet står alltid hans namn.', 'En gammal fiskare seglar ut på havet med sin båt tidigt på morgonen.', 'Gör en video om en flicka som hittar en nyckel i skogen.'],
  no: ['Hver morgen finner den gamle fyrvokteren et brev i en flaske, og på konvolutten står alltid navnet hans.', 'En mann går i skogen med hunden sin og ser på stjernene når det er mørkt.', 'Lag en video om en jente som finner en nøkkel i skogen.', 'Den lille hunden ser et lys i det gamle huset og går videre.', 'Her bor en gammel mann som elsker å gå en tur ved havet.'],
  da: ['Han prøver at finde sin gamle ven før solen går ned over byen.', 'Her bor en gammel mand som elsker at gå en tur ved havet.', 'Hver morgen finder den gamle fyrpasser et brev i en flaske, og på kuverten står altid hans navn. Det bliver aldrig for sent.', 'En lille dreng står ved huset og ser på en gammel mand som ikke kan se ham.', 'En mand går i skoven med sin hund og ser på stjernerne når det er mørkt.', 'En gammel fisker sejler ud på havet med sin båd tidligt om morgenen.', 'Tre sjove fakta om dyr som de fleste mennesker slet ikke kender.'],
  fi: ['Joka aamu vanha majakanvartija löytää kirjeen pullosta, ja kuoressa on aina hänen nimensä. Tänään niitä oli kaksi.', 'Poika huomaa, että hänen koiransa puhuu, kun talossa ei ole ketään muuta.'],
  hu: ['Az öreg világítótorony-őr minden reggel levelet talál egy palackban, és a borítékon mindig az ő neve áll.', 'Egy fiú rájön, hogy a kutyája beszél, amikor senki más nincs a házban.'],
  pl: ['Stary latarnik znajduje każdego ranka list w butelce, a na kopercie jest zawsze jego imię.', 'Mała dziewczynka znajduje złoty klucz w ciemnym lesie za domem.'],
  cs: ['Starý strážce majáku najde každé ráno dopis v lahvi a na obálce je vždy jeho jméno.', 'Malá holčička najde v temném lese za domem zlatý klíč.'],
  hr: ['Stari svjetioničar svako jutro pronađe pismo u boci, a na omotnici je uvijek njegovo ime.', 'Djevojčica pronađe zlatni ključ u mračnoj šumi iza kuće.'],
  ro: ['În fiecare dimineață, bătrânul paznic al farului găsește o scrisoare într-o sticlă, iar pe plic este mereu numele lui.', 'O fetiță găsește o cheie de aur în pădurea întunecată din spatele casei.'],
  tr: ['Yaşlı deniz feneri bekçisi her sabah şişenin içinde bir mektup buluyor ve zarfın üstünde hep kendi adı var.', 'Bir çocuk, evde başka kimse yokken köpeğinin konuştuğunu keşfeder.', 'Küçük kız ormanda altın bir anahtar buluyor.', 'Pufuduk tavşan bahçede mavi kelebeğin peşine düşer, sonra yaprakların altında uyur.'],
  id: ['Setiap pagi penjaga mercusuar tua menemukan surat di dalam botol, dan namanya selalu tertulis di amplop itu.', 'Nelayan tua itu pergi ke laut dan tidak pernah kembali.'],
  vi: ['Mỗi buổi sáng người gác đèn biển già tìm thấy một lá thư trong chai, và trên phong bì luôn có tên của ông.'],
}
const INGLES = [
  'A lighthouse keeper finds a letter in a bottle every morning, and it is addressed to him by name.',
  'The legend of La Llorona, the weeping woman of Mexico, and the river where she lost her children.',
  'Día de los Muertos: why Mexico celebrates death with music, candles and orange flowers every November.',
  'A chef named José Peña visits España, Cataluña, and Coruña with Señor Muñoz.', 'Story about Şeyh Şamil, Diyarbakır, Şanlıurfa, Ağrı, and Iğdır.',
  "Short story: traveler enters Paris café shouting 'Bonjour, où est mon café?'", 'A man says "No me digas que no te lo dije, porque te lo dije mil veces" and leaves.',
  'Cold War Museum In Old Town Had A Kind Man With A Red Hat', 'The War Of The Kind King And His Brave Dog In The Snow', 'Why Did The Kind Old Man Build A Red Boat In The Desert', 'bands worth hearing tonight: Die Krupps, Das Ich, Ein Stern, Und Alle', 'A girl looks at her old letter at night by the sea',
  'Rosalía, Bad Bunny, Karol G and Peso Pluma on tour', 'Los Angeles wildfires', 'La La Land', 'El Dorado explained', 'La casa de papel', 'Die Hard explained in 30 seconds', 'Barn cat saves farm', 'The door man: a brief story', 'Dan and Sol find gold', 'Il Postino film recap', 'Pan de muerto recipe', 'Top 10 exercises',
  'THE DAY THE OCEAN STOPPED Cinematic horror, 60 seconds. Format: 9:16 vertical. Style: photoreal, 8K, moody. Scene 1: a beach, no waves. Scene 2: a child points. Scene 3: silence. Scene 4: a wall of water, slow zoom. Voice: deep male. Music: low drone.',
  'Create a funny 15-second cartoon. The boss shouts at the worker: "Neden geç kaldın? Bu ne? Benim çayım nerede?" The worker says: "Ben her zaman böyleyim, ne var?" Then they dance and the office claps.',
  'The Magic Pencil. Un niño dibuja una puerta en la pared y la puerta se abre hacia el mar. The door is always open for them, and the boy finds that every drawing in his old school book is alive and wants to see the world with him.',
  'Raja sal mein ek baar aata hai, sal mein ek baar jaata hai, sal bhar sab intezaar karte hain, sal khatam.',
  'Crime series ranking: Narcos, Ozark, El Chapo, La Casa de Papel, Los Soprano, Breaking Bad, Better Call Saul, Peaky Blinders, Gomorra, Fauda, Snowfall, Top Boy, Mindhunter, Dexter, Godless, Bosch.',
  'Reggaeton playlist ranking, hits de siempre, hasta hoy, nunca mejor: Shakira, Maluma, Ozuna, Anuel, Becky G, Natti Natasha, Daddy Yankee, Don Omar, Wisin, Yandel, Nicky Jam, Farruko, Arcangel, Zion, Lennox, Prince Royce, Romeo Santos, Juanes, Fonseca, Camilo, Lunay, Sech, Feid, Rauw Alejandro, Myke Towers, Tokischa, Villano Antillano',
  'Netflix ranking: Narcos, La Reina Del Sur, El Chapo, Los Espookys, Las Chicas Del Cable, El Camino, Elite',
  'Super League top scorers: Arda Kılıç, Oğuz Şahin, Barış Yılmaz, Çağlar Işık, Emre Taşdemir',
]
const DE_NO = 'Tre morsomme fakta om dyr som de fleste mennesker ikke kjenner.', CURTA = 'El misterio de las catacumbas'
const Async = Object.getPrototypeOf(async function () {}).constructor
/** A linha da rota que decide a língua do roteiro, executada com o pedido e o modelo de mentira. */
function linguaNoEscritor(rota, m) {
  const x = /const pedida2612 = ([^\n]*?) \/\/[^\n]*\n\s*const language: Language = ([^\n]*)\n/u.exec(rota)
  if (!x) return null
  return async (body, topic, resposta = null) => {
    const chamadas = [], openaiDoSite = { chat: { completions: { create: async (corpo, opcoes) => { chamadas.push({ corpo, opcoes }); if (resposta === null) throw new Error('fora do ar'); return { choices: [{ message: { content: resposta } }] } } } } }
    const lingua = await new Async('narrationLanguage', 'lerVoiceMode', 'linguaDoEscritor2612', 'openaiDoSite', 'body', 'topic', `const pedida2612 = ${x[1]}; return ${x[2]}`)(m.T.narrationLanguage, m.V.lerVoiceMode, m.N.linguaDoEscritor2612, openaiDoSite, body, topic)
    return { lingua, chamadas }
  }
}
async function checagens(troca, telas) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const ld = abre(troca), D = ld('@/' + LEITOR), T = ld('@/lib/textLanguage.ts'), R = ld('@/lib/linguaDoRoteiro.ts'), N = ld('@/' + DUVIDA), V = ld('@/lib/cinematic/escritorDeDialogo2511.ts'), P = ld('@/lib/linguaPelaEscrita3011.ts'), S = ld('@/lib/growth/studioSimples.ts')
  // A
  for (const [l, ts] of Object.entries(FRASES)) for (const t of ts) ok(D.linguaDoTexto2612(t) === l, `A ${l} virou ${D.linguaDoTexto2612(t)}: ${t.slice(0, 50)}`)
  for (const x of ['Der Alte Mann Und Das Meer Bei Nacht', 'El Misterio De La Casa Perdida En El Bosque']) ok(!D.lerLingua2612(x).ingles, `A título de outra língua tido como inglês: ${x}`)
  ok(D.lerLingua2612('Cold War Museum In Old Town Had A Kind Man With A Red Hat').ingles, 'A o título em inglês ficou em dúvida')
  ok(!D.lerLingua2612('Den lille hunden ser et lys i det gamle huset og går videre').firme, 'A a palavra que as duas usam saiu firme')
  ok(FRASES.da.slice(0, 4).every((x) => D.lerLingua2612(x).firme) && D.lerLingua2612(FRASES.no[1]).firme && !D.lerLingua2612(DE_NO).firme, 'A a parenta próxima saiu firme sem palavra só dela')
  // B
  for (const t of INGLES) ok(D.linguaDoTexto2612(t) === null && R.linguaDoRoteiro({ hint: 'en', texto: t, motor: 'seedance' }).language === 'en', `B inglês virou ${D.linguaDoTexto2612(t) ?? R.linguaDoRoteiro({ hint: 'en', texto: t, motor: 'seedance' }).language}: ${t.slice(0, 50)}`)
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
  ok(L('Eine Frau trifft am Bahnhof einen Fremden, der aus England kommt und kein Wort Deutsch versteht. Sie zeigt ihm den Weg nach Hause.').language === 'de' && L('Un soldat anglais trouve une lettre dans la neige et marche toute la nuit pour la rendre à la femme qui l’attend.').language === 'fr', 'C o inglês da história não é pedido')
  for (const t of ['Make a video about dragons in Chinese folk tales', 'A video about two brothers in Japanese ghost tales', 'Make a video about two friends in Spanish class.', 'A short film about sailors lost in French waters at night', 'A story about a girl in German high schools']) ok(L(t).language === 'en', `C o adjetivo virou língua do filme: ${t}`)
  ok(L('Make a film about the ocean, narration in Spanish').language === 'es' && L('Make a video in Spanish about the ocean and its secrets').language === 'es' && L('Video in Hindi, 30 seconds, about the moon').language === 'hi' && L('Make a video in Spanish about football').language === 'es' && L('Make a short film in German with music and old castles').language === 'de', 'C a língua pedida deixou de valer')
  // D
  const E = linguaNoEscritor(telas.rota, { T, V, N })
  ok(!!E, 'D a linha do escritor mudou de forma')
  if (E) {
    const pede = { language: 'en', engine: 'cinematic_ai' }, r = async (b, t, resp) => (await E(b, t, resp)).lingua, vezes = async (b, t, resp) => (await E(b, t, resp)).chamadas.length
    ok(await r(pede, FRASES.de[0]) === 'de' && await r({ engine: 'cinematic_ai' }, FRASES.tr[0]) === 'tr' && await vezes(pede, FRASES.de[0]) === 0, 'D o padrão da tela venceu a língua da ideia, ou perguntou sem precisar')
    ok(await r({ ...pede, language_chosen: true }, FRASES.de[0]) === 'en' && await vezes({ ...pede, language_chosen: true }, CURTA, '{"language":"es"}') === 0, 'D o inglês escolhido não valeu')
    ok(await r({ ...pede, voice_mode: 'characters' }, FRASES.de[0]) === 'en', 'D a fala dos personagens saiu do inglês')
    ok(await r({ ...pede, language_chosen: true }, 'Make a video in French about a lost dog') === 'en' && await r(pede, 'Make a video in French about a lost dog') === 'fr' && await r(pede, 'Make a video in Spanish about football') === 'es', 'D a língua dentro do texto venceu a escolha, ou deixou de valer sem ela')
    ok(await r({ language: 'es', engine: 'cinematic_ai' }, INGLES[0]) === 'es' && await r(pede, INGLES[0]) === 'en' && await vezes(pede, INGLES[0], '{"language":"es"}') === 0, 'D a língua pedida ou o inglês claro mudou')
    ok(await r({ language: 'en', engine: 'hollywood' }, FRASES.de[0]) === 'en' && await r({ language: 'en', engine: 'hollywood' }, CURTA, '{"language":"de"}') === 'en' && await r({ language: 'en', engine: 'hollywood' }, CURTA, '{"language":"es"}') === 'es', 'D motor de voz própria recebeu língua que não fala')
    const c = await E(pede, CURTA, '{"language":"es"}')
    ok(c.lingua === 'es' && c.chamadas.length === 1 && c.chamadas[0].opcoes.timeout <= 2500 && c.chamadas[0].opcoes.maxRetries === 0 && c.chamadas[0].corpo.messages[1].content === CURTA, 'D a frase curta não foi conferida, ou sem prazo')
    ok(await r(pede, CURTA) === 'en' && await r(pede, CURTA, 'nada') === 'en' && await r(pede, CURTA, '{"language":"lt"}') === 'en' && await r(pede, CURTA, '{"language":"en"}') === 'en', 'D sem resposta útil, saiu do padrão')
    ok(await r(pede, DE_NO, '{"language":"da"}') === 'da' && await r(pede, DE_NO, '{"language":"no"}') === 'no' && ['no', 'da'].includes(await r(pede, DE_NO, '{"language":"en"}')) && ['no', 'da'].includes(await r(pede, DE_NO)), 'D as parentes próximas')
    { let n = 0; const s = await N.linguaDoEscritor2612({ texto: CURTA, motor: 'seedance', pedir: async () => { n++; return { choices: [{ message: { content: '{"language":"es"}' } }] } } }, 'off'); ok(n === 0 && s === 'en', 'D a chave desligada ainda pergunta ao modelo') }
    ok(await vezes(pede, 'football', '{"language":"es"}') === 0 && await vezes(pede, 'Сто лет назад в этой деревне исчез целый поезд.', '{"language":"es"}') === 0, 'D perguntou por uma palavra solta ou por outra escrita')
  }
  // E · os marcadores em inglês do roteiro e a fala entre aspas não contam
  const roteiro = `HOOK (0-2s): [Pexels: old man walking on the beach at sunset with his dog and the waves] ${FRASES.es[0]}\n\nPAYOFF: [Pexels: footprints in the sand and the waves washing them away at night] Hoy eran dos.`
  ok(T.resolveNarrationLanguage('en', roteiro).language === 'es' && P.linguaDaNarracao('en', roteiro, true).language === 'es', 'E a voz não leu o roteiro em espanhol')
  ok(P.linguaDaNarracao('en', `HOOK: [Pexels: starry sky] ${FRASES.af[0]}`, true).language === 'af', 'E africâner virou outra língua na voz')
  ok(T.resolveNarrationLanguage('es', FRASES.de[0]).language === 'es' && T.resolveNarrationLanguage('en', INGLES[5]).language === 'en', 'E a língua pedida mudou, ou a fala entre aspas decidiu')
  ok(T.resolveNarrationLanguage('en', 'W tym mieście za każdą pompkę dostajesz jednego dolara. Na początku myślałem, że to najłatwiejsze pieniądze na świecie.').language === 'pl', 'E polonês lido como português na voz')
  // F
  const url = (lingua, texto, x = {}) => new URL(S.pedidoDoStudioSimples({ motor: 'seedance', texto, duracao: 15, formato: '9:16', lingua, palavraPorPalavra: false, campanha: 'c', ...x }), 'https://x.test').searchParams
  ok(url('auto', FRASES.tr[0]).get('language') === 'tr' && url('auto', FRASES.it[1]).get('language') === 'it' && !url('auto', FRASES.it[1]).has('language_chosen'), 'F o endereço não leva a língua do texto')
  ok(!url('en', FRASES.de[0], { inglesEscolhido: true }).has('language') && url('en', FRASES.de[0], { inglesEscolhido: true }).get('language_chosen') === '1' && url('en', CURTA, { inglesEscolhido: true }).get('language_chosen') === '1', 'F o inglês escolhido não viaja')
  ok(!url('en', FRASES.de[0]).has('language_chosen') && !url('de', FRASES.de[0], { inglesEscolhido: true }).has('language_chosen'), 'F marca sem a pessoa ter escolhido inglês')
  ok(url('en', 'Make a video in French about a lost dog', { inglesEscolhido: true }).get('language_chosen') === '1', 'F a escolha some quando o texto parece inglês')
  // G
  ok(telas.caixa.includes("const inglesPadrao = (l: string) => l === 'en' && !linguaTocada.current && !dialoguePreset && effectiveVoice !== 'characters'") && telas.caixa.includes('|| inglesPadrao(lingua)\n') && telas.caixa.includes('&& !inglesPadrao(f.lingua) &&') && telas.caixa.includes('inglesEscolhido: linguaTocada.current,'), 'G a caixa trata o inglês padrão como escolha')
  ok(telas.caixa.includes('lingua, setLingua: escolherLingua,') && telas.caixa.includes('onChange={(e) => escolherLingua(e.target.value)}') && !/onChange=\{\(?e\)? => setLingua\(/u.test(telas.caixa), 'G um dos seletores não guarda a escolha')
  ok(telas.caixa.split('...(linguaTocada.current ? { linguaEscolhida: true as const } : {})').length === 3 && telas.caixa.includes('linguaTocada.current = saved.linguaEscolhida === true'), 'G a escolha não volta com o rascunho')
  ok(telas.studio.includes("else if (linguaTocadaRef.current) q.set('language_chosen', '1')"), 'G o Studio completo não diz que a pessoa escolheu inglês')
  ok(telas.gera.includes("searchParams.get('language_chosen') === '1' ? { language_chosen: true } : {}") && telas.gera.split('...inglesEscolhido2612,').length === 3, 'G a tela de criação não passa a escolha ao escritor')
  const envio = telas.filme.split('\n').find(l => l.includes('const ideiaNoEscritor = await escreverIdeiaNoServidor('))
  ok(envio?.includes('language: narrationLanguage.language, escritor:') &&
    envio.includes("body: JSON.stringify({ ...corpo, aspect: aspectRequested, ...(!vertical3112(formato3112) && aspectRequested === '9:16' ? { aspect_ratio: formato3112.aspect_ratio ?? formato3112.aspect } : {}), ...(duration > 15 && typeof body.cena_inteira === 'boolean' ? { cena_inteira: body.cena_inteira } : {}), language_chosen: true"), 'G a rota do filme deixa o escritor decidir outra língua')
  return f
}
const telas = { rota: fonte(ROTA), filme: fonte('app/api/generate-video-cinematic/route.ts'), caixa: fonte('components/studio/StudioSimples.tsx'), studio: fonte('app/(dashboard)/studio/StudioClient.tsx'), gera: fonte('app/(dashboard)/generate/GenerateClient.tsx') }
const base = await checagens(null, telas)
if (base.length) { console.error('FALHOU\n' + base.join('\n')); process.exit(1) }
// Só a rota do filme escolhe a língua. Observe o corpo recebido pelo escritor
// e as chamadas reais ao transporte simulado, inclusive quando a conversa é recusada.
async function linguaNaConversa() {
  const email = abre(null)('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
  async function filme(ideia, voz) {
    const chamadas = []
    const r = await pedirFilme({ email, script: ideia, idea: ideia, corpo: {
      dry_run: true, como_cliente: true, look: 'animated3d', look_source: 'create_film',
      language: 'en', voice_mode: voz, dialogue_or_ask: voz === 'characters',
      conversa_com_movimento_3112: true, camera_3112: 'ambiente',
    }, source: (p, t) => p !== ROTA ? t : t.replace(/(const language: Language = pedida2612[^\n]+)/,
      '$1\n    console.log("lingua-recebida", body.language, body.language_chosen, language)'),
    iaAntes: (_t, c) => {
      if (c.response_format?.json_schema?.name === 'falas_da_dupla') {
        chamadas.push(c)
        return '{}' // sem roteiro utilizável, a prova termina antes do motor
      }
    } })
    const lingua = r.mundo.registro.filter(x => x.tipo === 'log' && x.texto.startsWith('lingua-recebida ')).map(x => x.texto)
    return { r, lingua, chamadas }
  }
  const ideia = 'A cat and a mouse argue over a missing pie in a bakery in a 3D cartoon.'
  const falado = await filme(ideia, 'characters')
  assert.deepEqual(falado.lingua, ['lingua-recebida en true en'])
  assert.deepEqual(falado.chamadas.map(c => c.model), Array(3).fill('gpt-4o'))
  for (const c of falado.chamadas) {
    assert.match(c.messages[0].content, /natural spoken English/)
    assert.ok(c.messages[1].content.includes(ideia))
    assert.deepEqual(c.messages.slice(0, 2).map(m => m.content).join('\n'), falado.chamadas[0].messages.map(m => m.content).join('\n'))
    if (c !== falado.chamadas[0]) assert.match(c.messages.at(-1).content, /complete JSON/)
  }
  const pt = await filme(FRASES.pt[0], 'characters')
  assert.deepEqual([pt.r.status, pt.r.razao, pt.r.json.charged, pt.r.credito, pt.r.envios], [422, 'language', false, [], []])
  assert.deepEqual([pt.lingua, pt.chamadas], [[], []])
  const narrado = await filme(FRASES.pt[0], 'narrator')
  assert.deepEqual(narrado.lingua, ['lingua-recebida pt true pt'])
  assert.deepEqual(narrado.chamadas, [])
  console.log('PASS inglês na conversa, português narrado e recusa antes da conversa em português')
}
await linguaNaConversa()
const mut = (rel, de, para) => ({ [rel]: (t) => { if (t.split(de).length !== 2) throw new Error('mutante não aplicou: ' + de.slice(0, 60)); return t.replace(de, () => para) } })
const MUTANTES = [
  ['maiúscula no meio basta para o alemão', mut(LEITOR, "  if (a === 'de' && alemas.size < 2) return NADA", '  if (false) return NADA')],
  ['título em maiúsculas vira nome', mut(LEITOR, "(titulo && l === 'en')", 'false')],
  ['chave desligada pergunta', mut(DUVIDA, "modo !== 'public' || r.origem", 'r.origem')],
  ['conto popular vira pedido de língua', mut('lib/linguaDoRoteiro.ts', '(?:fairy|folk|ghost)\\s*tales?|', '')],
  ['lille só no dinamarquês', mut(LEITOR, 'fakta andre lille at her å finne', 'fakta andre at her å finne')],
  ['desligado', mut(LEITOR, "ModoLinguaDaIdeia2612 = 'public'", "ModoLinguaDaIdeia2612 = 'off'")],
  ['toda palavra vale 1', mut(LEITOR, 'pontos[l] += 1 / (lista as NarrationLanguage[]).length', 'pontos[l] += 1')],
  ['o inglês claro não manda', mut(LEITOR, 'pontos[a] < pontos.en * 3 || inglesas > n * 0.3 || ', '')],
  ['sem as três provas', mut(LEITOR, ' || provas[a].size < 3) return NADA', ') return NADA')],
  ['sem o peso mínimo por palavra', mut(LEITOR, ' && pontos[a] >= n * 0.08', '')],
  ['os marcadores contam', mut(LEITOR, "  .replace(/\\[[^\\]]*\\]/gu, ' ')\n", '')],
  ['letra própria não é prova', mut(LEITOR, 'if (linguas.length === 1) provas[l].add(w)', 'if (false) provas[l].add(w)')],
  ['nome próprio diz a língua', mut(LEITOR, "valem = nome && !inicio ? lista?.filter((l) => l === 'de' || (titulo && l === 'en')) : lista", 'valem = lista')],
  ['a letra do nome conta', mut(LEITOR, 'if (!nome) for (const [re, peso, linguas] of LETRAS)', 'for (const [re, peso, linguas] of LETRAS)')],
  ['as aspas contam', mut(LEITOR, '.length >= 6 ? fora : texto', '.length >= 6 ? texto : texto')],
  ['toda parenta é firme', mut(LEITOR, 'firme: !irma || pontos[a] - pontos[irma] >= 0.9', 'firme: true')],
  ['quem pede inglês não é ouvido', mut('lib/linguaDoRoteiro.ts', "pedeIngles2612(t) ? 'en' : null", 'null')],
  ['"in Spanish class" pede espanhol', mut('lib/linguaDoRoteiro.ts', '&& ADJETIVO_DE_2612.test(resto)', '&& false')],
  ['a voz não usa o leitor', mut('lib/textLanguage.ts', 'const lida2612 = lerLingua2612(text).lingua', 'const lida2612 = null')],
  ['a regra antiga decide a voz', mut('lib/textLanguage.ts', "if (LINGUA_DA_IDEIA_2612 === 'public') {", 'if (false) {')],
  ['pergunta até no inglês claro', mut(DUVIDA, 'if (lida.ingles || ', 'if (')],
  ['aceita qualquer resposta', mut(DUVIDA, ' || (lida.lingua && !saoParentes2612(dita, lida.lingua))', '')],
  ['a dúvida ignora o motor', mut(DUVIDA, "motorFalaALingua(a.motor, dita) ? dita : 'en'", 'dita')],
]
let vivos = 0
for (const [nome, troca] of MUTANTES) { let f; try { f = await checagens(troca, telas) } catch (e) { f = String(e?.message).includes('não aplicou') ? [] : ['erro'] } if (!f.length) { vivos++; console.error('MUTANTE VIVO: ' + nome) } }
for (const [nome, de, para] of [['a rota ignora a escolha', ' && body.language_chosen !== true', ''], ['a rota mexe na fala dos personagens', " && lerVoiceMode(body.voice_mode) !== 'characters'", ''], ['a rota não lê a ideia', '? await linguaDoEscritor2612(', '? (async () => pedida2612)(']]) {
  const rota = telas.rota.replace(de, () => para)
  if (rota === telas.rota || !(await checagens(null, { ...telas, rota })).length) { vivos++; console.error('MUTANTE VIVO: ' + nome) }
}
const semEscolha = telas.filme.replace('language_chosen: true /* KINEO-LINGUA-DA-IDEIA-2612', 'language_chosen: false /* KINEO-LINGUA-DA-IDEIA-2612')
if (!(await checagens(null, { ...telas, filme: semEscolha })).some(f => f.startsWith('G a rota do filme'))) throw Error('a escolha da língua se perdeu entre filme e roteiro')
const trocaLingua = telas.filme.replace('language: narrationLanguage.language, escritor:', "language: 'en', escritor:")
if (!(await checagens(null, { ...telas, filme: trocaLingua })).some(f => f.startsWith('G a rota do filme'))) throw Error('o filme forçou inglês no roteiro')
if (vivos) { console.error(`FALHOU: ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`ok: língua da ideia (${Object.values(FRASES).flat().length} frases em ${Object.keys(FRASES).length} línguas, ${INGLES.length} em inglês, ${MUTANTES.length + 5} contraprovas reprovadas)`)
