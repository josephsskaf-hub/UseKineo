// ULTIMAS-CONTAS-2512 — pedido do Joseph em 25/12/2026: "as últimas contas que entraram com os e-mails, aonde passaram, quem está online (…) igual a gente tinha".
// QUEM-E-2612 — e em 26/12: "a pessoa é assinante, tem quantos créditos, o último vídeo que ela fez foi esse. Marcar os últimos passos da pessoa".
// Quem apareceu no site nas últimas 24 horas, do mais recente ao mais antigo, com os passos da última visita. O quadro "Agora no site" só guarda meia hora e
// esconde as nossas contas; aqui elas aparecem marcadas e não entram em número nenhum. Módulo puro: quem lê o banco é leitura.ts.
import { visitasDeGente } from './visitaDeGente0101'
import { DA_ABA, ESCONDEU, FORA, ONLINE_MS, aparelhoDe, fraseDe, nomeDaTela, pagamentoDe, type AvisoDePagamento, type FilmeAndando, type PagamentoAgora, type Sinal } from './agora'
import { landingSessionSourceClass } from '@/lib/acquisitionSource'
import { ehPagamentoAberto, nomeDaOrigem, nomeDoPais } from './contas'
import { paisQueCompra } from './paisQueCompra'

export const ULTIMAS_MS = 24 * 3600_000
/** Mais que isto sem sinal é outra visita. */
const PAUSA_MS = 30 * 60_000
const TELAS_NA_LINHA = 7
const PASSOS_NA_LINHA = 7
/** Um toque só dispara mais de um aviso quase junto. Depois disto, é a pessoa repetindo. */
const MESMO_TOQUE_MS = 5_000

export type PerfilDaUltima = {
  id: string; email: string; created_at: string; pais: string | null; origem: string | null; assinante: boolean; nossa: boolean
  /** Nome do plano de quem assina. */ plano?: string | null; jaPagou?: boolean; creditos?: number | null
}
export type UltimoFilme = { titulo: string; em: number; segundos: number | null; nota: number | null; capa: string | null }
/** `tom` diz a cor: baixou ou pagou, deu errado, foi ao pagamento, só abriu a tela. */
export type Passo = { frase: string; em: number; vezes: number; tom: 'bom' | 'ruim' | 'luz' | 'tela' | null }
export type UltimaConta = {
  id: string; email: string; pais: string; compra: boolean; origem: string | null; /** A página pela qual chegou, sem a barra. Vazio é o início. */ chegou: string | null; aparelho: string | null; assinante: boolean; plano: string | null; jaPagou: boolean; creditos: number | null; nossa: boolean
  criada: number; nova: boolean; online: boolean; sinal: number
  /** As telas da última visita, na ordem em que a pessoa passou. `antes`: quantas ficaram de fora do começo. */
  telas: string[]; antes: number
  /** O que a pessoa fez na última visita, na ordem. A tela só vira passo quando nada foi feito nela. */
  passos: Passo[]; passosAntes: number
  fez: { frase: string; em: number } | null; filmes: number | null; filme: UltimoFilme | null; gravando: FilmeAndando | null; pagamento: PagamentoAgora | null
}
/** Todos os clientes de 24 horas, não só os da lista. As nossas contas ficam fora. */
export type ResumoDasUltimas = { contas: number; assinantes: number; compra: number; comFilme: number | null; pagamento: number }
export type Ultimas = { em: number; contas: UltimaConta[]; resumo: ResumoDasUltimas }

const ms = (q: string) => Date.parse(q)
const TOM: Record<string, Passo['tom']> = {
  generation_failed_screen_shown: 'ruim', generate_failed: 'ruim', video_generation_failed: 'ruim', render_wait_abandoned: 'ruim', wall_before_script: 'ruim', video_downloaded: 'bom',
  checkout_cta_clicked: 'luz', kids_cartoon_checkout_clicked: 'luz', pricing_plan_selected: 'luz',
}

/** Os passos de uma visita, do primeiro ao último. `visita` vem do sinal mais antigo ao mais novo. */
export function passosDaVisita(visita: Sinal[], avisos: AvisoDePagamento[], criada: number): Passo[] {
  const passos: Omit<Passo, 'vezes'>[] = []
  if (!visita.length) return []
  const inicio = ms(visita[0].created_at)
  let tela = null as { nome: string; em: number; feito: boolean } | null
  const sairDaTela = () => { if (tela && !tela.feito) passos.push({ frase: tela.nome, em: tela.em, tom: 'tela' }) }
  for (const s of visita) {
    if (s.name === ESCONDEU) continue
    const em = ms(s.created_at), frase = fraseDe(s.name)
    if (s.path !== '/…') { const nome = nomeDaTela(s.path); if (nome !== tela?.nome) { sairDaTela(); tela = { nome, em, feito: false } } }
    if (frase) { passos.push({ frase, em, tom: TOM[s.name] ?? null }); if (tela) tela.feito = true }
  }
  sairDaTela()
  // O cadastro acontece um instante antes do primeiro sinal com conta.
  if (criada >= inicio - 10 * 60_000 && criada <= ms(visita[visita.length - 1].created_at)) passos.push({ frase: 'Criou a conta', em: criada, tom: null })
  for (const a of avisos) {
    if (ms(a.created_at) < inicio) continue
    const p = pagamentoDe([a]), plano = p?.plano ? `, ${p.plano}` : ''
    if (ehPagamentoAberto(a)) passos.push({ frase: `Abriu o pagamento${plano}`, em: ms(a.created_at), tom: 'luz' })
    else if (a.name === 'checkout_cancelled') passos.push({ frase: 'Voltou do pagamento sem pagar', em: ms(a.created_at), tom: 'ruim' })
    else if (a.name === 'payment_success') passos.push({ frase: `Pagou${plano}`, em: ms(a.created_at), tom: 'bom' })
  }
  const juntos: Passo[] = []
  for (const p of passos.sort((a, b) => a.em - b.em)) {
    const ultimo = juntos[juntos.length - 1]
    if (ultimo?.frase !== p.frase) { juntos.push({ ...p, vezes: 1 }); continue }
    if (p.em - ultimo.em > MESMO_TOQUE_MS) ultimo.vezes++
    ultimo.em = p.em
    ultimo.tom ??= p.tom
  }
  return juntos
}

export function montarUltimas(agora: number, dados: {
  sinais: Sinal[]; eventos?: Sinal[]; avisos: AvisoDePagamento[]; perfis: PerfilDaUltima[]; filmes: Map<string, number> | null
  ultimoFilme?: Map<string, UltimoFilme> | null; gravando?: Map<string, FilmeAndando> | null
}, quantas = 40): Ultimas {
  const { sessoes } = visitasDeGente(dados.sinais.filter(s => ms(s.created_at) >= agora - ULTIMAS_MS), agora, dados.eventos ?? dados.sinais)
  const daConta = new Map<string, Sinal[]>()
  for (const s of dados.sinais) if (s.user_id && s.session_id && sessoes.has(s.session_id) && s.path && !FORA.test(s.path) && ms(s.created_at) >= agora - ULTIMAS_MS && ms(s.created_at) <= agora) daConta.set(s.user_id, [...(daConta.get(s.user_id) ?? []), s])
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
    const avisos = dados.avisos.filter(a => a.user_id === p.id && ms(a.created_at) <= agora), pais = p.pais ?? seus.find(s => s.country)?.country
    const passos = passosDaVisita(visita, avisos, ms(p.created_at)), pouso = visita.find(s => s.name === 'landing_session_started')
    const origem = p.origem ?? (pouso ? landingSessionSourceClass(pouso, pouso.path) : null)
    return [{
      id: p.id, email: p.email, pais: nomeDoPais(pais), compra: paisQueCompra(pais), origem: origem ? nomeDaOrigem(origem) : null, chegou: pouso?.path ? pouso.path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '') : null, aparelho: aparelhoDe(seus),
      assinante: p.assinante, plano: p.assinante ? p.plano ?? null : null, jaPagou: !p.assinante && Boolean(p.jaPagou), creditos: p.creditos ?? null, nossa: p.nossa,
      criada: ms(p.created_at), nova: agora - ms(p.created_at) < ULTIMAS_MS, online: !oculta && sinal >= agora - ONLINE_MS, sinal,
      telas: telas.slice(-TELAS_NA_LINHA), antes: Math.max(0, telas.length - TELAS_NA_LINHA),
      passos: passos.length ? passos.slice(-PASSOS_NA_LINHA) : [{ frase: telas[telas.length - 1], em: sinal, vezes: 1, tom: 'tela' }], passosAntes: Math.max(0, passos.length - PASSOS_NA_LINHA),
      fez: fez ? { frase: fraseDe(fez.name)!, em: ms(fez.created_at) } : null, filmes: dados.filmes ? dados.filmes.get(p.id) ?? 0 : null,
      filme: dados.ultimoFilme?.get(p.id) ?? null, gravando: dados.gravando?.get(p.id) ?? null, pagamento: pagamentoDe(avisos),
    }]
  })
  const clientes = contas.filter(c => !c.nossa)
  return {
    em: agora, contas: contas.sort((a, b) => Number(b.online) - Number(a.online) || b.sinal - a.sinal).slice(0, quantas),
    resumo: {
      contas: clientes.length, assinantes: clientes.filter(c => c.assinante).length, compra: clientes.filter(c => c.compra).length,
      comFilme: dados.filmes ? clientes.filter(c => (c.filmes ?? 0) > 0).length : null, pagamento: clientes.filter(c => c.pagamento).length,
    },
  }
}
