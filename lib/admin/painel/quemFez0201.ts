import { isPayingPlan } from '@/app/api/admin/_shared/mrr'
import { isInternalEmail } from '@/lib/internalAccounts'
import { nomeDoPlano } from '../pessoaTelaRegras'
import { DIA_MS, nomeDoPais } from './contas'

export type FilmeEntregue = {
  id: string; user_id: string; created_at: string; engine_used: string | null
  title: string | null; thumbnail_url: string | null; duration: number | null; nota: number | null
  email: string; plan: string | null; has_paid: boolean; video_credits: number | null; pais: string | null
  pedido_em: string | null; espera: number | null; saiu_antes: boolean; saida_em: string | null; voltou_em: string | null
  passos: { acao: keyof typeof frases; em: string; segundos?: number }[]
}

function motorEntregue(valor: string | null) {
  const codigo = valor?.trim().toLowerCase() ?? ''
  if (codigo === 'muse2') return 'Muse'
  if (codigo === 'omni') return 'Gemini'
  return codigo ? 'outro motor' : 'Motor não registrado'
}

const frases = {
  abriu: 'Abriu o filme', viu: 'Viu o filme', baixou: 'Baixou', compartilhou: 'Compartilhou',
  pediu: 'Pediu outro', pronto: 'Outro filme pronto', planos: 'Abriu os planos',
  pagamento: 'Abriu o pagamento', pagou: 'Pagou',
}
type Acao = keyof typeof frases | 'voltou' | 'saiu'
type Passo = { acao: Acao; em: number; frase: string }
export type CartaoFilme = {
  id: string; em: number; titulo: string; capa: string | null; segundos: number | null; nota: number | null
  motor: string; espera: number | null; saiuAntes: boolean; depois: Passo[]
  pessoa: { id: string; email: string; pais: string; nossa: false; assinante: boolean; plano: string | null; jaPagou: boolean; creditos: number | null }
}

function resumo(lista: CartaoFilme[]) {
  const pessoas = (acao: Acao) => new Set(lista.filter(f => f.depois.some(p => p.acao === acao)).map(f => f.pessoa.id)).size
  const tempos = lista.flatMap(f => f.espera === null ? [] : [f.espera]).sort((a, b) => a - b)
  const m = Math.floor(tempos.length / 2)
  return {
    filmes: lista.length, espera: !tempos.length ? null : tempos.length % 2 ? tempos[m] : (tempos[m - 1] + tempos[m]) / 2,
    viram: pessoas('viu'), baixaram: pessoas('baixou'), fizeram: pessoas('pronto'), abriram: pessoas('pagamento'), pagaram: pessoas('pagou'),
  }
}

function cartao(f: FilmeEntregue): CartaoFilme {
  const viu = f.passos.some(p => p.acao === 'viu')
  const depois: Passo[] = f.passos.filter(p => !viu || p.acao !== 'abriu').map(p => ({
    acao: p.acao, em: Date.parse(p.em),
    frase: p.acao === 'viu' && p.segundos ? `Viu pelo menos ${p.segundos} s` : frases[p.acao],
  }))
  if (f.saida_em) depois.push({ acao: 'saiu', em: Date.parse(f.saida_em), frase: 'Saiu da aba' })
  if (f.voltou_em) depois.push({ acao: 'voltou', em: Date.parse(f.voltou_em), frase: 'Voltou outro dia' })
  const assinante = isPayingPlan(f.plan)
  return {
    id: f.id, em: Date.parse(f.created_at), motor: motorEntregue(f.engine_used), espera: f.espera, saiuAntes: f.saiu_antes,
    titulo: f.title?.trim() || 'Sem título', capa: f.thumbnail_url, segundos: f.duration, nota: f.nota,
    pessoa: { id: f.user_id, email: f.email, pais: nomeDoPais(f.pais), nossa: false, assinante,
      plano: assinante ? nomeDoPlano(f.plan) : null, jaPagou: f.has_paid === true, creditos: f.video_credits },
    depois: depois.sort((a, b) => a.em - b.em),
  }
}

export function quemFez(filmes: FilmeEntregue[], agora: number) {
  const corte = agora - 7 * DIA_MS
  const todos = filmes.filter(f => {
    if (!f.id || !f.user_id || !f.email?.trim() || !Number.isFinite(Date.parse(f.created_at)) ||
        !Array.isArray(f.passos) || f.passos.length > 30 || f.passos.some(p =>
          !Object.hasOwn(frases, p.acao) || !Number.isFinite(Date.parse(p.em)))) throw new Error('Filme sem leitura')
    return !isInternalEmail(f.email) && !/@usekineo\.com$/i.test(f.email.trim())
  }).map(cartao)
  const lista = todos.filter(f => f.em >= corte).sort((a, b) => b.em - a.em)
  const motores = ['Muse', 'Gemini', 'outro motor']
    .map(motor => ({ motor, ...resumo(lista.filter(f => f.motor === motor)) }))
    .filter(m => m.motor !== 'outro motor' || m.filmes > 0)
  return { em: agora, lista, atual: resumo(lista), anterior: resumo(todos.filter(f => f.em < corte)), motores }
}
export type QuemFez = ReturnType<typeof quemFez>
