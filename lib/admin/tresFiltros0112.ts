// KINEO-ADMIN-3-FILTROS-0112 — ordem do dono (01/12 23:04, liberada pela CEO): na tela inicial do /admin, um card compacto de
// 3 colunas logo ACIMA do bloco de MRR. Cada coluna mostra a janela de 7 dias e, embaixo, a de 30 dias. Este arquivo é só a conta
// (puro, sem rede); a leitura fica em app/api/admin/ceo/compute.ts, atrás da mesma porta do resto do /admin.
//
// As 3 definições, por extenso (o rótulo da tela diz exatamente isto — regra da casa "rótulo diz o que o evento mede"):
//   1. ATIVAÇÃO (conta → 1º filme): das contas novas, sem as internas (lib/internalAccounts), quantas têm pelo menos um vídeo
//      status='completed' criado até 24 h depois da conta. A coorte são as contas cuja janela de 24 h JÁ FECHOU: criadas entre
//      (N dias + 24 h) e 24 h atrás. Conta de 3 horas ainda não teve as 24 h e puxaria a taxa para baixo sem motivo.
//      Base da CEO em 01/12: 30,3% (66/218, contas de 17 a 30/11 em Brasília) — esta régua dá os mesmos 66/218.
//   2. QUALIDADE DO 1º FILME: o 1º vídeo concluído de cada conta externa, quando ele é filme (quality_mode cinematic*) e tem
//      nota em film_review_notes (produto 'filme', fonte 'gemini', nota não nula; ligação pelo link = video_url). A janela é a
//      hora da nota (updated_at — a tabela não tem created_at). Mostra a média e a % de notas ≥ 8.
//   3. CONVERSÃO (1º filme → pagante): a mesma régua de docs/semana-3/funil2-0112/MEDIR.md. Base = contas externas cujo 1º vídeo
//      concluído (min created_at) cai na janela. Conversão = o 1º payment_success da pessoa é DEPOIS do 1º filme. Quem já
//      pagava antes (1º payment_success anterior ou igual ao 1º filme) sai tanto da base quanto da conversão.
//      Base de novembro: 1,2% (2/162).

import { isInternalEmail } from '@/lib/internalAccounts'

export const DIA_MS = 24 * 60 * 60 * 1000
export const META_ATIVACAO_PCT = 40
export const META_NOTA = 8
export const NOTA_BOA = 8
export const META_CONVERSAO_MIN_PCT = 6
export const META_CONVERSAO_MAX_PCT = 8
export const JANELAS_DIAS = [7, 30] as const

export interface PerfilTF { id: string; email: string | null; created_at: string | null }
export interface VideoTF { user_id: string | null; created_at: string | null; status?: string | null; quality_mode?: string | null; video_url?: string | null }
export interface NotaTF { link: string | null; nota: number | string | null; produto?: string | null; fonte?: string | null; updated_at?: string | null }
export interface EventoPagamentoTF { user_id: string | null; name: string; created_at?: string | null }

export interface Fracao { x: number; y: number; pct: number | null }
export interface JanelaTF {
  dias: number
  ativacao: Fracao
  qualidade: { notas: number; media: number | null; oitoOuMais: number; pct: number | null }
  conversao: Fracao & { jaPagavamAntes: number }
}
export interface TresFiltros {
  verificacaoPendente?: boolean
  geradoEm: string
  metas: { ativacaoPct: number; nota: number; conversaoMinPct: number; conversaoMaxPct: number }
  janelas: JanelaTF[]
}

const ms = (iso: string | null | undefined) => {
  const t = iso ? Date.parse(iso) : NaN
  return Number.isFinite(t) ? t : null
}
const arred1 = (n: number) => Math.round(n * 10) / 10
export const fracao = (x: number, y: number): Fracao => ({ x, y, pct: y > 0 ? arred1((100 * x) / y) : null })
const notaNum = (n: number | string | null) => {
  const v = typeof n === 'string' ? Number(n.replace(',', '.')) : n
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10 ? v : null
}
export const ehFilme = (qualityMode: string | null | undefined) => /^cinematic/i.test(qualityMode ?? '')

export function calcularTresFiltros(
  dados: { perfis: PerfilTF[]; videos: VideoTF[]; notas: NotaTF[]; bloqueados?: ReadonlySet<string> | null; eventos: EventoPagamentoTF[] },
  agora: number,
): TresFiltros {
  // Só contas externas; vídeo e pagamento de conta interna somem junto com a conta.
  const externos = dados.perfis.filter((p) => !isInternalEmail(p.email))
  const ids = new Set(externos.map((p) => p.id))

  // 1º vídeo concluído de cada conta externa (o mais antigo por created_at) e, por conta, os instantes dos vídeos concluídos.
  const primeiro = new Map<string, { t: number; video: VideoTF }>()
  const concluidos = new Map<string, number[]>()
  for (const v of dados.videos) {
    if (!v.user_id || !ids.has(v.user_id) || v.status !== 'completed') continue
    const t = ms(v.created_at)
    if (t === null) continue
    const lista = concluidos.get(v.user_id)
    if (lista) lista.push(t)
    else concluidos.set(v.user_id, [t])
    const atual = primeiro.get(v.user_id)
    if (!atual || t < atual.t) primeiro.set(v.user_id, { t, video: v })
  }

  // 1º payment_success de cada conta.
  const primeiroPagamento = new Map<string, number>()
  for (const e of dados.eventos) {
    if (e.name !== 'payment_success' || !e.user_id) continue
    const t = ms(e.created_at)
    if (t === null) continue
    const atual = primeiroPagamento.get(e.user_id)
    if (atual === undefined || t < atual) primeiroPagamento.set(e.user_id, t)
  }

  // Nota do Gemini por link (só filme; outra fonte não entra).
  const notaPorLink = new Map<string, { nota: number; t: number }>()
  for (const n of dados.notas) {
    if (!n.link || n.produto !== 'filme' || n.fonte !== 'gemini') continue // KINEO-ADMIN-NOTA-GEMINI-2612
    const nota = notaNum(n.nota)
    const t = ms(n.updated_at)
    if (nota === null || t === null) continue
    notaPorLink.set(n.link, { nota, t })
  }

  const janelas = JANELAS_DIAS.map((dias): JanelaTF => {
    const inicio = agora - dias * DIA_MS

    // 1. Ativação: contas com as 24 h já fechadas, criadas nos N dias anteriores a elas.
    const fimCoorte = agora - DIA_MS
    const iniCoorte = fimCoorte - dias * DIA_MS
    let ativY = 0
    let ativX = 0
    for (const p of externos) {
      const c = ms(p.created_at)
      if (c === null || c < iniCoorte || c >= fimCoorte) continue
      ativY += 1
      if ((concluidos.get(p.id) ?? []).some((t) => t <= c + DIA_MS)) ativX += 1
    }

    // 2. Qualidade do 1º filme: notas dadas na janela.
    const notas: number[] = []
    // 3. Conversão: 1º filme na janela.
    let convY = 0
    let convX = 0
    let jaPagavam = 0
    for (const [uid, f] of primeiro) {
      if (dados.bloqueados !== null && !dados.bloqueados?.has(uid) && ehFilme(f.video.quality_mode) && f.video.video_url) {
        const n = notaPorLink.get(f.video.video_url)
        if (n && n.t >= inicio && n.t <= agora) notas.push(n.nota)
      }
      if (f.t < inicio || f.t > agora) continue
      const pg = primeiroPagamento.get(uid)
      if (pg !== undefined && pg <= f.t) {
        jaPagavam += 1
        continue
      }
      convY += 1
      if (pg !== undefined && pg <= agora) convX += 1
    }
    const oito = notas.filter((n) => n >= NOTA_BOA).length

    return {
      dias,
      ativacao: fracao(ativX, ativY),
      qualidade: {
        notas: notas.length,
        media: notas.length ? arred1(notas.reduce((s, n) => s + n, 0) / notas.length) : null,
        oitoOuMais: oito,
        pct: fracao(oito, notas.length).pct,
      },
      conversao: { ...fracao(convX, convY), jaPagavamAntes: jaPagavam },
    }
  })

  return {
    verificacaoPendente: dados.bloqueados === null,
    geradoEm: new Date(agora).toISOString(),
    metas: { ativacaoPct: META_ATIVACAO_PCT, nota: META_NOTA, conversaoMinPct: META_CONVERSAO_MIN_PCT, conversaoMaxPct: META_CONVERSAO_MAX_PCT },
    janelas,
  }
}
