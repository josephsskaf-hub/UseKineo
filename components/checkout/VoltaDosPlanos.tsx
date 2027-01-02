'use client'

// VOLTA-DOS-PLANOS-2512 — a tela de quem abriu o pagamento de um plano e voltou. Só desenha: preço, cobrança e cliques chegam decididos por app/checkout/cancelled/page.tsx.
import SegundoNaVolta0201 from '@/components/checkout/SegundoNaVolta0201'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { CadaFilme } from '@/components/homeZero/TamanhoDoFilme'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useNaLingua } from '@/components/NaLingua'
import { trackEvent } from '@/lib/analytics'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { MONEY_BACK_GUARANTEE } from '@/lib/checkoutPricing'
import { TAMANHO_DE_ENTRADA, filmesPorTamanho } from '@/lib/contaDeFilmes'
import { CARD_ENTRY_DRAFT_KEY } from '@/lib/growth/cardEntryResumeDraft'
import type { ProximoFilme } from '@/lib/growth/segundoFilme2512'
import { SEGUNDO_FILME_HREF } from '@/lib/growth/segundoFilme2512'
import { MARCA_DO_PROXIMO_FILME, VOLTA_DOS_PLANOS_EVENTO, ideiaDaVolta2512, voltaDosPlanosCopy } from '@/lib/growth/voltaDosPlanos2512'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import '@/components/pricing/planosEmCartas.css'
import './voltaDosPlanos.css'

export interface VoltaDosPlanosProps {
  tier: string; plano: string; creditos: number; anual: boolean
  /** O servidor ainda não disse as ofertas da conta nem se o filme grátis está de pé: nada na tela que possa mudar depois. */
  esperando: boolean
  /** O que a cobrança pede hoje (null = o servidor não respondeu: sem número) e, se houver primeiro mês com desconto, o preço dos meses seguintes. */
  hoje: string | null; depois: string | null; oferta: string
  dono: string | null
  /** A conta ainda tem o filme grátis: ele vem antes do plano. */
  gratis: { href: string; clicou: () => void } | null
  menor: { nome: string; ir: () => void } | null
  ocupado: boolean; erro: string | null; continuar: () => void; planos: string
}

export default function VoltaDosPlanos(p: VoltaDosPlanosProps) {
  const lingua = useInterfaceLanguage('avisos'), c = voltaDosPlanosCopy(lingua), t = useTextoZero(), naLingua = useNaLingua()
  const [filme, setFilme] = useState<ProximoFilme | null>(null)
  const avisou = useRef(false), gratis = p.gratis !== null
  useEffect(() => {
    let lido: ProximoFilme | null = null
    try { lido = ideiaDaVolta2512(sessionStorage.getItem(MARCA_DO_PROXIMO_FILME), sessionStorage.getItem(CARD_ENTRY_DRAFT_KEY), Date.now(), p.dono) } catch { /* sem armazenamento: a volta sem a ideia */ }
    setFilme(lido)
  }, [p.dono])
  useEffect(() => {
    if (p.esperando || avisou.current) return
    avisou.current = true
    void trackEvent(VOLTA_DOS_PLANOS_EVENTO, { tier: p.tier, billing: p.anual ? 'annual' : 'monthly', free_film: gratis, offer: p.oferta, has_idea: filme !== null })
  }, [p.esperando, p.tier, p.anual, p.oferta, gratis, filme])
  const segundos = filme?.tamanho ?? TAMANHO_DE_ENTRADA, filmes = filmesPorTamanho(p.creditos, segundos, useRegraDaCompra())
  const comprar = <button type="button" className={gratis ? 'vp-calmo' : 'vp-botao'} data-kineo="volta-continuar" disabled={p.ocupado} aria-busy={p.ocupado || undefined} onClick={p.continuar}>{p.ocupado ? c.abrindo : c.ir.replace('{p}', p.plano)}</button>
  const topo = <header className="vp-topo"><Link href="/" aria-label="Kineo"><KineoBrandIcon size={28} />Kineo</Link></header>
  if (p.esperando) return <main className="pc vp" data-kineo="volta-dos-planos" data-volta="esperando" aria-busy="true">{topo}</main>
  return <main className="pc vp" data-kineo="volta-dos-planos" data-volta={gratis ? 'gratis' : filme ? 'ideia' : 'plano'}>
    {topo}
    <div className="vp-meio">
      <section className="vp-historia">
        <h1>{gratis ? c.gratis : filme ? c.proximo : c.plano}</h1>
        {gratis ? <p className="vp-ideia">{c.gratisTexto}</p> : filme ? <p className="vp-ideia" dir="auto">{filme.ideia}</p> : null}
        {p.gratis ? <Link href={p.gratis.href} className="vp-botao" data-kineo="volta-filme-gratis" onClick={p.gratis.clicou}>{c.fazer}</Link> : null}
        {!p.gratis && <SegundoNaVolta0201 surface="cancelled" />}
      </section>
      <section className="vp-plano" aria-labelledby="vp-nome">
        <h2 id="vp-nome">{p.plano}</h2>
        {p.hoje ? <p className="vp-preco"><strong>{p.hoje}</strong> <span>{p.depois ? c.primeiro.replace('{b}', p.depois) : p.anual ? c.ano : c.mes}</span></p> : null}
        <p className="vp-filmes"><b>{filmes}</b> {t(filmes === 1 ? 'film a month' : 'films a month')} <CadaFilme filmes={filmes} segundos={segundos} /></p>
        {comprar}
        {p.erro ? <p className="vp-erro" role="alert">{p.erro}</p> : null}
        <p className="vp-outros">{p.menor && !gratis ? <button type="button" className="vp-link" data-kineo="volta-menor" disabled={p.ocupado} onClick={p.menor.ir}>{c.menor.replace('{p}', p.menor.nome)}{p.anual ? ` · ${t('Monthly')}` : ''}</button> : null}
          <a className="vp-link" data-kineo="volta-planos" href={filme ? SEGUNDO_FILME_HREF + (p.anual ? '&billing=annual' : '') : p.planos}>{c.todos}</a></p>
        {p.anual || gratis ? null : <p className="vp-so">{c.so}</p>}
      </section>
    </div>
    {naLingua(<footer className="vp-pe"><p>{MONEY_BACK_GUARANTEE}</p>
      <nav>{p.dono ? <Link href="/library">Library</Link> : null}<a href="mailto:support@usekineo.com">{c.ajuda}</a></nav></footer>)}
  </main>
}
