// JANEIRO-50-3012 — metade do 1º mês do mensal em janeiro de 2027 (Nova York), para quem nunca pagou. O preço mostrado é o preço cobrado, em toda tela, na mesma hora.
// Sem rede, sem chave, sem banco: a rota de compra, as rotas da oferta e as telas são as de verdade; só a Stripe, o banco e o relógio são de mentira.
// Uso: node scripts/test-janeiro-50-3012.mjs                (tudo: a tabela situação × hora, a regra, a virada com a aba aberta, o caixa, o app e as contraprovas)
//      node scripts/test-janeiro-50-3012.mjs tabela          (só uma parte: tabela, regra, virada, caixa, app, aparelho, voltou, revisao, lugares, fatos, ja-pagou, detalhes, guardado, desligado ou contraprovas)
//      VER_CONTRAPROVAS=1 diz o que acusou cada defeito plantado; SO_CONTRAPROVA=<parte do nome> roda só ele
//      node scripts/test-janeiro-50-3012.mjs --base [commit]  (compara com o código de antes, lido do git: interruptor desligado em toda hora, e ligado antes de janeiro)
import { spawnSync } from 'node:child_process'
const r = spawnSync(process.execPath, ['--max-old-space-size=1800', 'scripts/test-compra-sem-login-2026-10-06.mjs', '--janeiro-50-3012', ...process.argv.slice(2)], { stdio: 'inherit' })
process.exit(r.status ?? 1)
