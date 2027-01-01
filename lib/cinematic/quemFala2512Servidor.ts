// KINEO-QUEM-FALA-2512 — a leitura da prova: este roteiro com falas, inteiro, saiu do nosso escritor para ESTA conta, já classificado? Só no servidor. Falhou, demorou ou não
// achou = false (as travas leem o roteiro e o pedido, como no texto colado). Nunca lança.
import { impressaoDoRoteiro2212 } from '@/lib/cinematic/falaLongaGratis2212'
import { DIALOGO_CLASSIFICADO_EVENTO_2512 } from '@/lib/cinematic/quemFala2512'

type Leitor = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
export async function dialogoClassificado2512(admin: Leitor, userId: string, roteiro: unknown, tetoMs = 2_000, ideia?: string): Promise<boolean> {
  const sha256 = impressaoDoRoteiro2212(roteiro)
  if (!userId || !sha256) return false
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const consulta = admin.from('events').select('metadata').eq('user_id', userId).eq('name', DIALOGO_CLASSIFICADO_EVENTO_2512).eq('metadata->>sha256', sha256)
    const leitura = Promise.resolve((ideia === undefined ? consulta : consulta.eq('metadata->>ideia', ideia)).limit(1))
      .then((r: { data?: unknown; error?: unknown }) => !r.error && Array.isArray(r.data) && r.data.some((e) => e?.metadata?.sha256 === sha256 && (ideia === undefined || e.metadata.ideia === ideia)), () => false)
    return await Promise.race([leitura, new Promise<boolean>((ok) => { timer = setTimeout(() => ok(false), tetoMs) })])
  } catch { return false } finally { if (timer !== undefined) clearTimeout(timer) }
}
