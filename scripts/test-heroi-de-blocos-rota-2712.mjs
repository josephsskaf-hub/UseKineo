// HEROI-DE-BLOCOS-2712 — guardião offline, pela rota inteira: num pedido de blocos, o boneco da pessoa fica com ficha e com um nome só até o fim, sem foto paga a mais. Histórias inventadas, zero rede.
import assert from 'node:assert/strict'
import { comTrocas, DESLIGADA, elevador, filmar, porta, torre } from './test-support/filme-de-blocos-2712.mjs'

const comFicha = (f, nome) => f.planos.filter((l) => new RegExp(`Identity: ${nome}[,;]`, 'i').test(l)).length
const NINGUEM = /No people, no human figures/
/** O nosso texto não leva nome de jogo: tirado o que a pessoa escreveu (a cena e a frase entre aspas), não sobra nenhum. */
const semMarca = (f, h) => { for (const t of [...f.cabecalhos, ...f.planos, ...f.fotos]) { let s = t.replace(/exactly as the author wrote: "[^"]*"/g, '').replace(/as the request describes: [^;.]*/g, ''); for (const x of [...h.planos, ...h.falas]) s = s.split(x).join(' '); assert.doesNotMatch(s.replace(/A Roblox \p{L}+(?: hair)? (?:stands|wakes)[^.]*\./gu, ' '), /roblox|minecraft|lego/i) } }

// 1. "noob": antes, nenhum plano dizia quem ele é; agora todos, com as mesmas fotos
const h = porta('noob'), antes = await filmar(h, { source: comTrocas(DESLIGADA) }), noob = await filmar(h)
assert.equal(antes.status, 200); assert.equal(noob.status, 200); assert.equal(noob.planos.length, 4)
assert.equal(comFicha(antes, 'the noob'), 0, 'o defeito: sem a peça, o herói não tem ficha'); assert.equal(comFicha(noob, 'the noob'), 4)
assert.equal(noob.fotos.length, antes.fotos.length, 'nenhuma foto paga a mais'); assert.equal(noob.fotos.filter((p) => /character reference sheet/i.test(p)).length, antes.fotos.filter((p) => /character reference sheet/i.test(p)).length)
assert.match(noob.planos[1], /The noob steps through the door as the floor turns to lava/, 'a ação dele volta ao plano que só dizia "lava floor, shown in motion"'); assert.doesNotMatch(antes.planos[1], /steps through/)
assert.match(noob.planos[2], /The noob runs from/, '"he" vira o nome dele'); assert.ok(noob.planos.every((l) => !NINGUEM.test(l)))
assert.match(noob.fotos[0], /consistent design: the noob, exactly as the author wrote: "Roblox noob"; the same block figure in every shot/)
semMarca(noob, h)
assert.deepEqual([noob.evento.papel, noob.evento.com_nome, noob.evento.ficha, noob.evento.estilo, noob.evento.pela_regra], ['noob', false, 'texto', 'animated3d', false]); assert.equal(antes.evento, null)
assert.ok(!/map|door|lava/i.test(JSON.stringify(noob.evento)), 'o evento não leva texto da pessoa')
assert.ok(noob.perguntas.length > 0 && noob.perguntas.every((p) => /protagonist_other_names/.test(p)), 'em blocos o leitor diz os outros nomes'); assert.ok(antes.perguntas.every((p) => !/protagonist_other_names/.test(p)))

// 2. "avatar" é o boneco, não o apresentador
const avatar = await filmar(porta('avatar')); assert.equal(comFicha(avatar, 'the avatar'), 4)

// 3. o nome que a pessoa deu: um nome só, e "A Roblox noob" da primeira cena já é ele
const zip = await filmar(porta('noob', { nome: 'Zip' })); assert.equal(comFicha(zip, 'Zip'), 4); assert.match(zip.planos[2], /Zip runs from/); assert.ok(zip.planos.slice(1).every((l) => !/the noob/i.test(l)))

// 4. quem tocou em Realistic continua com o boneco dela na cena
const real = await filmar(h, { look: 'photoreal' }); assert.match(real.planos[0], /A Roblox noob stands in a long hallway/); assert.equal(comFicha(real, 'the noob'), 4); assert.ok(real.planos.every((l) => /Photoreal film\./.test(l)))

// 5. o filme longo: três pedidos ao motor, e o mesmo boneco nos três
const he = elevador('noob'), longo = await filmar(he); assert.equal(longo.status, 200, JSON.stringify(longo.json).slice(0, 200)); assert.equal(longo.motor.length, 3)
const vazia = longo.planos.find((l) => /kitchen table/i.test(l)), comEle = longo.planos.filter((l) => l !== vazia && /noob/i.test(l.replace(/Identity:.*/, ''))); assert.ok(comEle.length >= 4, 'planos com ele: ' + comEle.length)
for (const l of comEle) { assert.match(l, /Identity: the noob, exactly as the author wrote: "Roblox noob"; the same block figure in every shot/); assert.doesNotMatch(l, NINGUEM) }
// "He offers the robot his hat": o outro ser está na própria frase, então quem oferece é ele. "He tastes the soup" pode ser do robô: fica como hoje
assert.ok(longo.planos.some((l) => /The noob offers the robot/.test(l)) && longo.planos.some((l) => /He tastes the soup/.test(l)), '"He offers" e "He tastes"')
// a cozinha vazia só cita o boneco ("no players", o cartaz dele): a ficha dele não entra, no pedido ao motor e na foto
assert.match(vazia, /no players in sight, and a poster of the noob on the wall/); assert.doesNotMatch(vazia, /Identity:/); for (const f of longo.fotos.filter((x) => /kitchen table/i.test(x))) assert.doesNotMatch(f, /consistent design/)
semMarca(longo, he)

// 6. alemão, dois nomes: a última cena não troca de herói
const de = await filmar(torre()); assert.match(de.planos.at(-1), /The player opens the door with a spoon/); assert.doesNotMatch(de.planos.at(-1), /the noob/i); assert.ok(comFicha(de, '(?:the )?roblox player|the player') >= 3 || de.planos.filter((l) => /Identity: the (?:roblox )?player/i.test(l)).length >= 3)
console.log(`ok: herói de blocos na rota — noob ${comFicha(antes, 'the noob')}→${comFicha(noob, 'the noob')} de 4 planos com ${noob.fotos.length} fotos (antes ${antes.fotos.length}); avatar 4, nome dado 4, Realistic 4; longo ${comEle.length} planos em 3 pedidos; alemão com um nome só`)
