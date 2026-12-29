// Página de preços em cartas: uma página só, escura, com o número de cartas saindo da conta de filmes do plano.
// Rodar: npx tsx scripts/test-precos-cartas-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const le = f => fs.readFileSync(path.join(RAIZ, f), 'utf8').replaceAll('\r\n', '\n')
const traz = f => import(pathToFileURL(path.join(RAIZ, f)).href)
let n = 0
const ok = (nome, f) => { f(); n++; console.log('ok', nome) }

const pagina = le('app/pricing/PricingClient.tsx'), cartas = le('components/pricing/PlanoEmCartas.tsx'), css = le('components/pricing/planosEmCartas.css')
const topo = le('components/PublicSiteHeader.tsx'), servidor = le('app/pricing/page.tsx')
const nova = pagina.slice(pagina.indexOf('<div className="pc"'))
const { TAMANHOS_DO_FILME, TAMANHO_DE_ENTRADA, contaDeFilmes, creditosPorFilme, filmesPorTamanho } = await traz('lib/contaDeFilmes.ts')
const { creditCostForDuration } = await traz('lib/credits/engineCost.ts')
const { TIER_CREDITS } = await traz('lib/checkoutPricing.ts')

const listas = Object.fromEntries([...le('lib/cartasDosPlanos.ts').matchAll(/^ {2}(starter|basic|pro): \{ ritmo: \d+, filmes: \[([^\]]+)\] \}/gm)].map(m => [m[1], [...m[2].matchAll(/'([^']+)'/g)].map(x => x[1])]))
ok('a conta de cada tamanho é a cobrança de verdade, e o de 60 s continua sendo a conta de sempre', () => {
  assert.deepEqual([...TAMANHOS_DO_FILME], [15, 30, 60])
  assert.ok(TAMANHOS_DO_FILME.includes(TAMANHO_DE_ENTRADA))
  for (const tier of ['starter', 'basic', 'pro']) {
    for (const s of TAMANHOS_DO_FILME) {
      assert.equal(creditosPorFilme(s), creditCostForDuration('cinematic_ai', true, s))
      const n = filmesPorTamanho(TIER_CREDITS[tier], s)
      assert.ok(n >= 1 && n * creditosPorFilme(s) <= TIER_CREDITS[tier] && (n + 1) * creditosPorFilme(s) > TIER_CREDITS[tier], `${tier} ${s} s: ${n}`)
    }
    assert.equal(filmesPorTamanho(TIER_CREDITS[tier], 60), contaDeFilmes(TIER_CREDITS[tier]).padrao60)
  }
  assert.deepEqual(['starter', 'basic', 'pro'].map(t => TAMANHOS_DO_FILME.map(s => filmesPorTamanho(TIER_CREDITS[t], s))), [[4, 2, 1], [15, 8, 4], [32, 17, 9]])
  assert.equal(filmesPorTamanho(NaN, 15), 0); assert.equal(filmesPorTamanho(-5, 15), 0)
})
ok('uma carta por filme até o maço ficar cheio', () => {
  assert.deepEqual(Object.keys(listas), ['starter', 'basic', 'pro'])
  for (const [tier, filmes] of Object.entries(listas)) {
    // No tamanho de 60 s cada filme tem a sua carta; nos menores, o plano de poucos filmes também.
    const conta = contaDeFilmes(TIER_CREDITS[tier]).padrao60
    assert.ok(conta >= 1 && filmes.length >= conta, `${tier}: ${conta} filmes e só ${filmes.length} trechos`)
    if (tier === 'starter') assert.ok(filmes.length >= filmesPorTamanho(TIER_CREDITS[tier], 15))
    assert.equal(new Set(filmes).size, filmes.length)
  }
  assert.match(cartas, /const filmes = filmesPorTamanho\(props\.credits, props\.segundos, useRegraDaCompra\(\)\)/)
  assert.match(cartas, /<Maco tier=\{props\.tier\} quantos=\{filmes\} \/>/)
})
ok('todo trecho tem capa e filme no nosso site, com 720 de largura ou mais', () => {
  for (const id of new Set(Object.values(listas).flat())) {
    assert.ok(fs.existsSync(path.join(RAIZ, `public/home-zero/ideias/${id}.webp`)), id)
    const mp4 = fs.readFileSync(path.join(RAIZ, `public/home-zero/ideias/${id}.mp4`))
    let largura = 0
    for (let i = mp4.indexOf('tkhd'); i > 0; i = mp4.indexOf('tkhd', i + 4)) largura = Math.max(largura, mp4.readUInt32BE(i - 4 + mp4.readUInt32BE(i - 4) - 8) / 65536)
    assert.ok(largura >= 720, `${id}: ${largura}`)
  }
})
ok('visitante e conta veem a mesma página e o mesmo menu', () => {
  assert.equal((nova.match(/<PublicSiteHeader /g) ?? []).length, 1)
  assert.match(nova, /signedIn=\{signedIn \?\? \(contaAberta \|\| undefined\)\} currentPath="\/pricing" comoNaAbertura/)
  assert.doesNotMatch(nova, /CreateMolduraTopo|PricingPlanEntry/)
  assert.match(servidor, /contaAberta: true/)
  assert.match(topo, /daCasa = comoNaAbertura \|\| signedIn === true/)
})
ok('a página é escura com qualquer tema guardado', () => {
  assert.match(css, /^html:has\(\.pc\), \.pc \{\n {2}color-scheme:dark;/m)
  assert.match(css, /html:has\(\.pc\) body \{ color-scheme:dark; background:#050607!important; \}/)
  assert.match(css, /--accent:var\(--luz\)/)
  assert.doesNotMatch(css, /data-theme|#8fd4dc|Georgia|--font-cinema/i)
})
ok('a compra é a de sempre: o mesmo handleBuy, sem preço escrito na carta', () => {
  assert.match(pagina, /onBuy=\{\(\) => handleBuy\(tier\)\}/)
  assert.match(cartas, /if \(!props\.directBuy && !props\.selected\) props\.onSelect\(\)\n    props\.onBuy\(\)/)
  assert.match(cartas, /onClick=\{comprar\}/)
  assert.doesNotMatch(cartas, /[$€£]\s?\d|R\$/)
  assert.doesNotMatch(cartas, /stripe|checkout\?|href=/i)
  assert.match(cartas, /disabled=\{props\.ctaDisabled \|\| props\.atual\}/)
})
ok('a escolha do tamanho muda só a conta da tela, nunca o plano, o preço ou a compra', () => {
  const seletor = le('components/homeZero/TamanhoDoFilme.tsx'), home = le('components/homeZero/Planos.tsx')
  assert.match(nova, /<h1>\{textoZero\('How many films a month\?'\)\}<\/h1>\n\s+<SeletorDeTamanho valor=\{tamanho\} muda=\{setTamanho\} onde="pricing" classe="pc-tamanho" \/>/)
  assert.match(home, /<SeletorDeTamanho valor=\{tamanho\} muda=\{setTamanho\} onde="home" classe="hz-tamanho" \/>/)
  assert.equal((pagina.match(/(?<![-\w])tamanho\b/g) ?? []).length, 3, 'estado, seletor e cartão')
  assert.match(pagina, /credits=\{TIER_CREDITS\[tier\]\}\n\s+segundos=\{tamanho\}/)
  assert.doesNotMatch(seletor, /checkout|stripe|TIER_|price|fetch\(/i)
  assert.match(seletor, /if \(segundos === valor\) return/)
  assert.match(seletor, /aria-pressed=\{s === valor\}/)
  assert.match(css, /\.pc-tamanho button \{ min-width:72px; min-height:48px;/)
})
ok('o que vem em todo plano fica logo abaixo dos três, com as frases da lista completa', () => {
  const linha = le('components/pricing/EmTodoPlano.tsx'), lista = le('components/pricing/PricingIncludes0511.tsx')
  assert.match(nova, /\{gradeDePlanos\}\n\s+<EmTodoPlano \/>/)
  for (const [, frase] of linha.match(/const EM_TODO_PLANO = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)) assert.ok(lista.includes(`'${frase}'`), frase)
})
ok('o texto do Google vende sem falar do Brasil, no tamanho que ele mostra', () => {
  const textos = [...servidor.matchAll(/description:\s*`([^`]+)`/g)].map(m => m[1].replace('${STARTER_MONTH}', '$9/month'))
  assert.equal(textos.length, 3)
  for (const t of textos) { assert.doesNotMatch(t, /brazil|BRL|reais/i); assert.ok(t.length <= 155, `${t.length}: ${t}`) }
})
ok('garantia, moeda, tabelas e perguntas continuam escritas na página', () => {
  assert.ok(le('app/pricing/ConteudoDosPlanos.tsx').includes('<TwoProductsPricing regra={regra} />'))
  for (const trecho of ['{MONEY_BACK_GUARANTEE}', '{FIRST_FILM_GUARANTEE.en}', 'data-testid="pricing-currency-note"', '<CreditosPorMotor />', 'FAQS.map', '{referencia}', '{businessPlans}', '<PricingIncludes0511 />']) assert.ok(nova.includes(trecho), trecho)
  assert.match(pagina, /pricing_engines_opened/); assert.match(pagina, /pricing_reference_opened/); assert.match(pagina, /pricing_audience_tab_clicked/)
  assert.doesNotMatch(nova, /💬|✅|✦/u)
})
ok('movimento para quando a pessoa pede ou quando o maço sai da tela', () => {
  assert.match(cartas, /const anda = naTela && ligado/)
  assert.match(css, /prefers-reduced-motion:reduce/)
  assert.match(cartas, /'Pause the films' : 'Play the films'/)
})
ok('os botões de troca de plano existem em todos os idiomas do site novo', () => {
  for (const f of ['he', 'mais/de', 'mais/es', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru']) for (const p of ['Starter', 'Creator', 'Studio', 'Business']) assert.ok(le(`lib/ui/interface/${f}.ts`).includes(`'Switch to ${p}':`), `${f}: ${p}`)
})
console.log(`${n} provas ok`)
