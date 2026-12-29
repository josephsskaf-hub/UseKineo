// FOTO-SO-DE-QUEM-APARECE-2912 — a foto de um personagem só vai ao bloco do filme em que ele aparece, e quem a história só cita não ganha foto.
// O defeito: o texto de cada plano estava certo, e a foto da vítima ia nos quatro blocos do filme 3D. O gerador a pôs como investigadora, como cientista e ao lado do suspeito, na cena da árvore.
// Offline, histórias inventadas, as peças de verdade. Cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { blocosDoFilme, cenasDoFilme, decidirQuemAparece } from './test-support/filme-em-planos-2912.mjs'

const BLOCOS = 'lib/cinematic/omniMultiBloco0612.ts', TELA = 'lib/telaDoFim2812.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (...trocas) => createOfflineLoader({ source: (rel, t) => trocas.filter(([f]) => f === rel).reduce((s, [, de, para]) => { assert.equal(s.split(de).length, 2, `contraprova sem alvo único em ${rel}: ${de.slice(0, 70)}`); return s.replace(de, () => para) }, t.replace(/\r\n/g, '\n')) })
const origem = (q) => `; origin: an American ${q}, with the natural features of American people`
const RITA = { nome: 'Rita Valen', nucleo: 'victim', tipo: 'humano', origem: 'modelo', protagonista: true, genero: 'woman', canonica: `Rita Valen, a woman in her early thirties with wavy auburn hair, wearing a dark blue jacket over a grey t-shirt${origem('woman')}` }
const OWEN = { nome: 'Owen Pike', nucleo: 'mechanic', tipo: 'humano', origem: 'autor', protagonista: false, genero: 'man', canonica: `Owen Pike, a mechanic, exactly as the author wrote${origem('man')}` }
const CASO = (look) => ({ ideia: 'Create a serious documentary about an old case from 1987, with realistic adult people.', look, elenco: [RITA, OWEN], juntas: [[0], [1, 2], [3, 4], [5, 6], [7, 8]], partes: [
  ['A hiker crossing the old quarry made a terrible discovery.', 'a hiker in a red jacket follows a quarry road at dawn'],
  ['Rita Valen had been found beside the frozen lake.', 'two police cars with lights on beside a frozen lake, officers stretch yellow tape between the trees'],
  ['Nearby, detectives found a key that belonged to Owen Pike.', 'close view of a small key half buried in the snow beside a yellow marker'],
  ['Owen Pike admitted giving a ride to a woman who looked like Rita Valen.', 'Owen Pike sits at a metal table in a dim interview room, a detective across the table takes notes'],
  ['Then investigators opened the back of his old pickup truck.', 'a flashlight beam sweeps over the dusty bed of a pickup truck'],
  ['Scientists compared the seeds with one tree by the lake.', 'scientists in white coats, masks and goggles work at a laboratory bench'],
  ['The match helped convict Owen Pike that spring.', 'Owen Pike stands beside his lawyer in a courtroom while the judge looks down at them'],
  ['The tree above the lake was the only witness.', 'a lone twisted tree on a snowy hill at sunset'],
  ['The road is quiet now.', 'an empty road curves out of sight around a rocky bend at dusk']] })
const ler = (x) => { const im = String(x.marcador ?? x.imagem ?? x.plano); return /^Owen Pike/.test(im) ? { camera: 'a man', nomes: ['Owen Pike'] } : { camera: /hiker|officers|scientists/.test(im) ? 'other people' : 'nobody', nomes: [] } }
const nomesDasFotos = (b) => b.fotos.map((u) => /([^/]+)\.jpg$/.exec(u)[1]).join('+')
/** O bloco mostra o Owen quando um dos planos dele o nomeia na imagem. */
function fotos(load) {
  return ['animated3d', 'photoreal'].flatMap((look) => {
    const h = CASO(look), c = cenasDoFilme(load, h), d = decidirQuemAparece(load, h, c, ler), blocos = blocosDoFilme(load, h, d, { comoARota: true }), erros = []
    if (!blocos.some((b) => b.fotos.length) || !blocos.some((b) => !b.fotos.length)) erros.push(`${look}: a prova precisa de um bloco com foto e de um sem: ${blocos.map(nomesDasFotos).join(' | ')}`)
    blocos.forEach((b, k) => {
      const mostra = b.linhas.some((l) => /Owen Pike (?:sits|stands)/.test(l)) ? 'Owen' : ''
      if (nomesDasFotos(b) !== mostra) erros.push(`${look}, bloco ${k + 1}: foi a foto de "${nomesDasFotos(b)}", e o bloco mostra "${mostra}"`)
      if (/Rita/.test(b.cabecalho.replace(/CONTINUING IMMEDIATELY AFTER:.*?(?= CAST| REFERENCES:| No dialogue|$)/u, ''))) erros.push(`${look}, bloco ${k + 1}: o cabeçalho ainda apresenta a Rita`)
      if (!mostra && /reference image/.test(b.texto)) erros.push(`${look}, bloco ${k + 1}: sem foto, e o texto fala de uma imagem de referência`)
    })
    return erros
  })
}
/** A foto dela existe (a folha já estava feita): mesmo assim não entra em bloco nenhum. */
function comAFolhaDela(load) {
  const h = CASO('animated3d'), c = cenasDoFilme(load, h), d = { ...decidirQuemAparece(load, h, c, ler), semFolha: [] }
  return blocosDoFilme(load, h, d, { comoARota: true }).flatMap((b, k) => (/Rita/.test(nomesDasFotos(b)) ? [`bloco ${k + 1}: a foto da Rita foi, e ela não aparece em plano nenhum`] : []))
}
/** O cliente ('observa') recebe o filme de sempre, e o personagem fixo do desenho não perde a foto dele por causa da leitura. */
function oResto(load) {
  const h = CASO('animated3d'), c = cenasDoFilme(load, h), antes = JSON.stringify(blocosDoFilme(load, h, c, { comoARota: true })), observa = JSON.stringify(blocosDoFilme(load, h, decidirQuemAparece(load, h, c, ler, 'observa'), { comoARota: true }))
  const { fotosDoBloco2812 } = load(BLOCOS), fixo = [{ url: 'https://example.invalid/dino.jpg', descricao: 'Rita Valen', tipo: 'criatura', identityOnly: true }]
  return [...(antes === observa ? [] : ['observa muda o filme do cliente']), ...(fotosDoBloco2812(fixo, [{ texto: 'a tree', cena: 'a tree', semFoto2812: ['Rita Valen'] }], true).length === 1 ? [] : ['o personagem fixo do desenho perdeu a foto']),
    ...(decidirQuemAparece(load, h, c, ler).semFolha.join() === 'Rita Valen' ? [] : ['só a Rita não ganha foto'])]
}
/** A tela final com iniciais no nome: o ponto da inicial não fecha frase; duas frases continuam fora. */
function telaFinal(load) {
  const { separarTela2812 } = load(TELA), le = (t) => (separarTela2812(`A road at night.\n\nFinish with a black title screen displaying:\n\n${t}`, true).linhas ?? []).join('|')
  return [['N.O.R. SIGNALS\nLate Roads by Eli\n\nThe road keeps its own time.', 'N.O.R. SIGNALS|Late Roads by Eli|The road keeps its own time.'], ['Night Roads by J. Stone', 'Night Roads by J. Stone'], ['The road ends. The night begins', ''], ['Room 41. Open late', ''], ['Plan B? Run', ''], ['Plan B! Run', '']]
    .flatMap(([t, quer]) => (le(t) === quer ? [] : [`tela final "${t.split('\n')[0]}": leu "${le(t)}", e o certo é "${quer}"`]))
}
/** A rota junta as peças: a cena de um plano só, quem fica sem foto, e o ensaio que diz de quem é a foto de cada bloco. */
function rota(load, texto = readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')) {
  return [['a cena de um plano só', /else if \(fora\[k\]\) foraDaCena2912\.set\(c\.cena, fora\[k\]!\.fora\)/], ['quem fica sem foto', /fichaCortada1311\.trechos\.push\(\.\.\.elencoDoAjuste\.filter\(\(p\) => fora\.every\(\(f\) => f\?\.fora\.includes\(p\.nome\)\)\)/], ['a foto da cena', /\.\.\.\(foraDaCena2912\.get\(i\) \?\? \[\]\)/], ['o ensaio', /\(combinamNoEnsaio2912 \|\| modo2812 === 'vale'/]]
    .flatMap(([nome, re]) => (re.test(texto) ? [] : [`a rota perdeu: ${nome}`]))
}
const tudo = (load) => [...fotos(load), ...comAFolhaDela(load), ...oResto(load), ...telaFinal(load), ...rota(load)]
{ const e = tudo(carrega()); assert.deepEqual(e, [], e.join('\n')) }

const VETO = '(r.doElenco2912 || (!r.identityOnly && (!r.tipo || r.tipo === \'humano\')))'
const CONTRAPROVAS = [
  ['no filme 3D a leitura não vale para a foto', fotos, [BLOCOS, VETO, "(!r.identityOnly && (!r.tipo || r.tipo === 'humano'))"]],
  ['a foto de quem só é citado vai junto', comAFolhaDela, [BLOCOS, VETO, "(!r.identityOnly && (!r.tipo || r.tipo === 'humano'))"]],
  ['o personagem fixo conta como elenco', oResto, [BLOCOS, VETO, 'true']],
  ['o ponto da inicial fecha a frase', telaFinal, [TELA, '(?:(?<!(?:^|[^\\p{L}\\d])\\p{Lu})\\.|[!?])', '[.!?]']],
  ['duas frases passam', telaFinal, [TELA, '(?:(?<!(?:^|[^\\p{L}\\d])\\p{Lu})\\.|[!?])', '[!?]']],
  ['a pergunta depois da inicial passa', telaFinal, [TELA, '(?:(?<!(?:^|[^\\p{L}\\d])\\p{Lu})\\.|[!?])', '(?<!(?:^|[^\\p{L}\\d])\\p{Lu})[.!?]']],
]
for (const [nome, prova, ...trocas] of CONTRAPROVAS) assert.ok(prova(carrega(...trocas)).length > 0, `contraprova viva: ${nome}`)
assert.ok(rota(null, readFileSync(ROTA, 'utf8').replace('foraDaCena2912.get(i)', 'null')).length > 0, 'contraprova viva: a rota')
console.log(`ok: 9 planos em dois estilos, 6 telas finais, ${CONTRAPROVAS.length + 1} contraprovas reprovadas`)
