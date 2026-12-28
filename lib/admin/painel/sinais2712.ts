// KINEO-SINAIS-2712 — os seis números que abrem o /admin, na ordem do caminho até a compra. Módulo puro: recebe as leituras, devolve os cartões e o veredito.
// Escolhidos medindo pessoa por pessoa. Os dois marcados como fortes decidem o veredito; os outros quatro dizem de onde veio a mudança.
import { mudou, META_NOTA, type Caminho, type Dia, type Forca, type SemanaGeral } from './contas'

export type NomeDoSinal = 'visitas' | 'contas' | 'filme' | 'nota' | 'quis' | 'pagamento'
export type Sinal = {
  id: NomeDoSinal; nome: string; tipo: 'conta' | 'nota'; forte: boolean
  valor: number | null; antes: number | null; dif: number | null
  frase: string | null; hoje: string | null; serie: (number | null)[]; dias: string[]
}
export type Veredito = { rumo: 'sobe' | 'desce' | 'misto' | 'igual'; frase: string; subiram: number; lidos: number }

const num = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
const inteiro = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const parte = (v: number, de: number) => (de > 0 ? Math.round(100 * v / de) : null)
const curta = (d: string) => d.slice(8) + '/' + d.slice(5, 7)
/** "17% assinam". Com menos de 20 pessoas o número ainda não diz nada. */
export const quantosAssinam = (f: Forca | undefined, minimo = 20): string | null => {
  if (!f || f.pessoas < minimo) return null
  const p = 100 * f.assinaram / f.pessoas
  return p === 0 ? 'ninguém assina' : p < 1 ? 'menos de 1% assina' : `${num(Math.round(p))}% ${Math.round(p) === 1 ? 'assina' : 'assinam'}`
}
/** "hoje 12, média 9": o dia pela metade nunca entra na comparação, só aparece ao lado. */
const ritmo = (hoje: number | null, semana: number | null) => {
  if (hoje === null) return null
  const media = semana === null ? null : semana / 7
  return `hoje ${num(hoje)}${media === null ? '' : `, média ${num(media, media < 5 && media % 1 !== 0 ? 1 : 0)}`}`
}

export function montarSinais({ caminho, gerais, dias }: { caminho?: Caminho | null; gerais?: SemanaGeral[] | null; dias?: Dia[] | null }): Sinal[] {
  const semanas = caminho?.semanas ?? [], g = new Map((gerais ?? []).map(s => [s.de, s]))
  const base = semanas.length ? semanas.map(s => ({ de: s.de, ate: s.ate })) : (gerais ?? []).map(s => ({ de: s.de, ate: s.ate }))
  const c = new Map(semanas.map(s => [s.de, s])), rotulos = base.map(s => `${curta(s.de)} a ${curta(s.ate)}`)
  const agora = base[base.length - 1]?.de, antes = base[base.length - 2]?.de
  const hoje = caminho?.hoje, forcas = caminho?.forcas, ultimoDia = dias?.[dias.length - 1]
  const sinal = (id: NomeDoSinal, nome: string, le: (de: string) => number | null, o: { tipo?: Sinal['tipo']; forte?: boolean; frase?: string | null; hoje?: string | null }): Sinal => {
    const serie = base.map(s => le(s.de)), valor = serie[serie.length - 1] ?? null, anterior = serie[serie.length - 2] ?? null, tipo = o.tipo ?? 'conta'
    return { id, nome, tipo, forte: Boolean(o.forte), valor, antes: anterior, dif: mudou(valor, anterior, tipo), frase: o.frase ?? null, hoje: o.hoje ?? null, serie, dias: rotulos }
  }
  const visitas = (de: string) => inteiro(g.get(de)?.visitas), contas = (de: string) => inteiro(c.get(de)?.contas), filme = (de: string) => inteiro(c.get(de)?.filme)
  const nota = (de: string) => { const s = g.get(de); return s && s.notas > 0 ? s.soma / s.notas : null }, boas = (de?: string) => { const s = de ? g.get(de) : undefined; return s ? parte(s.boas, s.notas) : null }
  const quis = (de: string) => inteiro(c.get(de)?.quis), pagamento = (de: string) => inteiro(c.get(de)?.pagamento)
  const noDia = (de?: string) => { const s = de ? c.get(de) : undefined; return s ? parte(s.filme, s.contas) : null }
  const viram = agora ? parte(contas(agora) ?? 0, visitas(agora) ?? 0) : null
  const dosOutros = !forcas || forcas.naoQuis.pessoas < 20 ? '' : forcas.naoQuis.assinaram === 0 ? ', dos outros ninguém' : `, dos outros ${quantosAssinam(forcas.naoQuis)}`
  return [
    sinal('visitas', 'Visitas', visitas, { frase: viram === null ? null : `${num(viram)}% criam conta` }),
    sinal('contas', 'Contas novas', contas, { frase: quantosAssinam(forcas?.contas), hoje: ritmo(inteiro(hoje?.contas), agora ? contas(agora) : null) }),
    sinal('filme', 'Filme no 1º dia', filme, { frase: noDia(agora) === null ? null : `${noDia(agora)}% das contas${noDia(antes) === null ? '' : `, antes ${noDia(antes)}%`}`, hoje: ritmo(inteiro(hoje?.filme), agora ? filme(agora) : null) }),
    sinal('nota', 'Nota dos filmes', nota, { tipo: 'nota', frase: boas(agora) === null ? null : `${boas(agora)}% com ${META_NOTA} ou mais${boas(antes) === null ? '' : `, antes ${boas(antes)}%`}`, hoje: ultimoDia && ultimoDia.notas > 0 ? `hoje ${num(ultimoDia.soma / ultimoDia.notas, 1)} em ${num(ultimoDia.notas)} ${ultimoDia.notas === 1 ? 'filme' : 'filmes'}` : null }),
    sinal('quis', 'Quiseram continuar', quis, { forte: true, frase: quantosAssinam(forcas?.quis) === null ? null : quantosAssinam(forcas?.quis) + dosOutros, hoje: ritmo(inteiro(hoje?.quis), agora ? quis(agora) : null) }),
    sinal('pagamento', 'Abriram o pagamento', pagamento, { forte: true, frase: quantosAssinam(forcas?.pagamento), hoje: ritmo(inteiro(hoje?.pagamento), agora ? pagamento(agora) : null) }),
  ]
}

/** Até 10% de diferença é a mesma coisa: número pequeno balança sozinho. */
const rumoDe = (s: Sinal | undefined): 'sobe' | 'desce' | 'igual' | null =>
  !s || s.valor === null || s.antes === null ? null : s.valor > s.antes * 1.1 ? 'sobe' : s.valor < s.antes * 0.9 ? 'desce' : 'igual'

/** O veredito vem só dos dois sinais mais fortes. Os outros quatro dizem de onde veio a mudança. */
export function oQueVem(sinais: Sinal[]): Veredito | null {
  const q = rumoDe(sinais.find(s => s.id === 'quis')), p = rumoDe(sinais.find(s => s.id === 'pagamento'))
  if (q === null || p === null) return null
  const lidos = sinais.filter(s => s.dif !== null), subiram = lidos.filter(s => s.dif! > 0).length
  const frases = { quis: { sobe: 'mais gente quis continuar', desce: 'menos gente quis continuar' }, pagamento: { sobe: 'mais gente abriu o pagamento', desce: 'menos gente abriu o pagamento' } }
  const feito = (rumo: Veredito['rumo'], frase: string) => ({ rumo, frase, subiram, lidos: lidos.length })
  if (q === 'igual' && p === 'igual') return feito('igual', 'Igual à semana anterior.')
  if (q !== 'igual' && p !== 'igual' && q !== p) {
    const [sobe, cai] = q === 'sobe' ? [frases.quis.sobe, frases.pagamento.desce] : [frases.pagamento.sobe, frases.quis.desce]
    return feito('misto', `Sinal misto: ${sobe}, mas ${cai}.`)
  }
  const rumo = (q === 'igual' ? p : q) as 'sobe' | 'desce'
  const quais = [q !== 'igual' ? frases.quis[q] : null, p !== 'igual' ? frases.pagamento[p] : null].filter(Boolean).join(' e ')
  return feito(rumo, `${rumo === 'sobe' ? 'Bom sinal' : 'Atenção'}: ${quais}.`)
}
