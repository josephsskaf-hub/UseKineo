import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { carregar } from './test-support/leitor-da-dupla-3012.mjs'

const textos = [
  'We really need to talk about this before lunch today.',
  'I told you already, this was never my idea at all.',
  'Then why is your name written on the box over there?',
  'Fine, you got me again.',
]
function resposta(a = 'original', b = 'original', linhas = textos) {
  return JSON.stringify({
    A: { quem_fala: a }, B: { quem_fala: b },
    ...Object.fromEntries(linhas.map((text, i) =>
      ['shot' + (i + 1), { who: i % 2 ? 'B' : 'A', text, action: 'points at the table' }])),
  })
}
const boa = resposta()
const personagem = resposta('personagem_conhecido')
const marca = resposta('original', 'marca')
const fala = resposta('original', 'original', ['You sound just like Mickey when he loses his keys again.', ...textos.slice(1)])
const ideiaBase = 'A cat and a mouse blame each other for the broken vase.'

async function escrever(m, fila, { ideia = ideiaBase, prazoMs = 12000, demora = 0, ficha = null } = {}) {
  let tempo = 0, leituras = 0
  const pedidos = [], prazos = []
  const r = await m.E.escreverDialogo2511({
    ideia, segundos: 15, umPersonagem: true, dupla: true, prazoMs, agora: () => tempo,
    leitor: async () => { leituras++; return ficha },
    chamar: async (c, prazo) => {
      pedidos.push(structuredClone(c.messages))
      prazos.push(prazo)
      tempo += demora
      return c.response_format.json_schema.name === 'falas_da_dupla' ? fila[pedidos.length - 1] ?? null : null
    },
  })
  return { ...r, pedidos, prazos, leituras }
}

// Relógio fixo e ficha determinística dos lotes C e D. Inclui as recusas e o caminho adotado.
async function controles(m) {
  const saidas = []
  for (const lote of ['c', 'd']) {
    const casos = JSON.parse(readFileSync(new URL('./test-support/dupla-lote-' + lote + '.json', import.meta.url), 'utf8'))
    assert.equal(casos.length, 60)
    for (const c of casos) {
      const ficha = JSON.stringify({ falam: c.falam, calados: [], quem: c.quem.map(p =>
        ({ ...p, humano: !!c.humano, crianca: false })) })
      const { script, relato, leituras, prazos } = await escrever(m, [boa], { ideia: c.ideia, ficha })
      saidas.push([c.ideia, script, relato, leituras, prazos])
    }
  }
  assert.equal(new Set(saidas.map(s => s[0])).size, 120)
  return saidas
}

const pares = [
  ['A cat and a mouse', 'cat mouse'], ['An owl and a fox', 'owl fox'],
  ['A robot and a toaster', 'robot toaster'], ['A bear and a wolf', 'bear wolf'],
  ['A rabbit and a turtle', 'rabbit turtle'], ['A dog and a parrot', 'dog parrot'],
  ['A baker and a postman', 'baker postman'], ['A knight and a dragon', 'knight dragon'],
]
const acoes = [
  'blame @ for waking everyone up', 'teach @ new tricks', 'challenge @ with riddles', 'ignore @',
  'tease @ about dinner', 'interrupt @', 'quiz @', 'surprise @',
  'outsmart @', 'encourage @', 'thank @', 'greet @',
  'question @ about lunch', 'scold @', 'comfort @', 'mock @',
  'remind @ about the rent', 'compliment @', 'help @', 'distract @',
  'confuse @', 'warn @ about the rain', 'entertain @', 'congratulate @',
  'forgive @', 'test @', 'admire @', 'accuse @ of cheating',
  'startle @', 'correct @', 'trick @', 'imitate @',
  'cheer @ up', 'amuse @', 'annoy @', 'praise @',
  'dare @', 'reassure @', 'interview @', 'roast @',
]
async function reciproca(m, expressao, i) {
  const [par, esperado] = pares[i % pares.length]
  const ideia = par + ' ' + acoes[i].replace('@', expressao) + '.'
  const r = await escrever(m, [boa], { ideia })
  assert.equal(r.relato.caminho, 'codigo', ideia)
  assert.equal(r.leituras, 0, ideia)
  assert.equal(r.pedidos.length, 1, ideia)
  assert.ok(r.script, ideia + ' ' + r.relato.motivo)
  const texto = r.script + '\n' + ideia
  const { elenco } = m.D.elencoDoDialogo2412(m.parser.parseUserScript(r.script).segments, texto, { estilizado: true }, true)
  assert.equal(elenco?.map(p => p.nucleo).join(' '), esperado, ideia)
  assert.equal(m.S.recusaDaFolha2412(elenco, texto, true, true), null, ideia)
}
const m = carregar()

// 3fa4787ad, 30/12/2026. SHA-256 do JSON de cada saída acima, na ordem dos lotes.
// A referência é fixa para que a prova também rode em checkout sem histórico.
const referencia = [
  // C
  'JvRlh35SjcCXw8mSSmbdySpRxzfDOVTodkqfXCE1_i8', 'jilg1DcMV2dh9B_3hE8Jdk2rZht1c4SoWTBfoAsOMeQ',
  'UNvoloEF7v47OWYKclzlfyxXNbHYRODrpAzWT5U0a8E', 'Odg8eGuDGMy1EygzxkYdtXDrtXvvmV2MN5JngmSG3zY',
  'LYAmIxKHswki38SekljFHYTajzqj4CurZ8838vgI-Kk', 'pvhM4UUCJV3Uc7xFk6Q_91gLJnOh5EIVlY_UiXcJAPg',
  'cfGr45GOWqVtDZB3StN4T6wHzr5d6zB9i0iy2xDuY9c', 'nCAfSaXdbTE0UA0Iq0G3WafoQmHIDl6xY0GLMFveUAk',
  'ks2g-9NOS5x4lfju-z8qklrcRCV0qH1co8ypaD_yCY0', 'RUsfhkscjh945qA1mmER0iGqC9u99X5ToQbmXemhIDc',
  'qeyX9qgCuYxYFZgBXCPWR8KAeClm8sBoOwZJCiZHVzk', 'Vi0ANZiNC8tgg5DfHmq3MmLfaJhrXUdigYFkkTt5tak',
  '_reeylnL2jImdX0633QVdV9C22Tzp7y1Gq2EMRBsgb0', 'Vf5ynX30R0yPgtzPkMEWXF00LmEYEgay1qQfc48fNDU',
  'VXaDH_Fl065_zg7qf2T3R-grU00-NnbBXffq-mEDaD8', '_vpODlTzjYXQuCC_Hgy1q7kbAAWLkPw0H5fAmazGefs',
  'GyrPrfsJQv5Ju4I0TlSbeTFlM4XjTsRppnSmE7Eiihw', 'gGVzgUlZiA1DTNhtp4d1ehEvlWjioXbeO1myzfCCwEo',
  't2BSuoJvUkXZ5QlSRM_0qwTEdtSrEuoLRg7hxujrC4g', 'bKP-QQxdOW3FBsJS1Oka_8tEhqBCvC4d8J4cEwt_YrM',
  'XBsK4kDhrZ9_KMr99-Lveow25Y8TdlP5glWsYtACXFg', 'fQ1z4bS6ZIqsGmA7eX133J1y5G1Tprr_r5ZowhGN8Jk',
  'VcDi9WfrpQU_-jgjCT19kL13cmOEvLLskUgXW1XEcvU', '7-A_fWkzB-ufAQ5y-acdMVn00wps4VYVK4b9J5K-sSc',
  'PnXWyk9uZKdCxogroj7pHpkpidDodsGmOdR47xu_b4Q', 'JGtFmZD6G9Y5M014TF8-IhwLw2vv_5bmK0GWga7HA2M',
  'xkJelyjJ39YMUOkxwpIAyWx52qCyYvBqyzJRtzbH93E', 'Fl2OTOVtzxq23i6ZhAlnCZhMCA3ToUEdURLw85Mtyi0',
  'jSmg6fMgZZrkHrpJHXkOUT1uAAep-ILlVYBpTTYIAtU', '2NyrBeFH9VEnDLlZO4iujYazlJ-S9FVxE5ltjCgQKnc',
  'm_X94TxCoH3oA23voVE1yD8hflD80Bv1odhEcLlpZOw', 'l2lVNwD3-vM-s0DbfD-RLKx9mrAE2VdxApRJaQ-LMlY',
  'O9BF4XjY-cBjUehdVXW4zcd2QNUUY33DBliZlabIpqw', 'sqvWkSf55pB8rEpj5WPov-6sGJEv9Iv8HBnKJwykDQY',
  'bSBsuNW2WrFy7TfEzonej5P8VtYR2DIzxY6sQV5Rtug', 'Xj6nOXyBA-W2l_x57uW_hWzbRoz6Y3KXpp_P10cVw7U',
  'f3reS9TGFwQVyJgnUn0ngPd2KbkMWJPryQmvW2xjqAc', 'SJ5IBB629O0W6P_DK4oFEQmDE_fbgvk9-g2b1ID9XKM',
  'm8tkbxttws6k3JqR--XG8mvna_05hlsuqExDygGCAE4', '3q1TPTl1LaVOBryPIQgv0hkdT5t-x6YvDfPrF3UjGDk',
  'bUL-ByDJELNbBYlsGqbiCSiXVcqHTRuHzjPE_QJW5aA', 'UQYaRcV0CYI2eHFK8n1Vn5V0MFeK_Hsg9HlCs3mmScw',
  '9RKK9_4eZ9BTlbitGwDD3sIGyA9W4DQOx7_NC_q5xbA', 'GL5kcL-yqkHQkp5woF2dVZS9ngT9ZVy35AuEV4gTRmc',
  'A6KUzwtxcXvSEkxXBR_cSjYuW2hFQ3hKUekLTGQeQyo', '8xx8-mI4c-oBk7d-5NtBd61VKSb6GQYrCIZjaGgHnfM',
  'I7qlijXqJxibYCQ-5P9R0eRe-cuiA8Ygw4MYtuKGmWA', 'dvnYfKcQ3aoB8ebmBOahE-Y1V6r1emq0Ek3ir2zAXE4',
  'VGeXQl0WxzJIeFDplDGOK1n9M4ed3bher-TV5ZE-2BQ', 'cn3MLcMvA64a10BEDXvAWfFr_w1VKesp1P6H-KZcrqk',
  'MyX8QMYFpt8IvtdLDcBkt7SosrnNso_G-z12nCjdumI', 'SCB2drEaatgACiS21kqBr66C08BfLSUOgOwVsCgx-Nc',
  'Opq0eY_hAEDBYckKH7-7P37Nh9zBXl8KMmnsDjPe0pY', 'Yqmkx15iml6DM7yzOfVPSqXblptfLBsTNOxaZwqvGok',
  '2rvL6japNDP8arflEftgDTtiq1D4f-s0nGi35meEOB8', 'ejOQz3reTGll9b_JtiBkro6zDyO48pWIQv7pLCqPE8E',
  'aS4ZCuMQ7F3h2JB4kMBsgIA0Oobc4rgMXKlqeUYI0Qo', 'Ri_g7ez1mQv6zmTEwO1njKr9iyn9V1nJFT152WaXeAM',
  'XrW1umWwqpabgiRa26AxcO15LIXUUkeZdQBNcBkC2WQ', 'qxPnCAu7aX7HkakjieJjKwtWoVZ8Tz4PYpFUVlY6XPg',
  // D
  'xGxqeKVDrdLXxdWAwQZpq8Rg0ciBh6KdWsbAIJEMWzs', 'aBaY-rw5t9pKjavM2x64LlbAodzCZkQYkjDvodKbpMM',
  'NcwxY6tBOFMSzfPWoNclWmoTDUy8p3GqCLyuGppW2yw', '00xEOJqN3f9ThAYo4MI9lhEcxeTNoVADNEbNrSiD1V4',
  'emeOgAJcPjsRfAldFDDyXR-nO66kZDtIgJ_6HNLRM5Q', '6uGW4iKJ2UxFlskkcvqZ_aT_7IxeHxp-5InpYivtM7M',
  '179cZSgRPfW9YPWShreQpLD0V019sT9IjYA2N6D4xJI', 'wKnXoGvs7-FV8EtjQjgmwXflpYkl4rAWcpZX-v7n5Sc',
  'AL18s8csjdxiSAEaI9umeQmkdgKaBAx4nI-SUTttG_E', 'VZuJzWrefh6NGWiE2MIcGKHHUrzlTnW4QUO_mGZE3Hc',
  'JnamC4qfFIhZtPWdeDCI3sIN7Se_eZDTIc1kln_nI6k', '-t7NC_WZC3kVU8A_XrcwvUCX3tB9Ep31SslK7S4ZKnM',
  'vsW5xFyDenATT_hlY1paXsM_OQQNGVttFq0NjogmDsQ', 'pC_Mhbq4mxZ2MmfhmcyAjn3BXn9vZs5n0bC9TTVIPmE',
  'snfPGLA_OLqC68dYDC0KlBFaIbNaPpZtXalppFiT4Hs', 'YVMwwRuxOfsGKboA2uVyq0jyby1ZnK40JeTF2q7XEPc',
  'D_Y3wH2WiFMApPPPtD1cza9m08uGvDMs_Au4j9V0FR0', 'qQzLf2P7SrodlOFHzlm6MHGxtalTWXJdRze-43QKW4c',
  'mCbwd7FhI3wKV6qb5nudttmlK3g94v5u3qxuGJwMea4', '-VXqcSfJDCFxWm8eImNQ6nLE0r8HkMjpBgtcE28MAt4',
  'hj12rlowHWPoRlvxVxUH2SRG3p9_fTc1PNC3daF4p2g', '-Bnf7n0cdaMZKqOl1eX8aQdI0M5-mcrpKsfvU6mJBao',
  'KBdqVS2PWGHj7GgvzT5JpbP6znnuwqx38MtacnM4DjY', 'arCgDZMeDK1GNTtT2C_ZHixWou0qjcbmu8qhcMws2yM',
  'RdvbZ9YTAlqP71H1EpBx4VqybQPNgkeGWJw5ax8NY0A', 'raLJqTVS7uaTgqp1MNTBxx6Lzbo0s9mrGCjrvRwDJ_U',
  'QTZC05M-RkZdwBTorhHFoyPoxvud6s2wzeV7eevJDf0', 'ph5heeZuahbK4sSgxlJbCZhJO_Ow9ef_EOQdlL_dIZM',
  '0_9IpH8_4XfyC_slgfzS8qnJR_-JIGYB2zkNlvzmMq8', 'dHTD0_l2cO2Xz-zBhhRu7kndJYT5JGADuLOF8_gOdNQ',
  'M4SVFaWtMTw8smHL6KlmpLWAMj_K2kwdY2EyMqXcKMQ', 'awzT0lj_8nrE7o-sy7I7502eSc-b1buqePAuudGHgy0',
  'Ugm2wFwVFXyZrBG1GGBupEj4CU39bHZg_w0PP1FeMmA', 'KmBZpfC_t00ZOf3lBRg4tH03Wec-Fy_mpE-hXDGFSlo',
  'SMBPwkTkjbLauxuVwgbiLyjuIlE9de_uNHc-5C_3SBM', 'vZkJt2HKdj46ebGYCsjdXzAzEhr7FBvu6Nei0ELAvDU',
  'NhoudEts6ivjG6ISmstWdJJVQbk7Uf1--EL_hzd0yEs', 'iX_DTo_ddWMrXsOFqXFl8yoGc9bQP6Bic-TZVmkXu-s',
  'ywkhfMuh52KMwV87u4zw7rMOJncUMbR3GWmf0OlMzf8', '0hxoBKzY3e1oJj9a6uMZbWs3IUsHTEbTiThskEb9mw0',
  '9LmL67UMgAdaKz-g4AHvI-ka2FKfJEi5oUHdv9ujYUo', 'nJhH79j3vuuntMhgpE3JY36M2nArUmHvMAOBgCFfINc',
  'x6-BIqVMf1whM_5wtfrVEE3n-N0jG1byy8iXJBzahFM', '-IXZ2u0f8CaKDKyrefVnk-kvfT4IHjtNHAJB37nozpQ',
  'SpnZePRanb39byayCaDXaxwcWel3CJ-FrLF9JqXvY0k', '0EGbyzGHWD3JareHpedpkSy-VyvesSk3N-CAU0V_BuQ',
  'CMWAQJsE3-7X5ymGejJRefDEPA46CCudW4v3txCeSQo', '48I2VbJJMyhUaoKELTzwu3QwExDYkI5thSBtaBUJ0Ns',
  'ALP_Tm-2-wrDKHLnIBgZxhtdn54uty98O1Fz-0zWd84', '6jonjfKWtl-6KXWbZRuhkMzxyBhsUlABOIBypjEJo6s',
  'tOO6vDJJ1YrNU8gIiC63UuCEShvbsLLkAfPEkyhM4QE', 'X5CFd1Xbb-DTJDa68DQlPnqhkpeb9nmeZ36fgsMdvAU',
  'lTiRPRwcyqPGZPBw4b1FpMyFaFyJaECInUN_VENIvCw', 'M38skTvECuAud4RZQvK3CfqJ3YyQlFfjA1cj-KikGTU',
  'x6hJutkttBpwncce-dxsPZJ1rait7IdCbYtwfsQ-hiE', '3CAxJL5jOXG2ZpQmbx7_qqE_mL1my6SP0RH2YNnfYj4',
  'gwO5UeJvQyTNiFGdX5O6FW-ZvWYNafST4nOhw7EklNw', 'QbRSiZREnsQnfhrW8T9-WxwE4L4Ges-0vbpmVqmVa28',
  'S4P4KLxIct0gHDLphEP39R1y829jtdxOPAZKicPOfdo', 'KTXD6fvDPtVKT51RRpCFjygL4gcTxpY3z0yn93vc2Ko',
]
const atuais = await controles(m)
assert.equal(referencia.length, atuais.length)
for (const [i, saida] of atuais.entries()) {
  const assinatura = createHash('sha256').update(JSON.stringify(saida)).digest('base64url')
  assert.equal(assinatura, referencia[i], (i < 60 ? 'C' : 'D') + (i % 60 + 1) + ' ' + saida[0])
}
console.log('120/120 controles iguais a 3fa4787ad')

assert.equal(new Set(acoes).size, 40)
for (const expressao of ['each other', 'one another']) {
  for (const i of acoes.keys()) await reciproca(m, expressao, i)
  for (const silencio of ['silently', 'in silence', 'without a single word', 'no dialogue']) {
    const ideia = 'A cat and a mouse greet ' + expressao + ' ' + silencio + '.'
    assert.equal(m.E.ideiaComDupla2812(ideia), false, ideia)
    assert.equal(m.L.doisDaIdeia3012(ideia), null, ideia)
  }
  console.log('40/40', expressao)
}
// Gemini F12: baixinho e sem verbo de fala é cena calada; com verbo de fala continua conversa.
for (const ideia of ['Two owls hug each other quietly.', 'A cat and a mouse pass each other quietly.', 'A cat and a mouse quietly follow one another.', 'Two bakers hug each other quietly.']) {
  assert.equal(m.E.ideiaComDupla2812(ideia), false, ideia)
  assert.equal(m.L.doisDaIdeia3012(ideia), null, ideia)
}
for (const ideia of ['A cat and a mouse argue with each other quietly about the rent.', 'A cat and a mouse hug each other quietly, then argue about the rent.'])
  assert.equal(m.E.ideiaComDupla2812(ideia), true, ideia)
console.log('baixinho: 3 calados, 2 conversas')

function conferir(r, motivo, tentativas) {
  assert.equal(r.relato.motivo, motivo)
  assert.equal(r.pedidos.length, tentativas)
  assert.equal(r.relato.tentativas, tentativas)
  assert.equal(r.leituras, 0)
  if (motivo) {
    assert.equal(r.script, null)
    assert.equal(r.dialogo, null)
  } else {
    assert.equal(r.relato.caminho, 'codigo')
    assert.equal(r.relato.falantes, 2)
    assert.match(r.script, /Fine, you got me again/)
    assert.doesNotMatch(r.script, /Mickey/)
  }
}
function pedidoLimpo(r, i) {
  const mensagens = r.pedidos[i]
  assert.deepEqual(mensagens.slice(0, -1), r.pedidos[0])
  assert.equal(mensagens.at(-1).role, 'user')
  assert.equal(mensagens.at(-1).content, 'Do not mention any real person, brand, film, song or known character.')
}
async function umaChance(m) {
  for (const x of [marca, personagem]) {
    const r = await escrever(m, [x, boa])
    conferir(r, null, 2)
    assert.equal(r.relato.motivo_1a, 'figura')
    pedidoLimpo(r, 1)
  }
}
async function limite(m) {
  for (const meios of [[], ['{'], [fala], [null]]) {
    const r = await escrever(m, [personagem, ...meios, marca, boa])
    conferir(r, 'figura', 2 + meios.length)
    assert.equal(r.recusados.at(-1), marca)
    assert.equal(r.relato.motivos.filter(x => x === 'figura').length, 2)
  }
  conferir(await escrever(m, [marca, marca, boa]), 'figura', 2)
}
async function naFala(m) {
  for (const fila of [[fala, fala, fala, boa], [fala, personagem, fala, boa]]) {
    const r = await escrever(m, fila)
    conferir(r, null, 4)
    assert.equal(r.relato.motivo_1a, 'fala_figura')
    for (const i of [1, 2, 3]) pedidoLimpo(r, i)
  }
}
async function teto(m) {
  const r = await escrever(m, [fala, fala, fala, fala, boa])
  conferir(r, 'fala_figura', 4)
  assert.deepEqual(r.prazos, [6000, 6000, 6000, 6000])
  conferir(await escrever(m, ['{', null, fala, personagem, boa]), 'figura', 4)
}
async function prazo(m) {
  for (const x of [personagem, fala]) {
    const r = await escrever(m, [x, boa], { prazoMs: 8000, demora: 5001 })
    conferir(r, x === fala ? 'fala_figura' : 'figura', 1)
    assert.deepEqual(r.prazos, [6000])
    const justo = await escrever(m, [x, boa], { prazoMs: 6000, demora: 3000 })
    conferir(justo, null, 2)
    assert.deepEqual(justo.prazos, [6000, 3000])
  }
}
async function menor(m) {
  for (const x of [resposta('personagem_conhecido', 'crianca'), resposta('marca', 'crianca'), resposta('crianca', 'marca')])
    conferir(await escrever(m, [x, boa]), 'menor', 1)
}
async function ideiaBarrada(m) {
  for (const ideia of ['Mickey and a duck argue about cheese.', 'A cat and a mouse blame each other for losing Mickey Mouse.'])
    conferir(await escrever(m, [boa], { ideia }), 'figura', 0)
}
async function oficio(m) {
  const ideia = 'A baker and a postman quiz each other.'
  conferir(await escrever(m, [marca, boa], { ideia }), 'figura', 1)
}
async function reserva(m) {
  const fim = resposta('original', 'original', [...textos.slice(0, 3), 'Absolutely ridiculous, unbelievable accusation everybody.'])
  for (const x of [personagem, fala]) {
    const r = await escrever(m, [fim, x], { prazoMs: 6000, demora: 3000 })
    conferir(r, x === fala ? 'fala_figura' : 'figura', 2)
  }
}
for (const prova of [umaChance, limite, naFala, teto, prazo, menor, ideiaBarrada, oficio, reserva]) await prova(m)

// Cada mutante é executado só contra sua prova. Falha de carga, edição ausente ou
// erro de execução não valem como detecção.
const escritor = 'escritorDeDialogo2511'
const palavras = 'palavrasDaDupla3012'
const mutantes = [
  [escritor, ' && !deOficio && !args.returning', ' && !args.returning', oficio],
  [escritor, ' && !figuraClassificada', '', limite],
  [escritor, "segundaChance && lida.recusa === 'figura'", 'false', umaChance],
  [escritor, "p.motivo === 'fala_figura'", 'false', naFala],
  [escritor, 'if (figura) bom = curta = null', 'if (false) bom = curta = null', reserva],
  [escritor, 'if (vez > 1 && resta < MENOR_PRAZO_DA_SEGUNDA_2511_MS) break\n      tentativas', 'tentativas', prazo],
  [escritor, 'Math.min(resta, PRAZO_DA_CHAMADA_3012_MS)', 'resta', teto],
  [escritor, 'const MAX_TENTATIVAS_2512 = 4', 'const MAX_TENTATIVAS_2512 = 5', teto],
  ['falasDaDupla3012', "if (r && recusaDeQuemFala2512(campo(r.B)?.quem_fala) === 'menor')", 'if (false)', menor],
  [palavras, String.raw`(?:each\s+other|one\s+another)\b(?!['’])`, String.raw`each\s+other\b(?!['’])`, mod => reciproca(mod, 'one another', 6)],
  ['certezaDaDupla3012', "reciproca && i === acao && t.w === 'ignore'", 'false', mod => reciproca(mod, 'each other', 3)],
  ['genteDaDupla3012', 'if (!reciproca && !ACAO.test(resto)', 'if (!ACAO.test(resto)', mod => reciproca(mod, 'each other', 6)],
]
for (const [arquivo, de, para, provar] of mutantes) {
  let trocas = 0
  const mutante = carregar((p, s) => {
    if (p !== 'lib/cinematic/' + arquivo + '.ts') return s
    trocas += s.split(de).length - 1
    return s.replace(de, para)
  })
  assert.equal(trocas, 1, de)
  await assert.rejects(() => provar(mutante), assert.AssertionError, 'Mutante sobreviveu em ' + arquivo + ' ' + de)
}
console.log('PASS segunda chance, prazo, chamadas, menor e figura. Mutantes detectados', mutantes.length)
