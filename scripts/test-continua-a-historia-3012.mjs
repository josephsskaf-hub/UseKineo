// node scripts/test-continua-a-historia-3012.mjs — servidor real, rede e armazenamento simulados.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const filmes = [
  ['en','The Last Train','dog','The old dog boards the train at the abandoned station. His owner died forty years ago. The conductor finds a ticket.',
    'The Torn Ticket|The dog takes the ticket to the empty seat of his late owner.',
    'A Second Fare|The dog finds a fresh ticket under the seat on the train.',
    'The Ledger|The conductor shows the dog the list of riders who paid his fare.',
    'Home at Dawn|The dog leaves the train at the station with the conductor.'],
  ['es','La gata del puerto','Luna','La gata Luna busca a su hija en el puerto y descubre una caja en la barca.',
    'El maullido|Luna oye a su hija dentro de la caja en la barca.',
    'La trampa|Luna abre la caja y descubre una radio en la barca.',
    'Otra voz|Luna reconoce en la radio la voz de su hija.',
    'El regreso|Luna sigue la señal hasta el puerto y abraza a su hija.'],
  ['fr','La tour','Milo','Milo cherche son père dans la tour et trouve une clé derrière la porte.',
    'La serrure|Milo ouvre la porte de la tour avec la clé.',
    'Le miroir|Milo découvre un miroir à la place de la fenêtre.',
    'Le reflet|Milo voit son père dans le miroir de la tour.',
    'Le passage|Milo traverse le miroir et retrouve son père.'],
  ['de','Das Ei','Dino','Der kleine Dino sucht seine Familie und findet ein Ei im Wald.',
    'Ein Geräusch|Dino hört im Wald eine Stimme aus dem Ei.',
    'Die Spur|Dino sieht die Spur eines Riesen neben dem Ei.',
    'Die Mutter|Dino entdeckt seine Mutter hinter dem Baum im Wald.',
    'Zu Hause|Dino trägt das Ei mit seiner Mutter nach Hause.'],
  ['ru','Письмо','Анна','Анна ищет брата на вокзале и находит письмо под скамейкой.',
    'Адрес|Анна читает письмо и узнаёт адрес дома.',
    'Зеркало|Анна замечает в письме зеркальные буквы.',
    'Шифр|Анна читает имя брата в зеркале.',
    'Встреча|Анна встречает брата на вокзале у скамейки.'],
  ['he','המפתח','נועה','נועה מחפשת את אחיה ומוצאת מפתח ליד השער של הבית.',
    'הדלת|נועה פותחת את הדלת עם המפתח.',
    'הקול|נועה שומעת קול מאחורי השער.',
    'החדר|נועה מגלה חדר נסתר בבית של אחיה.',
    'המשפחה|נועה חוזרת הביתה עם אחיה והמפתח.'],
  ['en','The Glass Tide','Rae','Rae wants to save the boats. She lights the lighthouse but a second lamp answers at sea.',
    'The Signal|Rae counts three flashes from the lamp at sea.',
    'The Wreck|Rae sees that the lamp shines from a sunken boat.',
    'The Diver|Rae spots the diver holding the lamp below the boat.',
    'Safe Harbour|Rae guides the diver and the boats home.'],
  ['es','El puente','Luis','Luis busca a su familia y encuentra una foto bajo el puente de la ciudad.',
    'La fecha|Luis descubre que la foto es de mañana.',
    'El río|Luis ve la misma foto en el río bajo el puente.',
    'La niña|Luis encuentra a su hija con la foto en la mano.',
    'En casa|Luis cruza el puente con su familia y guarda la foto.'],
  ['en','Kitchen science','sourdough','The bubbles in sourdough come from the yeast in the dough.',
    'Water|How water changes the texture of sourdough.',
    'Heat|Why the heat of the oven lifts sourdough.',
    'Storage|How to keep sourdough fresh in a small kitchen.'],
  ['fr','La tasse','café','Le café est une boisson dont le goût dépend de la torréfaction.',
    'La mouture|Comment la mouture change le goût du café.',
    'La chaleur|Pourquoi la température de l’eau change le café.',
    'Le filtre|Comment choisir un filtre pour le café.'],
  ['de','Energie','Solarzelle','Die Solarzelle verwandelt das Licht der Sonne in Strom.',
    'Der Winkel|Wie der Winkel die Leistung der Solarzelle verändert.',
    'Der Schatten|Warum ein Schatten auf der Solarzelle den Strom verringert.',
    'Die Pflege|Wie man die Solarzelle mit Wasser reinigt.'],
  ['ru','Оптика','линза','В камере линза направляет свет на матрицу.',
    'Фокус|Как линза меняет фокус камеры.',
    'Цвет|Почему линза разделяет белый свет на цвета.',
    'Уход|Как очищается линза без царапин.'],
]
function caso(i) {
  const [language,title,anchor,script,...linhas] = filmes[i]
  const filme = {id:'film',title,topic:'Original request '+i,script}
  const resposta = {language, kind:i<8?'story':'topic', dead:i===0?['owner']:[], episodes:linhas.map(l => {
    const [title,seed] = l.split('|')
    return {title,seed,anchor,actors:i<8?[anchor]:[]}
  })}
  return {filme,resposta}
}
const server = 'lib/temporadaServer.ts'
async function run(i, respostas, {meta, opts, source, semFala, expira, dados, abas, segundaLeitura}={}) {
  const {filme,resposta}=caso(i), calls=[], gravou=[], prazos=[]
  Object.assign(filme,dados)
  let leituras=0
  const admin={from(table){
    return {select(){return this},eq(){return this},order(){return this},
      async limit(){
        const metadata=++leituras===2 && segundaLeitura ? segundaLeitura : meta
        return {data:metadata?[{metadata,created_at:new Date().toISOString()}]:[]}
      },
      async maybeSingle(){return {data:{script:semFala?'':filme.script,render_id:i===10?'receipt':null}}},
      async insert(row){assert.equal(table,'events');gravou.push(row.metadata)}
    }
  }}
  const m=createOfflineLoader({source,mocks:{'@/lib/library/episodeLookServer':{settingsForRender:async()=>({language:resposta.language})}},env:{OPENAI_API_KEY:'offline'},globals:{
    setTimeout,clearTimeout,AbortSignal:{timeout(ms){prazos.push(ms);return {aborted:false}}},
    fetch:async(_,p)=>{
      const body=JSON.parse(p.body)
      calls.push(body)
      if(expira)p.signal.aborted=true
      const reply=respostas?.[calls.length-1]??resposta
      return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(reply)}}]})}
    }
  }})
  const pedir=(id='owner',video=filme.id)=>m(server).garantirTemporada(admin,id,{...filme,id:video,script:undefined},opts)
  const [t,outra]=await Promise.all([pedir(),abas?pedir(...abas):null])
  return {t,outra,calls,gravou,prazos,leituras,pedir,model:m('lib/aiModels.ts').AI_TEXT_MODELS.storyWriter}
}
const solto={title:'The Mystery of the Midnight Librarian',seed:'The librarian finds a key in the library at midnight.',anchor:'librarian',actors:['librarian']}
for(let i=0;i<filmes.length;i++){
  const {filme,resposta}=caso(i), {t,calls,gravou}=await run(i)
  const input=JSON.parse(calls[0].messages[1].content)
  assert.equal(input.language,resposta.language,filme.title)
  assert.equal(input.title,filme.title)
  assert.equal(input.request,filme.topic)
  assert.equal(input.narration,filme.script)
  assert.equal(t?.episodes.length,resposta.episodes.length,filme.title+' '+JSON.stringify(t))
  assert.equal(gravou.length,1)
  const ruim={...resposta,episodes:[solto,...resposta.episodes.slice(0,2)]}
  const falhou=await run(i,[ruim,ruim])
  assert.equal(falhou.t,null);assert.equal(falhou.gravou.length,0);assert.equal(falhou.calls.length,2)
}
const {resposta:ok}=caso(0)
const trio=e=>({...ok,episodes:[e,...ok.episodes.slice(1,3)]})
const primeira=ok.episodes[0]
const checks=[
 ['fala',trio(solto), r=>r.t===null],
 ['frase',trio({...solto,anchor:'dog'}), r=>r.t===null],
 ['palavra inteira',trio({...primeira,seed:'The dogwood tree loses its leaves.'}),r=>r.t===null],
 ['âncora vazia',trio({...primeira,anchor:'the'}),r=>r.t===null],
 ['morto atuando',trio({...primeira,actors:['owner'],seed:'The owner feeds the dog on the train.'}),r=>r.t===null],
 ['ressurreição',trio({...primeira,seed:'The owner comes back to life and takes the dog home.'}),r=>r.t===null],
 ['idioma declarado', {...ok,language:'fr'}, r=>r.t===null],
 ['idioma real', trio({...primeira,seed:'El perro se llama dog y vive en una casa con su familia.'}), r=>r.t===null],
 ['repetição',trio({...primeira,title:'A SECOND FARE!'}), r=>r.t===null],
 ['modelo',ok,r=>r.calls[0].model===r.model && r.calls[0].reasoning_effort==='low'],
 ['prazo',ok,r=>r.calls.length===1 && r.leituras===1 && r.t===null && !r.gravou.length,{expira:true}],
 ['nova tentativa',trio(solto),r=>r.calls.length===2 && r.t?.episodes.length===4 && r.prazos.join()==='25000',{retry:true}],
 ['antiga',ok,r=>!r.calls.length && !r.t,{meta:ok}],
 ['GET',ok,r=>!r.calls.length && !r.t,{opts:{escrever:false}}],
 ['sem narração',ok,r=>!r.calls.length && !r.t,{semFala:true}],
]
async function prova([name,response,valid,opts],source){
  const r=await run(0,[response,opts?.retry?ok:response],{...opts,source})
  return Boolean(valid(r))
}
for(const c of checks)assert.ok(await prova(c),c[0])
const post=await run(0,[ok],{meta:ok,opts:{renovarAntiga:true}})
assert.equal(post.gravou[0].version,2)
const cache=await run(0,[],{meta:post.gravou[0],opts:{escrever:false}})
assert.equal(cache.calls.length,0);assert.deepEqual(JSON.parse(JSON.stringify(cache.t)),JSON.parse(JSON.stringify(post.t)))
const batch=await run(0,[trio(solto),ok],{opts:{timeoutMs:10000}})
assert.equal(batch.prazos.join(),'25000')
assert.equal(batch.calls.length,2)
const mutantes=[
 ['fala','!contains(fala, anchor)','false'],
 ['frase','!contains(words(e.seed), anchor)','false'],
 ['âncora vazia','anchor.split(\' \').every','false && anchor.split(\' \').every'],
 ['morto atuando','!e.actors.some','true || !e.actors.some'],
 ['ressurreição','returnsAlive.test','false && returnsAlive.test'],
 ['idioma declarado','r?.language !== language','false'],
 ['idioma real','wrongLanguage(e.seed, language, script, anchor)','false'],
 ['modelo','AI_TEXT_MODELS.storyWriter','AI_TEXT_MODELS.utility'],
 ['prazo','!t || signal.aborted','!t'],
 ['nova tentativa','attempt < 2','attempt < 1'],
 ['antiga','!opts?.renovarAntiga','false'],
 ['GET','opts?.escrever === false','false'],
]
for(const [nome,de,para] of mutantes){
  assert.ok(readFileSync(server,'utf8').includes(de),nome)
  assert.equal(await prova(checks.find(c=>c[0]===nome),(f,s)=>f===server?s.replace(de,para):s),false,nome)
}
// Três frases por caso, sem uma quarta para encobrir recusas indevidas.
const exemplos={
  cachorroKo:['ko','개','개가 역에서 밤새 기다린다.','개는 비 속에서 낡은 모자를 찾았다.'],
  casaKo:['ko','집','오래된 집에서 불빛이 새어 나온다.','집으로 돌아가는 길에 발자국이 남아 있다.'],
  duplaKo:['ko','강아지','강아지가 역에서 기다린다.','강아지에게도 새로운 친구가 생겼다.'],
  arvoreKo:['ko','나','나는 역에서 기다린다.','나무 아래에 작은 강아지가 있다.',false],
  vogaisAr:['ar','مفتاح','وجد الولد مفتاحًا قديمًا في الغرفة.','فتح الولد الباب بالمِفتاح القديم.'],
  frenteAr:['ar','مفتاح','المفتاح يلمع على الطاولة الخشبية.','فالمفتاح يفتح الباب السري في القبو.'],
  comoAr:['ar','مفتاح','المفتاح يلمع على الطاولة الخشبية.','كالمفتاح يفتح الباب السري في القبو.'],
  posseAr:['ar','مفتاح','أخفى الحارس المفتاح تحت الحجر.','بحث الحارس عن مفتاحه في الظلام.'],
  livrosAr:['ar','كتب','وجد الولد كتبًا قديمة في الغرفة.','وجد الولد كلبًا تحت الحجر في الظلام.',false],
  tremEs:['es','estación','El perro viejo espera en la estación.','Las estaciones quedan vacías cuando llega la noche.'],
  papelPt:['pt','papel','O menino dobra um barco de papel.','Os papéis voam pela rua molhada.'],
  casoPt:['pt','casa','O menino volta para casa.','O caso continua em segredo.',false],
  loboEn:['en','wolf','A lone wolf watches the cabin.','The wolves circle the lantern in the snow.'],
  facaEn:['en','knife','She finds a knife in the cabin.','Two knives gleam in the snow.'],
  folhaEn:['en','leaf','A leaf falls on the cabin.','The leaves gather by the door.'],
  portoEn:['en','port','The ship leaves the port.','The boy chooses a new sport.',false],
  tremDe:['de','Zug','Der letzte Zug hält im Nebel.','Alle Züge fahren heute ohne Licht.'],
  homemDe:['de','Mann','Der Mann fährt mit dem Zug.','Der Mantel liegt am Bahnhof.',false],
  marcaJa:['ja','7-Eleven','夜の7-Elevenで傘を買う。','7-Elevenの前で猫が待っている。'],
  breveJa:['ja','7-Eleven','夜の7-Elevenで傘を買う。','7-Elevenで会う。'],
  lojaJa:['ja','7-Eleven','夜の7-Elevenで傘を買う。','8-Elevenの前で猫が待っている。',false],
  // Formas que mudam por dentro e, ao lado, a palavra parecida que é outra.
  criancaEn:['en','child','A child waits by the lighthouse.','The children light the lamp at dusk.'],
  ratoEn:['en','mouse','A mouse lives inside the clock.','Three mice ring the bell at midnight.'],
  alceEn:['en','mouse','A mouse lives inside the clock.','A moose stands on the road at midnight.',false],
  casaDe:['de','Haus','Das Haus steht allein am See.','In den alten Häusern brennt noch Licht.'],
  livroDe:['de','Buch','Das Buch liegt auf dem Tisch.','Die Bücher fallen in der Nacht vom Regal.'],
  dicionarioDe:['de','Wörterbuch','Das Wörterbuch liegt auf dem Tisch.','Die Wörterbücher fallen in der Nacht vom Regal.'],
  crimeDe:['de','Mord','Der Mord bleibt ein Rätsel für das Dorf.','Der Mörder kehrt in der Nacht in das Dorf zurück.',false],
  casteloDe:['de','Burg','Die Burg steht leer über dem Dorf.','Ein Bürger ruft in der Nacht um Hilfe.',false],
  farolPt:['pt','farol','O farol apaga na noite da tempestade.','Os faróis acendem juntos na noite seguinte.'],
  mesPt:['pt','mês','O mês termina com chuva na estação.','Os meses passam e a carta não chega à estação.'],
  mesaPt:['pt','mês','O mês termina com chuva na estação.','As mesas estão vazias quando a carta chega.',false],
  jovemEs:['es','joven','El joven cruza el puente de noche.','Los jóvenes esperan junto al río de noche.'],
  jornadaEs:['es','joven','El joven cruza el puente de noche.','La jornada termina junto al río de noche.',false],
  gatoAr:['ar','قطة','وجدت البنت قطة صغيرة في الحديقة.','عاد الولد إلى البيت مع قطته في المساء.'],
  agulhaAr:['ar','إبرة','وجدت الجدة إبرة قديمة في الصندوق.','سقطت ابرة صغيرة تحت الكرسي الخشبي.'],
  escritorioAr:['ar','مكتبة','فتح الرجل مكتبة قديمة في المدينة.','عاد الرجل إلى مكتبه في المساء.',false],
  bandeiraAr:['ar','أعلام','رفع الأولاد أعلام المدينة فوق السفينة.','وصل الرجل إلى إعلام المدينة في المساء.',false],
  alguemAr:['ar','أحد','جاء أحد من البحر في الليل.','بقي باب واحد مفتوحا في الليل.',false],
  maquinaAr:['ar','آلة','وجد الرجل آلة قديمة في الصندوق.','عادت السفينة التي غرقت في المساء.',false],
  filhoteKo:['ko','강아지','강아지가 역에서 기다린다.','소년은 강아지랑 마지막 기차를 탔다.'],
  gatoKo:['ko','고양이가','고양이가 역에서 기다린다.','소년은 고양이랑 마지막 기차를 탔다.'],
  desdeCasaKo:['ko','집','오래된 집에서 불빛이 새어 나온다.','발자국은 집에서부터 역까지 이어졌다.'],
  amorKo:['ko','사랑','두 사람의 사랑이 역에서 시작된다.','소년은 역에서 사과 하나를 샀다.',false],
  idadeKo:['ko','나이랑','소년은 이름과 나이랑 주소를 적었다.','나는 역에서 마지막 기차를 기다린다.',false],
  dogs:['en','dog','The dogs wait at the gate.','The dog finds the key at the gate.'],
  boxes:['en','box','The boxes are on the train.','A box falls off the train.'],
  caes:['pt','cão','Os cães saem da casa.','O cão volta para a casa.'],
  produtoKo:['ko','iPhone 16','새로운 iPhone 16으로 사진을 찍을 수 있다.','iPhone 16으로 찍다.'],
  gatos:['pt','gato','Os gatos saem da casa.','O gato volta para a casa.'],
  gatosES:['es','gatos','Un gato sale de la casa.','Los gatos vuelven a la casa.'],
  chats:['fr','chat','Les chats attendent le train.','Le chat monte dans le train.'],
  cani:['it','cane','I cani aspettano il treno.','Il cane sale sul treno.'],
  coreano:['ko','강아지','강아지가 역에서 기다린다.','강아지는 역에서 가방을 찾았다.'],
  arabe:['ar','مفتاح','المفتاح في البيت القديم.','فتح الرجل الباب بالمفتاح.'],
  arabe2:['ar','مفتاح','وجد الولد قفلا والمفتاح.','بحث الولد عن مكان للمفتاح.'],
  numero:['ja','iPhone 16','このiPhone 16は夜に撮影できます。','iPhone 16で夜を撮る。'],
  numeroErrado:['ja','iPhone 16','このiPhone 16は夜に撮影できます。','iPhone 17で夜を撮る。',false],
  mortoPlural:['en','ticket','The dogs leave a ticket on the floor.','The dog picks up a ticket on the floor.',false,'dogs','dog'],
  mortoKo:['ko','강아지','강아지가 역에서 기다린다.','강아지는 역에서 가방을 찾았다.',false,'강아지가','강아지는'],
  mortoAr:['ar','مفتاح','المفتاح في البيت القديم.','فتح الرجل الباب بالمفتاح.',false,'الرجل','والرجل'],
  kanji:['ja','犬','年老いた犬は駅で最後の列車を待っていた。','犬は駅のホームで古い切符を見つけた。'],
  estação:['ja','駅','年老いた犬は駅で最後の列車を待っていた。','古い駅にはまだ赤い帽子が残っていた。'],
  partícula:['ja','は','年老いた犬は駅で最後の列車を待っていた。','古い駅にはまだ赤い帽子が残っていた。',false],
  chinês:['zh','猫','老人和猫一起在河边等待最后一班船。','猫在河边的小船上找到了一把钥匙。'],
  tailandês:['th','แมว','เจ้าแมวเดินตามเจ้าของไปที่สถานี','เจ้าแมวพบตั๋วเก่าที่หน้าสถานีรถไฟ'],
  anúncio:['ja','iPhone','このiPhoneは夜でも美しい写真を撮影できます。','新しいiPhoneで夜の街を鮮明に撮影する方法。'],
  breve:['ja','iPhone','このiPhoneは夜でも美しい写真を撮影できます。','iPhoneで夜を撮る。'],
  hebraico:['he','iPhone','המצלמה של הiPhone מצלמת תמונות ברורות בלילה.','כך מצלמים את הרחוב בלילה עם הiPhone החדש.'],
  idioma:['ja','iPhone','このiPhoneは夜でも美しい写真を撮影できます。','The iPhone is the best device for photos in the dark.',false],
  russo:['ru','Александр','У Александра на вокзале пропал старый билет.','Александру принесли билет на последний поезд.'],
  polonês:['pl','Marek','Na stacji nie było Marka, został tylko jego bilet.','Marek odnalazł swój bilet na peronie.'],
  ucraniano:['uk','Олена','У Олени зник квиток на останній поїзд.','Олена знаходить квиток на пероні.'],
  tcheco:['cs','Pavel','Na nádraží čeká pes na Pavla.','Pavel najde na nádraží ztraceného psa.'],
  turco:['tr','Deniz','Denizin bileti tren istasyonunda kaldı.','Deniz bileti istasyonda buldu.'],
  alemão:['de','Peters','Peter wartet auf den letzten Zug.','Peters Hund findet die Karte am Bahnhof.'],
  prefixo:['he','נועה','לנועה נשאר רק מפתח קטן ליד השער.','נועה מצאה את הדלת שהמפתח פותח.'],
  curto:['pl','mar','Mark znalazł stary bilet na peronie.','Mar znalazł swoją torbę przy pociągu.',false],
  longo:['de','Bahnhof','Die Bahn fährt durch die Stadt.','Der Bahnhof öffnet wieder am Morgen.',false],
  morto:['pl','bilet','Po śmierci Marka został tylko bilet na pociąg.','Marek kupuje nowy bilet na pociąg.',false,'Marka','Marek'],
  morta:['he','מפתח','אחרי מותה של נועה נשאר מפתח אחד.','לנועה יש מפתח והיא פותחת את הדלת.',false,'נועה','לנועה'],
}
const casos={}
for(const [nome,[language,anchor,script,seed,vale=true,morto,ator]] of Object.entries(exemplos)){
  const titles=anchor==='iPhone'?['iPhone','iPhone Pro',language==='he'?'iPhone בלילה':'iPhone 夜']:[anchor+' I',anchor+' II',anchor+' III']
  const r={language,kind:anchor==='iPhone'?'topic':'story',dead:morto?[morto]:[],
    episodes:titles.map((title,i)=>({title,seed:seed+' '+(i+1),anchor,actors:ator?[ator]:[]}))}
  casos[nome]=async source=>{
    const x=await run(0,[r,r],{source,dados:{script,language}})
    return x.calls.length===(vale?1:2) && Boolean(x.t)===vale && x.gravou.length===Number(vale)
  }
}
casos.rubrica=async source=>{
  const x=await run(0,null,{source,dados:{script:'[HOOK] (Visual: wide shot...) (Music swells)\n(Music fades)'}})
  return !x.calls.length && !x.gravou.length && !x.t
}
casos.aparte=async source=>{
  const script='HOOK: (Visual: wide shot...) The dog (still hungry) waits. (Music swells) The train arrives.\n(Visual: station) He boards.'
  const x=await run(0,null,{source,dados:{script}})
  return JSON.parse(x.calls[0].messages[1].content).narration==='The dog (still hungry) waits. The train arrives. He boards.'
}
casos.abas=async source=>{
  const x=await run(0,null,{source,abas:[]})
  return x.t && x.t===x.outra && x.calls.length===1 && x.gravou.length===1
}
casos.isolamento=async source=>{
  for(const abas of [['outraConta'],['owner','outroFilme']]){
    const x=await run(0,null,{source,abas})
    if(x.calls.length!==2 || x.gravou.length!==2)return false
  }
  return true
}
casos.liberação=async source=>{
  const x=await run(0,[trio(solto),trio(solto),ok],{source,abas:[]})
  return !x.t && !x.outra && Boolean(await x.pedir()) && x.calls.length===3
}
casos.releitura=async source=>{
  const outra=structuredClone(post.gravou[0])
  outra.episodes[0].title='Already written'
  const x=await run(0,null,{source,segundaLeitura:outra})
  return x.t?.episodes[0].title==='Already written' && x.leituras===2 && !x.gravou.length
}

// Executa a decisão de envio das duas rotas, com a memória e o transporte simulados.
const wall='app/api/admin/send-next-episode-wall/route.ts'
const letter='app/api/admin/send-season-letter/route.ts'
async function carta(rota,modo,source){
  const envios=[], opcoes=[]
  const m=createOfflineLoader({
    source:(f,s)=>{
      const texto=source?source(f,s):s
      const inicio=texto.indexOf('for (const d of batch) {')
      const fim=texto.indexOf('if (!res.ok)',inicio)
      assert.ok(inicio>0 && fim>inicio)
      return 'export async function lote(batch){ const resultados=[]; let semTemporada=0; '+texto.slice(inicio,fim)+' } catch(e){throw e} } }'
    },
    globals:{
      admin:{}, RESEND_API_KEY:'offline',FROM_EMAIL:'local',REPLY_TO:'local',
      assunto:()=>'',unsubscribeHeaders:()=>({}),corpoHtml:()=>'',corpoTexto:(...a)=>(rota===wall?a.at(-1):a[0])?.episodes[0].title??'sem bloco',
      garantirTemporada:async(_,id,filme,opts)=>{
        opcoes.push(opts)
        if(modo==='erro')throw Error('prazo')
        const x=await run(0,null,{opts,meta:ok,semFala:modo==='sem'})
        return x.t
      },
      fetch:async(_,p)=>{envios.push(JSON.parse(p.body).text);return {ok:true}},
    }
  })
  await m(rota).lote([{id:'owner',filmeRaw:{id:'film'},saldo:4,custo:1}])
  return opcoes[0]?.timeoutMs===10000 &&
    (modo==='antiga'?envios.join()===primeira.title:rota===wall?envios.join()==='sem bloco':!envios.length)
}
casos.wall=source=>carta(wall,'antiga',source)
casos.letter=source=>carta(letter,'antiga',source)
casos.sem=source=>carta(wall,'sem',source)
casos.erro=source=>carta(wall,'erro',source)
casos.semCarta=source=>carta(letter,'sem',source)
for(const [nome,testar] of Object.entries(casos))assert.ok(await testar(),nome)

// F: mesma escrita mesmo quando o primeiro cliente desiste antes de o segundo chegar.
async function corrida(lotePrimeiro, source) {
  const {filme,resposta}=caso(0)
  let chamadas=0, escritas=0, soltar
  const liberar = new Promise(resolve=>{soltar=resolve})
  const admin={from:()=>({select(){return this},eq(){return this},order(){return this},
    limit:async()=>({data:[]}),insert:async()=>{escritas++}})}
  const garantir=createOfflineLoader({source,env:{OPENAI_API_KEY:'offline'},globals:{setTimeout,clearTimeout,AbortSignal,
    fetch:async(_,p)=>{
      chamadas++
      await liberar
      p.signal.throwIfAborted()
      return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(resposta)}}]})}
    }}})(server).garantirTemporada
  const pedir=timeoutMs=>garantir(admin,'owner',filme,{timeoutMs})
  const primeiro=pedir(lotePrimeiro?40:500)
  const segundo=pedir(lotePrimeiro?500:40)
  setTimeout(soltar,100)
  const curto=await (lotePrimeiro?primeiro:segundo)
  const terceiro=garantir(admin,'owner',filme,{timeoutMs:500,escrever:false})
  const longo=await (lotePrimeiro?segundo:primeiro)
  return curto===null && !!longo && longo===await terceiro && chamadas===1 && escritas===1
}
for (const primeiro of [true,false]) assert.ok(await corrida(primeiro))
for (const [de,para] of [['AbortSignal.timeout(25_000)','AbortSignal.timeout(opts?.timeoutMs)'],
  ['clearTimeout(timer)','clearTimeout(timer); emCurso.delete(chave)']]){
  assert.equal(await corrida(true,(f,s)=>f===server?s.replace(de,para):s),false,de)
}
const extras=[
  ['cachorroKo','가-힣]$/u','a-z]$/u'],
  ['duplaKo','(?:도|만|은|는)?',''],
  ['vogaisAr',String.raw`.replace(/[\u064b-\u0652\u0670]/gu, '')`,''],
  ['frenteAr','[وف]','[و]'],
  ['comoAr','[بلك]?ال','[بل]?ال'],
  ['posseAr','|ه|ك|ي','|ك|ي'],
  ['tremEs','[áéíóú]','[aeiou]'],
  ['papelPt',"+ 'éis'","+ 'ies'"],
  ['loboEn','/(?:f|fe)$/','/fe$/'],
  ['facaEn','/(?:f|fe)$/','/f$/'],
  ['tremDe',"language === 'de'",'false'],
  ['criancaEn','irregular[s] === p','false'],
  ['ratoEn','irregular[s] === p','false'],
  ['casaDe','/ern?$/','/er$/'],
  ['livroDe','/ern?$/','/e$/'],
  ['dicionarioDe','[äöü](?=[^äöü]*$)','[äöü]'],
  ['crimeDe','pluralEr.test(s)','true'],
  ['farolPt',"'óis'","'ois'"],
  ['mesPt','/[áê]s$/','/[á]s$/'],
  ['jovemEs',"s.endsWith('n') && semAcento(p)","s.endsWith('n') && p"],
  ['gatoAr',"'ة'","'ت'"],
  ['agulhaAr','|| semHamza(a, b) || semHamza(b, a)',''],
  ['alguemAr','formas(y, [/^[وف]?(?:لل|[بلك]?ال)/u])','formas(y)'],
  ['maquinaAr',"&& !termo.startsWith('ال')",''],
  ['filhoteKo',"['이랑', '랑']","['이랑']"],
  ['gatoKo',"['이랑', '랑']","['이랑']"],
  ['desdeCasaKo','에서부터|',''],
  ['amorKo','&& !/^[사노자파벼고도화유아이]랑$/u.test(s)',''],
  ['idadeKo','aberta(s.slice(0, -fim.length)) === (i === 1)','true'],
  ['breveJa',String.raw`/^[\p{Script=Latin}\p{N} ]+$/u`,String.raw`/^\p{Script=Latin}[\p{Script=Latin}\p{N} ]*$/u`],
  ['dogs',"if (p === s + 's')","if (false)"],
  ['cani',"language === 'it'","false"],
  ['coreano',"language === 'ko'","false"],
  ['arabe',"language === 'ar'","false"],
  ['numero',"words(text).replaceAll(anchor, ' ')","words(text)"],
  ['mortoPlural','contains(words(v), d) || contains(d, words(v))','words(v) === d'],
  ['kanji','!substantivoCurto.test(w)','true'],
  ['anúncio',"' $& '","'$&'"],
  ['breve',"if (/^(ja|zh|th|he|ko|ar)$/","if (false && /^(ja|zh|th|he|ko|ar)$/"],
  ['hebraico','wrongLanguage(e.seed, language, script, anchor)','wrongLanguage(e.title, language, script, anchor)'],
  ['russo','prefixo >= 3','prefixo >= 30'],
  ['polonês','prefixo >= 3','prefixo >= 4'],
  ['prefixo',"language === 'he'",'false'],
  ['curto','b.length) < 4','b.length) < 3'],
  ['longo','prefixo >= 5 ? 3 : 2','100'],
  ['morto','contains(words(v), d) || contains(d, words(v))','words(v) === d'],
  ['rubrica','(^|[.!?…。！？])','(?!)'],
  ['abas','if (!tarefa)','if (true)'],
  ['isolamento','JSON.stringify([userId, videoId])','videoId'],
  ['liberação','emCurso.delete(chave)','void 0'],
  ['releitura','const recente = await memoria(admin, userId, videoId)','const recente = null'],
  ['wall','renovarAntiga: true','renovarAntiga: false',wall],
  ['letter','renovarAntiga: true','renovarAntiga: false',letter],
  ['sem','const res = await fetch','if (!temporada) continue; const res = await fetch',wall],
]
for(const [nome,de,para,arquivo=server] of extras){
  assert.ok(readFileSync(arquivo,'utf8').includes(de),nome)
  const alterar=(f,s)=>f===arquivo?s.replace(de,()=>para):s
  assert.equal(Boolean(await casos[nome](alterar)),false,nome)
}
console.log('12 filmes originais + '+Object.keys(casos).length+' casos da volta. '+(mutantes.length+extras.length+2)+' mutantes detectados.')
