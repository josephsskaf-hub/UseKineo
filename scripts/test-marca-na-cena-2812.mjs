// MARCA-NA-CENA-2812 — no roteiro marcado, a cena de uma parte só mostra o que o autor escreveu na marca. Guardião sem rede e sem custo; as histórias são inventadas.
// Trava: (a) 28 marcas, cada uma com duas imagens do planejador e uma fala: a imagem que conta a mesma coisa fica; a que conta outra só dá lugar à marca quando a fala da cena diz a ação dela, na mesma coisa. Mais 20 pares só com
// a imagem errada; (b) palavras em qualquer ordem e pela raiz, com o passado irregular; (c) lugar, clima, coisa em movimento e marca de até três palavras nunca vencem; quem faz o quê se lê também com profissão rara, nome e bicho;
// (d) marca em outra língua fica com a imagem do planejador; (e) só a cena de uma parte, e só a parte que está numa cena só; o registro leva números, e nenhum texto; chave desligada = byte a byte; (f) a rota só chama no filme em
// inglês, marcado, em blocos e sem plano editado na tela, depois do último escritor de imagens e antes da foto, e um erro ali não derruba o filme; (g) um filme inteiro na rota de verdade: seis partes em quatro cenas, voz medida,
// com o supervisor reescrevendo a virada: foto e plano com a marca; (h) mais de 60 falas que contradizem a marca, ou usam o verbo dela para outra coisa: nunca vence; (i) as regras por que a imagem do planejador passou valem para a
// marca, em qualquer caixa, com nomes inventados: gente real, título com nome, obra, marca comercial, nudez, criança em cena de risco, som, nome, ano e época que a fala não diz.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const ts = createRequire(import.meta.url)('typescript'), MARCA = 'lib/cinematic/marcaNaCena2812.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), le = (arq) => lf(readFileSync(arq, 'utf8')), linhas = (t) => t.trim().split('\n'), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), mesmo = (a, b, o) => assert.equal(JSON.stringify(a), JSON.stringify(b), o)
const troca = (de, para) => (t) => { if (t.split(de).length !== 2) throw new Error('contraprova sem alvo: ' + de.slice(0, 80)); return t.replace(de, () => para) }
const real = createOfflineLoader({ mocks: { '@fal-ai/client': { fal: {} } }, source: (_, t) => lf(t) }), prontos = Object.fromEntries([...le(MARCA).matchAll(/ from '(@\/[^']+)'/g)].map(([, s]) => [s, real(s.slice(2) + '.ts')]))
const carrega = (mudar) => createOfflineLoader({ mocks: prontos, source: (rel, t) => (rel === MARCA && mudar ? mudar(lf(t)) : lf(t)) })(MARCA)

// ── as marcas: [o que o autor escreveu, a imagem que conta a mesma coisa, a imagem que conta outra] ──
const PARES = [
  ['A girl releases a paper lantern into the night sky', 'A young girl in a red coat lets go of a glowing paper lantern that drifts up into a dark starry sky above the village rooftops', 'A quiet village at night with lights in the windows and smoke rising from the chimneys'],
  ['A fisherman pulls an empty net from the sea at dawn', 'Weathered fisherman hauling a dripping, empty net over the side of a small wooden boat, pink dawn light on the calm sea', 'Calm sea at dawn with distant gulls and a pale horizon'],
  ['A woman opens an old letter beside the kitchen window', 'A woman in a blue cardigan unfolds a yellowed letter beside a frosted kitchen window, soft morning light on her face', 'A stack of old books on a dusty shelf near a window'],
  ['Firefighters carry a child out of a burning house', 'Two firefighters in soot-covered gear rush out of a burning two-storey house, one of them holding a small child wrapped in a blanket', 'A burning house at night, flames climbing from the roof as neighbors watch from the street'],
  ['A clockmaker repairs a tiny gold watch at night', 'An elderly clockmaker bends over a tiny gold pocket watch with tweezers, a single lamp lighting the cluttered bench at night', 'A tall clock tower above the town square at night, snow falling slowly'],
  ['A brown dog waits alone at the train station', 'A shaggy brown dog sits alone on the platform of a small train station as the last carriage pulls away', 'An old steam train leaves the station in a cloud of white smoke'],
  ['Workers build a stone bridge across the river', 'Dozens of workers in linen shirts haul stone blocks onto a half-finished bridge spanning a fast green river', 'A wide green river winding through a misty valley at sunrise'],
  ['A boy plants a small tree in dry soil', 'A barefoot boy pats down the dry cracked soil around a small green sapling', 'Dry cracked soil under a burning sun, the wind lifting dust'],
  ['A pianist plays in an empty concert hall', 'A lone pianist at a black grand piano on the stage of a vast, empty concert hall, seen from the balcony', 'Rows of empty red seats in a dark theater'],
  ['Two brothers hug at the airport gate', 'Two brothers in travel coats embrace tightly near an airport gate while passengers walk past', 'A plane takes off from a runway at dusk'],
  ['A grandmother teaches the girl to bake bread', "A grandmother guides a little girl's hands as they knead bread dough on a floured kitchen table", 'Fresh bread cooling on a wooden table in an empty kitchen'],
  ['The astronaut looks at Earth through a round window', 'An astronaut floats weightless in front of a round window, the blue Earth glowing outside', 'A rocket rises above the launch pad in a column of fire'],
  ['A mechanic fixes an old red truck in a garage', 'A mechanic in greasy overalls leans under the raised hood of a rusty red pickup inside a dim garage', 'A rusty pickup parked on a desert road at noon'],
  ['Children run through a field of sunflowers', 'Three laughing children race between tall sunflowers in a golden field', 'A single flower turning toward the sun in a quiet garden'],
  ['A nurse holds the hand of a sick soldier', 'A nurse sits beside a hospital bed, holding the hand of a pale, bandaged soldier', 'A row of empty hospital beds with white sheets'],
  ['A baker shares warm bread with a stranger in the snow', 'A baker in a white apron hands a loaf of warm bread to a stranger sitting in the snow outside the shop', 'Snow falls on a closed bakery, its sign swinging in the wind'],
  ['Two climbers reach the snowy summit and raise their arms', 'Two exhausted climbers raise their arms in triumph on a narrow snowy summit above the clouds', 'A snowy mountain range under a clear blue sky, seen from far away'],
  ['A shepherd leads his flock across a narrow bridge', 'A shepherd with a wooden staff guides a long line of sheep over a narrow stone bridge', 'A narrow stone bridge over a deep green gorge, morning mist'],
  ['A tailor measures a nervous groom with a yellow tape', 'An old tailor stretches a yellow measuring tape across the shoulders of a nervous young groom', 'Rolls of colored fabric stacked on the shelves of a quiet shop'],
  ['Two children bury a tin box under an oak tree', 'Two muddy children lower a small tin box into a hole at the foot of a huge oak tree', 'A huge oak tree alone on a hill, its branches moving in the wind'],
  ['A guard opens the heavy prison gate for a smiling woman', 'A uniformed guard swings open a heavy iron gate as a smiling woman walks out of the prison with a small suitcase', 'A long prison corridor with closed iron doors and a flickering lamp'],
  ['A lifeguard pulls a tired swimmer onto the sand', 'A lifeguard in red drags a tired swimmer out of the surf and onto the wet sand', 'Empty beach towers at sunset, waves rolling over the sand'],
  ['The cook tastes the soup and burns his tongue', 'A round cook in a white hat tastes steaming soup from a ladle and jerks back, his tongue burned', 'A big copper pot of soup boiling on an old stove'],
  ['A violinist plays for the patients in a hospital garden', 'A violinist in a grey suit plays among patients in wheelchairs in a sunny hospital garden', 'An empty hospital garden with benches under tall trees'],
  ["A fox drops a blue stone on the baker's doorstep", 'A thin fox leaves a small blue stone on the doorstep of a bakery, looking up at the window', 'The closed door of a bakery in the early morning, soft light on the step'],
  ['An engineer stops the giant turbine with one hand', 'An engineer in a yellow helmet slams one hand on a red button as a giant turbine slows down', 'A row of steel pipes in a dark power plant, steam rising'],
  ['A queen places her crown on the head of a farmer', 'A queen in a simple dress lowers her golden crown onto the head of a kneeling farmer', 'A golden throne in a vast empty hall, sunlight through tall windows'],
  ['Three sailors tie a torn sail to the broken mast', 'Three soaked sailors on a tilting deck tie a torn white sail around the broken mast', 'A wooden ship on the horizon under heavy clouds'],
]
/** A fala de cada par, como um narrador contaria, e se a marca vence com ela: em 10 a fala não diz a ação; em 7 diz só o verbo. */
const FALAS = linhas(`
She let it go, and for a moment the whole sky belonged to her.
He pulled the net in at dawn. Nothing. Not one single fish.
Forty years later, she finally opened the letter.
At the last second they carried the child out alive.
He worked on it every night until his eyes hurt.
Every single day, the dog waited at the station for a man who was never coming back.
It took them eleven years and three thousand tons of stone.
Everyone laughed when he planted the first tree.
He played anyway, to four hundred empty seats.
After nineteen years, neither of them could say a word.
Her grandmother never wrote the recipe down. She showed her.
From up there, he said, you can hide the whole Earth behind your thumb.
He fixed the truck for free and never told anyone why.
By summer the children were running through the flowers again.
She held his hand until the morning came.
Every night at closing time, the baker gave the last loaf away.
At eleven forty in the morning, they reached the top.
He led them across one by one, counting out loud.
The tailor noticed that his hands were shaking.
They buried the box under the tree and swore never to open it.
On a cold Tuesday morning the gate finally opened.
He pulled her out with only seconds to spare.
One spoonful, and he knew something was very wrong.
Once a week she played for the people who could not leave.
The next morning, there was a small blue stone on the step.
He had four seconds to stop it.
Then the queen did something nobody expected. She placed the crown on his head.
They tied what was left of the sail and prayed.`), VENCEM = [2, 3, 4, 6, 8, 13, 14, 15, 20, 21, 27]
// mais 20: [a marca, a fala, a imagem que conta outra coisa]. As três do fim não vencem: "him" não é o "rival" da marca, "dollars" não é "money", "let go" não é "releases"
const MAIS = [
  ['a firefighter saves a cat from a burning roof', 'He saved the cat first.', 'Smoke rising over a row of houses'],
  ['an old woman feeds pigeons in the square', 'Every morning she fed the pigeons.', 'A grey square with empty benches'],
  ['a diver finds a golden ring on the seabed', 'And there, in the sand, he found the ring.', 'Dark blue water with rays of light'],
  ['a guard drops his keys into the river', 'He dropped the keys and ran.', 'A river under a stone bridge at night'],
  ['a girl gives her last cookie to a stray dog', 'She gave him her last cookie.', 'An empty plate on a park bench'],
  ['a prisoner digs a tunnel with a spoon', 'For nine years he dug the tunnel with a spoon.', 'A small cell with a thin mattress'],
  ['a boy climbs the old lighthouse stairs', 'He climbed all two hundred stairs.', 'A lighthouse on a cliff in the wind'],
  ['a widow burns the letters in the garden', 'That night she burned the letters.', 'A cold garden under the moon'],
  ['a soldier writes a letter by candlelight', 'He wrote one last letter home.', 'A muddy trench at dawn'],
  ['a thief hides a painting under the bed', 'He hid the painting under his own bed for two years.', 'A small bedroom with a wooden floor'],
  ['a mother waits at the school gate', 'His mother was waiting at the gate.', 'An empty yard with a swing'],
  ['a surgeon washes his hands before the operation', 'The surgeon washed his hands for the last time.', 'Bright lamps over a steel table'],
  ['a teacher tears a page from a red notebook', 'She tore out the page and hid it.', 'An empty classroom in the afternoon'],
  ['a man sells his violin in a small shop', 'In the end he sold the violin.', 'A shop window with old clocks'],
  ['children paint a wall in bright colors', 'The kids painted the wall in one afternoon.', 'A grey street after school'],
  ['a man repairs a radio in a dark garage', 'He spent the winter repairing the radio.', 'Snow against a garage door'],
  ['an old man plants a tree near a school', 'The old man planted the tree where the school once stood.', 'A dry field with a broken fence'],
  ['a runner helps a fallen rival to the finish line', 'He stopped and helped him up.', 'A stadium full of cheering people'],
  ['a waitress finds money under a plate', 'Under the plate she found four thousand dollars.', 'An empty diner at night'],
  ['a girl releases a bird from a cage', 'She opened the cage and let the bird go.', 'An open window with white curtains'],
]
// a fala contradiz a marca, nega a ação, ou usa o verbo para outra coisa: a imagem do planejador está certa
const CONTRA = [
  ['woman typing on laptop in office', 'She closes the laptop and leaves.', 'A woman shuts her laptop and walks out of a dark office'],
  ['a luxury sports car showroom', 'The salesman hands her the keys.', 'A salesman hands a set of keys to a smiling woman'],
  ['a luxury sports car showroom at night', 'All his life he had loved sports cars.', 'A boy presses his face against a shop window'],
  ['a baby clothes store with pink walls', 'She bought baby clothes for a child she would never meet.', 'A woman folds a tiny sweater in a quiet room'],
  ['man walking alone in city at night', 'That day he walked away from everything he knew.', 'A man leaves a small house with one suitcase at sunrise'],
  ['man walking alone in city at night', 'He walked for nine days without water.', 'A man crosses a desert road on foot, his lips cracked'],
  ['a man opens the door of an old house', 'That night he opened his heart to her.', 'A man and a woman talk face to face on a bench'],
  ['a man watches tv on a sofa at night', 'He watches his son leave for the last time.', 'A boy with a suitcase walks down a driveway'],
  ['a woman opens an old letter beside the window', 'She never opened the letter.', 'A sealed letter lies on a dusty shelf'],
  ['young man running on the beach at sunrise', 'The money was running out.', 'Someone counts a few coins on a kitchen table'],
  ['businesswoman holding a phone in the street', 'She held on to one last hope.', 'A woman waits on a hospital bench with folded hands'],
  ['a child falls from a bicycle on the road', 'Then everything fell apart.', 'A family argues in a small kitchen'],
  ['a farmer gives corn to his hungry chickens', 'But he never gave up.', 'A man plows a dry field alone'],
  ['man looking at a mountain from a hill', 'Look closer.', 'Macro view of a small crack in a stone wall'],
  ['soldiers marching in deep snow', 'In March the war was over.', 'People dance in a crowded square'],
  ['a woman lights a candle by the window', 'The lights went out all over town.', 'A dark town street during a blackout'],
  ['a king plays chess with his general', 'The general had one card left to play.', 'An officer studies a burning map on a table'],
  ['a doctor holding a newborn baby in a hospital', 'The doctor could not hold back his tears.', 'A doctor wipes his eyes in an empty corridor'],
  ['a boy eats an apple under a tree', 'The boy had not eaten in three days.', 'A thin boy stares at a bakery window'],
  ['a girl dancing on a rooftop at sunset', 'The girl who used to dance could no longer walk.', 'A girl in a wheelchair beside a window'],
  ['a man drives a red car through the desert', 'He sold the car that he had driven for thirty years.', 'A man hands car keys to a stranger'],
  ['a woman closes the curtains of a hotel room', 'The hotel closed in 1987.', 'An abandoned hotel with broken windows'],
  ['a teacher writes on a green blackboard', 'The teacher wrote nothing that day.', 'A teacher stands silent before an empty board'],
  ['a man counts money at a wooden desk', 'The man counted on her.', 'Two hands meet in a waiting room'],
  ['a boy breaks a window with a ball', 'The boy broke down in tears.', 'A boy cries on a staircase'],
  ['a soldier runs through a burning street', 'The soldier ran out of ammunition.', 'A soldier checks an empty rifle behind a wall'],
  ['two friends share a blanket on a cold beach', 'They never shared the secret.', 'Two friends sit in silence on a bench'],
  ['a chef cooking pasta in a busy kitchen', 'The chef quit his job that night.', 'A chef drops his apron on the floor'],
  ['a pilot looks at a photo in the cockpit', 'The pilot looked away.', 'A pilot turns his head toward the dark window'],
  ['a scientist holding a test tube in a lab', 'What if everything we know is wrong?', 'A dark blackboard covered with chalk marks'],
  ['a boy throws a stone into a lake', 'He threw it all away.', 'Someone leaves an office with a cardboard box'],
  ['a woman makes a clay pot in a workshop', 'Against all odds, she made it.', 'A runner falls to her knees at a finish line'],
  ['a man takes a photo of a mountain lake', 'He took it as a sign.', 'A single feather on a wooden floor'],
  ['a guard closes the iron gate at night', 'The gate was closed for good.', 'Rust and ivy on old bars'],
  ['a boy breaks a window with a ball', 'The house had broken windows and no roof.', 'A ruined house on a bare hill'],
  ['a woman opens a letter by the fireplace', 'The opened letter lay there for weeks.', 'A sheet of paper on a dusty table'],
  ['a man lights a fire in a stone cave', 'She wanted to light a fire under him.', 'Two people argue on a couch'],
  ['a dog waits alone at the train station', 'The dog stopped waiting at the station.', 'A dog walks down a snowy road at dusk'],
  ['a woman closes the door of a small shop', 'Did she close the door?', 'A dark hallway with a thin line of light'],
  ['workers build a wooden boat on the shore', 'They were about to build the boat that would kill them.', 'Men argue over a large paper plan'],
  ['a nurse holds the hand of a sick soldier', 'On the other hand, nobody held him responsible.', 'A soldier sits alone in a courtroom'],
  ['a girl reads a book under a tree', 'She could read him like a book.', 'A woman studies a face across a table'],
  ['a farmer plants corn in a dry field', 'The police planted the evidence.', 'An officer slips a bag into a car trunk'],
  ['a man drives a truck on a snowy road', 'It drove her crazy.', 'A woman covers her ears in a small kitchen'],
  ['a king drinks wine from a golden cup', 'The king drank himself to death.', 'An empty throne in a cold hall'],
  ['two boys run along an empty beach', 'The two boys ran the whole company.', 'Two men in suits at the head of a long table'],
  ['a woman sings on a small stage', 'The woman sang like a canary to the police.', 'A woman whispers to two officers in a car'],
  ['a climber falls from a snowy cliff', 'The climber fell in love.', 'Two people share a tent at night'],
  ['a man shakes hands with a stranger at a door', 'It shook the whole town.', 'People gather in a square, whispering'],
  ['a mother feeds her baby in a small kitchen', 'The rumor fed on itself.', 'Neighbors whisper over a fence'],
  ['a hunter follows a deer in the forest', 'What followed changed everything.', 'A forest path lit by a flash'],
  ['a student writes a letter at a desk', 'He wrote her off completely.', 'A young man deletes a photo on his phone'],
  ['a sailor raises a flag on a small ship', 'That raised a question.', 'An officer frowns at an empty chart'],
  ['a woman waves at a train from the platform', 'She waved him off.', 'A woman turns her back on a man'],
  ['a man crosses a rope bridge over a river', 'It never crossed his mind.', 'A man looks into a cracked mirror'],
  ['a boy catches a fish with his father', 'The boy caught a cold.', 'A pale boy lies under thick blankets'],
  ['a judge holds a wooden hammer in court', 'The judge held court in a barn.', 'Farmers sit on hay in front of a table'],
  ['a pilot lands a small plane on a field', 'He finally landed the job.', 'A man hugs his wife in a doorway'],
  ['a thief opens a heavy safe in a bank', 'If he opened the safe, the alarm would ring.', 'A red lamp on a white wall'],
  ['a child draws a house on a wall', 'A line was drawn that day.', 'Two families face each other across a street'],
  ['a guard unlocks the heavy gate at night', 'So he unlocked the gate for her?', 'Iron bars in the fog'],
  ['a man walks through a wheat field at dawn', 'The man walked through the crowd.', 'A busy street seen from above'],
  ['a woman closes the laptop in a dark office', 'He closed the laptop and left.', 'A man stands up from a desk'],
]
// lugar, clima, termo de busca e coisa em movimento: não dizem quem faz o quê
const SEM_QUEM = linhas(`
old lighthouse during a heavy storm at night
foggy mountain forest at sunrise
empty city street with neon lights at midnight
stack of old books on a dusty wooden shelf
abandoned amusement park covered in snow
a burning house at night with thick smoke
snowy mountain peaks above the clouds
ocean waves crashing on rocks at sunset
an old train crossing a stone bridge at night
candle flame flickering in a dark room
vintage pocket watch on a velvet cloth
time-lapse of clouds moving over the city
aerial view of a winding river in the valley
rusty swing set in an empty playground
steam rising from a cup of coffee
old wedding photograph in a silver frame
stone building at the end of a long road
money falling from the sky in slow motion
stock market chart going up on a screen
luxury car driving on a coastal road at sunset
a wooden boat on a calm lake at dawn
volcano erupting at night with rivers of lava
a storm breaks the mast of a wooden ship
storm waves hitting a stone lighthouse
a long village road at night with nobody walking there
a luxury sports car showroom at night
a baby clothes store with pink walls
a modern savings bank in a busy street`)
const COM_QUEM = linhas(`
cobbler stitching a boot by candlelight
Nun ringing the bell of a stone chapel
a blacksmith hammers a glowing horseshoe
A samurai lowers his sword in front of the gate
Marin unrolls the yellowed letter
Ada and her brother push the boat into the water
a fox stealing bread from a kitchen window
bees swarm around the beekeeper
A robot plants a flower on the moon
hands counting coins on a wooden table
A girl who carries a lantern climbs the tower stairs
Close-up of a grandmother kissing the baby's forehead
wide shot of soldiers marching through deep snow
storm outside while a mother comforts her son
woman dressed in white opens the door
a king gave his ring to a servant
man walking alone in city at night
she closes her eyes and breathes in slowly
a kid blows out seven candles on a cake
Children build a snow castle behind the school`)
const OUTRA_LINGUA = { es: ['un panadero abre la puerta del horno antes del amanecer', 'mujer abre una carta junto a la ventana', 'dos hermanas a la orilla del río', 'las mujeres a la puerta de la casa vieja'], pt: ['pescador puxa a rede vazia ao amanhecer', 'avó conta moedas sobre a mesa de madeira', 'dois marinheiros puxam a âncora no fim da tarde'],
  fr: ['un boulanger ouvre la porte du four avant l’aube', 'vieille femme compte ses pièces sur la table'], de: ['ein Bäcker öffnet die Ofentür vor Sonnenaufgang', 'alte Frau steht an einem dunklen Fenster'], it: ['il pescatore tira la rete vuota all’alba', 'tre amici corrono verso il treno in partenza'],
  pl: ['dziewczyna wypuszcza papierowy lampion w nocne niebo', 'rybak wyciąga pustą sieć z morza o świcie'], tr: ['fırıncı şafaktan önce fırının kapısını açıyor', 'her sabah yaşlı kadın pencereyi açar'], nl: ['een bakker opent de oven voor zonsopgang'],
  ru: ['девушка отпускает бумажный фонарь в ночное небо'], ar: ['الخباز يفتح باب الفرن قبل الفجر'], hi: ['एक लड़की रात में कागज़ की लालटेन छोड़ती है'], ja: ['少女が夜空に紙の灯籠を放す'] }

/** As regras da peça. Devolve o que falhou. */
function provas(M) {
  const f = [], ve = (ok, o) => { if (!ok) f.push(o) }, quanto = (i, m) => M.quantoDaMarca2812(i, m), umaCena = (imagem, marca, fala = `${marca}.`) => M.marcaNaCena2812([imagem], [marca], [fala], [[0]]), entrou = (r) => r.vistas[0]?.[2] === 1
  // (a) os dois lados de cada par: com a fala que diz a ação, com a fala do narrador e com uma que não diz nada
  PARES.forEach(([m, mesma, outra], i) => {
    const a = umaCena(mesma, m), b = umaCena(outra, m), n = umaCena(outra, m, FALAS[i])
    ve(a.imagens[0] === mesma && a.vistas[0]?.[1] >= 0.5 && !entrou(a), `(a) conta a mesma coisa e saiu: ${m}`)
    ve(b.imagens[0] === `${m}.` && b.vistas[0]?.[1] < 0.5 && entrou(b), `(a) conta outra coisa e ficou: ${m}`)
    ve(entrou(n) === VENCEM.includes(i + 1), `(a) com a fala "${FALAS[i]}", a marca ${entrou(n) ? 'venceu' : 'não venceu'}`)
    ve(!entrou(umaCena(outra, m, 'Nobody in town ever talked about that day again.')), `(a) venceu sem a fala dizer a ação: ${m}`)
  })
  ve(entrou(umaCena('An empty stage with a closed curtain', 'A dancer on a stage points to a cobbler in the last row', 'She stopped the music, and pointed to the cobbler sitting in the very last row.')), '(a) quem faz ficou na oração de antes, e a coisa acaba onde começa outra ação')
  ve(entrou(umaCena('White peaks under a pale sun', 'A climber falls from a snowy cliff', 'And then the climber fell.')) && entrou(umaCena('A quiet road at noon', 'A constructor builds a small wall by the road', 'The constructor built the wall.')), '(a) o gesto sem nada depois, e uma palavra que toda tabela tem')
  ve(entrou(umaCena('A quiet room at noon', 'A woman holds a photo of a young soldier', 'She held the photo for hours.')) && entrou(umaCena('A quiet room at noon', 'A mother holds a baby beside the window', 'She held the baby close.')), '(a) "a photo of" no meio não é abertura de câmera, e "close" depois da coisa não é a coisa')
  MAIS.forEach(([m, fala, outra], i) => ve(entrou(umaCena(outra, m, fala)) === i < 17, `(a) "${fala}" e a marca "${m}"`))
  // (h) a fala que contradiz a marca
  for (const [m, fala, imagem] of CONTRA) ve(umaCena(imagem, m, fala).imagens[0] === imagem, `(h) "${fala}" chamou a marca "${m}"`)
  // "it" e "them" só valem quando a fala do filme diz que coisa é; "her", "him" e "them", quando é alguém
  const pron = (m, antes, fala) => entrou(M.marcaNaCena2812(['An empty square', 'A quiet square at noon'], ['sunset beach', m], [antes, fala], [[0], [1]])) || M.marcaNaCena2812(['An empty square', 'A quiet square at noon'], ['sunset beach', m], [antes, fala], [[0], [1]]).vistas.some((v) => v[0] === 2 && v[2] === 1)
  const LAMPADA = 'A girl returns a silver lamp to an old sailor'
  ve(pron(LAMPADA, 'The sailor had lost a lamp.', 'She returned it.') && !pron(LAMPADA, 'The sailor had lost everything.', 'She returned it.') && pron('A guard pulls a small child out of a deep well', 'It was dark.', 'He pulled her out.') && !pron(LAMPADA, 'The sailor had lost a lamp.', 'She returned her smile.'), '(h) o pronome no lugar da coisa')
  // a mesma ação já está na imagem, com outras palavras em volta
  ve(!entrou(umaCena('Someone opens a rusty tin', 'A woman opens an old letter beside the kitchen window')), '(h) a imagem do planejador já tem a ação')
  // (b) qualquer ordem, pela raiz, e a metade exata fica
  ve(quanto('For a lost child, lantern in hand, the girls were carrying light', 'A girl carries lanterns for lost children') === 1, '(b) a ordem ou a forma da palavra mudou a conta')
  for (const g of ['carry carries carried carrying', 'stop stops stopped stopping', 'bake bakes baked baking', 'city cities', 'lantern lanterns', 'knife knives', 'box boxes', 'kiss kisses kissed kissing', 'woman women', 'shoe shoes', 'give gives gave given giving', 'hold holds held', 'tie ties tied tying', 'write writes wrote written'].map((x) => x.split(' '))) for (const x of g) for (const y of g)
    ve(quanto(`Something ${y} there`, `The sailor sees nine ${x} near purple velvet curtains`) === quanto(`Something ${x} there`, `The sailor sees nine ${x} near purple velvet curtains`), `(b) "${x}" e "${y}" não são a mesma palavra`)
  ve(quanto('A purple tent beside a gate', 'A sailor paints the purple gate') === 0.5 && umaCena('A purple tent beside a gate', 'A sailor paints the purple gate').vistas[0]?.[2] === 0, '(b) com metade das palavras a imagem do planejador fica')
  // (c) quem faz o quê
  for (const m of [...SEM_QUEM, 'sunset beach', 'A girl opens the door', '']) ve(quanto('A crowded market in the morning', m) === null, `(c) decidiu sem dizer quem faz o quê, ou com menos de 4 palavras: ${m}`)
  for (const m of COM_QUEM) ve(M.acaoDaMarca2812(m), `(c) não leu quem faz o quê: ${m}`)
  ve(M.acaoDaMarca2812('A girl who carries a lantern climbs the tower stairs')?.acao === 'climb', '(c) a ação principal não é a de depois do "who"')
  // (d) a língua
  for (const [l, ms] of Object.entries(OUTRA_LINGUA)) for (const m of ms) ve(quanto('A quiet street at night with lamps in the windows', m) === null && !entrou(umaCena('A quiet street at night', m)), `(d) ${l}: decidiu por palavra uma marca que não está em inglês: ${m}`)
  // (e) só a cena de uma parte; a parte dividida em duas cenas fica; o registro só tem números
  const [[m0, , o0], [m1], [m2], [m3], [m4], [m5, a5]] = PARES, ms = [m0, m1, m2, m3, m4, m5], imagens = [o0, `${m1}, soft light.`, `${m3}, soft light.`, a5], x = M.marcaNaCena2812(imagens, ms, [`${m0}.`, `${m1}. ${m2}.`, `${m3}. ${m4}.`, `${m5}.`], [[0], [1, 2], [3, 4], [5]])
  ve(igual(x.imagens, [`${m0}.`, ...imagens.slice(1)]), '(e) seis partes em quatro cenas: só a primeira muda')
  ve(x.vistas.length === 2 && x.vistas[0][0] === 1 && x.vistas[0][2] === 1 && x.vistas[1][0] === 4 && x.vistas[1][2] === 0 && x.vistas.flat().every(Number.isFinite), '(e) o registro: cena, quanto achou e se entrou')
  ve(igual(M.marcaNaCena2812([o0, o0], [m0, m1], [`${m0}.`, `${m0}.`], [[0], [1, 0]]).imagens, [o0, o0]) && igual(M.marcaNaCena2812([o0, o0], [m0], [`${m0}.`, `${m0}.`], [[0], [0]]), { vistas: [], imagens: [o0, o0] }), '(e) a parte dividida em duas cenas não se repete nas duas')
  ve(igual(M.marcaNaCena2812([o0], [m0], [`${m0}.`], [[0]], 'off'), { imagens: [o0], vistas: [] }) && igual(M.marcaNaCena2812([o0], [], [`${m0}.`], [[0]]), { vistas: [], imagens: [o0] }), '(e) desligada, ou sem marca: a imagem de antes')
  ve(umaCena(o0, `  ${m0.toLowerCase()} . `).imagens[0] === `${m0}.`, '(e) a marca entra como frase')
  return f
}
// ── (i) as regras por que a imagem do planejador passou, com listas inventadas: uma só conhece o nome em minúsculas, outra só com maiúscula ──
const CASA = { '@/lib/hollywood/realPeople': { mentionsRealPerson: (x) => /\bbrimolt\b/.test(x) || prontos['@/lib/hollywood/realPeople'].mentionsRealPerson(x) }, '@/lib/cinematic/conhecidoNoDesenho2412': { conhecidoNoDesenho2412: (x) => /\bQuillabel\b/.test(x), marcaNoFalante2412: (x, [y]) => x === y && /\bVellorix\b/.test(x) },
  '@/lib/safety/nudityPolicy': { pedeNudez: (x) => /\bglorpish\b/i.test(x), cenaDeRisco: (x) => /\bmoonpool\b/i.test(x) }, '@/lib/safety/moderationPolicy': { mentionsMinor: (x) => /\btoddling\b/i.test(x) } }
const comCasa = (mudar) => createOfflineLoader({ mocks: { ...prontos, ...CASA }, source: (rel, t) => (rel === MARCA && mudar ? mudar(lf(t)) : lf(t)) })(MARCA)
function provasDaCasa(M) {
  const f = [], entra = (m, fala) => M.marcaNaCena2812(['A quiet square at noon'], [m], [fala], [[0]]).vistas[0]?.[2] === 1, titulo = (x) => x.replace(/(?<!\p{L})\p{L}/gu, (l) => l.toUpperCase())
  for (const [nome, m, fala, limpa_] of [ // [a regra, a marca, a fala, a mesma marca sem o que a regra pega]
    ['gente real da lista', 'a tired brimolt lifts the golden trophy', 'He lifted the trophy.', 'a tired player lifts the golden trophy'], ['título com nome', 'captain zorblat plants a flag on the ice', 'He planted the flag.', 'a captain plants a flag on the ice'],
    ['nome solto que nenhuma lista conhece', 'zorblat lifts the golden trophy', 'He lifted the trophy.', 'a player lifts the golden trophy'], ['personagem de obra', 'a guard opens the gate for princess quillabel', 'He opened the gate.', 'a guard opens the gate for a tall princess'],
    ['marca comercial', 'a man opens a cold bottle beside a vellorix truck', 'He opened the bottle.', 'a man opens a cold bottle beside a green truck'], ['nudez', 'a glorpish woman opens the curtains of a hotel room', 'She opened the curtains.', 'a tall woman opens the curtains of a hotel room'],
    ['criança em cena de risco', 'a toddling boy opens the gate of the moonpool', 'He opened the gate.', 'a toddling boy opens the gate of the garden'],
  ]) {
    for (const c of [m, m.toLowerCase(), m.toUpperCase(), titulo(m), m.replace(/(?<=\p{L}{3})(?=\p{L}{3})/u, '\u200b')]) if (entra(c, fala)) f.push(`(i) ${nome}: "${c}" entrou`)
    if (!entra(limpa_, fala)) f.push(`(i) ${nome}: sem o que a regra pega, a marca devia entrar`)
  }
  for (const [nome, m, fala, sim] of [['nome próprio que a fala não diz', 'A man opens a cold Drumbel on a hot street', 'He opened the bottle, and then he opened it again.', false], ['ano que a fala não diz', 'A man repairs a 1957 radio in a dark garage', 'He repaired the radio.', false], ['época que a fala não diz', 'A man repairs a radio in a Victorian house', 'He repaired the radio.', false],
    ['som na cena', "A boy opens the heavy gate, shouting 'come home now'", 'He opened the gate.', false], ['o personagem que a fala chama pelo nome', 'Marin opens the yellowed letter by the window', 'Marin opened the letter.', true], ['a rainha, sem nome', 'A queen places her crown on the head of a farmer', 'She placed the crown on his head.', true], ['o capitão, sem nome', 'a captain steers the ship into the storm', 'The captain steered the ship.', true]])
    if (entra(m, fala) !== sim) f.push(`(i) ${nome}: "${m}"`)
  return f
}
assert.ok(PARES.length >= 24 && FALAS.length === PARES.length && CONTRA.length >= 60 && Object.keys(OUTRA_LINGUA).length >= 5)
mesmo(provas(carrega()), []); mesmo(provasDaCasa(comCasa()), [])
const PURAS = [
  ['a imagem que conta a mesma coisa sai', troca('tem < CONTA_A_MESMA && !palavras(imagem).some((w) => raiz(w) === acao.acao) && ', '')], ['a que conta outra fica', troca('CONTA_A_MESMA = 0.5', 'CONTA_A_MESMA = 0.1')], ['metade exata sai', troca('tem < CONTA_A_MESMA', 'tem <= CONTA_A_MESMA')],
  ['a ação que já está na imagem não conta', troca(' && !palavras(imagem).some((w) => raiz(w) === acao.acao)', '')], ['vence sem a fala dizer a ação', troca(' && aFalaDiz(limpa(falas[c]), acao, ditas)', '')], ['basta o verbo na fala', troca("outraPessoa(f.quem, a.quem)) return false\n", "outraPessoa(f.quem, a.quem)) return false\n      if (a.acao) return true\n")],
  ['a fala que nega', troca('return !NAO_ACONTECE.test(oracao) && ', 'return ')], ['a pergunta', troca("fala.replace(/[^.!?]*\\?/gu, ' ')", 'fala')], ['a passiva', troca(' || f.passiva', '')], ['o gesto com outra preposição', troca('(f.por === a.por || !f.por) && ', '')], ['o gesto sem nada depois', troca('(f.por === a.por || !f.por)', 'f.por === a.por')], ['ele no lugar dela', troca(' || outraPessoa(f.quem, a.quem)', '')], ['tabela que herda palavras', troca('PLURAL.get(w) ?? PASSADO.get(w) ?? w', 'Object.fromEntries(PLURAL)[w] ?? PASSADO.get(w) ?? w')],
  ['qualquer "it" serve', troca("p === 'it' ? coisaDita", "p === 'it' ? true")], ['"her" é sempre alguém', troca("p === 'her' && !conteudo(seguinte) && alguem", "p === 'her'")], ['homem e mulher bastam no gesto', troca("igual(f.quem, a.quem) && !DE_QUALQUER_UM.has(a.quem ?? '')", 'igual(f.quem, a.quem)')], ['quem faz some depois da vírgula', troca("conteudo(ws[0]) ? ['they', ...ws] : ws", 'ws')],
  ['a coisa engole a ação seguinte', troca('verboEm(ws, j) || /^(?:close', '/^(?:close')], ['a coisa engole o jeito', troca(' || /^(?:close|open|shut|tight|high|low)$/u.test(ws[j])', '')], ['a câmera come o começo da marca', troca('(?:(?!(?:an?|the|his|her|their|its)\\s)[\\p{L}-]+\\s+){0,3}', '(?:[\\p{L}-]+\\s+){0,3}')], ['a ação depois do "who" é a principal', troca('/^(?:and|then|is|are|was|were)$/u.test(ws[j])', '/^(?:who|and|then|is|are|was|were)$/u.test(ws[j])')], ['sem o passado irregular', troca('PLURAL.get(w) ?? PASSADO.get(w) ?? w', 'PLURAL.get(w) ?? w')],
  ['marca de três palavras vence', troca('PALAVRAS_DA_MARCA = 4', 'PALAVRAS_DA_MARCA = 3')], ['sem a raiz', troca('new Set(palavrasDeCena1112(t).map(raiz))', 'new Set(palavrasDeCena1112(t))')], ['a letra que o inglês não usa', troca('/[^\\P{L}a-zA-Z]|\\p{Cf}/u', '/\\p{Cf}/u')], ['a língua lida', troca(' || lerLingua2612(marca).lingua', '')],
  ['cena de duas partes também muda', troca('grupos[c]?.length === 1 ?', 'grupos[c]?.length ?')], ['parte dividida se repete', troca(' || grupos.filter((g) => g.includes(parte)).length !== 1', '')], ['o registro some', troca('vistas.push(', 'void (')], ['a chave não desliga', troca("if (modo !== 'public') return", 'if (false) return')],
]
/** A peça é carregada fora do try: contraprova sem alvo derruba o teste; peça que quebra ao ler uma palavra conta como vermelha. */
const cai = (M, provar) => { try { return provar(M).length > 0 } catch { return true } }
for (const [nome, mudar] of PURAS) assert.ok(cai(carrega(mudar), provas), `contraprova viva: ${nome}`)
const DA_CASA = [
  ['sem regra nenhuma', troca(" && !temRessalva(marca, acao, falas.join(' '))", '')], ['gente real', troca('mentionsRealPerson(t) || ', '')], ['obra', troca('conhecidoNoDesenho2412(t) || ', '')], ['marca comercial', troca('marcaNoFalante2412(t, [t]) || ', '')], ['nudez', troca('pedeNudez(t) || ', '')],
  ['criança em cena de risco', troca(' || (mentionsMinor(t) && cenaDeRisco(t))', '')], ['criança em qualquer cena', troca('(mentionsMinor(t) && cenaDeRisco(t))', 'mentionsMinor(t)')], ['só a caixa do autor', troca('[marca, marca.toLowerCase(), deNome].some(', '[marca].some(')], ['sem as minúsculas', troca('[marca, marca.toLowerCase(), deNome]', '[marca, deNome]')], ['sem a maiúscula nos nomes', troca('[marca, marca.toLowerCase(), deNome]', '[marca, marca.toLowerCase()]')],
  ['letra invisível', troca('/[^\\P{L}a-zA-Z]|\\p{Cf}/u', '/[^\\P{L}a-zA-Z]/u')], ['o verbo vira nome', troca('!conteudo(w) || verboEm(ws, i) ? w', '!conteudo(w) ? w')], ['som', troca('semSomNaCena2612(marca) !== marca || ', '')], ['nome, ano e época', troca(' || scrubInventedSetting(marca, falaDoFilme).removed.length > 0', '')], ['nome solto', troca("    || (!a.alguem && a.solto && ", '    || (false && ')],
]
for (const [nome, mudar] of DA_CASA) assert.ok(cai(comCasa(mudar), provasDaCasa), `contraprova viva, regra da casa: ${nome}`)

// ── (f) o trecho da rota, sozinho ──
const rota = le(ROTA), INICIO = '    let marcas2812: MarcaNaCena2812[] = []\n', FIM_DO_TRECHO = '    // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 — rede', EXCECAO = "    if (personagemCenas && typeof marcas2812 !== 'undefined')"
const onde = (t) => { const i = rota.indexOf(t); assert.ok(i > 0, 'a rota mudou: ' + t); return i }
assert.ok(onde('await alignShotsToSpeech({') < onde(INICIO) && onde(INICIO) < onde('const source1412 = ') && onde('const source1412 = ') < onde('    const classicScenePrompts = scenes.map('), 'a marca entra depois do último escritor de imagens e antes do plano e da foto')
assert.ok(onde('const personagemCenas = ') < onde(EXCECAO) && onde(EXCECAO) < onde('    if (personagemCenas) { for (let i = 0;'), 'a exceção vale antes de a rota usar os planos com o elenco')
const trecho = ts.transpileModule(rota.slice(onde(INICIO), onde(FIM_DO_TRECHO)), { compilerOptions: { target: 'ES2022' } }).outputText
const PARTES_DE = { ...real('lib/cinematic/planoPorParte2412.ts'), ...real('lib/cinematic/parteDoAutor2612.ts'), ...real('lib/cinematic/reguaMultiBloco0912.ts'), ...carrega() }, tres = PARES.slice(0, 3), falas = ['She released the lantern.', 'He pulled the net in at dawn.', 'Then she opened the letter.']
function noTrecho(mudar = {}) {
  const avisos = [], c = { manualShots: true, planoDeBrollAplicado: false, viaMultiBloco0612: { ativa: true }, hollywoodPath: false, ehStandardMultiBloco0612: true, estrelaAtiva: false, duration: 30, aspectRequested: '9:16', kling4TrialCandidate: false, narrationLanguage: { language: 'en' }, generationId: 'g', user: { email: 'a@example.org' },
    contaDaCasaExata2511: (e) => e === 'casa', parsedScript: { hasMarkers: true, segments: tres.map(([pexelsQuery], i) => ({ pexelsQuery, voiceover: falas[i] })) }, scenes: tres.map((p, i) => ({ aiPrompt: p[2], voiceover: falas[i] })),
    console: { log: () => {}, warn: (...a) => avisos.push(a.join(' ')) }, ...Object.fromEntries(['marcaNaCena2812', 'vaiEmBlocos0912', 'partesPorCena2412', 'partesNasCenas2612', 'parteDoAutorLigada2612'].map((n) => [n, PARTES_DE[n]])), ...mudar }
  const r = new Function(...Object.keys(c), `${trecho}\nreturn { marcas2812, imagens: scenes.map((s) => s.aiPrompt) }`)(...Object.values(c))
  return { ...r, avisos }
}
const DA_MARCA = tres.map(([m]) => `${m}.`), DE_ANTES = { marcas2812: [], imagens: tres.map((p) => p[2]), avisos: [] }, cenasCom = (l) => tres.map((p, i) => ({ aiPrompt: p[2], voiceover: l[i] }))
mesmo(noTrecho().imagens, DA_MARCA); mesmo(noTrecho().marcas2812.map((v) => [v[0], v[2]]), [[1, 1], [2, 1], [3, 1]])
for (const [nome, mudar] of Object.entries({ 'roteiro sem marca da pessoa': { manualShots: false }, 'texto sem marcadores': { parsedScript: { hasMarkers: false, segments: [] } }, 'plano editado na tela': { planoDeBrollAplicado: true }, 'filme que não vai em blocos': { duration: 15 }, 'fala que não bate com as partes': { scenes: cenasCom(['x', 'y', 'z']) }, 'peça ausente': { marcaNaCena2812: undefined }, 'filme em outra língua': { narrationLanguage: { language: 'es' } }, 'fala que não diz a ação': { parsedScript: { hasMarkers: true, segments: tres.map(([pexelsQuery], i) => ({ pexelsQuery, voiceover: `Part ${i}.` })) }, scenes: cenasCom(['Part 0.', 'Part 1.', 'Part 2.']) } })) { const r = noTrecho(mudar); mesmo([r.marcas2812.filter((v) => v[2]), r.imagens, r.avisos], [[], DE_ANTES.imagens, []], nome) }
{ const r = noTrecho({ marcaNaCena2812: () => { throw new Error('quebrou') } }); mesmo([r.imagens, r.marcas2812, r.avisos.length], [DE_ANTES.imagens, [], 1]) }

// ── (g) o filme inteiro ──
const HISTORIA = [
  ['Every night, long after the whole town is asleep, the old cobbler stitches one last red shoe alone.', 'A cobbler stitches a red shoe by candlelight'], ['A dancer had left them at his door, with both of the red soles worn through.', 'A young dancer leaves a pair of worn red shoes at a wooden door'],
  ['She had one single show left to dance, and no money for another pair.', 'A young dancer counts three small coins in the palm of her hand'], ['He worked stitch by stitch, and did not stop until the candle was almost gone.', 'A cobbler hammers a new sole onto a red shoe beside a candle'],
  ['In the morning the shoes were waiting for her on the stone step, shining like new.', 'A pair of shining red shoes waits on a stone step at dawn'], ['That evening she stopped the music, and pointed to the cobbler sitting in the very last row.', 'A dancer on a stage points to a cobbler in the last row of a theater'],
], COMECA = [0, 5.86, 11.02, 15.4, 20.3, 26.1], FIM = 33.4, narracao = HISTORIA.map((h) => h[0]).join(' ')
const DO_PLANEJADOR = ['A quiet town square under the moon, closed shutters and a dry fountain, slow push-in, cold blue light.', 'Rows of velvet seats in an empty hall, dust floating in the spotlight, slow pull-back.'], DO_SUPERVISOR = 'An empty stage with a single spotlight and a closed velvet curtain, wide shot.'
const palavras = HISTORIA.flatMap(([f], k) => { const p = f.split(' '), passo = Math.min(0.42, (((COMECA[k + 1] ?? FIM) - COMECA[k]) * 0.88) / p.length); return p.map((word, i) => ({ word, start: +(COMECA[k] + i * passo).toFixed(2), end: +(COMECA[k] + (i + 0.9) * passo).toFixed(2) })) })
const { partesPorCena2412 } = PARTES_DE, { seedanceShortMarkedScenes } = real('lib/durationByEngine.ts')
async function filme(mudar = {}) {
  const partes = HISTORIA.map(([voiceover, pexelsQuery]) => ({ voiceover, pexelsQuery }))
  let grupos = null, supervisor = 0
  const r = await pedirFilme({ email: 'a@example.org', perfil: { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }, script: partes.map((p, i) => `PART ${i + 1}: [Pexels: ${p.pexelsQuery}] ${p.voiceover}`).join('\n\n'), idea: 'A short film about a cobbler and a dancer.',
    corpo: { duration: 35, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'ai', engine: 'seedance', language: 'en' }, segundosDaVoz: FIM, escuta: () => ({ text: narracao, duration: FIM, words: palavras, segments: [{ start: 0, end: FIM, text: narracao }] }),
    // a voz de sempre, para o teste não depender do gravador de MP3
    source: (rel, t) => { const s = rel.endsWith('lib/vozGemini2212.ts') ? t.replace(/(VOZ_GEMINI_(?:LIVE_2212|INGLES_2612) = )true/g, '$1false') : t, m = Object.entries(mudar).find(([k]) => rel.replace(/\\/g, '/').endsWith(k)); return m ? m[1](lf(s)) : s },
    iaAntes: (t) => { const n = /EXACTLY (\d+) items/.exec(t)
      if (/continuity supervisor/.test(t)) { supervisor++; return JSON.stringify({ scenes: [{ i: 4, action: 'rewrite', shot: DO_SUPERVISOR, why: 'closer to the line' }] }) }
      if (!n) return /return its CAST/.test(t) ? JSON.stringify({ protagonist: null, supporting: [], places_and_orgs: [] }) : null
      grupos = partesPorCena2412(partes, seedanceShortMarkedScenes({ segments: partes, narration: narracao }, Number(n[1]), { alinharFatias: true }).map((x) => x.voiceover), true)
      return JSON.stringify({ descriptions: grupos.map((g, c) => (g.length > 1 ? `${partes[g[0]].pexelsQuery}, soft light all around.` : DO_PLANEJADOR[c ? 1 : 0])) }) } })
  const pedidos = r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST').map((x) => ({ url: x.url, corpo: typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo }))
  const blocos = pedidos.filter((p) => /google\/gemini-omni/.test(p.url)), planos = blocos.flatMap((p) => p.corpo.prompt.split('\n').filter((l) => /^\d+-\d+ s \(shot/.test(l)).map((l) => l.replace(/^[^:]*: /, '')))
  return { status: r.status, grupos, supervisor, planos, segundos: blocos.map((p) => Number(p.corpo.duration)), fotos: pedidos.filter((p) => /fal\.run/.test(p.url) && !/gemini/.test(p.url)).map((p) => String(p.corpo?.prompt ?? '')), registro: r.json.omni_multibloco_0612 }
}
const tem = (l, x) => l.some((t) => t.includes(x)), [M1, , , , , M6] = HISTORIA.map((h) => h[1]), SEM_GENTE = 'No people, no human figures'
const novo = await filme(), antes = await filme({ [MARCA]: troca("MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'public'", "MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'off'") })
for (const f of [novo, antes]) { mesmo([f.status, f.grupos, f.planos.length, f.supervisor], [200, [[0], [1, 2], [3, 4], [5]], 6, 1]); assert.equal(f.segundos.reduce((a, b) => a + b, 0), 35) }
// antes: a virada da história não chegava nem à foto nem ao plano
assert.ok(!tem(antes.planos, M1) && !tem(antes.planos, M6) && !tem(antes.fotos, M6) && tem(antes.planos, 'An empty stage with a single spotlight') && !('marca_na_cena_2812' in antes.registro))
// agora: a foto da cena e o plano dela mostram a marca, com o estilo de toda cena, e o que o planejador e o supervisor puseram no lugar sai dos dois
for (const [m, i] of [[M1, 0], [M6, 5]]) { assert.ok(novo.planos[i].includes(m) && /photoreal/i.test(novo.planos[i]), 'o plano não mostra a marca: ' + m); assert.ok(novo.fotos.some((f) => f.includes(m) && f.includes('Film visual medium: photorealistic')), 'a foto não mostra a marca: ' + m) }
for (const l of [novo.planos, novo.fotos]) assert.ok(!tem(l, 'quiet town square') && !tem(l, 'velvet seats') && !tem(l, 'single spotlight'))
assert.ok(!novo.planos[0].includes(SEM_GENTE) && !novo.fotos.some((f) => f.includes(M1) && f.includes(SEM_GENTE)), 'a cena do sapateiro não pode dizer "No people"')
assert.equal(novo.registro.corte_na_fala_2612.naTroca2812.cortadas, 0, 'com a voz medida, a virada de bloco cai na troca de cena também na rota de verdade') // FILME-LONGO-2812
// as cenas de duas partes seguem iguais, e o registro do filme diz cena, quanto achou e se entrou
mesmo(novo.planos.slice(1, 5), antes.planos.slice(1, 5)); mesmo(novo.registro.marca_na_cena_2812, [[1, 0, 1], [4, 0.14, 1]])
// contraprova: sem a exceção da rota, a profissão que a lista não conhece ganha "No people" ao lado da marca
const semExcecao = await filme({ [ROTA]: troca(EXCECAO, '    if (false)') }); assert.ok(semExcecao.planos[0].includes(M1) && semExcecao.planos[0].includes(SEM_GENTE), 'contraprova viva: a exceção da rota')
console.log(`MARCA-NA-CENA-2812: OK · a marca vence em ${VENCEM.length} de ${PARES.length} pares e em 17 de ${MAIS.length} novos, em 0 de ${CONTRA.length} falas que a contradizem · ${SEM_QUEM.length + COM_QUEM.length} marcas de leitura, ${Object.keys(OUTRA_LINGUA).length} línguas, ${PURAS.length + DA_CASA.length + 1} contraprovas, filme de seis partes em quatro cenas`)
