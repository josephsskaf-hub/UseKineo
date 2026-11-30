// KINEO-ADMIN-NUMEROS-0311 [fundador 03/11: "coloca todos esses dados também no admin na 1ª página, lado esquerdo as pessoas que entram, lado direito os números da empresa"] — guardião.
// Sem rede: formatação, permissão da rota, uso da RPC com a lista interna por parâmetro e a posição das duas colunas no painel. Mutantes ficam vermelhos.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }

const N = createOfflineLoader()('lib/admin/numerosEmpresa.ts')
checa('sem dado vira "—", nunca zero', N.formataValor(null) === '—' && N.formataValor(undefined, '%') === '—' && N.formataValor('') === '—')
checa('zero real continua zero', N.formataValor(0) === '0')
checa('decimal com vírgula e sufixo', N.formataValor(6.7) === '6,7' && N.formataValor('42', '%') === '42%')
checa('dia curto', N.diaCurto('2026-11-03') === '03/11')
checa('hora de Brasília', N.entrouEm('2026-11-04T01:15:55Z') === '03/11 22:15')
checa('as colunas pedidas estão na ordem', N.COLUNAS.map((c) => c.chave).join() === 'hoje,ontem,d7,d10,media7,media7antes')
checa('todas as medidas da tabela aprovada', ['nota','visitas','chatgpt','cadastros','pais_que_paga','pct_com_filme','pct_baixou_primeiro','downloads','pagantes'].every((c) => N.LINHAS.some((l) => l.campo === c)))

// KINEO-ADMIN-CADASTROS-24H-0411 — 24 horas, com "Ver mais".
const AGORA = Date.parse('2026-11-04T12:00:00Z')
const hAtras = (h) => ({ entrou: new Date(AGORA - h * 3600e3).toISOString() })
const LISTA = [hAtras(1), hAtras(23), hAtras(25), hAtras(30), hAtras(40)]
const v0 = N.cadastrosVisiveis(LISTA, AGORA, 0)
checa('abre só com as últimas 24 horas', v0.em24h === 2 && v0.visiveis.length === 2 && v0.restam === 3)
const v1 = N.cadastrosVisiveis(LISTA, AGORA, 2)
checa('"Ver mais" soma os anteriores na ordem', v1.visiveis.length === 4 && v1.visiveis[3] === LISTA[3] && v1.restam === 1)
checa('no fim da lista não sobra botão', N.cadastrosVisiveis(LISTA, AGORA, 99).restam === 0)
checa('ninguém em 24 horas: lista vazia, com botão para os anteriores', (() => { const r = N.cadastrosVisiveis([hAtras(30)], AGORA, 0); return r.visiveis.length === 0 && r.em24h === 0 && r.restam === 1 })())
const M24 = createOfflineLoader({ source: (rel, t) => (rel === 'lib/admin/numerosEmpresa.ts' ? t.replace('24 * 3600_000', '48 * 3600_000') : t) })('lib/admin/numerosEmpresa.ts')
checa('mutante de 48 horas fica vermelho', M24.cadastrosVisiveis(LISTA, AGORA, 0).em24h !== 2)

async function chamaRota({ email = 'admin@x.test', admin = true } = {}) {
  const chamadas = []
  const db = { rpc: async (nome, args) => { chamadas.push({ nome, args }); return { data: { periodos: [], nota_dias: [], cadastros: [] }, error: null } } }
  const rota = createOfflineLoader({ mocks: {
    'next/server': { NextResponse: { json: (body, o = {}) => ({ status: o.status ?? 200, body }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: email ? { email } : null } }) } }) },
    '../_shared/db': { isAdminEmail: () => admin, serviceClient: () => db },
    '@/lib/internalAccounts': { INTERNAL_EXACT_EMAILS: ['a@x'], INTERNAL_LIKE_PATTERNS: ['%@y'] },
  } })('app/api/admin/numeros-empresa/route.ts')
  return { r: await rota.GET(), chamadas }
}
const fora = await chamaRota({ admin: false })
checa('quem não é admin recebe 403 e a RPC nem roda', fora.r.status === 403 && fora.chamadas.length === 0)
const dentro = await chamaRota()
checa('admin recebe os dados; lista interna vai por parâmetro', dentro.r.status === 200 && dentro.chamadas[0]?.nome === 'admin_numeros_empresa' && dentro.chamadas[0].args.p_exact_emails[0] === 'a@x' && dentro.chamadas[0].args.p_like_patterns[0] === '%@y')

const painel = fs.readFileSync('components/LiveNowPanel.tsx', 'utf8')
const colunaUnica = (t) => t.includes('.lnp-paineis { display: grid; grid-template-columns: minmax(0, 1fr);') && !/\.lnp-paineis\s*\{[^}]*grid-template-columns:[^;}]*minmax\([^)]*\)\s+minmax/.test(t)
const atividade = painel.indexOf('className="lnp-atividade"'), numeros = painel.indexOf('<NumerosDaEmpresa')
checa('atividade ocupa a linha, seguida pelos números e cadastros', atividade > 0 && atividade < numeros && numeros < painel.indexOf('<UltimosCadastros') && colunaUnica(painel))
checa('mutante com números ao lado da atividade fica vermelho', !colunaUnica(painel.replace('grid-template-columns: minmax(0, 1fr);', 'grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);')))
const M = createOfflineLoader({ source: (rel, t) => (rel === 'lib/admin/numerosEmpresa.ts' ? t.replace("return '—'\n", "return '0'\n").replace("return '—'\r\n", "return '0'\r\n") : t) })('lib/admin/numerosEmpresa.ts')
checa('mutante "sem dado vira zero" fica vermelho', M.formataValor(null) !== '—')

console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo verde')
process.exit(falhas ? 1 : 0)
