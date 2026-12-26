// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito que o caixa da Dodo grava na assinatura, por escrito nas duas ('filme' e 'segundo'), e como o aviso de pagamento a lê. Só servidor.
// O link estático da Dodo (/buy/<produto>?metadata_...) deixa o comprador escrever o metadata: a regra vai selada com a conta, o plano e a hora em que o caixa abriu. Selo certo = vale o que
// está escrito, mesmo que o aviso chegue em outra versão do site. Sem selo certo (caixa aberto por uma versão de antes, ou metadata mexido) decide a data da assinatura, que é da Dodo.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { regraDoCaixaDodo } from '@/lib/dodoCatalog'
import { lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

const HORA_MS = 60 * 60 * 1000
/** A página da Dodo vive 24 h e serve uma vez. A folga cobre a diferença entre os relógios. */
const CAIXA_VIVE_MS = 48 * HORA_MS

function selo(segredo: string, conta: string, sku: string, regra: string, abertaEm: string): string {
  return createHmac('sha256', segredo).update(`kineo-dodo-credit-rule:v1:${conta}:${sku}:${regra}:${abertaEm}`).digest('base64url').slice(0, 32)
}
const segredoDoServidor = (): string => (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()

/** O que entra no metadata da assinatura (só texto). Sem o segredo do servidor a regra vai escrita assim mesmo, e quem decide é a data. */
export function regraNoMetadataDodo(conta: string, sku: string, regra: RegraDoCredito, agoraMs: number = Date.now(), segredo: string = segredoDoServidor()): Record<string, string> {
  const abertaEm = String(agoraMs)
  return { credit_rule: regra, credit_rule_at: abertaEm, ...(segredo ? { credit_rule_seal: selo(segredo, conta, sku, regra, abertaEm) } : {}) }
}

/** A regra com que esta assinatura foi vendida: a mesma na compra e em toda renovação. `ler` = um campo do metadata dela; `criadaEm` = a data da assinatura na Dodo. */
export function regraDaAssinaturaDodo(ler: (campo: string) => string | null, criadaEm: string | null, agoraMs: number = Date.now(), segredo: string = segredoDoServidor()): RegraDoCredito {
  const regra = ler('credit_rule') ?? '', abertaEm = ler('credit_rule_at') ?? '', veio = Buffer.from(ler('credit_rule_seal') ?? '')
  const certo = Buffer.from(selo(segredo, ler('supabase_user_id') ?? '', ler('sku') ?? '', regra, abertaEm))
  const passou = Date.parse(criadaEm ?? '') - Number(abertaEm)
  const noPrazo = !Number.isFinite(passou) || (passou > -HORA_MS && passou < CAIXA_VIVE_MS)
  if (segredo && veio.length === certo.length && timingSafeEqual(veio, certo) && noPrazo) return lerRegraDoCredito(regra)
  return regraDoCaixaDodo(regra, criadaEm, agoraMs)
}
