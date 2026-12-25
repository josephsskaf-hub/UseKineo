// ULTIMAS-CONTAS-2512 — pedido do Joseph em 25/12/2026: "as últimas contas que entraram com os e-mails, aonde passaram, quem está online (…) igual a gente tinha".
// Quem apareceu no site nas últimas 24 horas, do mais recente ao mais antigo, com as telas da última visita. O quadro "Agora no site" só guarda meia hora e
// esconde as nossas contas; aqui elas aparecem marcadas e não entram em número nenhum. Módulo puro: quem lê o banco é leitura.ts.
import { DA_ABA, ESCONDEU, FORA, ONLINE_MS, fraseDe, nomeDaTela, pagamentoDe, type AvisoDePagamento, type PagamentoAgora, type Sinal } from './agora'
import { nomeDaOrigem, nomeDoPais } from './contas'

export const ULTIMAS_MS = 24 * 3600_000
/** Mais que isto sem sinal é outra visita. */
const PAUSA_MS = 30 * 60_000
const TELAS_NA_LINHA = 7

export type PerfilDaUltima = { id: string; email: string; created_at: string; pais: string | null; origem: string | null; assinante: boolean; nossa: boolean }
export type UltimaConta = {
  id: string; email: string; pais: string; origem: string | null; assinante: boolean; nossa: boolean
  criada: number; nova: boolean; online: boolean; sinal: number
  /** As telas da última visita, na ordem em que a pessoa passou. `antes`: quantas ficaram de fora do começo. */
  telas: string[]; antes: number
  fez: { frase: string; em: number } | null; filmes: number | null; pagamento: PagamentoAgora | null
}
export type Ultimas = { em: number; contas: UltimaConta[] }

const ms = (q: string) => Date.parse(q)

export function montarUltimas(agora: number, dados: { sinais: Sinal[]; avisos: AvisoDePagamento[]; perfis: PerfilDaUltima[]; filmes: Map<string, number> | null }, quantas = 40): Ultimas {
  const daConta = new Map<string, Sinal[]>()
  for (const s of dados.sinais) if (s.user_id && s.path && !FORA.test(s.path) && ms(s.created_at) <= agora) daConta.set(s.user_id, [...(daConta.get(s.user_id) ?? []), s])
  const contas = dados.perfis.flatMap((p): UltimaConta[] => {
    const seus = (daConta.get(p.id) ?? []).sort((a, b) => ms(b.created_at) - ms(a.created_at))
    if (!seus.length) return []
    const sinal = ms(seus[0].created_at)
    // A última visita vai do sinal mais novo até a primeira pausa longa.
    let fim = seus.findIndex((s, i) => i > 0 && ms(seus[i - 1].created_at) - ms(s.created_at) > PAUSA_MS)
    if (fim < 0) fim = seus.length
    const visita = seus.slice(0, fim).reverse(), telas: string[] = []
    for (const s of visita) if (s.name !== ESCONDEU && s.path !== '/…') { const nome = nomeDaTela(s.path); if (telas.at(-1) !== nome) telas.push(nome) }
    if (!telas.length) telas.push(nomeDaTela('/…'))
    const abas = new Map<string, string>()
    for (const s of seus) if (DA_ABA.has(s.name) && s.doc && !abas.has(s.doc)) abas.set(s.doc, s.name)
    const oculta = abas.size > 0 && [...abas.values()].every(nome => nome === ESCONDEU)
    const fez = visita.slice().reverse().find(s => fraseDe(s.name))
    return [{
      id: p.id, email: p.email, pais: nomeDoPais(p.pais ?? seus.find(s => s.country)?.country), origem: p.origem ? nomeDaOrigem(p.origem) : null, assinante: p.assinante, nossa: p.nossa,
      criada: ms(p.created_at), nova: agora - ms(p.created_at) < ULTIMAS_MS, online: !oculta && sinal >= agora - ONLINE_MS, sinal,
      telas: telas.slice(-TELAS_NA_LINHA), antes: Math.max(0, telas.length - TELAS_NA_LINHA),
      fez: fez ? { frase: fraseDe(fez.name)!, em: ms(fez.created_at) } : null, filmes: dados.filmes ? dados.filmes.get(p.id) ?? 0 : null,
      pagamento: pagamentoDe(dados.avisos.filter(a => a.user_id === p.id && ms(a.created_at) <= agora)),
    }]
  })
  return { em: agora, contas: contas.sort((a, b) => Number(b.online) - Number(a.online) || b.sinal - a.sinal).slice(0, quantas) }
}
