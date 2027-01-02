// node scripts/test-cena-em-ingles-0101.mjs — a cena que vai ao motor sai em inglês, seja qual for a língua da pessoa.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { modosPedido0201 } from './test-support/modos-historia-0101.mjs'

const mod = 'lib/historia3112.ts'
const fonte = readFileSync(mod, 'utf8').replaceAll('\r', '')
const antes = execFileSync('git', ['show', '9b9a2035db79249e76f36f0e5d7c8a9652fd5e6f:' + mod], { encoding: 'utf8', maxBuffer: 1 << 26 }).replaceAll('\r', '')
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const carregar = (codigo, modo = 'off') => createOfflineLoader({ globals, source: modosPedido0201(modo, (f, t) => f === mod ? codigo : t) })(mod)
const novo = carregar(fonte), velho = carregar(antes)

const campos = { kind: 'story', given: 'an old lighthouse goes dark, the keeper climbs with a candle', why: 'One boat still looks for him.', object: 'yellow candle',
  place: 'On the spiral stair of an old lighthouse, bare stone behind him, lit by one wall lamp', pose: 'moving', arrival: 'none' }
const fala = { l1: 'El farero sube la escalera con una vela mientras afuera ruge la tormenta.',
  l2: 'Hace treinta años que un solo barco le responde con tres luces cortas.',
  l3: 'Llega arriba, levanta la vela y allá lejos brillan tres luces cortas.' }
const ingles = { s1: 'The thin gray-haired keeper in a blue coat climbs the stair with a yellow candle',
  s2: 'The thin gray-haired keeper in a blue coat shields the yellow candle from the wind',
  s3: 'The thin gray-haired keeper in a blue coat lifts the yellow candle toward the dark sea' }
const espanhol = { s1: 'El farero canoso y delgado, con abrigo azul, sube la escalera con la vela amarilla',
  s2: 'El farero canoso y delgado, con abrigo azul, protege la vela amarilla del viento',
  s3: 'El farero canoso y delgado, con abrigo azul, levanta la vela amarilla hacia el mar oscuro' }
const curta = 'Arriba levanta la vela, y allá lejos brillan tres luces cortas.'
const comprida = { l1: 'El farero sube despacio la interminable escalera con una pequeña vela encendida mientras afuera ruge la tormenta más larga del invierno.',
  l2: 'Hace exactamente treinta años que un solo barco, siempre el mismo, le responde desde lejos con tres luces cortas.' }
const larga = ingles.s2 + ', his heavy woollen coat buttoned to the chin, his tall leather boots wet from the rain, the small flame leaning and straightening again behind his cupped hand as he climbs past the narrow window'
const mista = { ...ingles, s1: espanhol.s1 }
const ideias = { es: 'Un faro viejo se apaga en la tormenta y el farero sube con una vela para guiar a un solo barco.',
  en: 'An old lighthouse goes dark in a storm and the keeper climbs with a candle to guide one boat.' }
const pausa = ms => new Promise(r => setTimeout(r, ms))

// escritas: o que cada chamada paralela devolve e quando.
async function contar(h, lingua, escritas, extra = {}) {
  const pedidos = [], abortadas = []
  const chamar = async (corpo, _ms, sinal) => {
    const nome = corpo.response_format.json_schema.name
    if (nome === 'leitura_ideia_3112') return '{"kind":"story","minor":false}'
    if (nome === 'leitura_historia_3112') return '{"minor":false}'
    const [espera, cena] = escritas[pedidos.length] ?? [0, null]
    const numero = pedidos.push(corpo)
    sinal?.addEventListener('abort', () => abortadas.push(numero), { once: true })
    await pausa(espera)
    return cena && JSON.stringify({ ...campos, ...fala, ...cena })
  }
  const relato = {}
  const r = await h.escreverHistoria3112({ ideia: ideias[lingua], lingua, faixa: { min: 30, max: 48 }, prazoMs: 9000, casa: false, ...extra,
    emPe0101: true, palavrasEstilo: () => '', chamar, moderarEntrada: async () => true }, relato)
  return { script: typeof r === 'string' ? r : r?.script ?? '', pedidos, abortadas, relato }
}
const sistema = r => r.pedidos[0].messages[0].content
const forte = 'Every other field is ALWAYS in English, even when the idea is in another language: translate given, why, object, place, s1, s2 and s3.'

async function guarda(h) {
  // 1. Quem escreve em inglês recebe o mesmo pedido de antes, letra por letra.
  const a = await contar(h, 'en', [[0, ingles], [5, ingles]]), b = await contar(velho, 'en', [[0, ingles], [5, ingles]])
  assert.equal(JSON.stringify(a.pedidos), JSON.stringify(b.pedidos), 'pedido em inglês')
  // 2. Nas outras línguas a ordem é clara, uma vez só, e nada mais muda.
  const c = await contar(h, 'es', [[0, ingles], [5, ingles]]), d = await contar(velho, 'es', [[0, ingles], [5, ingles]])
  assert.equal(sistema(c).split(forte).length, 2, 'ordem clara')
  assert.equal(sistema(c).replace(forte, 'Write every other field in English.'), sistema(d), 'só a frase muda')
  assert.ok(c.script.includes(ingles.s1), 'cena em inglês entra')
  // 3. A primeira a chegar veio em espanhol: espera a outra, que já está a caminho.
  const e = await contar(h, 'es', [[0, espanhol], [60, ingles]])
  assert.ok(e.script.includes(ingles.s1) && !e.script.includes('farero canoso'), 'vence a cena em inglês')
  assert.equal(e.pedidos.length, 2, 'sem chamada a mais')
  // 4. Uma pista só fora do inglês também espera.
  const f = await contar(h, 'es', [[0, mista], [60, ingles]])
  assert.ok(!f.script.includes('farero canoso'), 'mistura também espera')
  // 5. A primeira já veio em inglês: a outra é dispensada na hora.
  const g = await contar(h, 'es', [[0, ingles], [400, espanhol]])
  assert.ok(g.script.includes(ingles.s1) && g.abortadas.includes(2), 'não espera à toa')
  // 6. As duas vieram em espanhol: o filme sai assim mesmo, como hoje, sem nova chamada.
  const i = await contar(h, 'es', [[0, espanhol], [20, espanhol]])
  assert.ok(i.script.includes(espanhol.s1) && i.pedidos.length === 2, 'nunca fica sem roteiro')
  // 6b. Entre duas em espanhol vale a primeira que cabe na voz, nunca a que obriga a corrigir.
  const k = await contar(h, 'es', [[0, { ...espanhol, l3: curta }], [20, { ...espanhol, ...comprida }]])
  assert.ok(k.script.includes(curta) && k.pedidos.length === 2, 'guarda a primeira que cabe')
  const l = await contar(h, 'es', [[0, { ...espanhol, ...comprida }], [20, { ...espanhol, l3: curta }]])
  assert.ok(l.script.includes(curta) && l.pedidos.length === 2, 'troca pela que cabe')
  // 6c. A inglesa que não cabe na voz não derruba uma história pronta; sem outra pronta, ela segue para a correção.
  const m = await contar(h, 'es', [[0, { ...espanhol, l3: curta }], [20, { ...ingles, ...comprida }]])
  assert.ok(m.script.includes(curta) && m.pedidos.length === 2, 'inglesa comprida perde')
  const n = await contar(h, 'es', [[0, { ...espanhol, ...comprida }], [20, { ...ingles, ...comprida }], [0, { ...ingles, l3: curta }]])
  assert.ok(n.script.includes(ingles.s1) && n.pedidos.length === 3, 'nenhuma cabe: corrige a inglesa')
  const r = await contar(h, 'es', [[0, { ...espanhol, l3: curta }], [20, { ...ingles, s2: larga }]])
  assert.ok(r.script.includes(curta) && r.pedidos.length === 2, 'cena inglesa comprida perde')
  // 6d. Outro alfabeto conta como outra língua.
  const o = await contar(h, 'es', [[0, { ...ingles, s2: 'Худой седой смотритель в синем пальто прикрывает жёлтую свечу от ветра' }], [60, ingles]])
  assert.ok(o.script.includes(ingles.s2), 'alfabeto cirílico')
  // 6e. A outra nunca responde: no fim da janela entra a que chegou, sem chamada a mais.
  const q = await contar(h, 'es', [[0, espanhol], [60000, ingles]], { prazoMs: 4400 })
  assert.ok(q.script.includes(espanhol.s1) && q.pedidos.length === 2 && q.abortadas.includes(2), 'silêncio da outra')
  // 7. A outra falhou: vale a que chegou.
  const j = await contar(h, 'es', [[0, espanhol], [20, null]])
  assert.ok(j.script.includes(espanhol.s1), 'falha da outra não derruba')
}
await guarda(novo)
console.log('OK pedido em inglês igual, ordem clara nas outras línguas, escolha entre as duas escritas')

const troca = (de, para) => { assert.equal(fonte.split(de).length, 2, de); return fonte.replace(de, () => para) }
const mutantes = {
  'ordem fraca': troca("lingua === 'en' ? sistema : sistema.replace(campoEmIngles, sempreEmIngles0101)", 'sistema'),
  'ordem também em inglês': troca("lingua === 'en' ? sistema : sistema.replace(campoEmIngles, sempreEmIngles0101)", 'sistema.replace(campoEmIngles, sempreEmIngles0101)'),
  'aceita qualquer língua': troca('if (!cenaEmOutraLingua0101(p, dados)) {', 'if (true) {'),
  'recusa sempre': troca("p.lingua !== 'en' && [d.s1, d.s2, d.s3].some(t => dominantScript(t) || linguaDoTexto2612(t))", 'true'),
  'não vê outro alfabeto': troca('dominantScript(t) || linguaDoTexto2612(t)', 'linguaDoTexto2612(t)'),
  'fica com a última': troca('else if (!guardada || (cabe && !guardada.cabe)) guardada =', 'else guardada ='),
  'nunca troca a primeira': troca('else if (!guardada || (cabe && !guardada.cabe)) guardada =', 'else if (!guardada) guardada ='),
  'inglesa vence sempre': troca('if (!guardada?.cabe || cabe) return encerrar(raw, numero)', 'return encerrar(raw, numero)'),
  'não mede a cena': troca("if ([d.s1, d.s2, d.s3].some(t => Array.from(semPonto(t) + ', ' + lugar).length > (comCara ? 240 : 200))) return false", ''),
  'joga fora a única': troca('const parar = () => guardada ? encerrar(guardada.raw, guardada.numero) : encerrar(outra, null)', 'const parar = () => encerrar(outra, null)'),
  'só olha a última pista': troca('[d.s1, d.s2, d.s3].some(t => dominantScript', '[d.s3].some(t => dominantScript'),
}
for (const [nome, codigo] of Object.entries(mutantes)) await assert.rejects(() => guarda(carregar(codigo)), assert.AssertionError, nome)

// Em public, uma segunda versão comprida já é separada antes do desempate.
async function desempate(h) {
  const primeira = { ...espanhol, l3: curta }
  for (const [a, b] of [[primeira, espanhol], [espanhol, primeira]]) {
    const r = await contar(h, 'es', [[0, a], [20, b]])
    assert.equal(r.pedidos.length, 2)
    assert.ok(r.script.includes(a.l3 ?? fala.l3), 'entre duas que cabem, fica a primeira')
  }
}
await desempate(carregar(fonte, 'public'))
await assert.rejects(() => desempate(carregar(mutantes['fica com a última'], 'public')), /entre duas que cabem, fica a primeira/)
console.log('PASS CENA-EM-INGLES-0101 ' + Object.keys(mutantes).length + ' mutantes mortos')
