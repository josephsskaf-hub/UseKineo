// ASSUNTO-DE-CATEGORIA-2712 · PLANO-SEM-ACAO-2712 — o reforço do assunto não entra quando o assunto é uma categoria que o filme já mostra com outro nome, e o plano que ficou só com rótulos recebe a ação da cena
// de volta. Histórias nossas, módulos de verdade, sem rede. Cada defeito plantado tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), ASS = 'lib/cinematic/assuntoNaCena2612.ts', SUJ = 'lib/cinematic/sujeitoObrigatorio.ts', ACAO = 'lib/cinematic/acaoInteira2412.ts'
const CAFE = ['A hand turns a small coffee grinder on a wooden counter.', 'Steam rises from a white cup beside a rainy window.', 'A tired nurse smiles on a quiet night bus.'], CATEGORIA = 'various coffee brewing equipment'
const NADA = ['It spreads its wings.', 'It turns slowly.', 'It waits.']
const LOOK = 'stylized 3D animated film look, soft rounded shapes, not photorealistic', FIM = ' no readable text, letters, numbers, labels or signage anywhere in the frame Mouth closed, no speaking.'
const EIXO = ['Medium shot, subject centered and clearly readable, slow push-in', 'Tracking shot gliding alongside the subject, steady lateral travelling', 'Clear well-lit shot of the final moment with the subject fully recognizable, slow pull-back']
const cena = (i, a, reforco = '') => `Film visual medium: ${LOOK}. ${EIXO[i]}. ${LOOK}. ${reforco}${a} 9:16 vertical framing, subject framed in the upper two-thirds, smooth camera motion, no watermark, no readable text The same main character appears in this scene, consistent design: the nurse, a woman with short grey hair.`
const REFORCO = 'Main subject clearly visible in frame: ' + CATEGORIA + '. '

function provas(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), A = L('@/' + ASS), S = L('@/' + SUJ), I = L('@/' + ACAO)
  for (const [planos, frase, certo] of [
    [CAFE, CATEGORIA, true], [CAFE.slice(1), CATEGORIA, false], // a palavra própria só está na primeira cena
    [['Popcorn spills over a red sofa.'], 'a snack', true], [NADA, 'a snack', false], [['A bowl of tomatoes on a table.'], 'fresh healthy food', true], [['Ripe cherries hang from a branch.'], 'a fruit', true], [['Ripe cherries hang from a branch.'], 'fresh vegetables', false], [['Broccoli steams in a pan.'], 'a vegetable', true], [['Broccoli steams in a pan.'], 'a fruit', false], [['Tea steams in a cup.'], 'a hot drink', true], [['Tea steams in a cup.'], 'healthy food', false], [['Carrots and pears fill a crate.'], 'local produce', true], [['A chef grills steak.', 'A waiter serves soup.'], 'the desserts', false], [['A waiter brings a chocolate cake.'], 'the desserts', true], [['A chef grills steak.'], 'a quick snack', false], [['A busy street at night.'], 'street food', false], [['A vendor grills beef on a busy street.'], 'street food', true], // sem palavra própria: uma coisa da mesma família
    [['Bright red sneakers rest on a bench.', 'A woman jogs along the river.'], 'fresh healthy food', false], [['A runner ties orange sneakers beside a lime green car.', 'Nuts and bolts cover a desk of computer chips.', 'A traffic jam under a satellite dish.', 'Hamlet meets the team at the pier.'], 'fresh healthy food', false], [['Two oranges roll off a table.'], 'healthy food', true], [['Bright red sneakers rest on a bench.'], 'colorful clothes', true], [['An old armchair faces the window.'], 'vintage furniture', true], [['A cat naps.'], 'vintage furniture', false],
    [CAFE, 'a product', false], [['A modern kitchen at dawn.'], 'modern equipment', false], [CAFE, 'mysterious objects', false], [CAFE, 'the best tools', false], // família sem lista: não se sabe, a frase entra
    [CAFE, 'a giant dragon', false], [CAFE, 'a coffee robot', false], // robô não é categoria: ou aparece, ou entra
     [CAFE, 'a C-54 airplane', false], [CAFE, 'a medieval weapon', false], [CAFE, 'the nurse', false], [CAFE, 'coffee', false],
    [['A cup waits. Main subject clearly visible in frame: coffee brewing equipment.'], 'coffee brewing equipment', false], // o próprio reforço não prova nada
    // palavra comum não é a palavra própria do assunto
    [['Her best friend smiles at the window.'], 'the best tools', false], [['A heavy door closes behind her.'], 'heavy equipment', false], [['She walks home in the rain.'], 'home goods', false], [['Some birds cross the sky.'], 'some objects', false], [['This street is quiet at night.'], 'this device', false],
    // a mesma palavra em outro sentido
    [['A boy ties a rope to an oak tree.', 'A bottle cap rolls across the floor.', 'A thick coat of snow covers the roof.', 'A golden retriever shakes its glossy coat.'], 'stylish clothes', false], [['A dry river bed winds through the canyon.', 'A bed of moss glows.'], 'antique furniture', false],
    [['A man wears a long gray coat at the station.'], 'warm clothes', true], [['A white necktie hangs on a chair.'], 'clothes', true], [['A child sleeps in a small bed.'], 'furniture', true],
    // a lista prova a comida; a palavra própria também tem de aparecer
    [['A tired nurse eats a ham sandwich on a bus.'], 'dog food', false], [['A dog waits by the door.', 'A bowl of cereal spills.'], 'dog food', true], [['A man in a dark suit walks through the rain.'], 'baby clothes', false], [['A chef grills beef on a busy street.'], 'Japanese food', false], [['A car drives through the city.'], 'car accessories', false], [['A child is running through a park.'], 'running gear', false], [['A baby sleeps under a tiny sweater.'], 'baby clothes', true],
  ]) assert.equal(A.categoriaJaAparece2712(planos, frase), certo, frase + ' · ' + planos[0])
  // a exigência do assunto: a categoria que o filme já mostra não entra, e a foto fica
  const leitura = (x, head, kind = 'object') => ({ ok: true, valor: S.lerLeituraDoSujeito({ reasoning: 'x', word_use: 'literal', subject: x, subject_visual: x, subject_visual_no_people: x, head_noun: head, kind, has_human: false, real_person: false, mention_words: [x], request_language: 'en' }, x) })
  const exige = (x, head, ps, kind) => S.exigirSujeitoNoKling4({ pedido: { pedido: x, fonte: 'ideia_original', motivo: 'ideia_original' }, leitura: leitura(x, head, kind), falas: ['a', 'b', 'c'], prompts: ps, stills: ['f1', 'f2', 'f3'] })
  const cat = exige('coffee brewing equipment', 'equipment', CAFE)
  assert.deepEqual([...cat.prompts], CAFE); assert.deepEqual([...cat.stills], ['f1', 'f2', 'f3'], 'a foto aprovada fica'); assert.equal(cat.relato.categoria_2712, true); assert.equal(cat.relato.corrigido, false); assert.equal(cat.relato.ja_presente, true)
  const falta = exige('coffee brewing equipment', 'equipment', CAFE.slice(1).concat('A dog sleeps.')); assert.equal(falta.relato.corrigido, true, 'ninguém mostra café: a frase entra, como sempre'); assert.equal(falta.relato.categoria_2712, undefined)
  const aviao = exige('a silver airplane', 'airplane', CAFE, 'vehicle'); assert.equal(aviao.relato.corrigido, true, 'o avião que ninguém mostra continua entrando')
  // o plano que chegou ao motor só com rótulos
  for (const [linha, certo] of [
    ['3D animated film. Wide shot. ' + REFORCO, true], ['3D animated film. ' + REFORCO + 'Identity: the nurse, a woman with short grey hair. ' + EIXO[2] + '.', true], ['Photoreal film. ' + EIXO[1] + '.', true], ['Photoreal film. Place: a night bus.', true],
    ['Photoreal film. Wide shot of a deserted street.', false], ['Photoreal film. Close-up. A hand opens a box.', false], ['Photoreal film. A door closes.', false], ['Photoreal film. Shot action: He runs.', false], ['Photoreal film. Identity: the nurse, a woman with short grey hair. She waves at the driver.', false],
    ['Photoreal film. Identity: Dr. Kim, a woman with short grey hair. ' + EIXO[1] + '.', true], ['Photoreal film. Identity: Dr. Kim, a woman with short grey hair. Dr. Kim waves.', false], ['Photoreal film. Wide shot. 16:9 horizontal framing.', true],
  ]) assert.equal(I.planoSemAcao2712(linha), certo, linha)
  const cenas = [cena(0, CAFE[0]), cena(1, CAFE[1]), cena(2, CAFE[2], REFORCO)], linha = (n, a, b, t) => `${a}-${b} s (shot ${n}, hard cut): ${t}`
  const vazio = '3D animated film. ' + REFORCO + 'Identity: the nurse, a woman with short grey hair. ' + EIXO[2] + '.,'
  const pedido = (l3, extra = []) => ['15-second vertical 9:16 film, 3 shots with hard cuts.', linha(1, 0, 5, '3D animated film. ' + CAFE[0] + FIM), linha(2, 5, 8, '3D animated film. ' + CAFE[1] + FIM), linha(3, 8, 15, l3 + FIM), ...extra].join('\n')
  const r = I.acaoInteiraNoGemini2412(pedido(vazio), cenas), l3 = r.prompt.split('\n')[3]
  assert.deepEqual([...r.planos], [3]); assert.ok(l3.includes(CAFE[2]), 'a ação da cena volta: ' + l3); assert.ok(!l3.includes('Main subject'), 'no lugar do reforço'); assert.ok(l3.includes('Identity: the nurse') && l3.endsWith(FIM.trim()), 'ficha e proteções ficam')
  assert.ok(!/stylized|upper two-thirds|Film visual medium/.test(l3), 'nada da moldura entra: ' + l3); assert.equal(l3.split(CAFE[2]).length, 2, 'uma vez só')
  assert.ok(I.acaoInteiraNoGemini2412(pedido(vazio), [cenas[0], cenas[1], cena(2, 'He runs.')]).prompt.includes('slow pull-back. He runs.'), 'ação de duas palavras também volta')
  assert.deepEqual(r.prompt.split('\n').slice(0, 3), pedido(vazio).split('\n').slice(0, 3), 'as outras linhas não mudam')
  const bom = pedido('3D animated film. ' + CAFE[2]); assert.equal(I.acaoInteiraNoGemini2412(bom, cenas).prompt, bom, 'plano com ação fica byte a byte')
  const quatro = pedido(vazio, [linha(4, 15, 18, '3D animated film. A heavy door closes behind her.' + FIM)]); assert.equal(I.acaoInteiraNoGemini2412(quatro, cenas).prompt, quatro, 'com outro número de planos não se sabe de quem é: nada muda')
  const muda = pedido(vazio), semCena = [cenas[0], cenas[1], `Film visual medium: ${LOOK}. ${EIXO[2]}.`]; assert.equal(I.acaoInteiraNoGemini2412(muda, semCena).prompt, muda, 'a cena também não diz nada: nada muda')
  // o enquadramento colado na ação sai ali mesmo, e as proteções dele não derrubam a ação
  const colada = (a) => I.acaoInteiraNoGemini2412(muda, [cenas[0], cenas[1], `Film visual medium: ${LOOK}. ${EIXO[2]}. ${a} 9:16 vertical framing, smooth camera motion, no watermark, no readable text`]).prompt.split('\n')[3]
  assert.ok(colada('A tired nurse smiles on a quiet night bus,').includes('A tired nurse smiles on a quiet night bus') && colada('A tired nurse smiles on a quiet night bus').includes('A tired nurse smiles on a quiet night bus') && !/9:16|smooth camera/.test(colada('A tired nurse smiles on a quiet night bus')))
  for (const s of ['photorealistic, ultra-detailed.', 'photorealistic, natural skin texture.', 'Photorealistic ultra-detailed.', 'cinematic 3D animated film look, realistic environments, moody low-key lighting.', 'hand-drawn anime style, clean line art, cel shading.']) assert.ok(!colada(s + ' ' + CAFE[2]).includes(s.slice(0, 20)) && colada(s + ' ' + CAFE[2]).includes(CAFE[2]), 'o estilo sai e a ação volta: ' + s)
  assert.ok(colada('Cinematic flight over a burning city.').includes('Cinematic flight over a burning city'))
  for (const x of ['She shouts "Wait for me!" at the door.', 'She says goodbye to the driver.', 'A sign reads SALE on the door.']) assert.equal(I.acaoInteiraNoGemini2412(muda, [cenas[0], cenas[1], cena(2, x)]).prompt, muda, 'fala e letreiro não voltam: ' + x)
  assert.equal(I.acaoInteiraNoGemini2412(muda, cenas, { ativo: false }).prompt, muda)
}
provas()
const troca = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  troca(ASS, "ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'public'", "ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'off'"),
  troca(ASS, 'return familia ? (proprias.length === 0 || temPropria) && acoes.some((a) => familia[1].test(a)) : temPropria', 'return temPropria'), troca(ASS, 'acoes = planos.map(soAAcao)', 'acoes = [...planos]'),
  troca(ASS, '&& acoes.some((a) => familia[1].test(a))', ''), troca(ASS, 'familia[1].test(a)', 'mostraOutraCoisa2612(a, frase)'), troca(ASS, '(proprias.length === 0 || temPropria) && ', ''), troca(ASS, '(!QUALIDADE.test(w) || (familia && DE_QUEM_2712.test(w)))', '!QUALIDADE.test(w)'), troca(ASS, '(familia ? /^\\p{L}{3,}$/u : /^\\p{L}{4,}$/u)', '/^\\p{L}{3,}$/u'), troca(ASS, '(familia ? /^\\p{L}{3,}$/u : /^\\p{L}{4,}$/u)', '/^\\p{L}{4,}$/u'), troca(ASS, '|stylish|best|better|', '|stylish|better|'), troca(ASS, 'necktie|bow tie|', 'tie|'), troca(ASS, '(?<!river |lake |sea |creek |stream |flower |garden |dry |rose )bed(?! of)', 'bed'),
  troca(ASS, ' && !DISTINGUE_POUCO_2712.test(w))', ')'),
  troca(ASS, '|| !CATEGORIA_2712.test(nucleo)) return false', ') return false'),
  troca(SUJ, "s.tipo === 'objeto' && categoriaJaAparece2712(prompts, s.frase)", 'false'),
  troca(ACAO, 'linhas.length - 1 === acoes.length', 'true'), troca(ACAO, '?? []).length < 2', '?? []).length < 3'), troca(ACAO, 'if (NAO_DEVOLVER.test(util)) break', ''),
  troca(ACAO, "if (!planoSemAcao2712(nucleo)) continue", ''),
  troca(ACAO, "nucleo.replace(REFORCO, '').replace(/[\\s,;:]+$/u, '')", "nucleo.replace(/[\\s,;:]+$/u, '')"),
  troca(ACAO, 'if (!f || DA_MOLDURA.test(f) || planoSemAcao2712(f))', 'if (!f || planoSemAcao2712(f))'),
  troca(ACAO, ".filter((f) => !soCamera(f)).join(' ')", ".join(' ')"),
  troca(ACAO, '(?:\\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof)\\.|[^.\\n])*', '[^.\\n]*'), troca(ACAO, '(?:9:16|16:9|1:1) (?:vertical|horizontal|square) framing\\.?|Shot action:', '9:16 vertical framing\\.?|Shot action:'), troca(ACAO, "/^\\d/u.test(m[0]) ? m.index : ", ''), troca(ACAO, 'if (NAO_DEVOLVER.test(util)) break', 'if (NAO_DEVOLVER.test(f)) break'), troca(ACAO, '(?:\\s*,|[^.]*', '(?:[^.]*'),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { provas(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: assunto de categoria e plano sem ação (${MUTANTES.length} contraprovas reprovadas)`)
