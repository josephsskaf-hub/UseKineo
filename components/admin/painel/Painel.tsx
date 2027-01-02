'use client'
// KINEO-ADMIN-NOVO-2312 — a tela /admin (desenho aprovado em 23/12/2026). Cada bloco se lê, falha e volta sozinho.
// Só apresentação: a porta fica no servidor, na página e em /api/admin/painel/[bloco].
import Link from 'next/link'
import CartaoNotas from '../CartaoNotas0101'
import { Comparacao } from './Comparacao'
import type { Blocos } from '@/lib/admin/painel/leitura'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ADMIN_GROUPS } from '@/components/admin/AdminShell'
import {
  ateOndeFoi, diaDe, DIA_MS, DIAS_DOS_MOTORES, fraseDaUltimaVenda, maiorPerda, mediaDasNotas, META_NOTA, META_VENDAS_SEMANA, precisaDeAtencao, quadroDasSemanas,
  type Barra, type Caminho, type Chegada, type Dia, type LinhaDaSemana, type Semana, type SemanaGeral,
} from '@/lib/admin/painel/contas'
import Agora, { AGORA_CADA_MS } from './Agora'
import Ultimas, { ULTIMAS_CADA_MS } from './Ultimas'
import QuemFezFilme from './QuemFezFilme0201'
import PrimeiroPago, { UltimasVendas } from './PrimeiroPago'
import Sinais from './Sinais'
import Motores from './Motores'
import Porta2912 from './Porta2912'
import Origens from './Origens'
import { montarSinais, oQueVem } from '@/lib/admin/painel/sinais2712'
import { GraficoContas, GraficoFilmes, GraficoNota, GraficoPagamento, Rio } from './Graficos'
import { QUALITY_REFUNDS_2712 } from '@/lib/qualityRefunds2712'
import { Devolucoes2712 } from './Devolucoes2712'
import { SESSAO_ENCERRADA, useBloco, type EstadoDoBloco } from './useBloco'
import './painel.css'

const n = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
const hora = (quando: string | number) => new Date(quando).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })
const data = (quando: string | number) => { const [, m, d] = diaDe(quando).split('-'); return `${d}/${m}` }
/** "18:45" hoje; "ontem, 18:45"; "21/12, 18:45". */
function quando(q: string | number, sempreDia = false) {
  const dia = diaDe(q), agora = Date.now()
  if (dia === diaDe(agora)) return sempreDia ? `hoje, ${hora(q)}` : hora(q)
  return `${dia === diaDe(agora - DIA_MS) ? 'ontem' : data(q)}, ${hora(q)}`
}

function DenunciasAbertas() {
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/denuncias', { cache: 'no-store', signal: controller.signal })
      .then(r => r.ok ? r.json() : null).then(v => setTotal(v?.open ?? null)).catch(() => {})
    return () => controller.abort()
  }, [])
  return <Link href="/admin/denuncias" prefetch={false} style={{ color: 'var(--luz)' }}>{total ?? 'N/D'} denúncias abertas</Link>
}

const Esqueleto = ({ alto, largo = '100%' }: { alto: number; largo?: string }) => <span className="pn-esq" style={{ height: alto, width: largo }} aria-hidden="true" />

/** Leitura atrasada: diz de quando é o número. Sem nenhuma leitura: diz que está tentando. */
function Atraso({ bloco }: { bloco: EstadoDoBloco<unknown> }) {
  if (!bloco.falhou) return null
  return <p className="pn-atraso" role="status">
    <span>{bloco.lidoEm ? `Número de ${quando(bloco.lidoEm, true)}. A leitura nova não veio, tento de novo sozinho.` : 'Ainda sem leitura. Tento de novo sozinho.'}</span>
    <button type="button" onClick={bloco.tentar}>Ler agora</button>
  </p>
}

const ABAS = [['hoje', 'Hoje'], ['agora', 'Agora'], ['ultimas', 'Últimas'], ['quemfez', 'Quem fez filme'], ['pessoas', 'Pessoas'], ['filmes', 'Filmes'], ['visitas', 'Pessoas de país que compra'], ['mudancas', 'Mudanças']] as const

function Topo({ lidoEm, atrasado }: { lidoEm: number | null; atrasado: boolean }) {
  const [aba, setAba] = useState('hoje')
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const fechar = (e: Event) => {
      const m = menu.current
      if (!m?.open) return
      if (e instanceof KeyboardEvent) { if (e.key === 'Escape') { m.open = false; m.querySelector('summary')?.focus() } }
      else if (!m.contains(e.target as Node)) m.open = false
    }
    document.addEventListener('pointerdown', fechar)
    document.addEventListener('keydown', fechar)
    return () => { document.removeEventListener('pointerdown', fechar); document.removeEventListener('keydown', fechar) }
  }, [])
  return (
    <header className="pn-topo">
      <a className="pn-logo" href="#hoje" onClick={() => setAba('hoje')}><svg viewBox="0 0 20 28" fill="none" stroke="#2a9dff" strokeWidth="4.5" aria-hidden="true"><path d="M13 1 5 14h10L7 27" /></svg>Kineo</a>
      <nav className="pn-nav" aria-label="Painel">
        {ABAS.map(([id, nome]) => <a key={id} href={'#' + id} aria-current={aba === id ? 'location' : undefined} onClick={() => setAba(id)}>{nome}</a>)}
        <details className="pn-mais" ref={menu}>
          <summary>Mais<svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m1 1 5 5 5-5" /></svg></summary>
          <div className="pn-menu">
            {ADMIN_GROUPS.map(grupo => <div key={grupo.label}>
              <p>{grupo.label}</p>
              {grupo.pages.filter(([href]) => href !== '/admin').map(([href, nome]) => <Link key={href} href={href} prefetch={false}>{nome}</Link>)}
            </div>)}
            <div><p>Produto</p><Link href="/studio" prefetch={false}>Voltar ao Studio</Link></div>
          </div>
        </details>
      </nav>
      <div className="pn-ok">{lidoEm ? <><i className={atrasado ? 'pn-parado' : undefined} />Lido {quando(lidoEm).length === 5 ? 'às ' : ''}{quando(lidoEm)}</> : 'Lendo'}</div>
    </header>
  )
}

function Funil({ caminho }: { caminho: Caminho }) {
  const p = caminho.agora, a = caminho.ha7Dias, perda = maiorPerda(p)
  // VENDA-DA-APPLE-2812 — a taxa usa as mesmas contas que abriram o pagamento.
  const conversoes = p.conversoes ?? p.pagou
  const etapas: [string, number, number?][] = [
    ['Criaram conta', p.contas, a?.contas], ['Filme pronto', p.filme, a?.filme], ['Viram uma oferta', p.oferta, a?.oferta],
    ['Abriram o pagamento', p.pagamento, a?.pagamento], ['Pagaram', p.pagou, a?.pagou],
  ]
  const parte = (v: number, de: number) => (de ? Math.round(100 * v / de) : 0)
  const detalhe = (i: number, v: number, antes?: number) => {
    if (i === 0) return null
    if (i === 3) return <small>{n(p.depoisDaOferta)} depois da oferta{a && ', há 7 dias ' + n(a.depoisDaOferta)}</small>
    const base = etapas[i - 1][1], anterior = etapas[i - 1][2]
    if (!base) return null
    const foi = i === 4 ? a?.conversoes ?? antes : antes
    return <small>{parte(i === 4 ? conversoes : v, base)}% da etapa anterior{foi != null && anterior ? ', há 7 dias ' + parte(foi, anterior) + '%' : ''}</small>
  }
  return <>
    <div className="pn-funil">
      {etapas.map(([nome, v, antes], i) => <div className="pn-et" key={nome} style={{ '--p': `${Math.min(100, parte(v, p.contas))}%` } as React.CSSProperties}>
        <b>{n(v)}</b><span>{nome}</span>
        {detalhe(i, v, antes)}
        <Comparacao agora={v} antes={antes} />
      </div>)}
    </div>
    <Rio valores={etapas.map(e => e[1])} />
    {perda && <p className="pn-fuga"><b>{perda}</b> É a maior perda do caminho.</p>}
  </>
}

const escreve = (v: number | null, tipo: LinhaDaSemana['tipo']) => v === null ? 'N/D' : tipo === 'dinheiro' ? `US$ ${n(v)}` : tipo === 'nota' ? n(v, 1) : tipo === 'parte' ? `${n(v)}%` : n(v)
/** Todos os números, semana contra semana. A mais nova vem primeiro. */
function SemanaASemana({ caminho, gerais }: { caminho?: Semana[]; gerais?: SemanaGeral[] }) {
  const quadro = quadroDasSemanas(caminho, gerais)
  if (!quadro) return null
  const dia = (d: string) => d.slice(8) + '/' + d.slice(5, 7)
  return <div className="pn-rola" tabIndex={0} role="group" aria-label="Semana a semana, role para o lado">
    <table className="pn-semanas">
      <thead><tr><th scope="col">Semana de</th>{quadro.semanas.map((s, i) => <th scope="col" key={s.de}>{i === 0 && <b>Última</b>}{dia(s.de)} a {dia(s.ate)}</th>)}</tr></thead>
      <tbody>{quadro.linhas.map(l => <tr key={l.nome}><th scope="row">{l.nome}</th>{l.valores.map((v, i) => {
        return <td key={quadro.semanas[i].de}>
          <b>{escreve(v, l.tipo)}</b>
          <Comparacao agora={v} antes={l.valores[i + 1]} formato={l.tipo} soSelo />
        </td>
      })}</tr>)}</tbody>
    </table>
  </div>
}

const Sinal = ({ grave }: { grave: boolean }) => <svg viewBox="0 0 20 20" fill="none" stroke={grave ? 'var(--ruim)' : 'var(--alerta)'} strokeWidth="2" aria-hidden="true">
  {grave ? <path d="M10 2 1 18h18zM10 8v5M10 15v1" /> : <><circle cx="10" cy="10" r="8" /><path d="M10 6v5M10 13v1" /></>}
</svg>

function Barras({ linhas }: { linhas: Barra[] }) {
  if (!linhas.length) return <p className="pn-nota" style={{ marginTop: 16 }}>Nenhuma visita ainda.</p>
  return <div className="pn-barras">{linhas.map(l => <div className="pn-bar" key={l.nome}><span>{l.nome}</span><div><i style={{ width: `${100 * l.n / linhas[0].n}%` }} /></div><b>{n(l.n)}</b></div>)}</div>
}

function Tabela({ pessoas }: { pessoas: Chegada[] }) {
  if (!pessoas.length) return <p className="pn-nota" style={{ marginTop: 16 }}>Ninguém chegou nos últimos 60 dias.</p>
  return <table>
    <thead><tr><th>Pessoa</th><th className="pn-oc">Chegou</th><th>Até onde foi</th><th>Nota</th></tr></thead>
    <tbody>{pessoas.map(p => <tr key={p.id}>
      <td><Link className="pn-pessoa" href={`/admin/people/${p.id}`} prefetch={false}>{p.pais}</Link><br /><small>{p.origem}<span className="pn-so">, {quando(p.em)}</span></small></td>
      <td className="pn-oc">{quando(p.em, true)}</td>
      <td><div className="pn-ps"><i className="pn-s" />{[p.filme, p.oferta, p.pagamento, p.pagou].map((s, i) => <i key={i} className={s ? 'pn-s' : undefined} />)}<span>{ateOndeFoi(p)}</span></div></td>
      <td><b>{p.nota === null ? 'N/D' : n(p.nota, 1)}</b></td>
    </tr>)}</tbody>
  </table>
}

/** No celular a nota é a média de sete dias. As outras três medidas começam à meia-noite. */
function HojeNoCelular({ bloco }: { bloco: EstadoDoBloco<Blocos['dias']> }) {
  const dias = bloco.dados?.dias, hoje = dias?.[dias.length - 1], antes = bloco.dados?.antes
  const nota = dias ? mediaDasNotas(dias.slice(-7)) : null
  const linhas = [
    { nome: 'Nota dos filmes', valor: nota, anterior: antes?.nota7, media: true },
    { nome: 'Contas hoje', valor: hoje?.contas, anterior: antes?.hoje?.contas },
    { nome: 'Filmes hoje', valor: hoje?.filmes, anterior: antes?.hoje?.filmes },
    { nome: 'Abriram o pagamento', valor: hoje?.pagamento, anterior: antes?.hoje?.pagamento },
  ]
  return <section className="pn-cel" aria-label="Hoje">{linhas.map(({ nome, valor, anterior, media }) => <a key={nome} href="#filmes">
    <span>{nome}</span>
    <b>{valor == null ? (dias ? 'N/D' : <Vazio bloco={bloco} />) : n(valor, media ? 1 : 0)}</b>
    {media && <small>7 dias, meta {META_NOTA}</small>}
    <Comparacao agora={valor} antes={anterior} formato={media ? 'nota' : 'conta'} ateEstaHora />
  </a>)}</section>
}

function ContasNoTotal({ dias, contasNoTotal: total, antes }: Blocos['dias']) {
  const mes = dias.reduce((t, d) => t + d.contas, 0), hoje = dias[dias.length - 1]?.contas
  const mais = (x: number) => (x ? '+' + n(x) : '0')
  return <div className="pn-nums pn-total">
    <div><b>{typeof total === 'number' ? n(total) : 'N/D'}</b><span>desde o começo</span><Comparacao agora={total} antes={antes?.total} /></div>
    <div><b>{mais(mes)}</b><span>em 30 dias</span><Comparacao agora={mes} antes={antes?.mes} /></div>
    <div><b>{hoje == null ? 'N/D' : mais(hoje)}</b><span>hoje</span><Comparacao agora={hoje} antes={antes?.hoje?.contas} ateEstaHora /></div>
  </div>
}

function Cartao({ id, titulo, nota, bloco, esqueleto, children }: {
  id?: string; titulo: string; nota?: string; bloco: EstadoDoBloco<unknown>; esqueleto: number; children: ReactNode
}) {
  return <section className="pn-bl" id={id} aria-busy={!bloco.dados && !bloco.falhou}>
    <h2>{titulo}</h2>{nota && <p className="pn-nota">{nota}</p>}
    {bloco.dados ? children : !bloco.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={esqueleto} /></div>}
    <Atraso bloco={bloco} />
  </section>
}

const PLANO_DE_QUEM_SAI: Record<string, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio', business: 'Business' } // SAIDA-MARCADA-2512

export default function Painel({ children }: { children?: ReactNode }) {
  const antigas = useBloco('antigas')
  const dinheiro = useBloco('dinheiro'), caminho = useBloco('caminho'), dias = useBloco('dias'), motores = useBloco('motores')
  const visitas = useBloco('visitas'), pessoas = useBloco('pessoas'), mudancas = useBloco('mudancas'), semanas = useBloco('semanas'), temporadas = useBloco('temporadas')
  const todos: EstadoDoBloco<unknown>[] = [dinheiro, caminho, dias, motores, visitas, pessoas, mudancas, semanas]
  const agora = useBloco('agora', AGORA_CADA_MS), ultimas = useBloco('ultimas', ULTIMAS_CADA_MS), publico = useBloco('publico'), primeiros = useBloco('primeiros')
  const [periodo, setPeriodo] = useState<7 | 14 | 30>(14)
  const [sairam, setSairam] = useState(false)
  const [estreito, setEstreito] = useState(false)
  useEffect(() => {
    const encerrou = () => setSairam(true)
    const tela = window.matchMedia('(max-width:900px)'), medir = () => setEstreito(tela.matches)
    medir()
    tela.addEventListener('change', medir)
    window.addEventListener(SESSAO_ENCERRADA, encerrou)
    return () => { tela.removeEventListener('change', medir); window.removeEventListener(SESSAO_ENCERRADA, encerrou) }
  }, [])

  if (sairam) return <main className="pn"><div className="pn-w" style={{ paddingTop: 80 }}><h1>Sua entrada venceu</h1><p className="pn-sub"><a href="/login?redirect=/admin">Entre de novo</a> para ver o painel.</p></div></main>

  const lidos = todos.flatMap(b => (b.lidoEm ? [b.lidoEm] : []))
  const janela: Dia[] = dias.dados?.dias.slice(-periodo) ?? []
  const antes = dias.dados?.antes
  const anterior = periodo === 30 ? { contas: antes?.mes, nota: null, filmes: null, pagamento: null } : antes?.graficos?.[periodo]
  const altura = estreito ? 180 : 210
  const avisos = precisaDeAtencao({ caminho: caminho.dados, dias: dias.dados?.dias, temporadas: temporadas.dados?.paradas })
  const fontes: EstadoDoBloco<unknown>[] = [caminho, dias, temporadas]
  const leuTudo = fontes.every(b => b.dados), lendoAvisos = !avisos.length && fontes.some(b => !b.dados && !b.falhou)
  const d = dinheiro.dados, mes = dias.dados?.dias.reduce((t, x) => t + x.contas, 0)
  const sinais = montarSinais({ caminho: caminho.dados, gerais: semanas.dados?.gerais, visitas24h: visitas.dados?.ultimas24h, notas24h: dias.dados?.notas24h })

  return (
    <main className="pn"><div className="pn-w" id="hoje">
      <h1 className="pn-oculto">Painel da Kineo</h1>
      <Topo lidoEm={lidos.length ? Math.min(...lidos) : null} atrasado={todos.some(b => b.falhou)} />
      <CartaoNotas />
      {children}
      <DenunciasAbertas />

      <section className="pn-bl pn-frente" id="frente" aria-busy={!caminho.dados && !caminho.falhou}>
        <h2>O que vem pela frente</h2>
        {caminho.dados || semanas.dados ? <Sinais sinais={sinais} veredito={oQueVem(sinais)} lendo={(!caminho.dados && !caminho.falhou) || (!semanas.dados && !semanas.falhou)} />
          : !caminho.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={230} /></div>}
        <Atraso bloco={caminho} />
      </section>

      {QUALITY_REFUNDS_2712 && <Devolucoes2712 />}
      <section className="pn-hero" aria-label="Motores e vendas">
        <div aria-busy={!motores.dados && !motores.falhou}>
          <h2>Motores</h2>
          <p className="pn-nota">Filmes de clientes nos últimos {DIAS_DOS_MOTORES} dias, pelo motor que entregou. Meta: nota {META_NOTA}.</p>
          {motores.dados ? <Motores tamanhos={motores.dados.tamanhos} /> : !motores.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={320} /></div>}
          <Atraso bloco={motores} />
        </div>
        <div>
          <div className="pn-nums">
            <div><b>{d ? `US$ ${n(d.mensal)}` : <Vazio bloco={dinheiro} />}</b><span>por mês</span><Comparacao agora={d?.mensal} antes={d?.antes?.mensal} formato="dinheiro" /></div>
            <div><b>{d ? n(d.assinantes) : <Vazio bloco={dinheiro} />}</b><span>{d?.assinantes === 1 ? 'assinante em dia' : 'assinantes em dia'}</span><Comparacao agora={d?.assinantes} antes={d?.antes?.assinantes} /></div>
            <div><b>{mes != null ? n(mes) : <Vazio bloco={dias} />}</b><span>contas em 30 dias</span><Comparacao agora={mes} antes={antes?.mes} /></div>
          </div>
          {Boolean(d?.recusados) && <p className="pn-nota" data-recusados={d!.recusados}>{n(d!.recusados!)} com o cartão recusado na renovação ficam fora da conta: US$ {n(d!.mensalRecusado ?? 0)} por mês.</p>}
          {Boolean(d?.duas?.length) && <div className="pn-nota pn-saidas" data-duas={d!.duas!.length}>
            <p>{d!.duas!.length === 1 ? '1 conta com duas assinaturas cobrando' : `${n(d!.duas!.length)} contas com duas assinaturas cobrando`}. Na conta só vale a indicada: cancele a outra na Stripe.</p>
            <ul>{d!.duas!.map(p => <li key={p.quem}><Link className="pn-pessoa" href={`/admin/people/${p.quem}`} prefetch={false}>{p.quem.slice(0, 8)}</Link> <span>desde {new Date(p.desde).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })} · {p.vale ? `vale ${p.vale}` : 'nenhuma ligada na conta'}</span></li>)}</ul>
          </div>}
          {Boolean(d?.saindo?.length) && <div className="pn-nota pn-saidas" data-saindo={d!.saindo!.length}>
            <p>{d!.saindo!.length === 1 ? '1 já marcou a saída' : `${n(d!.saindo!.length)} já marcaram a saída`}: US$ {n(d!.mensalSaindo ?? 0)} por mês.</p>
            <ul>{d!.saindo!.map(p => <li key={p.quem}><Link className="pn-pessoa" href={`/admin/people/${p.quem}`} prefetch={false}>{p.nome ?? p.quem.slice(0, 8)} · {PLANO_DE_QUEM_SAI[p.plano] ?? p.plano}</Link> <span>{p.fim ? `sai em ${new Date(p.fim).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}` : 'sem data'}{p.motivo ? ` · ${p.motivo}` : ''}</span>{p.texto && <q>{p.texto}</q>}</li>)}</ul>
          </div>}
          <div className="pn-meta">
            <p><span>Vendas nos últimos 7 dias</span><b>{d ? `${n(d.vendas7)} de ${META_VENDAS_SEMANA}` : ''}</b></p>
            <div className="pn-trilho">{d && <i style={{ width: `${Math.min(100, 100 * d.vendas7 / META_VENDAS_SEMANA)}%` }} />}</div>
            <Comparacao agora={d?.vendas7} antes={d?.vendas7Antes} />
            {d && <p>{fraseDaUltimaVenda(Date.now(), d)}</p>}
            <Comparacao agora={d?.vendas30} antes={d?.vendas30Ha7} />
            {primeiros.dados && <UltimasVendas lista={primeiros.dados.primeiros} saindo={d?.saindo} em={primeiros.lidoEm ?? Date.now()} />}
          </div>
          <Atraso bloco={dinheiro} />
          <div className="pn-origens" aria-busy={!caminho.dados?.origens && !caminho.falhou}>
            <h2>De onde vêm as contas novas</h2>
            <p className="pn-nota">Todas as contas, de qualquer país. A mesma semana do bloco de cima. Assinaram: contas dos últimos 90 dias.</p>
            {caminho.dados?.origens ? <Origens linhas={caminho.dados.origens} /> : !caminho.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={320} /></div>}
            <Atraso bloco={caminho} />
          </div>
        </div>
      </section>

      <HojeNoCelular bloco={dias} />

      <section className="pn-bl pn-agora" id="agora" aria-busy={!agora.dados && !agora.falhou}>
        <h2><i className={agora.falhou ? 'pn-parado' : undefined} aria-hidden="true" />Agora no site</h2>
        <p className="pn-nota">Sinal nos últimos 5 minutos. Atualiza sozinho a cada 10 segundos.</p>
        {agora.dados ? <Agora q={agora.dados} publico={publico.dados} altura={estreito ? 150 : 160} /> : !agora.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={150} /></div>}
        <Atraso bloco={agora} />
      </section>

      <section className="pn-bl pn-agora" id="ultimas" aria-busy={!ultimas.dados && !ultimas.falhou}>
        <h2>Últimas contas no site</h2>
        <p className="pn-nota">Quem entrou nas últimas 24 horas, com o último filme e os passos da última visita. Bolinha verde: online agora. País em branco: país que compra.</p>
        {ultimas.dados ? <Ultimas q={ultimas.dados} estreito={estreito} /> : !ultimas.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={260} /></div>}
        <Atraso bloco={ultimas} />
      </section>

      <QuemFezFilme />

      <section className="pn-bl pn-agora" id="primeiros" aria-busy={!primeiros.dados && !primeiros.falhou}>
        <h2>Primeiro filme de quem pagou</h2>
        <p className="pn-nota">Os últimos clientes novos: o filme de antes de assinar, o primeiro depois do pagamento e o que a pessoa fez com ele.</p>
        {primeiros.dados ? <PrimeiroPago lista={primeiros.dados.primeiros} em={primeiros.lidoEm ?? Date.now()} /> : !primeiros.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={180} /></div>}
        <Atraso bloco={primeiros} />
      </section>

      <div className="pn-geral"><Cartao id="antigas" titulo="Telas antigas que clientes viram" bloco={antigas} esqueleto={120}
        nota={antigas.dados?.telas?.length ? 'Últimos 7 dias · Uma vez por cliente ou pessoa sem login, com o último aparelho usado.' : undefined}>
        {antigas.dados?.telas?.length ? <div className="pn-antigas">{antigas.dados.telas.map(t => <div key={t.codigo}>
          <strong>{t.nome}</strong><span><b>{t.pessoas}</b> {t.pessoas === 1 ? 'pessoa' : 'pessoas'}</span>
          <span><b>{t.pagam}</b> {t.pagam === 1 ? 'paga' : 'pagam'}</span><span><b>{t.pais}</b> de país que compra</span>
          <span><b>{t.semLogin ?? 'N/D'}</b> sem login</span>
          <span>{t.aparelhos.join(' · ')}</span><time dateTime={new Date(t.ultima).toISOString()}>{quando(t.ultima, true)}</time>
        </div>)}</div> : antigas.dados?.visitasDisponiveis && <p className="pn-nota">Nenhum cliente ou visitante sem login viu tela antiga nos últimos 7 dias.</p>}
        {antigas.dados && !antigas.dados.visitasDisponiveis && <p className="pn-nota">Visitas sem login indisponíveis.</p>}
      </Cartao></div>

      <section className="pn-bl pn-quadro" id="semanas" aria-busy={!caminho.dados && !semanas.dados}>
        <h2>Semana a semana</h2><p className="pn-nota">Cada semana contra a anterior. Hoje fica de fora porque ainda não acabou. A série de pessoas começa em 04/12.</p>
        {caminho.dados || semanas.dados ? <SemanaASemana caminho={caminho.dados?.semanas} gerais={semanas.dados?.gerais} /> : !semanas.falhou && <div style={{ marginTop: 22 }}><Esqueleto alto={420} /></div>}
        <Atraso bloco={semanas} />
      </section>

      <div className="pn-geral"><Cartao titulo="Contas no total" nota="Sem as contas da casa" bloco={dias} esqueleto={70}>{dias.dados && <ContasNoTotal {...dias.dados} />}</Cartao></div>

      <div className="pn-g pn-g3 pn-venda">
        <Cartao titulo="Onde a gente perde a venda" nota="Contas novas de país que compra, últimos 30 dias" bloco={caminho} esqueleto={300}>{caminho.dados && <Funil caminho={caminho.dados} />}</Cartao>
        <section className="pn-bl pn-atencao" aria-busy={lendoAvisos}>
          <h2>Precisa de atenção</h2>
          {avisos.length > 0 && <ul className="pn-av">{avisos.map(a => <li key={a.titulo}><Sinal grave={a.grave} /><div><b>{a.titulo}</b><span>{a.detalhe}</span></div></li>)}</ul>}
          {!avisos.length && (lendoAvisos ? <div style={{ marginTop: 22 }}><Esqueleto alto={260} /></div>
            : <p className="pn-nota" style={{ marginTop: 16 }}>{leuTudo ? 'Nada fora do normal agora.' : 'Faltam números para avaliar. Tento de novo sozinho.'}</p>)}
        </section>
      </div>

      <Porta2912 />
      <div className="pn-per" id="filmes"><h2>Dia a dia</h2>
        <div className="pn-sw" role="group" aria-label="Período">{([7, 14, 30] as const).map(p => <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)}>{p} dias</button>)}</div>
      </div>
      <Atraso bloco={dias} />
      {janela.length > 0 ? <div className="pn-g pn-g2">
        <GraficoNota antes={anterior?.nota} dias={janela} altura={altura} /><GraficoContas antes={anterior?.contas} dias={janela} altura={altura} />
        <GraficoFilmes antes={anterior?.filmes} dias={janela} altura={altura} /><GraficoPagamento antes={anterior?.pagamento} dias={janela} altura={altura} />
      </div> : !dias.falhou && <div className="pn-g pn-g2" aria-busy="true">{[0, 1, 2, 3].map(i => <div className="pn-bl" key={i}><Esqueleto alto={270} /></div>)}</div>}

      <div className="pn-g pn-g2" id="visitas">
        <Cartao titulo="De onde vêm as pessoas" nota="Pessoas de país que compra, 7 dias" bloco={visitas} esqueleto={170}>{visitas.dados && <Barras linhas={visitas.dados.origens} />}</Cartao>
        <Cartao titulo="De que país" nota="Pessoas de país que compra, 7 dias" bloco={visitas} esqueleto={170}>{visitas.dados && <Barras linhas={visitas.dados.paises} />}</Cartao>
      </div>

      <div className="pn-g pn-g3 pn-fim">
        <Cartao id="pessoas" titulo="Quem chegou por último" nota="País que compra. Toque para abrir a pessoa" bloco={pessoas} esqueleto={380}>{pessoas.dados && <Tabela pessoas={pessoas.dados.pessoas} />}</Cartao>
        <Cartao id="mudancas" titulo="O que mudou no site" nota="Para ver se o número mexeu depois" bloco={mudancas} esqueleto={260}>
          {mudancas.dados && <ul className="pn-mu">{mudancas.dados.mudancas.map(m => <li key={m.em}><time dateTime={m.em}>{data(m.em)}<br />{hora(m.em)}</time><div><b>{m.titulo}</b><span>{m.frase}</span></div></li>)}</ul>}
        </Cartao>
      </div>
    </div></main>
  )
}

/** Número ainda não lido: esqueleto enquanto lê, N/D depois que falhou. Nunca zero. */
function Vazio({ bloco }: { bloco: EstadoDoBloco<unknown> }) {
  return bloco.falhou ? <>N/D</> : <Esqueleto alto={40} largo="88px" />
}
