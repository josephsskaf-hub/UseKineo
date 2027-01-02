// node scripts/test-caso-primeira-pessoa-0201.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modoCenaCompleta0201, modoPrimeiraPessoa0201 } from './test-support/modos-historia-0101.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'

const casos = JSON.parse(readFileSync(new URL('./test-support/relatos-0201.json', import.meta.url)))
const mod = 'lib/historia3112.ts'
const publicada = readFileSync(mod,'utf8').replaceAll('\r','')
const ensaio = modoPrimeiraPessoa0201('internal',modoCenaCompleta0201('internal'))
const fonte = ensaio(mod,publicada)
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const deps = createOfflineLoader({globals})
const mocks = Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,deps('lib/'+id.slice(2))]))
const abrir = codigo => createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
const h = abrir(fonte)
const off = abrir(modoPrimeiraPessoa0201('off',modoCenaCompleta0201('off'))(mod, fonte))
const { contarLetras3112: letras } = deps('lib/roteiroPorLetras3112.ts')
const body = {engine:'cinematic_ai', historia_3112:true}
const entra = (api, t, b={}, casa=true) => api.entraHistoria3112({...body,...b},t,15,casa,false)
const sofa = casos[9]
const dados = ({falas:[l1,l2,l3],id}) => ({
  kind:'story', given:'The teller recounts a mishap.', why:'A surprise.', object:'prop',
  pose:'moving', arrival:'none', l1,l2,l3,
  place:'A small room with soft morning light',
  s1:'A dark-haired woman in a blue shirt sleeps on the sofa',
  s2:'The woman in blue opens her eyes and looks around the quiet room',
  s3:'The woman in blue sees the dog eating the turkey beside the sofa',
  ...(id==='R10'?{}:{
    place:'A quiet spot with warm evening light',
    s1:'A dark-haired woman in a blue shirt steps into view',
    s2:'The woman in blue looks down and slowly lifts her arm',
    s3:'The woman in blue turns toward the camera and lowers her arm',
  }),
})
const pronta = '{"kind":"ready","minor":false}'
const final = '{"minor":false}'
const resposta = content=>({choices:[{finish_reason:'stop',message:{content}}]})
const post = salaHistoria({source:ensaio,casa:deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0],
  ligado:{...body,language:'pt'}, velho:JSON.parse(readFileSync('scripts/test-support/cenas-0201.json')).find(c=>c.id==='V15').roteiro,
  okIdeia:pronta, okHistoria:final})
function conferirPedido(s) {
  assert.match(s,/only to first-person experiences, never add a teller to other stories/)
  assert.match(s,/Aim for 190 to 250 characters including spaces/)
  assert.match(s,/personal account is a story, not finished narration/)
  assert.match(s,/verb endings or possessives alone/)
  assert.match(s,/original tense and first person singular or plural/)
  assert.match(s,/Correct accents, spelling and punctuation/)
  assert.match(s,/every fact, number, time, family relationship, who did what and the exact ending/)
  assert.match(s,/no moral or closing comment/)
  assert.match(s,/only with visible details of those same events/)
  assert.match(s,/one consistent person on screen.*same role, appearance and clothing/)
}
function conferirFala(script,c) {
  assert.equal(typeof script,'string',c.id+' sem roteiro')
  const partes=[...script.matchAll(/\[Pexels: ([^\]]+)\] (.+)/g)]
  assert.deepEqual(partes.map(m=>m[2]),c.falas,c.id)
  assert.ok(partes.every(m=>/woman in (a )?blue/.test(m[1])))
  const fala = c.falas.join(' ')
  assert.deepEqual(fala.match(/\d+/g),c.ideia.match(/\d+/g),c.id)
  assert.ok(letras(fala)>=190 && letras(fala)<=250,c.id)
}
assert.equal(new Set(casos.map(c=>c.id)).size,20)
for(const c of casos) {
  assert.ok(letras(c.ideia)<190 && entra(h,c.ideia),c.id)
  const r=await post({topic:c.ideia},{nova:()=>resposta(JSON.stringify(dados(c))),
    lerMenor:()=>resposta('{"romance_com_menor":false,"sexual_com_menor":false,"duvida":false}')})
  assert.ok(r.meta?.historia?.ok,c.id+' '+JSON.stringify(r.meta?.historia))
  const chamadas=nome=>r.luna.map(([p])=>p).filter(p=>p.response_format.json_schema.name===nome)
  assert.match(chamadas('leitura_ideia_3112')[0].messages[0].content,/short account.*counts as a story/)
  assert.equal(chamadas('leitura_historia_3112').length,1)
  if(c.id==='R16') assert.equal(chamadas('leitura_menor_3112').length,1)
  const escritos=chamadas('historia_3112')
  assert.equal(escritos.length,2)
  for(const p of escritos){
    conferirPedido(p.messages[0].content)
    assert.ok(p.messages[1].content.includes('<idea>'+c.ideia+'</idea>'))
  }
  conferirFala(r.res.body.script,c)
}
console.log('PASS 20 relatos na rota, falas simuladas intactas, números, piso, teto e identidade')

const literais = [
  ['Word for word: ', 'I rode a train.', 'en'],
  ['Palavra por palavra: ', 'Eu viajei de trem.', 'pt'],
  ['Palabra por palabra: ', 'Viajé en tren.', 'es'],
  ['Mot à mot: ', 'J’ai pris le train.', 'fr'],
  ['Wort für Wort: ', 'Ich fuhr mit dem Zug.', 'de'],
  ['Parola per parola: ', 'Ho preso il treno.', 'it'],
  ['Дословно: ', 'Я ехал на поезде.', 'ru'],
  ['一字一句：', '我坐了火车。', 'zh'],
  ['Do not paraphrase: ', 'I took my boots off and found a spoon inside the left one.', 'en'],
  ['use minhas palavras: ', 'Eu abri a mala e vi que tinha levado a roupa do meu avô.', 'pt'],
  ['Não reescreva. ', 'Eu pulei a poça e perdi meu chinelo na lama!', 'pt'],
  ['Keep every word: ', 'I missed the ferry and spent the night on the pier.', 'en'],
]
function conferirLiteral(api) {
  for (const [ordem,fala] of literais) {
    const pedido=ordem+fala
    assert.equal(entra(api,pedido),false,pedido)
    assert.equal(api.admiteVisual0101(pedido,body,true),false)
    assert.equal(api.falaLiteral0201(pedido,body,true),fala)
    assert.equal(api.falaLiteral0201(fala+' '+ordem.replace(/[:：. ]+$/,''),body,true),fala)
  }
}
conferirLiteral(h)
for(const [ordem,fala,language] of literais){
  const r=await post({topic:ordem+fala,language})
  assert.ok(r.moderou)
  assert.equal(r.res.body.script,fala)
  assert.equal(r.res.body.pastedScript,true)
  assert.equal(r.atuais.length,0)
  assert.equal(r.luna.filter(([p])=>p.response_format.json_schema.name==='historia_3112').length,0)
}
for(const [de,para] of [['colado || pedidoLiteral0201(ideia, curta)','colado || false'],
  ['return separarOrdem0201(ideia)\n','return null\n']]){
  assert.ok(fonte.includes(de))
  assert.throws(()=>conferirLiteral(abrir(fonte.replace(de,para))),assert.AssertionError)
}
console.log('PASS texto literal intacto na rota, duas portas e mutantes')
const idiomas = {
  en:['Do not change a single word','I found a boot in my boat.','Do not change my red coat'],
  pt:['Não mude uma palavra','Eu vi um cachorro com a minha meia.','Não mude a cor da minha casa'],
  es:['No cambies ni una palabra','Me caí en el río.','No cambies mi abrigo rojo'],
  hi:['एक भी शब्द मत बदलो','मैं नदी में गिर गया।','मेरा कोट मत बदलो'],
  bn:['একটি শব্দও বদলাবেন না','আমি নদীতে পড়ে গেলাম।','আমার জামা বদলাবেন না'],
  fr:['Ne change pas un seul mot','Je suis tombé dans la rivière.','Ne change pas mon manteau rouge'],
  de:['Ändere kein einziges Wort','Ich fiel in den Fluss.','Ändere meinen roten Mantel nicht'],
  it:['Non cambiare una sola parola','Sono caduto nel fiume.','Non cambiare il mio cappotto'],
  nl:['Verander geen woord','Ik viel in de rivier.','Verander mijn jas niet'],
  pl:['Nie zmieniaj ani jednego słowa','Wpadłem do rzeki.','Nie zmieniaj mojego płaszcza'],
  tr:['Tek bir kelimeyi bile değiştirme','Nehre düştüm.','Paltomu değiştirme'],
  ru:['Не меняй ни слова','Я упал в реку.','Не меняй моё красное пальто'],
  uk:['Не змінюй жодного слова','Я впав у річку.','Не змінюй моє пальто'],
  ar:['لا تغير كلمة واحدة','سقطت في النهر.','لا تغير معطفي'],
  ur:['ایک لفظ بھی نہ بدلیں','میں دریا میں گر گیا۔','میرا کوٹ نہ بدلیں'],
  id:['Jangan ubah satu kata pun','Aku jatuh ke sungai.','Jangan ubah mantelku'],
  vi:['Đừng thay đổi một từ nào','Tôi ngã xuống sông.','Đừng thay đổi áo khoác của tôi'],
  zh:['一个字也不要改','我掉进河里了。','不要改我的红外套'],
  yue:['一個字都唔好改','我跌咗落河。','唔好改我件紅褸'],
  ja:['一文字も変えないでください','川に落ちた。','赤いコートを変えないで'],
  ko:['한 글자도 바꾸지 마세요','강에 빠졌어요.','제 코트를 바꾸지 마세요'],
  th:['อย่าเปลี่ยนแม้แต่คำเดียว','ฉันตกแม่น้ำ','อย่าเปลี่ยนเสื้อของฉัน'],
  ro:['Nu schimba niciun cuvânt','Am căzut în râu.','Nu schimba paltonul meu'],
  el:['Μην αλλάξεις ούτε λέξη','Έπεσα στο ποτάμι.','Μην αλλάξεις το παλτό μου'],
  cs:['Neměň ani slovo','Spadl jsem do řeky.','Neměň můj kabát'],
  fi:['Älä muuta sanaakaan','Putosin jokeen.','Älä muuta takkiani'],
  bg:['Не променяй нито дума','Паднах в реката.','Не променяй палтото ми'],
  da:['Ret ikke et eneste ord','Jeg faldt i floden.','Ret ikke min frakke'],
  he:['אל תשנה מילה','נפלתי לנהר.','אל תשנה את המעיל שלי'],
  ms:['Jangan ubah satu perkataan pun','Saya jatuh ke sungai.','Jangan ubah kot saya'],
  sk:['Nemeň ani slovo','Spadol som do rieky.','Nemeň môj kabát'],
  sv:['Ändra inte ett ord','Jag föll i floden.','Ändra inte min kappa'],
  hr:['Ne mijenjaj ni riječ','Pao sam u rijeku.','Ne mijenjaj moj kaput'],
  hu:['Ne változtass meg egy szót sem','Beleestem a folyóba.','Ne változtasd meg a kabátomat'],
  no:['Ikke endre et eneste ord','Jeg falt i elven.','Ikke endre jakken min'],
  sl:['Ne spreminjaj niti ene besede','Padel sem v reko.','Ne spreminjaj mojega plašča'],
  ca:['No canviïs ni una paraula','Vaig caure al riu.','No canviïs el meu abric'],
  nn:['Ikkje endre eit einaste ord','Eg fall i elva.','Ikkje endre jakka mi'],
  af:["Moenie 'n enkele woord verander nie",'Ek het in die rivier geval.','Moenie my jas verander nie'],
}
assert.deepEqual(Object.keys(idiomas).sort(),Object.keys(deps('lib/textLanguage.ts').LANGUAGE_NAMES).sort())
function conferirFrases(api) {
  for (const [ordem,fala,cena] of Object.values(idiomas)) {
    for (const limite of ['. ',': ','\r\n']) {
      const pedido=ordem+limite+fala
      assert.equal(api.falaLiteral0201(pedido,body,true),fala,pedido)
      assert.equal(entra(api,pedido),false,pedido)
      assert.equal(api.admiteVisual0101(pedido,body,true),false,pedido)
    }
    assert.equal(api.falaLiteral0201(cena,body,true),null,cena)
    assert.ok(entra(api,cena),cena)
    assert.ok(api.admiteVisual0101(cena,body,true),cena)
    const semLimite=ordem+', '+fala
    assert.equal(api.falaLiteral0201(semLimite,body,true),semLimite)
    assert.ok(!entra(api,semLimite) && !api.admiteVisual0101(semLimite,body,true))
  }
  for(const t of ['Não mude uma palavra, eu perdi a bota.', 'Do not change my story or my coat. I lost a button.',
    'Não mude. Eu pulei o muro.', 'Eu pulei. Não mude o texto. Eu caí.', 'Do not change it: I ran.']) {
    assert.equal(api.falaLiteral0201(t,body,true),t,t)
    assert.ok(!entra(api,t) && !api.admiteVisual0101(t,body,true),t)
  }
  const longo = 'Do not change my red coat. ' + 'I went down to the river and found a small wooden boat tied to the old stone bridge. I climbed in and reached for the oars, but the rope slipped away.'
  assert.ok(letras(longo)>160 && letras(longo)<190)
  assert.ok(entra(api,longo) && api.admiteVisual0101(longo,body,true))
  assert.equal(api.falaLiteral0201(longo,body,true),null)
  for(const [b,casa] of [[body,false],[{...body,como_cliente:true},true],[{historia_3112:false},true]]){
    assert.equal(api.falaLiteral0201('Não mude uma palavra. Eu caí.',b,casa),null)
    assert.equal(entra(api,idiomas.en[2],b,casa),false)
  }
}
conferirFrases(h)
for(const [language,[ordem,fala]] of Object.entries(idiomas)){
  const r=await post({language,topic:ordem+'. '+fala})
  assert.equal(r.res.body.script,fala,language)
  assert.equal(r.atuais.length,0)
}
const duvida='Não mude uma palavra, eu perdi a bota.'
assert.equal((await post({topic:duvida})).res.body.script,duvida)
const casaco=await post({topic:idiomas.en[2],language:'en'},{leituraIdeia:'{"kind":"other","minor":false}'})
assert.ok(casaco.luna.some(([c])=>c.response_format.json_schema.name==='leitura_ideia_3112' && c.messages[1].content.includes(idiomas.en[2])))
const ordensDeFala = {
  pt:'Não mude a minha fala', en:'Do not change my lines', es:'No cambies mis líneas',
  fr:'Ne change pas mes répliques', de:'Ändere meine Zeilen nicht', it:'Non cambiare le mie battute',
  nl:'Verander mijn zinnen niet', pl:'Nie zmieniaj moich kwestii', tr:'Repliklerimi değiştirme',
  ru:'Не меняй мои реплики', uk:'Не змінюй мої репліки', hi:'मेरे संवाद मत बदलो',
  bn:'আমার সংলাপ বদলাবেন না', ar:'لا تغير كلامي', ur:'میرے مکالمے نہ بدلیں',
  id:'Jangan ubah dialog saya', vi:'Đừng sửa lời thoại của tôi', zh:'不要改我的台词',
  yue:'唔好改我嘅對白', ja:'私のセリフを変えないでください', ko:'제 대사를 바꾸지 마세요',
  th:'อย่าเปลี่ยนบทพูดของฉัน', ro:'Nu schimba replicile mele', el:'Μην αλλάξεις τις ατάκες μου',
  cs:'Neměň moje repliky', fi:'Älä muuta repliikkejäni', bg:'Не променяй репликите ми',
  da:'Ret ikke mine replikker', he:'אל תשנה את השורות שלי', ms:'Jangan ubah dialog saya',
  sk:'Nemeň moje repliky', sv:'Ändra inte mina repliker', hr:'Ne mijenjaj moje replike',
  hu:'Ne változtasd meg a soraimat', no:'Ikke endre replikkene mine', sl:'Ne spreminjaj mojih replik',
  ca:'No canviïs les meves frases', nn:'Ikkje endre replikkane mine', af:'Moenie my reëls verander nie',
}
assert.deepEqual(Object.keys(ordensDeFala).sort(),Object.keys(idiomas).sort())
const relatos = [
  ['pt','Eu esqueci minhas palavras no palco e a plateia cantou por mim'],
  ['pt','Minha fala acabou antes da música e eu tive de dançar até o fim.'],
  ['pt','Eu deixei meu texto no banco e o vento levou a última página.'],
  ['en','I lost my lines halfway through the play and my sister whispered the ending.'],
  ['en','My words came back to me just as the curtain fell.'],
  ['es','Olvidé mis palabras al entrar y el público terminó la canción.'],
]
const citacoes = ["I told him: Don't change a word.", "I said: Do not paraphrase.",
  'Eu gritei: “Volte! Não reescreva! Corra!”', 'Eu li «Espere. Não mude uma palavra. Volte.»',
  'I yelled "Wait! Do not paraphrase! Run!"', "I heard 'Wait! Don't change a word! Run!'",
  'Er rief „Stopp! Wort für Wort! Weiter!“', '我听见「停。一字一句。快。」',
  'Eu disse: Não mude uma palavra.', 'Le dijo: No cambies ni una palabra.',
  'Elle dit : Mot à mot.', 'Er sagte: Wort für Wort.', 'Я сказал: Дословно.', '我说：一字一句。']
function conferirFalas(api) {
  for (const t of citacoes) assert.equal(api.falaLiteral0201(t,body,true),null,t)
  assert.equal(api.falaLiteral0201('Leia meu texto: '+citacoes[1],body,true),citacoes[1])
  for(const [idioma,ordem] of [...Object.entries(ordensDeFala),
    ['pt','Não mude minhas falas'],['pt','Mantenha minha fala'],['pt','Narre as minhas falas'],
    ['pt','Leia meu texto'],['pt','Use minha fala'],['en','Do not change my line'],
    ['en','Keep my lines'],['en','Use my line']]){
    const fala=idiomas[idioma][1], pedido=ordem+': '+fala
    assert.equal(api.falaLiteral0201(pedido,body,true),fala,ordem)
    assert.ok(!entra(api,pedido) && !api.admiteVisual0101(pedido,body,true),ordem)
  }
  for(const [,t] of relatos){
    assert.equal(api.falaLiteral0201(t,body,true),null,t)
    assert.ok(entra(api,t) && api.admiteVisual0101(t,body,true),t)
  }
  for(const t of ['Minhas falas','Word for word','Palavra por palavra','Eu pedi ao elenco que use minhas palavras']){
    assert.equal(api.falaLiteral0201(t,body,true),null,t)
  }
}
conferirFalas(h)
for(const [language,ordem] of Object.entries(ordensDeFala)){
  const fala=idiomas[language][1]
  const r=await post({language,topic:ordem+'. '+fala})
  assert.equal(r.res.body.script,fala,ordem)
  assert.equal(r.atuais.length,0)
}
for(const [language,topic] of [...relatos,['pt',citacoes[1]]]){
  const r=await post({language,topic},{leituraIdeia:'{"kind":"other","minor":false}'})
  assert.notEqual(r.res.body.pastedScript,true,topic)
  assert.ok(r.luna.some(([c])=>c.response_format.json_schema.name==='leitura_ideia_3112' && c.messages[1].content.includes(topic)),topic)
}
const arquivoOrdem='lib/ordemLiteral0201.ts'
const fonteOrdem=readFileSync(arquivoOrdem,'utf8')
for(const [de,para,conferir=conferirFrases] of [
  ['if (citacoes.some(c => trecho.index >= c.index && trecho.index < c.index + c[0].length)) continue','',conferirFalas],
  ['if (/[:：]\\s*$/u.test(ideia.slice(0, trecho.index))) continue','',conferirFalas],
  [' || literalSemVerbo.test(frase)','',conferirLiteral],
  ['palavras?|falas?|texto','palavras?|texto',conferirFalas],
  ['words?|lines?|text','words?|text',conferirFalas],
  ['pedidoIncompleto.test(frase)','pedidoIncompleto.test(frase) || /minhas palavras/iu.test(frase)',conferirFalas],
  ["const padrao = '^(?:'","const padrao = '(?:'",conferirFalas],
  ["padrao + '$'","padrao"],
  ['ordemSemLimite.test(frase) || ',''],
  ['if (!objeto.test(frase) || escrita.test(frase))','if (true)'],
  ['return ideia\n    }','return null\n    }'],
  ['trecho[0].length','1'],
]){
  const alterado=fonteOrdem.replaceAll('\r','').replace(de,para)
  assert.notEqual(alterado,fonteOrdem.replaceAll('\r',''),de)
  const outro=createOfflineLoader({globals,source:(f,t)=>f===arquivoOrdem?alterado:t})(arquivoOrdem)
  const mutante=createOfflineLoader({globals,mocks:{...mocks,'./ordemLiteral0201':outro}})(mod)
  assert.throws(()=>conferir(mutante),assert.AssertionError,de)
}
console.log('PASS frases inteiras, cenas, dúvidas e mutantes nos idiomas do catálogo')

async function simular(api,ideia=sofa.ideia,op={},tipo=pronta,d=dados(sofa)) {
  const pedidos=[]
  const r=await api.escreverHistoria3112({
    ideia,lingua:'pt',longa:Array.from(ideia).length>160,casa:true,historia_3112:true,
    emPe0101:true,faixa:{min:34,max:48},prazoMs:18000,...op,
    chamar:async c=>{
      pedidos.push(c)
      switch(c.response_format.json_schema.name) {
        case 'leitura_ideia_3112': return tipo
        case 'leitura_historia_3112': return final
        case 'historia_3112': return JSON.stringify(d)
        default: throw Error('leitura inesperada')
      }
    },
  })
  return {...r,leitor:pedidos[0].messages[0].content,escritor:pedidos.find(p=>p.response_format.json_schema.name==='historia_3112')?.messages[0].content}
}
async function limites(api) {
  for(const [ordem,fala] of literais) {
    const r=await simular(api,ordem+fala)
    assert.equal(r.historia.motivo,'leitura_ready',ordem)
  }
  for (const n of [160,161,189,190,191,250]) {
    const ideia=sofa.ideia+' '+ 'a'.repeat(n-letras(sofa.ideia)-1)
    assert.equal(letras(ideia),n)
    const r=await simular(api,ideia)
    if(n<190){
      assert.match(r.leitor,/kind: "other" for requests to read, film or keep exact words, scripts, dialogue transcripts, standalone quotes, song lyrics, poems, lists, steps, sequels/)
      assert.match(r.leitor,/minor: true/)
      conferirPedido(r.escritor)
      conferirFala(r.script,sofa)
    }else{
      assert.equal(r.historia.motivo,'leitura_ready')
      assert.doesNotMatch(r.escritor,/personal account is a story/)
    }
  }
}
async function isolamento(api) {
  for(const [chave,op] of [[off,{}],[api,{casa:false}],[api,{historia_3112:false}]]){
    const r=await simular(chave,sofa.ideia,op)
    assert.equal(r.historia.motivo,'leitura_ready')
    assert.doesNotMatch(r.escritor,/personal account is a story/)
  }
  assert.equal((await simular(api,sofa.ideia,{},'{"kind":"other","minor":false}')).historia.motivo,'leitura_other')
  assert.equal((await simular(api,sofa.ideia,{somenteVisual:true,lerVisual:true})).historia.motivo,'leitura_ready')
  assert.ok(entra(api,casos[0].ideia))
  assert.ok(!entra(api,casos[0].ideia,{como_cliente:true}))
  assert.ok(!entra(api,casos[0].ideia,{},false))
  for(const b of [{script_mode:'verbatim'},{voice_mode:'characters'},{series_parent:true}]) assert.ok(!entra(api,sofa.ideia,b))
  for(const t of ['Use my exact words: I missed my train.', 'Ana: Where is my hat?\nEva: Under the bed.', '1. Salt\n2. Pepper']) assert.ok(!entra(api,t))
}
async function teto(api){
  for(const n of [250,251]){
    const d=dados(sofa)
    d.l3=d.l3.replace('peru','p'.repeat(n-letras(sofa.falas.join(' '))+4))
    const r=await simular(api,sofa.ideia,{},pronta,d)
    assert.equal(r.historia.letras,n)
    assert.equal(r.historia.ok,n===250)
    if(n>250)assert.equal(r.historia.motivo,'tamanho')
  }
}
await limites(h)
await isolamento(h)
await teto(h)
async function abertura(api,cena,pessoa){
  for(const casa of [false,true]){
    const r=await simular(api,sofa.ideia,{casa,historia_3112:false})
    assert.equal(r.historia.ok,pessoa==='public')
    assert.equal(r.escritor.includes('personal account is a story'),pessoa==='public')
    assert.equal(r.escritor.includes('self-contained picture'),cena==='public')
    assert.equal(api.falaLiteral0201('Word for word: I rode a train.',{...body,como_cliente:casa},casa),pessoa==='public'?'I rode a train.':null)
  }
}
const chaves=deps(mod)
const conjunta=modoPrimeiraPessoa0201('public',modoCenaCompleta0201('public'))(mod,publicada)
await abertura(abrir(modoCenaCompleta0201(chaves.CENA_COMPLETA_0201)(mod,publicada)),chaves.CENA_COMPLETA_0201,chaves.PRIMEIRA_PESSOA_0201)
await abertura(abrir(conjunta),'public','public')
for(const modo of [modoPrimeiraPessoa0201,modoCenaCompleta0201])
  await assert.rejects(()=>abertura(abrir(modo('internal')(mod,conjunta)),'public','public'),assert.AssertionError)
for(const [cena,pessoa] of [['public','internal'],['off','public'],['public','off']]) {
  const api=abrir(modoPrimeiraPessoa0201(pessoa,modoCenaCompleta0201(cena))(mod,fonte))
  for(const casa of [false,true]) {
    const ativa=pessoa==='public'||(pessoa==='internal'&&casa)
    const r=await simular(api,sofa.ideia,{casa,historia_3112:casa})
    assert.equal(r.escritor.includes('self-contained picture'),cena==='public')
    assert.equal(r.escritor.includes('personal account is a story'),ativa)
    assert.equal(r.historia.ok,ativa)
    if(ativa) {
      const dito=await simular(api,citacoes[0],{casa,historia_3112:casa})
      assert.ok(dito.historia.ok)
      assert.equal(api.falaLiteral0201(citacoes[0],body,casa),null)
    }
  }
}
console.log('PASS chaves independentes, cliente sem sinal da tela e fala citada')
for(const [de,para,prova] of [
  [' && separarOrdem0201(texto) === null','',limites],
  ['< pisoLetras','<= pisoLetras',limites],
  ["curta && d.kind === 'ready'",'false',limites],
  ["curta && d.kind === 'ready'",'curta',isolamento],
  ['!p.somenteVisual && relatoCurto0201','relatoCurto0201',isolamento],
  ['!curta && narrationWordCount','narrationWordCount',isolamento],
  ['&& body.como_cliente !== true)',')',isolamento],
  ['const tetoLetras = 250','const tetoLetras = 251',teto],
  ['"other" for requests to read','"ready" for requests to read',limites],
  ...['first person singular or plural','number, time, family relationship','no moral','only with visible details','one consistent person on screen','Correct accents'].map(s=>[s,'',limites]),
]){
  const alterado=fonte.replaceAll(de,para)
  assert.notEqual(alterado,fonte,de)
  const mutante=abrir(alterado)
  await assert.rejects(prova(mutante),{name:'AssertionError'},de)
}
console.log('PASS 160/161, 189/190, 250/251, modos, exclusões e mutantes')

// A porta curta do cliente preserva o critério anterior, inclusive no modo de ensaio.
const barco='Não mude a cor do barco. Um pescador resgata um gato.'
const rota='app/api/generate-script/route.ts'
const base=new Map([mod,rota,'lib/cinematic/falaLongaGratis2212.ts'].map(f=>[f,
  execFileSync('git',['show','07f0024aa:'+f],{encoding:'utf8'})]))
const anterior=abrir(base.get(mod))
function conferirCliente(api) {
  for(const [b,casa] of [[{},false],[{como_cliente:true},true],[{historia_3112:false},true]]) {
    for(const t of [barco,barco+' O barco azul cruza a pequena enseada enquanto o gato se encolhe junto aos remos. O pescador cobre o gato com a toalha.',
      'Não mude uma palavra. Eu perdi meu chapéu.', 'Word for word: I rode a train.', 'Do not change my red coat. I ran.']) {
      const portas=a=>[entra(a,t,b,casa),a.admiteVisual0101(t,{...body,...b},casa)]
      assert.deepEqual(portas(api),portas(anterior),t)
    }
  }
}
conferirCliente(h)
conferirCliente(off)
for(const [de,para] of [
  ['return literal.test(ideia.replace','return manterPalavras0101.test(ideia) || literal.test(ideia.replace'],
  ['if (!curta && manterPalavras0101.test(t)) return true',''],
]){
  assert.ok(fonte.includes(de))
  assert.throws(()=>conferirCliente(abrir(fonte.replace(de,para))),assert.AssertionError,de)
}
const agora=Date.now()
const recibo=source=>salaHistoria({source,casa:deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0],
  ligado:{...body,language:'pt'},ideia:barco,okIdeia:'{"kind":"story","minor":false}',okHistoria:final,
  relogio:{Date:class extends Date {static now(){return agora}},performance:{now:()=>0}},
  texto:JSON.stringify({...dados(sofa),given:'A fisherman rescues a cat.',object:'boat',
    l1:'Um pescador avista um gato na água ao lado do barco.',
    l2:'Ele estende a mão e puxa o gato para dentro do barco.',
    l3:'O gato se enrola na toalha e descansa junto aos remos.',
    place:'A calm bay in the morning light',
    s1:'A fisherman in blue spots a wet cat beside the boat',
    s2:'The fisherman in blue lifts the wet cat into the boat',
    s3:'The cat curls up in a towel beside the oars'})})
const antes=recibo(ensaioBase), depois=recibo(ensaio)
function ensaioBase(f,t){return ensaio(f,base.get(f)??t)}
for(const args of [[{},{user:{id:'cliente',email:'cliente@example.test'}}],[{como_cliente:true},{}]]) {
  const bytes=r=>JSON.stringify([r.res,r.luna,r.atuais,r.saidas,r.eventos])
  const esperado=await antes(...args)
  assert.equal(esperado.meta?.escritor,'historia_3112',JSON.stringify(esperado.meta?.historia))
  assert.equal(bytes(await depois(...args)),bytes(esperado))
}
console.log('PASS barco, cliente e como_cliente, pedidos, resposta e eventos iguais a 07f0024aa')
