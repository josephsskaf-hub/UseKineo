'use client'

// O plano da página de preços como um maço de cartas: uma carta por filme do mês, até o maço ficar cheio, trocando de lugar enquanto a pessoa olha.
// Recebe as mesmas props do PlanValueCard: preço, oferta, moeda, rótulo e clique do botão já chegam decididos pela página.
import Take2Benefit from '@/components/pricing/Take2Benefit'
import { monthlyCredits, planTerms } from '@/lib/billing/planTerms'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { CadaFilme } from '@/components/homeZero/TamanhoDoFilme'
import { useNaLingua } from '@/components/NaLingua'
import { CARTAS, PASTA_DAS_CARTAS as PASTA } from '@/lib/cartasDosPlanos'
import { filmesPorTamanho, type TamanhoDoFilme } from '@/lib/contaDeFilmes'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import type { PlanValueCardProps } from './PlanValueStage'
import { partesDoPreco, PLAN_VALUE_TAGLINES, type PlanValueTier } from './rotulosDoCartao'

/** Onde fica cada carta: a da frente de pé, as outras abrindo em leque para os dois lados. */
function lugar(posto: number, total: number) {
  if (posto === 0) return { giro: 0, x: 0 }
  const lado = posto % 2 ? 1 : -1, volta = Math.ceil(posto / 2), voltas = Math.ceil((total - 1) / 2)
  // O leque inteiro abre sempre o mesmo tanto: com mais filmes as cartas ficam mais juntas, sem invadir o preço nem o plano ao lado.
  return { giro: lado * volta * 17 / voltas, x: lado * volta * 13 / voltas }
}

function Maco({ tier, quantos }: { tier: PlanValueTier; quantos: number }) {
  const t = useTextoZero()
  const palco = useRef<HTMLDivElement>(null)
  const naTela = useEmCena(palco)
  const movimento = useMovimento()
  const { ritmo, filmes } = CARTAS[tier]
  const total = Math.max(1, Math.min(quantos, filmes.length))
  // O plano de um filme mostra uma carta só; as outras esperam escondidas para a troca não piscar vazia.
  const pilha = total === 1 ? filmes.length : total
  const [frente, setFrente] = useState(0)
  const [tocou, setTocou] = useState(false)
  // null: segue a preferência de movimento da pessoa. true ou false: ela apertou o botão.
  const [manual, setManual] = useState<boolean | null>(null)
  useEffect(() => { if (!movimento) setManual(null) }, [movimento])
  const ligado = manual ?? movimento
  const anda = naTela && ligado
  useEffect(() => {
    if (!anda) return
    const relogio = setInterval(() => setFrente(f => f + 1), ritmo)
    return () => clearInterval(relogio)
  }, [anda, ritmo])
  const monta = naTela && (movimento || manual !== null)
  return <div ref={palco} className="pc-maco" data-cartas={total}>
    <div className="pc-leque" aria-hidden="true" onPlayingCapture={() => setTocou(true)}>
      {Array.from({ length: pilha }, (_, i) => {
          const posto = ((i - frente) % pilha + pilha) % pilha
          const { giro, x } = total === 1 ? { giro: 0, x: 0 } : lugar(posto, total)
          // Só a da frente toca. A próxima espera o primeiro quadro da abertura, e a que saiu segura o último quadro até chegar ao fundo.
          return <div className="pc-carta" key={i} data-plan-card={filmes[i]} data-posto={posto} data-saiu={total > 1 && frente > 0 && posto === pilha - 1 || undefined}
            data-vira={total === 1 && frente > 0 && posto === 0 || undefined}
            style={{ zIndex: pilha - posto, '--giro': `${giro}deg`, '--x': `${x}%`, '--luz-da-carta': posto === 0 || total === 1 ? 1 : Math.max(.5, .86 - posto * .045) } as CSSProperties}>
            <Trecho id={filmes[i]} logo={tier === 'starter' && i === 0} capa={`${PASTA}${filmes[i]}.webp`} filme={`${PASTA}${filmes[i]}.mp4`}
              capas={tier === 'starter' ? `/home-zero/vitrine/${filmes[i]}-m.webp 480w, ${PASTA}${filmes[i]}.webp 720w` : undefined}
              tamanhos="(max-width: 860px) 50vw, 240px"
              toca={monta && (posto === 0 || (tocou && posto === 1) || (frente > 0 && posto === pilha - 1))} parado={!anda || posto !== 0} />
          </div>
        })}
    </div>
    <button type="button" className="pc-pausa" data-plan-pause="" aria-label={t(ligado ? 'Pause the films' : 'Play the films')} onClick={() => setManual(!ligado)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ligado ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} /></svg>
    </button>
  </div>
}

export default function PlanoEmCartas(props: PlanValueCardProps & { /** O tamanho escolhido no topo da página. */ segundos: TamanhoDoFilme; /** Plano que a pessoa já tem. */ atual?: boolean; destaque?: boolean; ocupado?: boolean; envioNativo?: string; renewal?: string; filmCost?: number }) {
  const naLingua = useNaLingua()
  const t = useTextoZero()
  const filmes = filmesPorTamanho(props.credits, props.segundos, useRegraDaCompra())
  const terms = props.renewal && planTerms(props.name, props.amount, props.renewal)
  const preco = partesDoPreco(props.amount)
  // Um botão por plano. Fora da entrada direta, a escolha continua registrada antes da compra.
  const formulario = props.envioNativo ? props.cardId + '-post' : undefined
  const comprar = (event: React.MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault()
    if (!props.directBuy && !props.selected) props.onSelect()
    props.onBuy()
  }
  return naLingua(<article className="pc-plano" id={props.cardId} data-tier={props.tier} data-destaque={props.destaque || undefined} data-atual={props.atual || undefined}
    data-requested={props.requested ? 'true' : undefined} aria-labelledby={`${props.cardId}-nome`}>
    <p className="pc-conta" aria-live="polite"><b key={props.segundos}>{filmes}</b><span key={filmes + '/' + props.segundos}>{t(filmes === 1 ? 'film a month' : 'films a month')}
      <CadaFilme filmes={filmes} segundos={props.segundos} /></span></p>
    <Maco tier={props.tier} quantos={filmes} />
    {terms ? <div className="pc-subscription">
      <h2 id={`${props.cardId}-nome`}>{terms.heading}</h2>
      <div className="pc-preco"><strong key={props.amount}>{props.amount}</strong></div>
    </div> : <div className="pc-linha">
      <div className="pc-preco">
        <strong key={props.amount}>{preco ? <><i>{preco.simbolo}</i>{preco.valor}</> : props.amount}</strong>
        {props.was ? <s>{props.was}</s> : null}
      </div>
      <div className="pc-quem">
        <h2 id={`${props.cardId}-nome`}>{props.name}</h2>
      </div>
    </div>}
    <div className="pc-debaixo">
      <p className="pc-per">{terms ? 'today, then ' + props.renewal + '/month' : props.per}</p>
      <p className="pc-creditos">{props.filmCost != null ? monthlyCredits(props.credits, props.filmCost) : t('{n} credits every month.').replace('{n}', String(props.credits))}</p>
    </div>
    <Take2Benefit tier={props.tier} as="p" className="pc-para" />
    {props.paidNotice ? <div className="pc-nota" lang="en">{props.paidNotice}</div> : <>
      {formulario && <form id={formulario} hidden method="post" action={props.envioNativo} />}
      <button type={formulario ? "submit" : "button"} form={formulario} name="checkout_confirm" value="1" className="pc-botao" disabled={props.ctaDisabled || props.atual} aria-busy={props.ocupado || undefined} onClick={comprar}>{props.ctaLabel}</button>
      {props.paypal}
      {props.filmNotice}
    </>}
    {props.save ? <p key={props.amount + (props.was ?? '')} className="pc-economia">{props.save}</p> : null}
    {props.note ? <div className="pc-nota">{props.note}</div> : null}
    {props.extra && !props.paidNotice ? <div className="pc-extra">{props.extra}</div> : null}
    <p className="pc-para">{PLAN_VALUE_TAGLINES[props.tier]}</p>
  </article>)
}

/** O que cada plano traz por escrito. Mora recolhido no fim da página. */
export function PlanoPorEscrito({ planos }: { planos: ReadonlyArray<{ tier: string; name: string; linhas: string[] }> }) {
  const naLingua = useNaLingua()
  return naLingua(<div className="pc-escrito">
    {planos.map(p => <div key={p.tier}>
      <h3>{p.name}</h3>
      <ul>{p.linhas.map(linha => <li key={linha}>{linha}</li>)}<Take2Benefit tier={p.tier} as="li" /></ul>
    </div>)}
  </div>)
}
