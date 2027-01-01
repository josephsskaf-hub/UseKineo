// KINEO-FALA-LIMPA-2712 — a voz e a legenda não leem o recado para quem monta o filme: a frase que só diz o estilo do desenho, o título da cena no meio da linha e a nota de som no fim da frase.
// Vale nas línguas do menu e no "Use my script as is". A história nunca perde palavra: os contraexemplos usam "scene", "style", "sound" e "animation" como parte dela. Histórias nossas. Sem rede.
// Local, em pedaços: SO=parser | SO=rota DE=0 ATE=3 | SO=mutantes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { desligado0101, mainDesligada0101 } from './test-support/modos-historia-0101.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), LEI = 'lib/scriptParser.ts', PARSER = lf(fs.readFileSync(LEI, 'utf8')), SO = process.env.SO ?? ''
const DESLIGA = [`export const FALA_LIMPA_2712: 'off' | 'public' = 'public'`, `export const FALA_LIMPA_2712: 'off' | 'public' = 'off'`]
const troca = (de, para, t = PARSER) => { assert.equal(t.split(de).length, 2, 'alvo único: ' + de.slice(0, 80)); return t.replace(de, () => para) }
const parser = (texto) => createOfflineLoader({ source: (r, t) => (r === LEI && texto ? texto : t) })(LEI)
const DESLIGADO = troca(...DESLIGA)

const H = 'A paper boat sleeps in a puddle until the rain starts and it sails away.'
// ═══ 1. A frase só de estilo sai, em cada língua do menu ═══
const ESTILO = {
  en: ['Simple 2D outline animation.', 'simple 2d outline animation', 'SIMPLE 2D OUTLINE ANIMATION.', 'Cute 3D cartoon style.', 'Smooth, colorful 3D animation.', 'Pixar-style 3D animation.', 'Hand-drawn 2D animation style.', 'High-quality cinematic 3D animation.', '3D animation, bright colors, soft lighting.', 'Minimalist line art animation, clean outlines', 'Bright, clean 3D animation style for kids.', 'Cartoon style with bright colors.', 'Tim Burton-style 3D animation.'],
  pt: ['Animação 2D limpa de linhas simples.', 'Desenho animado 3D colorido e fofo.', 'Estilo de animação 3D suave.', 'Animação 3D no estilo Pixar, cores vivas.'], es: ['Animación 2D limpia de líneas.', 'Dibujos animados 3D coloridos y tiernos.', 'Estilo de animación 3D suave.'],
  fr: ['Animation 2D épurée au trait simple.', 'Dessin animé 3D coloré et doux.'], de: ['Saubere 2D-Linienanimation.', 'Bunter 3D-Zeichentrickstil.', 'Niedliche 3D-Animation, helle Farben.'], it: ['Animazione 2D pulita e semplice.', 'Cartone animato 3D colorato.'], nl: ['Strakke 2D-lijnanimatie, heldere kleuren.'],
  pl: ['Czysta animacja 2D z prostą kreską.', 'Urocza kolorowa animacja 3D.'], tr: ['Temiz 2D çizgi animasyonu.', 'Sevimli renkli 3D animasyon.'], ru: ['Чистая 2D анимация простыми линиями.', 'Яркий цветной 3D мультфильм.'], uk: ['Чиста 2D анімація, прості лінії.'], bg: ['Чиста 2D анимация с прости линии.'],
  ar: ['رسوم متحركة 2D بسيطة بألوان زاهية.'], ur: ['صاف 2D اینیمیشن، سادہ لکیروں میں۔'], hi: ['साफ 2D लाइन एनिमेशन।', 'रंगीन प्यारा 3D कार्टून।'], bn: ['পরিষ্কার 2D লাইন অ্যানিমেশন।'], id: ['Animasi 2D bersih dengan garis sederhana.'], ms: ['Animasi 2D bersih, garis ringkas.'], vi: ['Hoạt hình 2D nét đơn giản, màu sắc dễ thương.'],
  zh: ['干净的2D线条动画。'], yue: ['乾淨嘅2D線條動畫。'], ja: ['シンプルな2D線画アニメーション。'], ko: ['깔끔한 2D 라인 애니메이션.'], th: ['การ์ตูน 2D ลายเส้นสะอาด'], ro: ['Animație 2D curată cu linii simple.'], el: ['Καθαρά 2D κινούμενα σχέδια με απλές γραμμές.'], cs: ['Čistá 2D animace s jednoduchými liniemi.'],
  sk: ['Čistá 2D animácia, jednoduché linky.'], fi: ['Puhdas 2D-viiva-animaatio.'], sv: ['Ren 2D-animation med enkla linjer.'], da: ['Ren 2D-animation med enkle linjer.'], no: ['Ren 2D-animasjon med enkle linjer.'], nn: ['Rein 2D-animasjon med enkle linjer.'], he: ['אנימציה 2D נקייה בקווים פשוטים.'], hr: ['Čista 2D animacija s jednostavnim linijama.'],
  sl: ['Čista 2D animacija s preprostimi črtami.'], hu: ['Tiszta 2D vonalas animáció.'], ca: ['Animació 2D neta de línies simples.'], af: ['Skoon 2D-animasie met eenvoudige lyne.'],
}
// ═══ 2. A nota de som sai do fim da frase, e a frase fica ═══
const SOM = {
  en: ['The sleepy crab tumbles off the rock... followed by a goofy sound effect!', 'The sleepy crab tumbles off the rock...'], en2: ['The crab spins around, accompanied by a funny boing sound effect.', 'The crab spins around.'], en3: ['The crab spins around. Accompanied by a funny sound effect.', 'The crab spins around.'],
  pt: ['O caranguejo pula para trás, acompanhado de um efeito sonoro engraçado.', 'O caranguejo pula para trás.'], es: ['El cangrejo salta hacia atrás, acompañado de un efecto de sonido divertido.', 'El cangrejo salta hacia atrás.'], fr: ["Le crabe saute en arrière, accompagné d'un effet sonore amusant.", 'Le crabe saute en arrière.'],
  de: ['Die Krabbe springt zurück, begleitet von einem lustigen Soundeffekt.', 'Die Krabbe springt zurück.'], it: ['Il granchio salta indietro, accompagnato da un divertente effetto sonoro.', 'Il granchio salta indietro.'], nl: ['De krab springt achteruit, vergezeld van een grappig geluidseffect.', 'De krab springt achteruit.'],
  pl: ['Krab odskakuje, w towarzystwie zabawnego efektu dźwiękowego.', 'Krab odskakuje.'], tr: ['Yengeç geri sıçrıyor, komik bir ses efekti eşliğinde.', 'Yengeç geri sıçrıyor.'], ru: ['Краб отпрыгивает назад, в сопровождении смешного звукового эффекта.', 'Краб отпрыгивает назад.'], uk: ['Краб відстрибує, у супроводі смішного звукового ефекту.', 'Краб відстрибує.'],
  bg: ['Ракът отскача, придружен от смешен звуков ефект.', 'Ракът отскача.'], ar: ['يقفز السلطعون إلى الخلف، مصحوبًا بمؤثر صوتي مضحك.', 'يقفز السلطعون إلى الخلف.'], ur: ['کیکڑا پیچھے اچھلتا ہے، ایک مزاحیہ ساؤنڈ ایفیکٹ کے ساتھ۔', 'کیکڑا پیچھے اچھلتا ہے۔'], hi: ['केकड़ा पीछे उछलता है, एक मज़ेदार साउंड इफ़ेक्ट के साथ।', 'केकड़ा पीछे उछलता है।'],
  bn: ['কাঁকড়া পিছনে লাফ দেয়, একটি মজার সাউন্ড ইফেক্ট সহ।', 'কাঁকড়া পিছনে লাফ দেয়।'], id: ['Kepiting melompat mundur, diiringi efek suara lucu.', 'Kepiting melompat mundur.'], ms: ['Ketam melompat ke belakang, diiringi kesan bunyi lucu.', 'Ketam melompat ke belakang.'], vi: ['Con cua nhảy lùi lại, kèm theo hiệu ứng âm thanh vui nhộn.', 'Con cua nhảy lùi lại.'],
  zh: ['螃蟹向后跳，伴随着搞笑的音效。', '螃蟹向后跳。'], ja: ['カニは後ろに跳ねる、面白い効果音とともに。', 'カニは後ろに跳ねる。'], ko: ['게가 뒤로 뛰어요, 재미있는 효과음과 함께.', '게가 뒤로 뛰어요.'], th: ['ปูกระโดดถอยหลัง, พร้อมเสียงเอฟเฟกต์ตลก.', 'ปูกระโดดถอยหลัง.'], ro: ['Crabul sare înapoi, însoțit de un efect sonor amuzant.', 'Crabul sare înapoi.'],
  el: ['Ο κάβουρας πηδά πίσω, συνοδευόμενος από ένα αστείο ηχητικό εφέ.', 'Ο κάβουρας πηδά πίσω.'], cs: ['Krab uskočí, doprovázený vtipným zvukovým efektem.', 'Krab uskočí.'], sk: ['Krab uskočí, sprevádzaný vtipným zvukovým efektom.', 'Krab uskočí.'], fi: ['Rapu hyppää taaksepäin, hauskan ääniefektin säestämänä.', 'Rapu hyppää taaksepäin.'],
  sv: ['Krabban hoppar bakåt, ackompanjerad av en rolig ljudeffekt.', 'Krabban hoppar bakåt.'], da: ['Krabben hopper tilbage, ledsaget af en sjov lydeffekt.', 'Krabben hopper tilbage.'], no: ['Krabben hopper tilbake, ledsaget av en morsom lydeffekt.', 'Krabben hopper tilbake.'], he: ['הסרטן קופץ לאחור, בליווי אפקט קולי מצחיק.', 'הסרטן קופץ לאחור.'],
  hr: ['Rak skoči unatrag, uz pratnju smiješnog zvučnog efekta.', 'Rak skoči unatrag.'], sl: ['Rak skoči nazaj, ob spremljavi smešnega zvočnega učinka.', 'Rak skoči nazaj.'], hu: ['A rák hátraugrik, egy vicces hangeffektus kíséretében.', 'A rák hátraugrik.'], ca: ["El cranc salta enrere, acompanyat d'un efecte de so divertit.", 'El cranc salta enrere.'], af: ["Die krap spring terug, vergesel van 'n snaakse klankeffek.", 'Die krap spring terug.'],
}
// ═══ 3. O título da cena no meio da linha ═══
const CENA = [
  ['Okay so for Scene 1: The Lost Kite 🪁\nA red kite pulls free from the fence. It climbs over the roofs.', 'A red kite pulls free from the fence. It climbs over the roofs.'], ['Okay so for Scene 1: The Lost Kite 🪁 A red kite pulls free from the fence.', 'A red kite pulls free from the fence.'], ['Yes, Scene 1: THE LOST KITE\nA red kite pulls free from the fence.', 'A red kite pulls free from the fence.'],
  ['1. Scene 1: The Boy and the Kite\nA red kite pulls free.', 'A red kite pulls free.'], ['Ok, Scene 1: a red kite pulls free from the fence.\nIt climbs.', 'a red kite pulls free from the fence. It climbs.'], ['Ok, Scene 1: The Lost Kite 🪁 The kite is gone! Scene 2: The Long Road 🛤️ A girl walks after it.', 'The kite is gone! A girl walks after it.'], ['Ok, Scene 1: The Lost Kite\nThe kite is gone! Scene 2: The Long Road\nA girl walks after it.', 'The kite is gone! A girl walks after it.'],
  ['Sim, Cena 1: A Pipa Perdida 🪁\nUma pipa vermelha se solta da cerca.', 'Uma pipa vermelha se solta da cerca.'], ['Oui, Scène 1 : Le Cerf-Volant Perdu\nUn cerf-volant rouge s’échappe.', 'Un cerf-volant rouge s’échappe.'], ['Ja, Szene 1: Der Verlorene Drachen\nEin roter Drachen reißt sich los.', 'Ein roter Drachen reißt sich los.'], ['Да, Сцена 1: ПОТЕРЯННЫЙ ЗМЕЙ\nКрасный змей срывается с забора.', 'Красный змей срывается с забора.'],
  ['Okay so for Scene 1: The Lost Kite 🪁 Who took it from the fence?', 'Who took it from the fence?'], 
  // dentro das aspas o rótulo já saía, pela regra de 03/12; o título é palavra de quem fala, e fica
  ['Ok, Scene 1: The Lost Kite\n“Stop right there. Scene 2: The Long Road 🛤️ begins tonight,” he shouted.', '“Stop right there. The Long Road 🛤️ begins tonight,” he shouted.'],
  // sem maiúsculas que provem o título, sai o recado e o rótulo, e o resto é lido
  ['Sí, Escena 1: La cometa perdida\nUna cometa roja se escapa.', 'La cometa perdida Una cometa roja se escapa.'], ['好的，场景1：丢失的风筝\n红色的风筝飞走了。', '丢失的风筝 红色的风筝飞走了。'],
]
// ═══ 4. História que fica como estava, letra por letra (sozinha no fim, no começo e no meio) ═══
const FICA = [
  'Style never dies.', 'Her style? Pure chaos.', 'A new style. A new life.', 'She walks in with style that speaks.', 'Mission Impossible style!', 'Street style. Real comfort.', 'Old-school style, brand new price.',
  'Kids love 3D animation.', 'Learn 3D animation.', 'Studios sell 3D animation.', 'Master simple 2D outline animation.', 'He dreams in 2D animation.', '3D animation.', 'Hand-drawn animation.', 'Cartoon.', 'A simple 2D outline animation.', 'The first cartoon was silent.', 'a cinematic 3D scene.', 'Animated films made her cry.', 'Cute cartoon characters filled the room.',
  'Bright cartoon colors covered the old wall.', 'Soft light. Warm coffee. Home.', 'Old cartoons still make him laugh.', 'Was it a simple 2D outline animation?', 'She whispered, "Simple 2D outline animation."', 'Classic cartoons inspire modern animation.', 'Modern animation began in a garage.', 'The cartoon became real.', 'Charcoal 2D animation, scratchy.', 'Very funny 3D animated cartoon.', 'Simple 2D outline animation?',
  'Animação 3D encanta crianças.', 'Animação 3D bate recorde de bilheteria.', 'Aprenda animação 2D.', 'Crianças amam desenho animado 3D.', 'Aprende animación 3D.', 'La animación 3D cambió su vida.', 'Les enfants adorent le dessin animé 3D.', 'Kinder lieben 3D-Animation.', 'Lerne 3D-Animation.', 'I bambini amano i cartoni animati 3D.', 'Dzieci kochają animację 3D.',
  'Çocuklar 3D animasyonu sever.', 'Дети любят 3D мультфильмы.', '孩子们喜欢3D动画。', '学习3D动画。', '子供は3Dアニメが好き。', '아이들은 3D 애니메이션을 좋아해요.', 'बच्चे 3D कार्टून पसंद करते हैं।', 'الأطفال يحبون الرسوم المتحركة.', 'Trẻ em thích hoạt hình 3D.', 'เด็กๆ ชอบการ์ตูน 3D',
  'The last scene made her cry.', 'In scene 2, the hero dies.', 'She looked at scene 2: a body on the floor.', 'My favorite is Scene 3: The Kiss.', 'My favorite is Scene 3: The Kiss 💋', 'I love Scene 3: The Kiss 💋 It made me cry.', 'Tom hates Scene 1. He loves Scene 2.', 'The director shouted: Scene 1, take 3!', 'He whispered: "Scene 2: The Long Road" and left.',
  'The sound of rain woke him up.', 'He recorded a sound effect.', 'Every button comes with a funny sound effect.', 'The door is accompanied by a creepy sound effect.', 'She opened the app, added a sound effect.', 'The dog barked, accompanied by the sound of rain.', 'The magician bowed, accompanied by applause.', 'He tripped, followed by his little brother.', 'That sound effect changed cinema.', 'Which sound effect scared you?',
  'The crowd laughed, with a sound effect nobody expected.', 'A live reading of Dracula, accompanied by live sound effects.', 'The clown fell, accompanied by a sound effect machine.', 'The crab spins around, accompanied by the scream of Anna and a sound effect.', 'She left, accompanied by a sound effect that made everyone laugh for a week.', 'O sino toca, acompanhado de um efeito sonoro que fez todos rirem.', 'Sound effect.',
]
const FICA_INTEIRO = [ // o texto todo é a prova: anúncio, crítica, jogo, lista de serviços, e a história que fala do próprio desenho
  'We bring your brand to life. Simple 2D outline animation.', 'Your logo deserves to move like this. Simple 2D outline animation.', 'Logos. Websites. Colorful 3D cartoon animation.', 'Our studio opens today at nine. Smooth 3D animation style.', 'The new video app is here for you. Simple 2D outline animation.', 'My son watches it every night before bed. Very funny animated cartoon.', 'The game looked harmless to him. Simple 2D cartoon style.',
  'Soft pastel 3D cartoon style. That was the last thing she ever drew.', 'The whole town looked like a dream. Soft pastel 3D cartoon style.', 'The animation took them six long years. Simple 2D outline style.', 'Simple 2D outline animation.', 'Is it real? Simple 2D outline animation.', 'Accompanied by a funny sound effect.', 'One sound effect scared him all week. The crab spins around, accompanied by a funny sound effect.', 'Her brother opened the last gift. Colorful cartoon paper.',
  'He fell down the stairs again yesterday. Cartoon style.', 'He cut his hair again last night. Anime style.', 'The rain starts and it sails away. Simple 2D outline animation. Then the sun comes back and a duck waves.', 'My son watches it every night before bed. Colorful cartoon animation.', 'The cartoon began as a joke between friends. Simple 2D outline animation.', 'Pottery. Ceramics. Colorful 3D cartoon animation.', 'Soft pastel 3D cartoon style. That was the last thing she ever made.',
  'My favorite is Scene 3: The Kiss\nIt made the whole theater cry.', 'The curtain rises on Scene 1: The Forest\nHere the hero wakes.', 'Welcome to Scene 1: The Forest 🌲\nHere the hero wakes.', 'He laughed. Scene 2: Tom is sad\nHe cries.', 'And then Act 2: The Fall\nEverything broke.', 'Next, Scene 9 burned down.\nThe film was lost.',
  // dito, lido ou perguntado na história, com qualquer aspa e em quantas frases for
  'The sign on the old door said: ‘Be bold. Simple 2D outline animation.’', "The sign on the old door said: 'Be bold. Simple 2D outline animation.'", '“The crab spins around, accompanied by a funny sound effect. Then it waves,” she read aloud to him.', '‘The crab spins around, accompanied by a funny sound effect. Then it waves,’ she read aloud to him.', '“Stop right there. Scene 2: The Long Road 🛤️ begins tonight,” he shouted.',
  'Das Schild an der Tür sagte: „Sei mutig. Saubere 2D-Linienanimation.“', '»Ren 2D-animation med enkle linjer. Vær modig og kom ind,« sagde hun højt.', 'Skiltet på døren sagde: »Vær modig. Ren 2D-animation med enkle linjer.«', 'Le panneau sur la porte disait : « Sois fou. Animation 2D épurée au trait simple. »', 'El cartel de la puerta decía: ‹Sé valiente. Animación 2D limpia de líneas.›', '古い扉にはこう書いてあった。「大胆に。シンプルな2D線画アニメーション。」',
  '‘Be bold\nThe rain starts and it sails away\nSimple 2D outline animation’', 'Ok, Scene 1: The Lost Kite 🪁', 'Ok, Scene 1: Who is at the door?', 'Yes, Scene 3: Was she right? Nobody ever knew.',
  'Mia read the secret password aloud. ‘Simple 2D outline animation.’', "Mia read the secret password aloud. 'Simple 2D outline animation.'", '‘Simple 2D outline animation.’ That was the password she read aloud.', 'Mia leu a senha secreta em voz alta. ‘Animação 2D limpa de linhas simples.’', 'ミアは合言葉を声に出して読んだ。「シンプルな2D線画アニメーション。」',
  // a exclamação de quem viu, e a cena apontada na história de uma cena só
  'He turned on the old projector at midnight. Bright colorful cartoon!', 'He turned on the old projector at midnight. Bright colorful cartoon.', 'Ele ligou o velho projetor à meia-noite. Animação 2D simples e colorida!', 'Encendió el viejo proyector a medianoche. ¡Animación 2D limpia y colorida!', 'Er schaltete den alten Projektor um Mitternacht ein. Saubere 2D-Animation!', 'She watched the clouds drift over the harbor. Soft watercolor anime!',
  'She pointed at the board on the wall. Scene 2: The Final Act\nEveryone gasped in silence.', 'The kite is gone! Scene 2: The Long Road 🛤️ A girl walks after it.', 'For Scene 1: she never forgot the storm.', 'Here Scene 3: the detective closes the door.',
  'About Scene 2: why did you lie?', 'About Scene 2: Why did you lie?', 'Ok, Scene 2: why did you lie to her?\nHe never answered.', 'Sobre a cena 2: por que você mentiu?', 'Now, Scene 9: the part where everyone cries.', 'Then Scene 2: The Long Road\nHe walked alone.', 'So about Scene 4: The Kiss\nIt made the whole theater cry.',
  'El lago duerme en silencio. Narrador: La luna despierta. El viento para.', 'A lantern keeper walks along an empty pier. **Narrator:** Imagine a sea with no waves.',
]

/** História e recado, para o sorteio. */
const PEDACOS = ['A baker finds a key.', 'She whispers to the sea...', 'Simple 2D outline animation.', 'Smooth colorful 3D animation, accompanied by a funny sound effect.', 'Scene 2: The Long Road 🛤️', 'Ok, Scene 1: The Lost Kite', 'Ok, Scene 1: The Lost Kite 🪁', '‘Simple 2D outline animation.’', 'Then the lamp goes out, accompanied by a creepy sound effect!', 'Is it real?', 'Cartoon.', 'The film was lost.', '3D animation, bright colors, soft lighting.', 'Yes.', 'Cute 3D cartoon style,', 'accompanied by a boing sound effect.', 'Animação 3D suave.', 'O barco parte ao amanhecer.', 'シンプルな2D線画アニメーション。', '猫が階段を上る。']

function suite(texto) {
  const N = parser(texto), A = parser(DESLIGADO), voz = N.stripScriptMarkers
  for (const [l, fs2] of Object.entries(ESTILO)) for (const f of fs2) { assert.equal(voz(`${H} ${f}`), H, `${l}: a voz leria o estilo no fim: ${f}`); if (/[.。।۔]$/.test(f)) assert.equal(voz(`${f} ${H}`), H, `${l}: a voz leria o estilo no começo: ${f}`) }
  for (const [l, [f, fica]] of Object.entries(SOM)) assert.equal(voz(`${H} ${f}`), `${H} ${fica}`, `${l}: a nota de som`)
  for (const [t, fica] of CENA) assert.equal(voz(t), fica, 'o título da cena: ' + t.slice(0, 60))
  for (const f of FICA) for (const t of [`${H} ${f}`, `${f} ${H}`, `${H} ${f} ${H}`]) assert.equal(voz(t), A.stripScriptMarkers(t), 'a história perdeu palavra: ' + t.slice(0, 150))
  for (const t of FICA_INTEIRO) { assert.equal(voz(t), A.stripScriptMarkers(t), 'a história perdeu palavra: ' + t.slice(0, 150)); assert.equal(N.parseUserScript(t).narration, A.parseUserScript(t).narration) }
  // a linha do estilo sem ponto, embaixo de uma linha também sem ponto, sai com a pista dela
  assert.equal(voz('A paper boat sleeps in a puddle\nThe rain starts and it sails away\nSimple 2D outline animation'), 'A paper boat sleeps in a puddle The rain starts and it sails away')
  // o apóstrofo não é aspa: o estilo no fim sai do mesmo jeito
  for (const t of ["It's late and the kids' lamp is on tonight.", 'It’s late and the kids’ lamp is on tonight.', "Back in the '90s nobody came here at all.", 'She said ‘stay’ and the kids’ lamp went out.', "'Stay,' she said, and the kids' lamp went out.", 'The boat sails to Hawai‘i before the storm.']) assert.equal(voz(`${t} Simple 2D outline animation.`), t)
  assert.equal(voz(`${H} Soft pastel 3D cartoon style, accompanied by a gentle sound effect!`), H, 'a exclamação era da nota de som')
  // o estilo e a nota de som na mesma frase saem juntos
  const rabo = ([f, fica]) => { let i = 0; while (f[i] === fica[i]) i++; return f.slice(i) }, seco = (f) => f.replace(/[.。।۔!]+$/u, ''), doisNumaFrase = Object.keys(SOM).filter((l) => /^\s*[,،、，]/u.test(rabo(SOM[l]))).flatMap((l) => (ESTILO[l.slice(0, 2)] ?? []).map((f) => [l.slice(0, 2), `${H} ${seco(f)}${rabo(SOM[l])}`]))
  for (const [l, t] of doisNumaFrase) if (['en', 'pt', 'es', 'fr', 'de', 'it', 'nl', 'pl', 'ru'].includes(l)) assert.equal(voz(t), H, `${l}: estilo e som na mesma frase: ${t}`)
  // a montagem limpa outra vez o que a rota já limpou: a segunda vez não tira mais nada, em texto nenhum
  for (const t of [...Object.values(ESTILO).flat().flatMap((f) => [`${H} ${f}`, `${f} ${H}`]), ...Object.values(SOM).map(([f]) => `${H} ${f}`), ...CENA.map(([x]) => x), ...doisNumaFrase.map(([, x]) => x), ...FICA.flatMap((f) => [`${H} ${f}`, `${f} ${H}`]), ...FICA_INTEIRO]) { const uma = voz(t); assert.equal(voz(uma), uma, 'a segunda limpeza tirou mais: ' + t.slice(0, 150)) }
  // história e recados sorteados, em qualquer ordem: a segunda limpeza não muda nada, e as partes somam o todo
  let s = 7; const sorteia = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, um = () => PEDACOS[Math.floor(sorteia() * PEDACOS.length)], junto = (t) => t.replace(/\s+/g, ' ').trim()
  for (let k = 0; k < 900; k++) {
    const t = Array.from({ length: 1 + Math.floor(sorteia() * 5) }, um).join(sorteia() < 0.3 ? '\n' : ' '), uma = voz(t); assert.equal(voz(uma), uma, 'a segunda limpeza tirou mais: ' + t)
    const roteiro = ['HOOK', 'MICRO REWARD 1', 'PAYOFF'].map((x, i) => `${x}: [Pexels: sea ${i}] ${um()} ${um()}`).join('\n\n'), [n, a] = [N, A].map((p) => p.parseUserScript(roteiro)), soma = (p) => junto(p.segments.map((x) => x.voiceover).filter(Boolean).join(' '))
    // por cena: cada uma só tem palavras que já eram dela, na ordem
    const antes = [um(), um(), um(), um()], cs = antes.map((v) => ({ voiceover: v, caption: v })); N.cenasSemRecado2712(cs, (f) => f); cs.forEach((c, i) => { const w = antes[i].split(/\s+/).map((p) => p.replace(/[.,!…]+$/, '')); let j = 0; for (const p of c.voiceover.split(/\s+/).filter(Boolean)) { while (j < w.length && w[j] !== p.replace(/[.,!…]+$/, '')) j++; assert.ok(j < w.length, `a cena ${i + 1} ganhou palavra de outra: ${JSON.stringify(antes)}`); j++ } assert.equal(c.caption, c.voiceover === antes[i] ? antes[i] : c.voiceover) }); const outra = cs.map((c) => ({ ...c })); N.cenasSemRecado2712(outra, () => 'mudou'); assert.deepEqual(outra, cs, 'a segunda limpeza das cenas tirou mais')
    if (soma(a) === junto(a.narration)) assert.equal(soma(n), junto(n.narration), 'as partes não somam o todo: ' + roteiro); assert.equal(voz(n.narration), n.narration, 'a montagem tiraria mais: ' + roteiro)
  }
  // o roteiro em partes: a parte e o todo perdem o mesmo trecho, e a parte que era só recado sai com a pista dela
  const partes = N.parseUserScript('HOOK: [Pexels: boat] A paper boat sleeps in a puddle.\n\nMICRO REWARD 1: [Pexels: rain] The rain starts and it sails away... accompanied by a funny sound effect!\n\nPAYOFF: [Pexels: line drawing] Simple 2D outline animation.')
  assert.deepEqual(JSON.parse(JSON.stringify(partes.segments)), [{ voiceover: 'A paper boat sleeps in a puddle.', pexelsQuery: 'boat' }, { voiceover: 'The rain starts and it sails away...', pexelsQuery: 'rain' }]); assert.equal(partes.narration, 'A paper boat sleeps in a puddle. The rain starts and it sails away...')
  // nunca sobra um roteiro vazio, e a prévia mostra o texto como a pessoa escreveu
  assert.equal(N.parseUserScript('HOOK: [Pexels: boat] Simple 2D outline animation.').segments[0].voiceover, 'Simple 2D outline animation.')
  const solta = N.parseUserScript(`${H}\n[Pexels: boat] Simple 2D outline animation.`); assert.equal(solta.segments[0].voiceover, 'Simple 2D outline animation.'); assert.equal(solta.narration, `${H} Simple 2D outline animation.`)
  assert.equal(N.parseUserScript(`HOOK: [Pexels: boat] ${H}\nPAYOFF: [Pexels: art] Simple 2D outline animation.`, true).segments.length, 2)
  for (const t of [`${H} Simple 2D outline animation.`, `Yes, Scene 1: The Lost Kite\n${H}`]) assert.equal(N.parseUserScript(t, true).narration, A.parseUserScript(t, true).narration, 'a prévia mudou a narração')
  // duas mil frases iguais não seguram o servidor
  const enorme = 'Simple 2D outline animation. '.repeat(2000) + H, cedo = performance.now(); voz(enorme); voz("'cause ".repeat(8000)); assert.ok(performance.now() - cedo < 1500, 'texto longo: ' + Math.round(performance.now() - cedo) + ' ms')
  // a conta de "texto curto demais" usa a fala com os recados; sem recado o campo nem existe
  assert.equal(N.parseUserScript(`Yes, Scene 1: The Lost Kite\n${H} Simple 2D outline animation.`).comRecado, `Yes, Scene 1: The Lost Kite ${H} Simple 2D outline animation.`); assert.ok(!('comRecado' in N.parseUserScript(H))); assert.ok(!('comRecado' in A.parseUserScript(`${H} Simple 2D outline animation.`)))
  // o que a rota conta para o evento: só números
  assert.deepEqual({ ...N.recadosNaFala2712(`Yes, Scene 1: The Lost Kite\n${H} ${SOM.en[0]} Simple 2D outline animation.`) }, { estilo: 1, cena: 1, som: 1 }); assert.deepEqual({ ...N.recadosNaFala2712(H) }, { estilo: 0, cena: 0, som: 0 })
  // as cenas que a IA escreveu: a fala e a legenda acompanham, e a única cena com fala fica
  const cenas = [H, 'The crab spins around, accompanied by a funny sound effect.', 'Simple 2D outline animation.'].map((v) => ({ voiceover: v, caption: v })); N.cenasSemRecado2712(cenas, (f) => 'L:' + f)
  assert.deepEqual(cenas, [{ voiceover: H, caption: H }, { voiceover: 'The crab spins around.', caption: 'L:The crab spins around.' }, { voiceover: '', caption: 'L:' }])
  // a fala antes da primeira pista não é de cena nenhuma, e não rouba a palavra da primeira
  assert.deepEqual(JSON.parse(JSON.stringify(N.parseUserScript('Simple 2D outline animation. [Pexels: boat] Simple [Pexels: rain] things matter to Ben.').segments)), [{ voiceover: 'Simple', pexelsQuery: 'boat' }, { voiceover: 'things matter to Ben.', pexelsQuery: 'rain' }])
  // o recado dividido entre duas cenas, com a mesma palavra na história: cada cena fica com o que era dela
  const divididas = ['Simple 2D', 'outline animation.', 'Simple things matter to Ben.'].map((v) => ({ voiceover: v, caption: v })); N.cenasSemRecado2712(divididas, (f) => 'L:' + f); assert.deepEqual(divididas, [{ voiceover: '', caption: 'L:' }, { voiceover: '', caption: 'L:' }, { voiceover: 'Simple things matter to Ben.', caption: 'Simple things matter to Ben.' }])
  // a citação protege só o que está dentro dela: a nota fora das aspas sai, a de dentro é fala
  for (const [t, q] of [['She says ‘Go’ and the crab spins around, accompanied by a funny sound effect.', 'She says ‘Go’ and the crab spins around.'], ["'Wait,' he said. The crab spins around, accompanied by a funny sound effect. 'Go,' she said.", "'Wait,' he said. The crab spins around. 'Go,' she said."], ['“Wait,” he said. The crab spins around, accompanied by a funny sound effect. “Go,” she said.', '“Wait,” he said. The crab spins around. “Go,” she said.'],
    ['She says ‘Go’ and the crab spins around, accompanied by a funny sound effect. The kids’ lamp is on.', 'She says ‘Go’ and the crab spins around. The kids’ lamp is on.'], ['‘The kids’ lamp is on,’ she said. The crab spins around, accompanied by a funny sound effect.', '‘The kids’ lamp is on,’ she said. The crab spins around.']]) assert.equal(voz(t), q)
  for (const t of ["He read: 'The crab spins around, accompanied by a funny sound effect. Then it waves.' Nobody laughed.", 'He read: ‘The crab spins around, accompanied by a funny sound effect.’ Nobody laughed.']) assert.equal(voz(t), t)
  const uma = [{ voiceover: 'Simple 2D outline animation.', caption: 'x' }]; N.cenasSemRecado2712(uma, () => 'y'); assert.deepEqual(uma, [{ voiceover: 'Simple 2D outline animation.', caption: 'x' }])
}

// ═══ 5. A rota inteira ═══
const ia = (t) => (/\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: ['Wide shot. A small paper boat rests in a street puddle at dusk.', 'Medium shot. The paper boat drifts along the wet kerb in the rain.', 'Wide shot. The paper boat reaches the river as the clouds open.'] }) : /casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null)
// a voz longa que se ajeita sozinha (FALA-QUE-CABE-2712) tem guardião próprio e fica desligada aqui: os retratos da base são de antes dela
const sozinha = (source) => (r, t) => { const x = source ? source(r, t) : t; return r === 'lib/cinematic/falaQueCabe2712.ts' ? troca("FALA_QUE_CABE_2712: 'off' | 'public' = 'public'", "FALA_QUE_CABE_2712: 'off' | 'public' = 'off'", x) : r === 'lib/cinematic/duasFotos2812.ts' ? troca("DUAS_FOTOS_2812: ModoDuasFotos2812 = 'public'", "DUAS_FOTOS_2812: ModoDuasFotos2812 = 'off'", x) /* a segunda foto da abertura tem teste próprio: test-duas-fotos-2812 */ : x }
const comparavel = source => (f,t) => {
  const s = desligado0101(f,source?.(f,t) ?? t)
  return f === 'lib/cinematic/aviso3112.ts' ? troca('String(Date.now())','String(1798744000000)',s) : s
}
const filme = (falas, { source, lingua = 'en', modo = 'verbatim', cru = null, original } = {}) => pedirFilme({ email: 'a@example.org', source: original ?? sozinha(comparavel(source)), iaAntes: ia, idea: 'a paper boat goes on a trip', script: cru ?? falas.map((f, i) => `${['HOOK (0-2s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF'][i]}: [Pexels: paper boat ${i + 1}] ${f}`).join('\n\n'),
  corpo: { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, language: lingua, script_mode: modo } })
const vozes = (r) => r.mundo.registro.filter((x) => x.tipo === 'voz').map((x) => [x.corpo.input, x.corpo.voice, x.corpo.speed]), tudo = (r) => [r.status, vozes(r), r.envios, r.json.voiceover_script ?? null, r.json.speed ?? null, r.json.scenes ?? null, r.json.scene_captions ?? null, r.credito]
/** A montagem limpa o voiceover_script e dele tira a voz e a legenda: tem de ser, palavra por palavra, o texto que a voz medida já falou. */
const legendaIgualAVoz = (r) => { assert.equal(parser().stripScriptMarkers(r.json.voiceover_script), r.json.voiceover_script, 'a montagem tiraria mais do que a rota'); assert.equal(vozes(r)[0][0], r.json.voiceover_script, 'a legenda não é o que a voz diz') }
// A voz pode começar antes das três fotos. Preserve o pedido inteiro, a ordem
// das fotos e a posição do vídeo. A comparação ligada/desligada continua crua.
const retrato = (r) => {
  const dados = tudo(r)
  const [voz, ...resto] = r.envios
  if (r.body.script_mode === 'ai' && voz?.startsWith('https://fal.run/google/gemini-3.8-flash-tts ') &&
      resto.length === 4 && resto.slice(0, 3).every(x => x.startsWith('https://queue.fal.run/fal-ai/flux/dev '))) {
    dados[2] = [...resto.slice(0, 3), voz, resto[3]]
  }
  return createHash('sha256').update(JSON.stringify(dados)).digest('hex').slice(0, 16)
}
const CONTOS = [ // sem recado nenhum: com a regra ligada ou desligada, o filme é o da base, letra por letra
  [['A paper boat sleeps in a puddle while the whole town waits for the storm.', 'Then the rain starts and carries it past the bakery and the old bridge.', 'At dawn it reaches the river, and the first gull salutes it.']],
  [['Every sound in the house has a favorite hour, and the stairs like midnight.', 'The clock prefers noon, when nobody listens and the soup is ready.', 'But the last scene belongs to the door, which only whispers when it snows.']],
  [['Her grandmother cut dresses in one style: brave, with deep pockets.', 'She carried seeds, a whistle and one very small map of the moon.', 'Years later the pockets were empty, and the hill was full of trees.'], { modo: 'ai' }],
  [['The lighthouse cat counts ships instead of sheep, one lamp at a time.', 'On foggy nights it loses count and rings the brass bell with its tail.', 'That is how thirty sailors came home for breakfast on a Tuesday.']],
  [['Um barquinho de papel dorme na poça enquanto a rua inteira espera a chuva.', 'A água sobe devagar e leva o barquinho até a esquina da padaria.', 'De manhã ele chega ao rio, e o padeiro acena da janela.'], { lingua: 'pt' }],
  [['Un barco de papel duerme en el charco mientras el barrio espera la lluvia.', 'El agua sube despacio y lo lleva hasta la esquina de la panadería.', 'Al amanecer llega al río y una gaviota lo saluda.'], { lingua: 'es' }],
  [['Ein Papierboot schläft in der Pfütze, während die Stadt auf Regen wartet.', 'Dann trägt das Wasser es an der Bäckerei vorbei bis zur alten Brücke.', 'Am Morgen erreicht es den Fluss, und eine Möwe grüßt.'], { lingua: 'de' }],
  [['The town clock stopped at nine, and nobody noticed for a week.', 'The baker noticed first, because the bread was always warm.', 'Now they wind it together, slowly, every Sunday after lunch.'], { modo: 'ai' }],
]
const COM_RECADO = [ // [partes, o que a voz não diz, o que ela diz, opções]
  [['A paper boat sleeps in a puddle while the town waits.', 'Then the rain carries it past the bridge... accompanied by a funny sound effect!', 'At dawn a gull salutes it.', 'Simple 2D outline animation.'], [/sound effect/i, /2D/], ['past the bridge... At dawn', 'a gull salutes it.']],
  // os dois recados na mesma frase: a primeira limpeza tirava só o som, e a montagem tirava o resto da legenda
  [['A paper boat sleeps in a puddle while the town waits.', 'Then the rain carries it past the old stone bridge at night.', 'At dawn a gull salutes it.', 'Simple 2D outline animation, accompanied by a funny sound effect.'], [/sound effect/i, /2D/], ['a gull salutes it.']],
  // sem o recado sobram 22 palavras, abaixo do piso do filme de 15 s: o texto enchia antes, então o filme sai
  [['Every single night one little red umbrella walks home all alone in the rain;', 'a streetlamp winks', 'and it bows very politely.', 'Simple 2D outline animation.'], [/2D/, /animation/i], ['all alone in the rain; a streetlamp winks and it bows very politely.']],
  [null, [/Scene 1/i, /Lost Boat/i, /Okay/], ['A paper boat sleeps in a puddle', 'it reaches the river!'], { cru: 'Okay so for Scene 1: The Lost Boat 🚤\nA paper boat sleeps in a puddle while the town waits. Suddenly the rain starts and carries it past the old bridge. At dawn it reaches the river!' }],
]
/** Gravadas rodando estes mesmos pedidos na main 36273d3c1, antes da regra: os 8 contos e, por último, os 4 roteiros com recado. */
const DA_BASE = ['b94b29b6387ceeb6', '3452870f923421b1', 'a2bccb44f274c303', 'e673c202bf7904e3', '2f05c7904209643e', '6984e1d5dd488603', '0758a7693655bfc4', 'ccd555bc8ae9cb20', '4272069087bf9b2e', '79f7d09d9cfeba21', 'cc3e0362f50d15a0', '77f8a8beea5af039']
const desligada = (r, t) => (r === LEI ? troca(...DESLIGA, t) : t)
async function rota(de = 0, ate = CONTOS.length + COM_RECADO.length) {
  const main = mainDesligada0101()
  const referencia = (f,t) => desligada(f,main(f,t))
  // Reproduzir os retratos na própria revisão e comparar a rota atual à main em separado.
  const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:8e6}).replaceAll('\r','')
  const ref = '36273d3c1'
  const arquivos = new Set(git('diff','--no-renames','--name-only','--diff-filter=MD',ref,'--','lib','app/api').trim().split('\n'))
  const cache = new Map()
  const original = (f,t) => {
    if (!arquivos.has(f)) return t
    if (!cache.has(f)) cache.set(f,git('show',ref+':'+f))
    return cache.get(f)
  }
  original.gitFiles = arquivos
  for (let i = de; i < Math.min(ate, CONTOS.length); i++) {
    const [falas, o] = CONTOS[i], liga = await filme(falas, o), desl = await filme(falas, { ...o, source: desligada })
    assert.deepEqual(tudo(desl),tudo(await filme(falas,{...o,source:referencia})))
    assert.equal(liga.status, 200, JSON.stringify(liga.json).slice(0, 300)); assert.ok(vozes(liga).length > 0, 'a voz foi gravada'); assert.deepEqual(tudo(liga), tudo(desl), `conto ${i + 1}: com a regra o filme mudou`)
    const antigo = await filme(falas,{...o,original})
    assert.deepEqual(vozes(desl),vozes(antigo))
    assert.equal(retrato(antigo), DA_BASE[i], `conto ${i + 1}: não é o filme da base`)
    legendaIgualAVoz(liga); assert.deepEqual(liga.evento('spoken_note_removed_2712'), []); console.log(`ok: conto ${i + 1} igual ao da base`)
  }
  for (let i = Math.max(de, CONTOS.length); i < ate; i++) {
    const [partes, fora, dentro, o] = COM_RECADO[i - CONTOS.length]
    for (const modo of o?.cru ? ['verbatim'] : ['verbatim', 'ai']) {
      const r = await filme(partes, { ...o, modo }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
      const dito = [...vozes(r).map((v) => v[0]), r.json.voiceover_script ?? '', ...(r.json.scene_captions ?? [])]; legendaIgualAVoz(r)
      for (const re of fora) for (const d of dito) assert.ok(!re.test(d), 'a voz ou a legenda leria ' + re + ': ' + d); for (const x of dentro) assert.ok(vozes(r)[0][0].includes(x), 'a fala perdeu: ' + x)
      const [e] = r.evento('spoken_note_removed_2712'); assert.ok(e && e.estilo + e.cena + e.som > 0); assert.deepEqual(Object.keys(e).sort(), ['cena', 'estilo', 'generation_id', 'language', 'literal', 'som'], 'o evento só leva números')
    }
    const desl = await filme(partes, { ...o, source: desligada })
    assert.deepEqual(tudo(desl),tudo(await filme(partes,{...o,source:referencia})))
    const antigo = await filme(partes,{...o,original})
    assert.deepEqual(vozes(desl),vozes(antigo))
    assert.equal(retrato(antigo), DA_BASE[i], 'desligada, a voz lê como na base'); console.log(`ok: roteiro com recado ${i - CONTOS.length + 1}`)
  }
}
export { CONTOS, COM_RECADO, filme, retrato, vozes }

// ═══ 6. Contraprovas: cada peça tirada derruba o teste ═══
const MUTANTES = [
  DESLIGA, ["else if (!LIGACAO_2712.test(p)) return false", 'else if (false) return false'], ['palavras < 3', 'palavras < 2'], [' || (tecnica < 1 && imagem < 2)', ''], ['if (!imagem || palavras', 'if (palavras'], ['if (ARTIGO_2712.test(t)) return false', ''],
  ['fora.search(MEIO_2712) < 0 && ', ''], [' && !ASSUNTO_2712.test(fora)', ''], ['palavras2712(vizinha).length >= 4', 'palavras2712(vizinha).length >= 0'], ["/[!！]/.test(m[2]) && soEstilo2712(antes, todas.filter((f) => f !== frase).join(' ')) ? '.' : ", ''], [' && !(i === 0 && APONTA_2712.test(simples2712(vizinha)))', ''], ['if (/[?؟？!！]/.test(frase) || frase.length > 160) return false', ''], ['[?؟？!！]', '[?؟？]'], ['frase === todas[k]) && !citado2712(citados, de, de + frase.length - 1)', 'frase === todas[k])'], [' || citado2712(citados, ini + m.index, ini + pedaco.trimEnd().length - 1)', ''], ['if (fim < 0 || !DE_PALAVRA_2712.test(antes)) fim = f', 'fim = f'], ['p < de ? p : p >= ate ?', 'p < de || p < ate ? p :  true ?'], ['project[oe]r* ', ''], ['if ((t.match(ROTULO_DE_CENA_2712)?.length ?? 0) < 2) return cortes', ''], ['preserveSceneLines !== true && limpa2712 && ', 'limpa2712 && '], ["'‘': '’', '‚': '‘’', \"'\": \"'\" }", '}'], ["'»': '«', ", ''], [' || citado2712(citados, de, ate - 1)) continue\n    cortes.push({ de, ate })', ') continue\n    cortes.push({ de, ate })'],
  ["if (fim < 0 && t[i] === \"'\") continue", ''], ["(simples && (DE_PALAVRA_2712.test(t[i - 1] ?? '') ||", '(simples && (false ||'], ['!citado2712(citados, inicio(k), inicio(k) + linhas[k].length) && ', ''], ['volta < 6', 'volta < 1'],   ['?? (jaSaiu ? ABRE_SO_COM_CENA_2712.exec(t) : null)', ''],
  ['(titulo !== null || !PERGUNTA_2712.test(linha))', 'true'], ['(?:${RESPONDE_2712})(?:', '(?:${RESPONDE_2712})?(?:'],
  ['ps.every((p, i)', 'ps.some((p, i)'], ['(?:${LIGA_2712}){0,2}(?:${RESPONDE_2712})(?:${RESPONDE_2712}|${LIGA_2712}){0,3}${CENA_2712}', '[^\\\\n]{0,40}?${CENA_2712}'],
  ['if (sons > 1) continue', ''], ["(m[1] === '' && todas.length < 2)", 'false'], ['t.slice(ate).trim() && ', ''], ['voiceover: limpo2712.falas[i] })).filter(', 'voiceover: s.voiceover })).filter('], ['if (!hasMarkers || limpas.some((s) => s.voiceover)) {', 'if (true) {'], ['semLinhaDeEstilo2712(tira2712(raw, titulosDeCena2712(raw, conta)).t, conta)', 'tira2712(raw, titulosDeCena2712(raw, conta)).t'], ['t.lastIndexOf(x, ate - x.length)', 't.indexOf(x)'],
  ['(?!(?:and|or|e|ou|y|', '(?!(?:or|e|ou|y|'], ['|\\s+-)`, SOLTA_2712', '|\\s)`, SOLTA_2712'], ['|(?:${EFEITO_FINAL_2712}))|', '|(?:${EFEITO_FINAL_2712})(?:\\\\s+${SOLTA_2712})?)|'],
]
if (!SO || SO === 'parser') { suite(); console.log(`FALA-LIMPA-2712: ${Object.values(ESTILO).flat().length} frases de estilo em ${Object.keys(ESTILO).length} línguas, ${Object.keys(SOM).length} notas de som, ${CENA.length} títulos, ${FICA.length * 3 + FICA_INTEIRO.length} textos que ficam iguais`) }
if (!SO || SO === 'mutantes') {
  const vivos = [], prontos = MUTANTES.map(([de, para]) => [de, troca(de, para)]) // fora do try: a peça que mudou de lugar é erro do teste, não contraprova
  for (const [de, texto] of prontos) { let caiu = false; try { suite(texto) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 90)) }
  assert.deepEqual(vivos, [], 'contraprova sobreviveu'); console.log(`${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas`)
}
if (!SO || SO === 'rota') {
  await rota(Number(process.env.DE ?? 0), Number(process.env.ATE ?? DA_BASE.length))
  // sem a tolerância na rota, tirar o recado viraria uma recusa por texto curto
  if (!process.env.DE) { const ROTA = 'app/api/generate-video-cinematic/route.ts', de = 'if (!fit.ok && parsedScript.comRecado && narrationFitAt(parsedScript.comRecado, duration, narrationRate).ok) fit = { ...fit, ok: true, missingWords: 0 }'
    const r = await filme(COM_RECADO[2][0], { source: (rel, t) => (rel === ROTA ? troca(de, '', t) : t) }); assert.equal(r.status, 422); assert.equal(r.json.narrationTooShort, true); console.log('ok: contraprova da tolerância') }
}
