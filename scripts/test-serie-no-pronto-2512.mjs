// SERIE-NO-PRONTO-2512 — os próximos episódios que o site já escreve sobem para baixo da oferta do filme pronto. Monta a peça REAL, sem navegador e sem rede,
// e quebra cada regra de propósito. Uso: node scripts/test-serie-no-pronto-2512.mjs
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PECA = 'components/growth/ProximosEpisodios2512.tsx', GERADOR = 'app/(dashboard)/generate/GenerateClient.tsx', TEXTOS = 'lib/ui/fluxoACopy.json'
const FILME = 'd6190ff0-4a43-4fd7-9d63-6a27cd1ab457', OUTRO = 'a1190ff0-4a43-4fd7-9d63-6a27cd1ab458'
const EPS = [2, 3, 4, 5, 6].map(n => ({ n, title: `Title of episode ${n}`, seed: `Episode ${n}: the keeper follows the light further out to sea.`, cost: 10, affordable: false }))

let soltas = 0; process.on('unhandledRejection', () => { soltas++ })
async function rodar(fontes = {}) {
  soltas = 0
  const erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }
  const montar = async (resposta, props = {}) => {
    const t = abrir({ fontes }), pedidos = []
    globalThis.fetch = async (url, o = {}) => { pedidos.push([String(url), o.method, o.body]); if (resposta === 'cai') throw new Error('rede'); return { ok: resposta !== 401, status: resposta === 401 ? 401 : 200, json: async () => resposta } }
    const el = extra => React.createElement(t.m(PECA.replace('.tsx', '')).default, { videoId: FILME, engine: 'seedance', duration: 15, language: 'en', aspect: '9:16', ...props, ...extra })
    await t.montar(el()); await t.assentar()
    return Object.assign(t, { pedidos, trocar: async extra => { await t.montar(el(extra)); await t.assentar() } })
  }
  const linhas = t => t.achar(p => p['data-episodio-pronto'] !== undefined), secao = t => t.achar(p => p['data-proximos-episodios'] !== undefined)

  const t = await montar({ season: { episodes: EPS }, affordableEpisodes: 0 })
  checa('três episódios, com número e título', linhas(t).length === 3 && t.texto(linhas(t)[0]) === 'Episode 2Title of episode 2')
  const url = new URL(linhas(t)[0].props.href, 'https://x.test')
  checa('o toque abre o editor com o episódio e o filme de origem', url.searchParams.get('prompt') === EPS[0].seed && url.searchParams.get('series_parent') === FILME && url.searchParams.get('duration') === '15')
  checa('quem está sem crédito também abre: o plano só aparece ao gerar', linhas(t).every(l => l.type === 'a' && l.props['aria-disabled'] === undefined))
  checa('pede uma vez, pelo filme desta tela', t.pedidos.length === 1 && t.pedidos[0][0].includes('videoId=' + FILME) && t.pedidos[0][1] === 'POST')
  linhas(t)[1].props.onClick({}); t.achar(p => p['data-outra-ideia'] !== undefined)[0].props.onClick({})
  checa('mede o toque no episódio e na ideia nova', t.log.events.some(([n, m]) => n === 'season_episode_clicked' && m.episode === 3 && m.placement === 'ready_offer') && t.log.events.some(([n]) => n === 'season_new_idea_clicked'))
  checa('quem quer outra história tem saída', t.achar(p => p['data-outra-ideia'] !== undefined)[0].props.href.startsWith('/create/film?'))
  globalThis.fetch = async (url, o) => { t.pedidos.push([String(url), o.method]); return { ok: true, status: 200, json: async () => ({ season: null }) } }
  await t.trocar({ videoId: OUTRO })
  checa('outro filme pede a série dele e não mostra a do anterior', t.pedidos.length === 2 && secao(t).length === 0)

  for (const [nome, r] of [['sem série', { season: null }], ['resposta torta', { season: { episodes: [{ n: 2, title: '  ', seed: EPS[0].seed }, { n: 3, title: 'Short', seed: 'x' }, null, 7] } }], ['porta fechada', 401], ['rede fora', 'cai']])
    checa(nome + ': a parte não aparece e nada quebra', secao(await montar(r)).length === 0)
  checa('sem filme salvo não pede nada', (await montar({ season: { episodes: EPS } }, { videoId: null })).pedidos.length === 0)
  const tituloVazio = { ...EPS[2], title: '  ' }
  checa('um título vazio deixa só duas cartas válidas e esconde a faixa', secao(await montar({ season: { episodes: [EPS[0], EPS[1], tituloVazio] } })).length === 0)
  for (const r of [{season:null}, {season:{episodes:EPS.slice(0,2)}}, {season:{fromVideoId:OUTRO,episodes:EPS}}, 401, 'cai']) {
    let fim
    await montar(r, { soBusca:true, aoChegar: v => { fim=v } })
    checa('sem temporada válida, encerra a espera e mantém o rascunho', fim?.videoId === FILME && fim.episodios.length === 0)
  }

  // um bloco só: a série chega às fotos do filme, na janela e na página
  let chegou = null
  const busca = await montar({ season: { episodes: EPS } }, { soBusca: true, aoChegar: v => { chegou = v } })
  checa('com o bloco das fotos na tela, a lista não se repete, e a série é entregue', secao(busca).length === 0 && busca.pedidos.length === 1 && chegou?.videoId === FILME && chegou.episodios.length === 3 && chegou.episodios[1].rotulo === 'Episode 3')
  checa('nenhum erro solto', soltas === 0)
  const g = fontes[GERADOR] ?? ler(GERADOR), j = JSON.parse(fontes[TEXTOS] ?? ler(TEXTOS))
  checa('fica logo abaixo da oferta, só na tela de pronto do fluxo novo', g.indexOf("{mostrarEpisodio && telaDoFluxo === 'ready' && <ProximosEpisodios") > g.indexOf('followUp={<>{readyOfferForFilm(') && g.indexOf("{mostrarEpisodio && telaDoFluxo === 'ready' && <ProximosEpisodios") < g.indexOf('<div className="done-result-preview">'))
  checa('a janela e a página recebem a série deste filme', g.split('<FilmDirections episodios={episodiosDoPronto}').length === 3 && g.includes('serieDoPronto && serieDoPronto.videoId === publicVideoId ? serieDoPronto.episodios : undefined') && g.includes('aoChegar={setSerieDoPronto} soBusca={!!nextBox || (Boolean(episode2Seed) && !showFilmNextSteps)}'))
  checa('a faixa antiga sai quando a nova aparece', g.includes("finalVideoUrl && !escutandoNoPronto && telaDoFluxo !== 'ready' && (\n            <SeasonStrip"))
  checa('os três textos existem nas oito línguas', Object.values(j).every(d => ['What happens next?', 'Episode {n}', 'Start with another idea'].every(k => d[k] && d[k] !== k) && d['Episode {n}'].includes('{n}')))
  return erros
}

const certo = await rodar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); if (!t.includes(de)) throw new Error('sem alvo: ' + f + ' ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const DEFEITOS = [
  ['a lista se repete ao lado da caixa', troca(GERADOR, 'soBusca={!!nextBox || (', 'soBusca={(')],
  ['só lê e nunca escreve a primeira série', troca(PECA, "method: 'POST'", "method: 'GET'")],
  ['cinco de uma vez', troca(PECA, 'EPISODIOS_NA_TELA = 3', 'EPISODIOS_NA_TELA = 5')], ['perde o filme de origem', troca(PECA, 'parentVideoId: videoId, ', '')],
  ['título vazio na tela', troca(PECA, '&& Boolean(e.title.trim()) ', '')], ['a série do filme anterior aparece no novo', troca(PECA, 'lido && lido.videoId === videoId ? lido.episodios', 'lido ? lido.episodios')],
  ['rede fora derruba a tela', troca(PECA, '.catch(() => null).then(r => {', '.then(r => {')], ['sem saída para outra ideia', troca(PECA, 'data-outra-ideia=""', '')],
  ['a lista se repete embaixo das fotos', troca(PECA, 'if (soBusca || !episodios.length)', 'if (!episodios.length)')], ['a série não chega às fotos', troca(PECA, 'entrega.current?.({ videoId,', 'void ({ videoId,')],
  ['a série do filme anterior nas fotos', troca(GERADOR, 'serieDoPronto && serieDoPronto.videoId === publicVideoId ? serieDoPronto.episodios : undefined', 'serieDoPronto?.episodios')],
  ['some da tela de pronto', troca(GERADOR, "{mostrarEpisodio && telaDoFluxo === 'ready' && <ProximosEpisodios", "{false && <ProximosEpisodios")], ['duas séries na mesma tela', troca(GERADOR, "finalVideoUrl && !escutandoNoPronto && telaDoFluxo !== 'ready' && (", 'finalVideoUrl && !escutandoNoPronto && (')],
]
let pegos = 0
for (const [nome, f] of DEFEITOS) { const e = await Promise.race([rodar(f), new Promise(r => setTimeout(() => r(['não terminou']), 8000))]).catch(x => ['quebrou: ' + x.message]); if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`SERIE-NO-PRONTO-2512: certo · ${pegos}/${DEFEITOS.length} defeitos pegos`)
process.exit(pegos === DEFEITOS.length ? 0 : 1)
