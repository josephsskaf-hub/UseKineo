// KINEO-RODAPE-SEEDANCE-0212 [Google Ads 02/12: a revisão voltou por um link do rodapé que ainda vende "Seedance 1.5"]
// Trava: com o H3 Turbo público, o rótulo da OFERTA do slug 'seedance' (rodapé, hub /ai-video-generator, tabela de comparação) é o motor real
// (MiniMax H3 Turbo); o selo histórico (lib/engineLabel.ts) e o nome do motor no catálogo (ENGINES.seedance.name) não mudam.
// Rodar: npx tsx scripts/test-rodape-seedance-0212.mts
import { readFileSync } from 'node:fs'
import { engineOfferName, engineOfferPath, ENGINES, INDEXABLE_ENGINE_SLUGS } from '../lib/growth/enginePageCatalog'
import { H3_TURBO_PUBLIC } from '../lib/engineLaunch'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
let falhas = 0
const checa = (nome: string, ok: boolean) => { console.log(`${ok ? '  ok ' : '  FALHA'} ${nome}`); if (!ok) falhas++ }

// 1. execução real
checa('R1 H3 Turbo público (estado de hoje)', H3_TURBO_PUBLIC === true)
checa('R2 o rótulo da oferta do slug seedance é MiniMax H3 Turbo', engineOfferName('seedance') === 'MiniMax H3 Turbo')
checa('R3 nenhum rótulo do rodapé diz "Seedance 1.5"', INDEXABLE_ENGINE_SLUGS.every((s) => !/Seedance 1\.5/.test(engineOfferName(s))))
checa('R4 o destino do link não mudou (/ai-video-generator/seedance mostra a página do H3 Turbo)', engineOfferPath('seedance') === '/ai-video-generator/seedance')
checa('R5 o nome do motor no catálogo segue "Seedance 1.5" (selo e página histórica intocados)', ENGINES.seedance?.name === 'Seedance 1.5')
checa('R6 Kling 3 da oferta segue Kling 4.0', engineOfferName('kling-3') === 'Kling 4.0')

// 2. fonte: o rodapé usa engineOfferName (não ENGINES[slug].name), e o selo real não foi tocado aqui
const footer = read('components/Footer.tsx')
checa('F1 o rodapé lê o rótulo por engineOfferName', /label:\s*engineOfferName\(slug\)/.test(footer))
const catalog = read('lib/growth/enginePageCatalog.ts')
checa('F2 a regra depende do interruptor H3_TURBO_PUBLIC', /if \(slug === 'seedance' && H3_TURBO_PUBLIC\) return STANDARD_FILM_NAME_0212/.test(catalog))

// 3. mutantes (na fonte, em memória): cada um tem de derrubar uma regra
const mutantes: Array<[string, string, string, RegExp]> = [
  ['M1 sem a regra nova', "  if (slug === 'seedance' && H3_TURBO_PUBLIC) return STANDARD_FILM_NAME_0212\n", '', /F2/],
  ['M2 sem o interruptor', "if (slug === 'seedance' && H3_TURBO_PUBLIC)", "if (slug === 'seedance')", /F2/],
]
for (const [nome, de, para, alvo] of mutantes) {
  const mut = catalog.replace(de, para)
  const morde = mut !== catalog && !/if \(slug === 'seedance' && H3_TURBO_PUBLIC\) return STANDARD_FILM_NAME_0212/.test(mut)
  checa(`${nome} → vermelho em ${alvo.source}`, morde)
}
console.log(falhas ? `VERMELHO (${falhas})` : 'VERDE')
if (falhas) process.exit(1)
