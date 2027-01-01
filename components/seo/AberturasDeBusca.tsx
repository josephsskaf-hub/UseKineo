'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import TextToVideoIntentForm from '@/app/text-to-video-shorts/TextToVideoIntentForm'
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import AberturaDaPagina, { type AberturaDeBusca } from './AberturaDaPagina'
import { SERIES_DA_ABERTURA } from '@/lib/seo/serieDaAbertura'
import { ScriptToggle } from './ScriptEntry'
import ArrivalIdeaForm from './ArrivalIdeaForm'

// A primeira tela da home em cada página de busca, ligada à caixa que a página já tinha. Ficam num arquivo só delas para o palco
// da home não ir no pacote das outras páginas que usam as mesmas caixas.

/** Um tema por vez: /how-much-do-youtube-shorts-pay. */
export function AberturaDeTema({ tela, ...form }: { tela: AberturaDeBusca } & Omit<NonNullable<ComponentProps<typeof TopicGeneratorForm>>, 'desenha'>) {
  return <TopicGeneratorForm {...form} desenha={caixa => <AberturaDaPagina {...tela} caixa={caixa} />} />
}

/** As páginas de "quanto paga" e as de comparação: o título, a resposta curta da pergunta e três ideias prontas que saem dela. O resto da página não muda. */
export function AberturaComSerie({ titulo, resposta, serie, campanha, ancora, variante, starter }: {
  titulo: string
  resposta: string
  serie: NonNullable<AberturaDeBusca['serie']>
  campanha: string
  ancora: string
  variante?: string
  starter?: AberturaDeBusca['starter']
}) {
  const tituloId = ancora + '-title'
  return <AberturaDeTema
    tela={{ topo: <><h1 id={tituloId}>{titulo}</h1><p className="cena-lead">{resposta}</p></>, tituloId, serie, starter }}
    initialTopic={starter && (starter.niches?.[0].idea ?? SERIES_DA_ABERTURA[serie][0].frase)}
    formId={ancora} campaign={campanha} source={campanha} placement="home_stage_2512"
    scriptMode="ai" preserveHandoffForSignedIn analyticsVariant={variante} examples={[]}
    copy={{ label: 'Make your Short from one sentence', placeholder: '', submit: '', examplesLabel: '', note: '' }}
  />
}

/** Tema ou roteiro pronto: /cheapest-ai-shorts-maker. */
export function AberturaDeTemaOuRoteiro({ tela, ...form }: { tela: AberturaDeBusca } & Omit<ComponentProps<typeof TextToVideoIntentForm>, 'desenha'>) {
  return <TextToVideoIntentForm {...form} desenha={(caixa, modo) => <AberturaDaPagina {...tela} caixa={naTela => ({ ...caixa(naTela, modo.roteiro), controles: <ScriptToggle active={modo.roteiro} toggle={modo.troca} /> })} />} />
}

/** Direto ao editor de filme: /ai-video-generator/for/text-to-video. */
export function AberturaDoFilme({ tela, regionalOffer, ...form }: { tela: AberturaDeBusca; regionalOffer?: boolean } & Omit<ComponentProps<typeof ArrivalIdeaForm>, 'desenha'>) {
  const [eligible, setEligible] = useState<boolean>()
  useEffect(() => {
    if (!regionalOffer) return
    const controller = new AbortController()
    void fetch('/api/geo', { cache: 'no-store', signal: controller.signal })
      .then(res => res.ok ? res.json() : null)
      .then(geo => { if (!controller.signal.aborted) setEligible(geo?.first_film_country_eligible === true) })
      .catch(() => { if (!controller.signal.aborted) setEligible(false) })
    return () => controller.abort()
  }, [regionalOffer])
  return <ArrivalIdeaForm {...form} desenha={(caixa, modo) => <AberturaDaPagina {...tela} caixa={naTela => ({
    ...caixa(naTela), gratis: regionalOffer ? eligible : undefined,
    controles: <ScriptToggle active={modo.roteiro} toggle={modo.troca} />,
  })} />} />
}
