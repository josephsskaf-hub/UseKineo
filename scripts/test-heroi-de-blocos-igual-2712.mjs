// HEROI-DE-BLOCOS-2712 — guardião offline, pela rota inteira: o filme que não é de blocos sai igual, letra por letra; desligada, o de blocos também; e cada linha nova da rota tem a sua contraprova. Zero rede.
import assert from 'node:assert/strict'
import { comTrocas, cozinha, DESLIGADA, elevador, filmar, porta } from './test-support/filme-de-blocos-2712.mjs'

const ROTA = 'app/api/generate-video-cinematic/route.ts', EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', ACAO = 'lib/cinematic/acaoInteira2412.ts'
const tudo = (f) => JSON.stringify([f.status, f.envios, f.perguntas])
// a rota sem nenhuma linha desta peça, e as outras duas sem a emenda: é o filme de antes
const SEM = [
  [ROTA, "    const emBlocos2712 = pedidoEmBlocos2712(prompt, body.original_idea, typeof pedidoTodo2512 === 'undefined' ? null : pedidoTodo2512)\n", '    const emBlocos2712 = false\n'],
  [ROTA, "const p = typeof noJogo2712 !== 'undefined' && noJogo2712 ? comHeroiDeBlocos2712(inteiro, noJogo2712) : inteiro /* HEROI-DE-BLOCOS-2712 */", 'const p = inteiro'],
  [ROTA, '!soNoTexto2612.length && ', ''], [ROTA, '{ ...x, soQuemEsta: leituraDaCena2712(noJogo2712) } : x', 'x : x'],
  [CENA, '[re === DRAWN_LOOK_RE ? DRAWN_PARA_LIMPAR_2712 : re, look]', '[re, look]'], [ACAO, 'const DA_MOLDURA = comEstiloDeBlocos2712(', 'const DA_MOLDURA = ('],
]
// 1. gente de verdade, com "noob" e "avatar" na história: ligada, desligada e sem a peça, o mesmo filme
const real = tudo(await filmar(cozinha())); assert.equal(JSON.parse(real)[0], 200)
assert.equal(tudo(await filmar(cozinha(), { source: comTrocas(SEM) })), real, 'fora de blocos nada muda')
assert.doesNotMatch(real, /same block figure|protagonist_other_names/)
// 2. o menino num mundo sem jogo, com o estilo Cartoon tocado
const menino = porta('boy', { jogo: '' }), cartoon = tudo(await filmar(menino, { look: 'animated3d' })); assert.equal(tudo(await filmar(menino, { look: 'animated3d', source: comTrocas(SEM) })), cartoon, 'desenho sem blocos: nada muda')
// 3. desligada, o filme de blocos é o de antes
assert.equal(tudo(await filmar(porta('avatar'), { source: comTrocas(DESLIGADA) })), tudo(await filmar(porta('avatar'), { source: comTrocas(SEM) })), 'desligada: byte a byte')

// 4. contraprovas: uma linha da rota por vez
const ficha = (f, n) => f.planos.filter((l) => new RegExp(`Identity: ${n}[,;]`, 'i').test(l)).length
const semFicha = await filmar(porta('noob'), { source: comTrocas([[ROTA, 'if (r2712.ficha) soNoTexto2612.push(r2712.ficha)', '']]) }); assert.equal(ficha(semFicha, 'the noob'), 0)
// duas linhas num filme só, cada uma com o seu sinal: sem o herói no texto, "He tastes" fica; sem a leitura da cena, o cartaz põe o herói na cozinha vazia
const semTexto = await filmar(elevador('noob'), { source: comTrocas([[ROTA, 'noJogo2712 ? comHeroiDeBlocos2712(inteiro, noJogo2712) : inteiro', 'noJogo2712 ? inteiro : inteiro'], [ROTA, '{ ...x, soQuemEsta: leituraDaCena2712(noJogo2712) } : x', 'x : x']]) }); assert.ok(semTexto.planos.some((l) => /He tastes the soup/.test(l))); assert.match(semTexto.planos.find((l) => /kitchen table/i.test(l)), /Identity: the noob/)
const comApresentador = await filmar(porta('avatar'), { source: comTrocas([[ROTA, 'if (emBlocos2712) Object.assign(formatoVisual,', 'if (false) Object.assign(formatoVisual,']]) }); assert.equal(ficha(comApresentador, 'the avatar'), 0)
console.log('ok: herói de blocos — fora de blocos o filme é o mesmo, letra por letra (2 histórias); desligada também; 4 contraprovas na rota')
