'use client'

import type { ComponentProps } from 'react'
import TextToVideoIntentForm from '@/app/text-to-video-shorts/TextToVideoIntentForm'
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import AberturaDaPagina, { type AberturaDeBusca } from './AberturaDaPagina'
import ArrivalIdeaForm from './ArrivalIdeaForm'

// A primeira tela da home em cada página de busca, ligada à caixa que a página já tinha. Ficam num arquivo só delas para o palco
// da home não ir no pacote das outras páginas que usam as mesmas caixas.

function Roteiro({ roteiro, troca }: { roteiro: boolean; troca: () => void }) {
  return <button type="button" className="cena-roteiro" onClick={() => { troca(); document.querySelector<HTMLTextAreaElement>('.cena-home textarea')?.focus() }}>{roteiro ? 'Use an idea' : 'Use my script'}</button>
}

/** Um tema por vez: /how-much-do-youtube-shorts-pay. */
export function AberturaDeTema({ tela, ...form }: { tela: AberturaDeBusca } & Omit<NonNullable<ComponentProps<typeof TopicGeneratorForm>>, 'desenha'>) {
  return <TopicGeneratorForm {...form} desenha={caixa => <AberturaDaPagina {...tela} caixa={caixa} />} />
}

/** Tema ou roteiro pronto: /cheapest-ai-shorts-maker. */
export function AberturaDeTemaOuRoteiro({ tela, ...form }: { tela: AberturaDeBusca } & Omit<ComponentProps<typeof TextToVideoIntentForm>, 'desenha'>) {
  return <TextToVideoIntentForm {...form} desenha={(caixa, modo) => <AberturaDaPagina {...tela} caixa={naTela => ({ ...caixa(naTela, modo.roteiro), controles: <Roteiro {...modo} /> })} />} />
}

/** Direto ao editor de filme: /ai-video-generator/for/text-to-video. */
export function AberturaDoFilme({ tela, ...form }: { tela: AberturaDeBusca } & Omit<ComponentProps<typeof ArrivalIdeaForm>, 'desenha'>) {
  return <ArrivalIdeaForm {...form} desenha={(caixa, modo) => <AberturaDaPagina {...tela} caixa={naTela => ({ ...caixa(naTela), controles: <Roteiro {...modo} /> })} />} />
}
