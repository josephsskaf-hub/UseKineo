// KINEO-ESCRITA-EM-OBJETO-1112 — guardião offline [CEO 11/12 19:06]. TEXTO_NA_TELA_ERRADO em 3 de 3 longos de cliente de 11/12. Casos
// reconstruídos do pedido REAL (cinematic_submission_claim → scene_prompts), com outros nomes e sem texto de cliente:
//  · c38b31d9 — bilhete 'The note: "<pedido de casamento>" crossed out.' e o plano que era só a fala citada; o motor escreveu as duas erradas.
//  · a70e1fd3 — calendário do jejum (já com a proteção do planejador) e monitores com código.
//  · 7d4baa98 / 34d687f4 — placas do mercado ilegíveis.
//  · kineo 3d 17:39 — "a placa diz SAÍDA": a narração pede a palavra; ela fica legível, SEM a proibição geral (nada de contradição).
// Zero rede, zero gasto. DRYRUN=1 imprime o texto do pedido que iria à fal.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD = 'lib/cinematic/escritaEmObjeto1112.ts'
const PLAN = 'lib/cinematic/omniMultiBloco0612.ts'
const DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const BASE = 'e37577f87' // a main de que o ramo nasceu: 'off' = este código, byte a byte
const antigo = (rel) => execFileSync('git', ['show', `${BASE}:${rel}`], { encoding: 'utf8', maxBuffer: 64 << 20 }).replace(/\r\n/g, '\n')
const carrega = (alvo, muts = {}) => createOfflineLoader({
  globals: { AbortController, setTimeout, clearTimeout },
  source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](t) : t },
})(alvo)
const troca = (de, para) => (t) => { const n = t.split(de).length - 1; if (n !== 1) throw new Error(`mutante: âncora ${n}x: ${de.slice(0, 80)}`); return t.replace(de, () => para) }

const ESTILO = 'photorealistic, ultra-detailed, same photorealistic look in every scene, one consistent color grade and lighting'
// extras: texto que só o PLANO tem (a narração não diz) — como o planejador e o juiz escrevem
const cenas = (frases, extras = {}) => frases.map((f, i) => ({ prompt: `Photoreal film. Depict this exact action and setting: ${f}${extras[i] ? ` ${extras[i]}` : ''} Mouth closed, no speaking.`, voiceover: f, seconds: 7, stillUrl: `https://v3b.fal.media/files/b/still-${i}.png` }))
const args = (frases, extra = {}, extras = {}) => ({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenas(frases, extras), narracaoCompleta: frases.join(' '), estiloVisual: ESTILO, referencias: [], guias0812: true, ...extra })
const despacha = async (D, frases, revisar = null, extra = {}, extras = {}) => {
  const enviados = []
  const res = await D.despacharOmniMultiBloco0612({ ...args(frases, extra, extras), submit: async (input, model) => { enviados.push({ model, input: JSON.parse(JSON.stringify(input)) }); return { requestId: `r${enviados.length}`, model } }, ...(revisar ? { revisarBlocos1112: revisar } : {}) })
  return { res, enviados, texto: enviados.map((x) => String(x.input.prompt)).join('\n') }
}
const planos = (texto) => texto.split('\n').filter((l) => /^\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s/.test(l))

// c38b31d9 (reconstruído): o bilhete riscado e a frase citada
const NOIVA = ['Clara waited alone at the airport with a small velvet box.', 'She remembered the night he left without a word.', 'The note: "Clara, will you marry me?" crossed out.', '"I hope he makes you happy."', 'She boarded the plane and never looked back.']
// a70e1fd3 (reconstruído): monitores e calendário (este já com a proteção do planejador)
const MES = ['Engineers stare at monitors full of code late at night.', 'The chip that changed the market was born in that room.', 'A close-up of a fasting calendar with dates marked.', 'Families gather at sunset to break the fast.', 'The month ends with quiet prayers.']
// 7d4baa98 / 34d687f4 (reconstruído): placas do mercado
const MERCADO = ['Leo walks with his mother through a busy market.', 'Colorful shop signs hang above every stall.', 'He points at a basket of red apples.', 'His mother laughs and buys two.', 'They walk home under the warm evening light.']
// kineo 3d 17:39: a narração pede a palavra da placa
const SAIDA = ['O prédio ficou em silêncio depois do alarme.', 'A velha placa de madeira junto à porta diz SAÍDA em letras amarelas.', 'Ana corre pelo corredor escuro.', 'Ela empurra a porta e sente o ar frio.', 'Lá fora, a cidade ainda dorme.']
// a placa que o PLANO inventa (a narração não diz a palavra)
const SAIDA_INVENTADA = ['O prédio ficou em silêncio depois do alarme.', 'Ana chega à porta dos fundos.', 'Ana corre pelo corredor escuro.', 'Ela empurra a porta e sente o ar frio.', 'Lá fora, a cidade ainda dorme.']
const PLACA_NO_PLANO = { 1: 'The old wooden sign by the door says SAÍDA in yellow letters.' }
const NAO_LEGIVEL = 'Any writing in this shot stays blurred, never legible.'

async function bateria(muts = {}, dry = false) {
  const E = carrega(MOD, muts), D = carrega(DESP, muts)
  const rota = (() => { const s = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'); return muts[ROTA] ? muts[ROTA](s) : s })()
  const r = {}
  r.E1_chave_public = E.ESCRITA_EM_OBJETO_1112 === 'public' && E.escritaEmObjetoLigada1112('public', false) && !E.escritaEmObjetoLigada1112('off', true) && !E.escritaEmObjetoLigada1112('internal', false) && E.escritaEmObjetoLigada1112('internal', true)

  // E2 — c38b31d9: o texto do bilhete e a frase citada SAEM do pedido de imagem; a fala continua na narração; o plano diz "nunca legível"
  const noiva = await despacha(D, NOIVA)
  if (dry) { console.log('\n--- DRY-RUN c38b31d9 (reconstruído): texto do pedido ---\n' + noiva.texto + '\n') }
  const pNoiva = planos(noiva.texto)
  r.E2_bilhete_sem_o_texto = noiva.res?.ok === true && !noiva.texto.includes('will you marry me') && !noiva.texto.includes('I hope he makes you happy') &&
    pNoiva.some((l) => l.includes('note: its handwritten words crossed out') && l.includes(NAO_LEGIVEL)) &&
    noiva.res.narracoes.join(' ').includes('"Clara, will you marry me?"') && noiva.res.narracoes.join(' ').includes('"I hope he makes you happy."')
  r.E3_plano_so_fala_vira_o_momento = pNoiva.some((l) => l.includes(`Depict this exact action and setting: ${E.ACAO_SEM_A_FALA_1112}.`) && l.includes(NAO_LEGIVEL))
  const cNoiva = noiva.res?.escritaEmObjeto1112 ?? {}
  r.E4_contagem_no_resultado = cNoiva.textosTirados >= 2 && cNoiva.textoPedidoLongo >= 1 && cNoiva.planosComObjeto >= 1 &&
    rota.includes('escrita_em_objeto_1112: despachoMultiBloco0612.escritaEmObjeto1112 ?? null')

  // E5 — a70e1fd3 e o mercado: objeto de escrita sem proteção ganha a cláusula; o plano que já vem protegido não repete
  const mes = await despacha(D, MES.map((f, i) => i === 2 ? f.replace(/\.$/, ', no readable text, letters, numbers, labels or signage, writing out of focus and unreadable.') : f))
  const mercado = await despacha(D, MERCADO)
  const pMes = planos(mes.texto), pMerc = planos(mercado.texto)
  r.E5_objeto_ganha_a_clausula = pMes.some((l) => l.includes('monitors full of code') && l.includes(NAO_LEGIVEL)) && pMerc.some((l) => l.includes('shop signs') && l.includes(NAO_LEGIVEL))
  r.E6_protegido_nao_repete = pMes.some((l) => l.includes('fasting calendar') && l.includes('writing out of focus and unreadable') && !l.includes(NAO_LEGIVEL))
  r.E7_sem_escrita_byte_a_byte = pMerc.some((l) => l.includes('red apples') && l.endsWith('He points at a basket of red apples. Mouth closed, no speaking.') && !l.includes(NAO_LEGIVEL))

  // E8 — kineo 3d: a narração pede "SAÍDA" → fica legível, escrita exata, e o plano NÃO proíbe escrita (sem contradição)
  const saida = await despacha(D, SAIDA)
  if (dry) { console.log('--- DRY-RUN placa SAÍDA (kineo 3d): texto do pedido ---\n' + saida.texto + '\n') }
  const lPlaca = planos(saida.texto).find((l) => l.includes('placa de madeira')) ?? ''
  r.E8_placa_pedida_fica_legivel = lPlaca.includes('diz SAÍDA') && lPlaca.includes('Only "SAÍDA" is legible, spelled exactly') && !lPlaca.includes(NAO_LEGIVEL) && !/\bno (?:readable )?text\b|no letters|no signage/i.test(lPlaca) && saida.res.escritaEmObjeto1112.textosPedidosLegiveis >= 1
  // E9 — a placa que o PLANO inventou (a narração não diz SAÍDA) → a palavra sai, a placa fica borrada
  const inventada = await despacha(D, SAIDA_INVENTADA, null, {}, PLACA_NO_PLANO)
  const lInv = planos(inventada.texto).find((l) => l.includes('porta dos fundos')) ?? ''
  r.E9_placa_inventada_sem_a_palavra = !inventada.texto.includes('SAÍDA') && lInv.includes('sign by the door') && lInv.includes(NAO_LEGIVEL)

  // E10 — texto pedido LONGO (mais de 4 palavras): sai do pedido e fica CONTADO, nunca borrão em silêncio
  const longo = await despacha(D, ['The banner over the gate reads "Welcome home to the brave fire crew" in red paint.', 'The crowd cheers as the trucks arrive.', 'Children wave small flags.', 'The chief steps down and smiles.', 'The town sleeps well tonight.'])
  r.E10_pedido_longo_contado = !longo.texto.includes('Welcome home to the brave fire crew') && longo.res.escritaEmObjeto1112.textoPedidoLongo === 1

  // E11 — o juiz reescreve o pedido: a regra passa de novo no texto dele
  const juiz = async (e) => ({ prompts: e.blocos.map((b, i) => i === 1 ? b.prompt.replace(/(\(shot 1, hard cut\): )/, '$1A shop sign reads "OPEN 24 HOURS" above the door. ') : b.prompt), narracoes: e.blocos.map((b) => b.narracaoDoBloco), protagonista: null })
  const comJuiz = await despacha(D, MERCADO, juiz)
  r.E11_texto_do_juiz_passa_pela_regra = comJuiz.res?.ok === true && !comJuiz.texto.includes('OPEN 24 HOURS') && planos(comJuiz.enviados[1].input.prompt)[0].includes(NAO_LEGIVEL) && comJuiz.res.escritaEmObjeto1112.textosTirados >= 1

  // E12 — idempotente e dentro do teto de 512 por plano, com "Mouth closed, no speaking." no fim
  const bloco = noiva.enviados[2]?.input?.prompt ?? ''
  r.E12_idempotente = E.escritaEmObjetoNoBloco1112(bloco, args(NOIVA).narracaoCompleta).prompt === bloco
  const comprido = `Photoreal film. ${'A crowded newsroom with stacks of papers on every desk and a wall of glowing monitors, '.repeat(6)}Mouth closed, no speaking.`.slice(0, 500).replace(/\s\S*$/, '') + ' Mouth closed, no speaking.'
  const cortado = E.escritaEmObjetoNoPlano1112(comprido, '', 512).plano
  r.E13_teto_512 = Array.from(cortado).length <= 512 && cortado.endsWith(`${NAO_LEGIVEL} Mouth closed, no speaking.`)

  // E14 — 'off' = o pedido de antes (código de a18761c84), byte a byte
  if (!muts.__semOff) {
    const Doff = carrega(DESP, { ...muts, [MOD]: (t) => (muts[MOD] ? muts[MOD](t) : t).replace("export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'", "export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'off'") })
    const Dvelho = carrega(DESP, { [PLAN]: () => antigo(PLAN), [DESP]: () => antigo(DESP) })
    let iguais = true
    for (const [frases, juizA, extras] of [[NOIVA, null, {}], [SAIDA, null, {}], [SAIDA_INVENTADA, null, PLACA_NO_PLANO], [MERCADO, juiz, {}]]) {
      const a = await despacha(Doff, frases, juizA, {}, extras), b = await despacha(Dvelho, frases, juizA, {}, extras)
      if (JSON.stringify(a.enviados) !== JSON.stringify(b.enviados)) iguais = false
    }
    r.E14_off_byte_a_byte = iguais
  }
  return r
}

const base = await bateria({}, process.env.DRYRUN === '1')
for (const [k, v] of Object.entries(base)) checa(k, v === true)

const MUTANTES = {
  M1_aspas_do_bilhete_voltam: { [MOD]: troca("t = t.replace(ESCRITA_COM_DOIS_PONTOS_1112_RE, (m, obj, a, b, d, e) => (fica(a ?? b ?? d ?? e ?? '') ? m : `${obj}: its handwritten words`))", '') },
  M2_fala_citada_vai_a_imagem: { [MOD]: troca("if (legiveis.includes(q)) return m; c.textosTirados++; return ''", 'return m') },
  M3_objeto_sem_clausula: { [MOD]: troca('((temObjeto || escritaVista || c.textosTirados > 0) && !JA_PROTEGIDO_1112_RE.test(t))', 'false') },
  M4_sem_a_excecao_do_pedido: { [MOD]: troca('if (pedido && contaPalavras(bruto) <= MAX_PALAVRAS_LEGIVEIS_1112)', 'if (false)') },
  M5_contradicao_volta: { [MOD]: troca('const clausula = legiveis.length > 0 ? clausulaSoEssasPalavras1112(legiveis) : CLAUSULA_ESCRITA_BORRADA_1112', 'const clausula = CLAUSULA_ESCRITA_BORRADA_1112') },
  M6_pedido_longo_em_silencio: { [MOD]: troca('if (pedido) c.textoPedidoLongo++', '') },
  M7_planejador_sem_a_regra: { [PLAN]: troca('    const promptBloco = escritaDoBloco1112.prompt\n', '    const promptBloco = `${cabecalhoFinal}\\n${linhas.join(\'\\n\')}`\n') },
  M8_juiz_escapa_da_regra: { [DESP]: troca('prompt: escritaDoJuiz1112[i].prompt', 'prompt: rev.prompts[i]') },
  M9_teto_ignorado: { [MOD]: troca('const espaco = teto - cps(cauda) - cps(clausula) - 1', 'const espaco = Number.MAX_SAFE_INTEGER') },
  M10_chave_internal: { [MOD]: troca("export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'", "export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'internal'") },
  M11_off_nao_desliga: { [MOD]: troca('  if (!escritaEmObjetoLigada1112(opts.modo ?? ESCRITA_EM_OBJETO_1112, opts.casaExata === true)) return { prompt: promptBloco, contagem: contagemVazia1112() }\n', '') },
  M12_rota_sem_o_evento: { [ROTA]: troca(', escrita_em_objeto_1112: despachoMultiBloco0612.escritaEmObjeto1112 ?? null', '') },
  M13_protegido_repete: { [MOD]: troca('&& !JA_PROTEGIDO_1112_RE.test(t))', ')') },
}
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morto = false
  try { const r = await bateria(muts); morto = Object.values(r).some((v) => v !== true) } catch (e) { morto = !String(e?.message ?? e).startsWith('mutante:'); if (!morto) console.log('  âncora quebrada: ' + nome + ' — ' + e.message) }
  if (morto) mortos++
  checa(`mutante ${nome} morto`, morto)
}
console.log(`\n${ok} ok · mutantes ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(', ')); process.exit(1) }
console.log('PASS')
