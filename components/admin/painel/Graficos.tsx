'use client'
// KINEO-ADMIN-NOVO-2312 — os gráficos da tela /admin em SVG próprio, sem biblioteca.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Comparacao } from './Comparacao'
import { mediaDasNotas, META_NOTA, type Dia } from '@/lib/admin/painel/contas'
import { taxaDeCadastro, type DiaDoPublico } from '@/lib/admin/painel/publico'

const n = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
const curto = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`
const quantos = (v: number, um: string, varios: string) => `${n(v)} ${v === 1 ? um : varios}`

function useLargura() {
  const ref = useRef<SVGSVGElement>(null)
  const [largura, setLargura] = useState(0)
  useEffect(() => {
    const alvo = ref.current
    if (!alvo) return
    const medir = () => setLargura(alvo.clientWidth)
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(alvo)
    return () => olho.disconnect()
  }, [])
  return [ref, largura] as const
}

/** Três marcas redondas que cabem o maior valor: 0, metade e topo. */
export function marcas(maior: number): number[] {
  const passo = [1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100].find(p => p * 2 >= maior) ?? Math.ceil(maior / 200) * 100
  return [0, passo, passo * 2]
}

/** Coluna com o topo arredondado. */
const coluna = (x: number, largura: number, topo: number, base: number) => {
  const alto = base - topo
  if (alto <= 0) return ''
  const r = Math.min(4, largura / 2, alto)
  return `M${x - largura / 2} ${base}V${topo + r}q0 ${-r} ${r} ${-r}h${largura - 2 * r}q${r} 0 ${r} ${r}V${base}z`
}

type Regua = { x: (i: number) => number; y: (v: number) => number; barra: number; base: number }
function Moldura<D extends { dia: string } = Dia>({ dias, altura, marcas: ts, min = 0, rotulo, dica, baixo, children }: {
  dias: D[]; altura: number; marcas: number[]; min?: number; rotulo: string; dica: (d: D) => string; baixo?: boolean; children: (r: Regua) => ReactNode
}) {
  const [ref, largura] = useLargura()
  const [cursor, setCursor] = useState<{ i: number; x: number; y: number } | null>(null)
  const E = 26, B = 24, T = 10, topo = ts[ts.length - 1], base = altura - B
  const passo = Math.max(0, largura - E - 4) / Math.max(1, dias.length)
  const x = (i: number) => E + passo * (i + .5), y = (v: number) => T + (base - T) * (1 - (v - min) / (topo - min))
  const barra = Math.min(24, Math.max(4, passo - Math.max(2, passo * .35)))
  const pulo = Math.max(1, Math.ceil(dias.length / (largura < 420 ? 4 : 7))), fim = dias.length - 1
  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const caixa = e.currentTarget.getBoundingClientRect()
    if (passo > 0) setCursor({ i: Math.max(0, Math.min(fim, Math.floor((e.clientX - caixa.left - E) / passo))), x: e.clientX, y: e.clientY })
  }
  const dia = cursor && dias[cursor.i]
  return (
    <>
      <svg ref={ref} className={baixo ? 'pn-gr pn-baixo' : 'pn-gr'} style={{ height: altura }} viewBox={`0 0 ${Math.max(1, largura)} ${altura}`} role="img" aria-label={rotulo}
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setCursor(null)}>
        {largura > 0 && <>
          {ts.map(t => <g key={t}><path d={`M${E} ${y(t)}H${largura}`} stroke="rgba(255,255,255,.07)" /><text x="0" y={y(t) + 4}>{t}</text></g>)}
          {dias.map((d, i) => (fim - i) % pulo === 0 && <text key={d.dia} x={i === fim ? x(i) + passo / 2 : x(i)} y={altura - 4} textAnchor={i === fim ? 'end' : 'middle'}>{i === fim ? 'hoje' : curto(d.dia)}</text>)}
          {children({ x, y, barra, base })}
          {cursor && <path d={`M${x(cursor.i)} ${T}V${base}`} stroke="rgba(255,255,255,.35)" />}
        </>}
      </svg>
      {cursor && dia && <div className="pn-tip" style={{ left: Math.min(window.innerWidth - 230, Math.max(10, cursor.x - 90)), top: Math.max(10, cursor.y - 76) }}>{`${curto(dia.dia)}: ${dica(dia)}`}</div>}
    </>
  )
}

type Serie = { dias: Dia[]; altura: number; antes?: number | null }

function Cartao({ titulo, nota, valor, legenda, children }: { titulo: string; nota: string; valor: ReactNode; legenda?: ReactNode; children: ReactNode }) {
  return <section className="pn-bl"><div className="pn-cab"><div><h2>{titulo}</h2><p className="pn-nota">{nota}</p></div><div className="pn-resumo">{valor}</div></div>{legenda}{children}</section>
}

export function GraficoNota({ dias, altura, antes }: Serie) {
  const media = mediaDasNotas(dias)
  const pontos = dias.flatMap((d, i) => (d.notas ? [{ i, v: d.soma / d.notas }] : []))
  const min = pontos.some(p => p.v < 2) ? 0 : 2
  return (
    <Cartao titulo="Nota dos filmes" nota={`Média do dia, de 0 a 10. Linha tracejada: meta ${META_NOTA}`} valor={<><strong>{media === null ? 'Sem nota' : n(media, 1)}</strong><Comparacao agora={media} antes={antes} formato="nota" /></>}>
      <Moldura dias={dias} altura={altura} min={min} marcas={min ? [2, 4, 6, 8, 10] : [0, 2, 4, 6, 8, 10]} rotulo={`Nota dos filmes em ${dias.length} dias: ${media === null ? 'sem nota' : `média ${n(media, 1)}`}`}
        dica={d => (d.notas ? `nota ${n(d.soma / d.notas, 1)}\n${d.boas} de ${quantos(d.notas, 'filme', 'filmes')} com 8 ou mais` : 'nenhum filme com nota')}>
        {({ x, y, base }) => {
          const linha = pontos.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)} ${y(p.v)}`).join(''), ultimo = pontos[pontos.length - 1]
          return <>
            <defs><linearGradient id="pn-area" x2="0" y2="1"><stop stopColor="#17a3bd" stopOpacity=".34" /><stop offset="1" stopColor="#17a3bd" stopOpacity="0" /></linearGradient></defs>
            <path d={`M26 ${y(META_NOTA)}H${x(dias.length - 1) + 12}`} stroke="#eef1f3" strokeDasharray="4 5" opacity=".55" />
            {ultimo && <>
              {pontos.length > 1 && <path d={`${linha}L${x(ultimo.i)} ${base}L${x(pontos[0].i)} ${base}Z`} fill="url(#pn-area)" />}
              <path d={linha} fill="none" stroke="#8fd4dc" strokeWidth="2" strokeLinejoin="round" />
              <circle cx={x(ultimo.i)} cy={y(ultimo.v)} r="5" fill="#8fd4dc" stroke="#0e1316" strokeWidth="2" />
            </>}
          </>
        }}
      </Moldura>
    </Cartao>
  )
}

export function GraficoContas({ dias, altura, antes }: Serie) {
  const total = dias.reduce((t, d) => t + d.contas, 0)
  return (
    <Cartao titulo="Contas novas" nota="Por dia, sem as contas da casa" valor={<><strong>{n(total)}</strong><Comparacao agora={total} antes={antes} /></>}
      legenda={<div className="pn-leg"><span><i style={{ background: 'var(--serie)' }} />País que compra</span><span><i style={{ background: 'var(--resto)' }} />Outros países</span></div>}>
      <Moldura baixo dias={dias} altura={altura - 26} marcas={marcas(Math.max(...dias.map(d => d.contas)))} rotulo={`Contas novas em ${dias.length} dias: ${n(total)}`}
        dica={d => `${quantos(d.contas, 'conta', 'contas')}\n${n(d.compra)} de país que compra`}>
        {({ x, y, barra, base }) => dias.map((d, i) => <g key={d.dia}>
          <path d={d.contas === d.compra ? coluna(x(i), barra, y(d.compra), base) : `M${x(i) - barra / 2} ${base}V${y(d.compra)}h${barra}V${base}z`} fill="var(--serie)" />
          <path d={coluna(x(i), barra, y(d.contas), y(d.compra) - (d.compra ? 2 : 0))} fill="var(--resto)" />
        </g>)}
      </Moldura>
    </Cartao>
  )
}

/** QUEM-E-2612 — pessoas no site por dia: embaixo quem tem cadastro, em cima quem passou sem ter. */
export function GraficoPublico({ dias, altura }: { dias: DiaDoPublico[]; altura: number }) {
  const com = dias.reduce((t, d) => t + d.com, 0), sem = dias.reduce((t, d) => t + d.sem, 0)
  return <>
    <div className="pn-leg"><span><i style={{ background: 'var(--serie)' }} />Com cadastro</span><span><i style={{ background: 'var(--resto)' }} />Sem cadastro</span></div>
    <Moldura baixo dias={dias} altura={altura} marcas={marcas(Math.max(...dias.map(d => d.com + d.sem)))} rotulo={`Pessoas no site em ${dias.length} dias: ${n(com)} com cadastro e ${n(sem)} sem cadastro`}
      dica={d => { const taxa = taxaDeCadastro([d]); return `${n(d.sem)} sem cadastro\n${n(d.com)} com cadastro, ${quantos(d.criaram, 'criou', 'criaram')} no dia${taxa === null ? '' : `\n${taxa} de cada 100 criaram a conta`}` }}>
      {({ x, y, barra, base }) => dias.map((d, i) => <g key={d.dia}>
        <path d={d.sem ? `M${x(i) - barra / 2} ${base}V${y(d.com)}h${barra}V${base}z` : coluna(x(i), barra, y(d.com), base)} fill="var(--serie)" />
        <path d={coluna(x(i), barra, y(d.com + d.sem), y(d.com) - (d.com ? 2 : 0))} fill="var(--resto)" />
      </g>)}
    </Moldura>
  </>
}

export function GraficoFilmes({ dias, altura, antes }: Serie) {
  const total = dias.reduce((t, d) => t + d.filmes, 0)
  return (
    <Cartao titulo="Filmes entregues" nota="Por dia, só de clientes" valor={<><strong>{n(total)}</strong><Comparacao agora={total} antes={antes} /></>}>
      <Moldura dias={dias} altura={altura} marcas={marcas(Math.max(...dias.map(d => d.filmes)))} rotulo={`Filmes entregues em ${dias.length} dias: ${n(total)}`} dica={d => quantos(d.filmes, 'filme entregue', 'filmes entregues')}>
        {({ x, y, barra, base }) => dias.map((d, i) => <path key={d.dia} d={coluna(x(i), barra, y(d.filmes), base)} fill="var(--serie)" />)}
      </Moldura>
    </Cartao>
  )
}

export function GraficoPagamento({ dias, altura, antes }: Serie) {
  const total = dias.reduce((t, d) => t + d.pagamento, 0)
  return (
    <Cartao titulo="Abriram o pagamento" nota="Pessoas por dia. Ponto claro: dia com venda" valor={<><strong>{n(total)}</strong><Comparacao agora={total} antes={antes} /></>}>
      <Moldura dias={dias} altura={altura} marcas={marcas(Math.max(...dias.map(d => d.pagamento + (d.vendas ? 1 : 0))))} rotulo={`Pessoas que abriram o pagamento em ${dias.length} dias: ${n(total)}`}
        dica={d => `${quantos(d.pagamento, 'pessoa abriu', 'pessoas abriram')} o pagamento\n${d.vendas ? quantos(d.vendas, 'venda', 'vendas') : 'nenhuma venda'}`}>
        {({ x, y, barra, base }) => dias.map((d, i) => <g key={d.dia}>
          <path d={coluna(x(i), barra, y(d.pagamento), base)} fill="var(--serie)" />
          {d.vendas > 0 && <circle cx={x(i)} cy={y(d.pagamento) - 9} r="4.5" fill="#eef1f3" />}
        </g>)}
      </Moldura>
    </Cartao>
  )
}

/** O rio do caminho da compra: cada etapa é a largura da corrente. No celular vira uma barra por etapa (CSS). */
export function Rio({ valores }: { valores: number[] }) {
  const [ref, W] = useLargura()
  const H = 150, M = H / 2, c = W / valores.length, meio = (v: number) => Math.max(4, H * v / Math.max(1, valores[0])) / 2
  let cima = '', baixo = ''
  valores.forEach((v, i) => {
    const y = meio(v), x = i * c, m = x + c * .56, proximo = valores[i + 1]
    cima += `${i ? 'L' : 'M'}${x} ${M - y}L${m} ${M - y}`
    baixo = `L${m} ${M + y}L${x} ${M + y}` + baixo
    if (proximo === undefined) { cima += `L${W} ${M - y}`; baixo = `L${W} ${M + y}` + baixo; return }
    const q = meio(proximo), z = (i + 1) * c, k = (m + z) / 2
    cima += `C${k} ${M - y} ${k} ${M - q} ${z} ${M - q}`
    baixo = `L${z} ${M + q}C${k} ${M + q} ${k} ${M + y} ${m} ${M + y}` + baixo
  })
  return <svg ref={ref} className="pn-fx" viewBox={`0 0 ${Math.max(1, W)} ${H}`} aria-hidden="true">
    <defs><linearGradient id="pn-rio"><stop stopColor="#17a3bd" /><stop offset="1" stopColor="#8fd4dc" /></linearGradient></defs>
    {W > 0 && <path d={`${cima}${baixo}Z`} fill="url(#pn-rio)" opacity=".9" />}
  </svg>
}
