// As cinco páginas de "quanto paga" e as três de comparação que abrem com a primeira tela da home (25/12), e o botão de cada nicho na tabela de RPM.
// Sem rede e sem navegador: monta como o servidor, lê o HTML e repete a prova com defeitos plantados.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const PAGES = [
  ['how-much-do-instagram-reels-pay', 'How Much Do Instagram Reels Pay Per 1,000 Views? (2026)', 'reels', 'conv3012_how-much-do-instagram-reels-pay', 'reels-start-a-short'],
  ['youtube-shorts-rpm-by-niche', 'YouTube Shorts RPM by Niche (2026)', 'nichos', 'conv3012_youtube-shorts-rpm-by-niche', 'rpm-start-a-short'],
  ['how-much-does-tiktok-pay', 'How Much Does TikTok Pay Per 1,000 Views in 2026?', 'tiktok', 'starter_tiktok_pay', 'tiktok-pay-start-a-video'],
  ['can-you-monetize-ai-videos', 'Does YouTube Pay for AI-Generated Videos? (2026)', 'ia', 'starter_monetize_ai_videos', 'monetize-start-a-short'],
  ['tiktok-vs-youtube-shorts-monetization', 'TikTok vs YouTube Shorts: Which Pays More in 2026?', 'redes', 'starter_tiktok_vs_shorts', 'compare-start-a-short'],
  ['seedance-vs-veo-vs-kling', 'Seedance vs Veo vs Kling for Shorts (2026): measured on 910 real renders', 'motores', 'conv3012_seedance-vs-veo-vs-kling', 'engines-start-a-short'],
  ['best-ai-shorts-generators', '13 Best AI Tools for YouTube Shorts (2026)', 'ferramentas', 'conv3012_best-ai-shorts-generators', 'roundup-start-a-short'],
  ['state-of-ai-shorts-2026', 'State of AI Shorts 2026', 'estudo', 'starter_state_of_ai_shorts', 'study-start-a-short'],
]
// Leitura do banco de mentira para a página de motores: a resposta curta tem de usar estes números.
const linha = (qualityMode, films) => ({ qualityMode, films, people: films, medianSeconds: 45 })
const LEITURA = { rows: [linha('fast', 300), linha('cinematic_ai', 590), linha('cinematic_veo', 7), linha('cinematic_kling', 13), linha('cinematic_hollywood', 0), linha('cinematic_h3', 0), linha('cinematic_omni', 0)], totalFilms: 910, windowDays: 90, measuredOn: '2026-12-25', measured: true }
const NICHES = 'lib/seo/shortsNiches.ts'
const RPM = 'app/youtube-shorts-rpm-by-niche/page.tsx', BOTAO = 'components/seo/MakeThisShort.tsx'
const solta = s => s.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('’', "'")
const PROMESSA = /\$|\d|earn (?:money|more)|make money|income|profit|views|auto|schedul|every day/i

async function prova(trocas = {}) {
  const eventos = []
  const load = offlineModules({
    mocks: {
      'components/homeZero/TopoZero.tsx': { __esModule: true, default: () => React.createElement('nav') },
      'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: () => null },
      'lib/analytics.ts': { trackEvent: (n, d) => eventos.push([n, d]), trackClosedEvent() {}, rememberSignupCampaign() {}, editorSignupAttribution: () => new URLSearchParams() },
      'lib/engineBenchmarkStats.ts': { getEngineBenchmarkStats: async () => LEITURA },
      'lib/studyStats.ts': { STUDY_REVALIDATE_SECONDS: 86400 },
      'lib/supabase/client.ts': { createClient() { throw new Error('SSR must not request auth') } },
    },
    replacements: { 'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw new Error('Hash outside SSR') }"), ...trocas },
  })
  const { SERIES_DA_ABERTURA } = load('lib/seo/serieDaAbertura.ts')
  for (const [slug, h1, serie, campanha, ancora] of PAGES) {
    const html = solta(renderToStaticMarkup(await load(`app/${slug}/page.tsx`).default()))
    const corpo = html.indexOf('cena-bloco cena-corpo"'), tela = html.slice(html.indexOf('data-cena="home"'), corpo)
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, `${slug}: um H1`)
    assert.ok(tela.includes(`>${h1}</h1><p class="cena-lead">`), `${slug}: título de sempre e resposta curta na primeira tela`)
    assert.equal((tela.match(/<form\b/g) ?? []).length, 1, `${slug}: uma caixa na primeira tela`)
    assert.ok(tela.includes(`id="${ancora}"`) && html.split(`id="${ancora}"`).length === 2, `${slug}: âncora única`)
    assert.ok(tela.includes(`name="intent_campaign" value="${campanha}"`), `${slug}: origem`)
    assert.equal([...tela.matchAll(/data-episode="\d".*?<\/small>(.*?)<\/span>/g)].map(m => m[1]).join('|'), SERIES_DA_ABERTURA[serie].map(e => e.frase).join('|'), `${slug}: três ideias prontas`)
    // As perguntas fecham na tela, nunca no HTML: o que o JSON-LD diz continua escrito na página.
    const visivel = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, '')
    const blocos = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1])
    assert.ok(blocos.some(b => b.includes('"FAQPage"')), `${slug}: FAQPage`)
    for (const m of html.matchAll(/"acceptedAnswer":\{"@type":"Answer","text":"((?:[^"\\]|\\.)*)"/g)) assert.ok(visivel.includes(m[1].replaceAll('\\"', '"')), `${slug}: resposta visível`)
    if (serie === 'motores') assert.ok(tela.includes('In 90 days, people on Kineo finished 590 Shorts on the standard engine, 7 on Veo 3.1 and 13 on Kling 2.5.'), 'a resposta curta usa os números lidos')
    // A página diz "three leading niches in this study": edição nova com outro ranking pede as três ideias novas na série.
    if (serie === 'estudo') assert.equal(SERIES_DA_ABERTURA.estudo.map(e => e.frase).join('|'), load('lib/seo/stateOfAiShorts.ts').buildStateView(load('lib/seo/stateOfAiShortsEdition.ts').STATE_EDITION).starterExamples.map(x => x + '.').join('|'))
    if (serie === 'estudo') assert.match(tela, /An AI-generated Short takes [\d.]+ min at the median, from request to finished film\. [\d.]+% of finished Shorts run 60 seconds or longer\./)
    if (serie !== 'nichos') continue
    const linhas = html.split('class="cena-nicho"').slice(1), links = [...html.matchAll(/<a class="cena-faz" href="([^"]+)" rel="nofollow" aria-label="Make this Short: ([^"]+)">Make this Short<\/a>/g)]
    assert.ok(linhas.length === 27 && links.length === 27, 'um botão por nicho')
    links.forEach(([, href, ideia], i) => {
      const u = new URL(href, 'https://example.invalid')
      assert.equal(u.searchParams.get('ideia') ?? u.searchParams.get('prompt'), ideia, 'a ideia da linha vai no link')
      assert.equal(u.searchParams.get('intent_campaign'), campanha)
      assert.ok(linhas[i].includes(`<p>${ideia}</p>`) && linhas[i].includes(`>${i + 1}.</span>`), 'a ideia está escrita na linha dela')
      assert.ok(ideia.length >= 20 && ideia.length <= 70, ideia)
      assert.doesNotMatch(ideia, PROMESSA)
    })
    assert.equal(new Set(links.map(l => l[2])).size, 27, 'ideias diferentes')
    assert.equal(links[0][2], SERIES_DA_ABERTURA.nichos[0].frase, 'a primeira linha é o episódio 1 da abertura')
    assert.ok(html.indexOf('RPM table below') < html.indexOf('class="cena-nicho"'), 'o cartão que diz "table below" fica acima da tabela')
  }
  const botao = load(BOTAO).default({ idea: 'Why an octopus has three hearts.', campaign: 'conv3012_youtube-shorts-rpm-by-niche', row: 26 })
  eventos.length = 0
  botao.props.onClick()
  assert.deepEqual(eventos.map(([n, d]) => [n, d.source, d.placement, d.example_index]), [['organic_topic_submitted', 'conv3012_youtube-shorts-rpm-by-niche', 'niche_row', 26], ['organic_cta_clicked', 'conv3012_youtube-shorts-rpm-by-niche', 'niche_row', 26]], 'os dois eventos que a casa já lê')
  assert.equal(eventos[1][1].mirrors, 'organic_topic_submitted')
}

await prova()
const troca = (arquivo, de, para) => { const s = source(arquivo); assert.ok(s.includes(de), `âncora: ${de}`); return { [arquivo]: s.replace(de, () => para) } }
const defeitos = {
  'ideia repetida': troca(NICHES, 'Why honey almost never goes bad.', 'Why an octopus has three hearts.'),
  'promessa de ganho': troca(NICHES, 'Why cutting an onion makes you cry.', 'How to make money with an onion.'),
  'linha sem botão': troca(RPM, '<MakeThisShort idea={n.idea} campaign={CAMPAIGN} row={i + 1} />', '{i < 26 && <MakeThisShort idea={n.idea} campaign={CAMPAIGN} row={i + 1} />}'),
  'link sem a ideia': troca(BOTAO, 'prompt: idea', "prompt: 'A film'"),
  'clique sem medição': troca(BOTAO, "void trackEvent('organic_cta_clicked'", "void (0 as any)?.('organic_cta_clicked'"),
  'título trocado': troca(RPM, 'titulo="YouTube Shorts RPM by Niche (2026)"', 'titulo="Best paying niches"'),
  'segundo H1': troca('app/can-you-monetize-ai-videos/page.tsx', '<div className="cena-bloco cena-corpo">', '<div className="cena-bloco cena-corpo"><h1>x</h1>'),
  'pergunta some do HTML': troca('app/how-much-does-tiktok-pay/page.tsx', '{FAQ.map((item) => <Dobra', '{FAQ.slice(1).map((item) => <Dobra'),
  'série errada': troca('app/tiktok-vs-youtube-shorts-monetization/page.tsx', 'serie="redes"', 'serie="ia"'),
  'número digitado na página de motores': troca('app/seedance-vs-veo-vs-kling/page.tsx', '${veo?.films ?? 0} on Veo 3.1 and ${kling?.films ?? 0} on Kling 2.5. That', '2 on Veo 3.1 and 4 on Kling 2.5. That'),
  'segunda caixa na lista': troca('app/best-ai-shorts-generators/page.tsx', '<div className="cena-bloco cena-corpo">', '<div className="cena-bloco cena-corpo"><i id="roundup-start-a-short" />'),
  'origem errada': troca('app/how-much-does-tiktok-pay/page.tsx', 'campanha={STARTER_SOURCE}', 'campanha="outra"'),
}
for (const [nome, trocas] of Object.entries(defeitos)) await assert.rejects(prova(trocas), undefined, `defeito passou: ${nome}`)
console.log(`PASS 5 páginas de quanto paga e 3 de comparação · 27 nichos com ideia pronta · ${Object.keys(defeitos).length}/${Object.keys(defeitos).length} defeitos pegos`)
process.exit(0)
