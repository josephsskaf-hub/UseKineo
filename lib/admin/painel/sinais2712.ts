// KINEO-SINAIS-2712 — os seis números que abrem o /admin, na ordem do caminho até a compra. Módulo puro: recebe as leituras, devolve os cartões e o veredito.
// Escolhidos medindo pessoa por pessoa. Os dois marcados como fortes decidem o veredito; os outros quatro dizem de onde veio a mudança.
import { mediaDasNotas, mudou, variacao, META_NOTA, type Caminho, type Dia, type Forca, type SemanaGeral } from './contas'

export type NomeDoSinal = 'visitas' | 'contas' | 'filme' | 'nota' | 'quis' | 'pagamento'
export type Sinal = {
  id: NomeDoSinal; semToque?: number; nome: string; tipo: 'conta' | 'nota'; forte: boolean
  valor: number | null; antes: number | null; dif: number | null
  frase: string | null; ultimas24h: string | null; melhor: boolean; serie: (number | null)[]; dias: string[]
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
/** "últimas 24 h: 12, média 9 por dia": nunca entra na comparação das semanas, só aparece ao lado. */
const ritmo = (em24h: number | null, semana: number | null) => {
  if (em24h === null) return null
  const media = semana === null ? null : semana / 7
  return `últimas 24 h: ${num(em24h)}${media === null ? '' : `, média ${num(media, media < 5 && media % 1 !== 0 ? 1 : 0)} por dia`}`
}

export function montarSinais({ caminho, gerais, visitas24h, notas24h }: {
  caminho?: Caminho | null; gerais?: SemanaGeral[] | null; visitas24h?: number | null; notas24h?: Pick<Dia, 'soma' | 'notas'> | null
}): Sinal[] {
  const semanas = caminho?.semanas ?? [], g = new Map((gerais ?? []).map(s => [s.de, s]))
  const base = semanas.length ? semanas.map(s => ({ de: s.de, ate: s.ate })) : (gerais ?? []).map(s => ({ de: s.de, ate: s.ate }))
  const c = new Map(semanas.map(s => [s.de, s])), rotulos = base.map(s => `${curta(s.de)} a ${curta(s.ate)}`)
  const agora = base[base.length - 1]?.de, antes = base[base.length - 2]?.de
  const em24h = caminho?.ultimas24h, forcas = caminho?.forcas, nota24h = notas24h ? mediaDasNotas([notas24h]) : null
  const sinal = (id: NomeDoSinal, nome: string, le: (de: string) => number | null, o: { tipo?: Sinal['tipo']; forte?: boolean; frase?: string | null; ultimas24h?: string | null; melhor?: boolean }): Sinal => {
    const serie = base.map(s => le(s.de)), valor = serie[serie.length - 1] ?? null, anterior = serie[serie.length - 2] ?? null, tipo = o.tipo ?? 'conta'
    return { id, nome, tipo, forte: Boolean(o.forte), valor, antes: anterior, dif: mudou(valor, anterior, tipo), frase: o.frase ?? null, ultimas24h: o.ultimas24h ?? null, melhor: Boolean(o.melhor), serie, dias: rotulos }
  }
  const visitas = (de: string) => inteiro(g.get(de)?.visitas), contas = (de: string) => inteiro(c.get(de)?.contas), filme = (de: string) => inteiro(c.get(de)?.filme)
  const nota = (de: string) => { const s = g.get(de); return s && s.notas > 0 ? s.soma / s.notas : null }, boas = (de?: string) => { const s = de ? g.get(de) : undefined; return s ? parte(s.boas, s.notas) : null }
  const quis = (de: string) => inteiro(c.get(de)?.quis), pagamento = (de: string) => inteiro(c.get(de)?.pagamento)
  const noDia = (de?: string) => { const s = de ? c.get(de) : undefined; return s ? parte(s.filme, s.contas) : null }
  const taxa = (de?: string) => de && contas(de) !== null ? parte(contas(de)!, visitas(de) ?? 0) : null
  const viram = taxa(agora), viravam = taxa(antes)
  const dosOutros = !forcas || forcas.naoQuis.pessoas < 20 ? '' : forcas.naoQuis.assinaram === 0 ? ', dos outros ninguém' : `, dos outros ${quantosAssinam(forcas.naoQuis)}`
  return [
    { semToque: agora ? g.get(agora)?.semToque : undefined, ...sinal('visitas', 'Pessoas de país que compra', visitas, { frase: viram === null ? null : `${num(viram)}% criam conta${viravam === null ? '' : `, há 7 dias ${num(viravam)}%`}`, ultimas24h: ritmo(inteiro(visitas24h), agora ? visitas(agora) : null) }) },
    sinal('contas', 'Contas novas', contas, { frase: quantosAssinam(forcas?.contas), ultimas24h: ritmo(inteiro(em24h?.contas), agora ? contas(agora) : null) }),
    sinal('filme', 'Filme no 1º dia', filme, { frase: noDia(agora) === null ? null : `${noDia(agora)}% das contas${noDia(antes) === null ? '' : `, há 7 dias ${noDia(antes)}%`}`, ultimas24h: ritmo(inteiro(em24h?.filme), agora ? filme(agora) : null) }),
    sinal('nota', 'Nota dos filmes', nota, { tipo: 'nota', frase: boas(agora) === null ? null : `${boas(agora)}% com ${META_NOTA} ou mais${boas(antes) === null ? '' : `, há 7 dias ${boas(antes)}%`}`,
      ultimas24h: nota24h === null ? null : `últimas 24 h: ${num(nota24h, 1)} em ${num(notas24h!.notas)} ${notas24h!.notas === 1 ? 'filme' : 'filmes'}`, melhor: (mudou(nota24h, agora ? nota(agora) : null, 'nota') ?? 0) > 0 }),
    sinal('quis', 'Quiseram continuar', quis, { forte: true, frase: quantosAssinam(forcas?.quis) === null ? null : quantosAssinam(forcas?.quis) + dosOutros, ultimas24h: ritmo(inteiro(em24h?.quis), agora ? quis(agora) : null) }),
    sinal('pagamento', 'Abriram o pagamento', pagamento, { forte: true, frase: quantosAssinam(forcas?.pagamento), ultimas24h: ritmo(inteiro(em24h?.pagamento), agora ? pagamento(agora) : null) }),
  ]
}

/** Até 10% de diferença é a mesma coisa: número pequeno balança sozinho. */
const rumoDe = (s: Sinal | undefined): 'sobe' | 'desce' | 'igual' | null =>
  !s || s.valor === null || s.antes === null ? null : s.valor > s.antes * 1.1 ? 'sobe' : s.valor < s.antes * 0.9 ? 'desce' : 'igual'

/** O veredito vem só dos dois sinais mais fortes. Os outros quatro dizem de onde veio a mudança. */
export function oQueVem(sinais: Sinal[]): Veredito | null {
  const q = rumoDe(sinais.find(s => s.id === 'quis')), p = rumoDe(sinais.find(s => s.id === 'pagamento'))
  if (q === null || p === null) return null
  const lidos = sinais.filter(s => s.dif !== null), subiram = lidos.filter(s => variacao(s.valor!, s.antes!).sobe).length
  const frases = { quis: { sobe: 'mais gente quis continuar', desce: 'menos gente quis continuar' }, pagamento: { sobe: 'mais gente abriu o pagamento', desce: 'menos gente abriu o pagamento' } }
  const feito = (rumo: Veredito['rumo'], frase: string) => ({ rumo, frase, subiram, lidos: lidos.length })
  if (q === 'igual' && p === 'igual') return feito('igual', 'Estável em relação a 7 dias atrás.')
  if (q !== 'igual' && p !== 'igual' && q !== p) {
    const [sobe, cai] = q === 'sobe' ? [frases.quis.sobe, frases.pagamento.desce] : [frases.pagamento.sobe, frases.quis.desce]
    return feito('misto', `Sinal misto: ${sobe}, mas ${cai}.`)
  }
  const rumo = (q === 'igual' ? p : q) as 'sobe' | 'desce'
  const quais = [q !== 'igual' ? frases.quis[q] : null, p !== 'igual' ? frases.pagamento[p] : null].filter(Boolean).join(' e ')
  return feito(rumo, `${rumo === 'sobe' ? 'Bom sinal' : 'Atenção'}: ${quais}.`)
}
