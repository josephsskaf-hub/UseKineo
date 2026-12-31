'use client'

import { useRef, useState } from 'react'

const scenes = [
  { id: 'capybara', title: 'Eu às 3 da manhã', alt: 'Uma capivara dança na grama entre os patos.', idea: 'Falei que ia dormir cedo. Às três da manhã, uma capivara dança no meio do parque enquanto os patos formam uma plateia. Quando o sol nasce, ela finge que estava só alongando.' },
  { id: 'dragaozinho', title: 'A vela', alt: 'O dragãozinho Fynn encara uma vela acesa.', idea: '' },
  { id: 'balao-confete', title: 'Surpresa!', alt: 'Duas amigas se assustam com uma chuva de confetes e caem na risada.', idea: 'Duas amigas ensaiam uma festa surpresa. O balão estoura antes da hora, cobre as duas de confetes e elas caem na risada. A aniversariante abre a porta com uma vassoura na mão.' },
]

export default function Scenes({ utms }: { utms: string }) {
  const [index, select] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const current = index === null ? null : scenes[index]
  return <section className="prg-scenes" aria-label="Três cenas feitas na Kineo">
    <div className="prg-reel">
      {scenes.map((clip, i) => <button key={clip.id} type="button" aria-label={'Assistir a ' + clip.title} onClick={() => {
        select(i)
        dialog.current?.showModal()
      }} style={{ backgroundImage: 'url(/posters/galeria/' + clip.id + '.webp)' }}>
        <span aria-hidden="true" className="prg-play">▶</span>
        <strong>{clip.title}</strong>
      </button>)}
    </div>
    <p>Toque para assistir <span>·</span> Feito na Kineo</p>
    <dialog aria-label={current?.title || 'Assistir'} ref={dialog} onClose={() => select(null)} onClick={e => {
      if (e.target === dialog.current) dialog.current.close()
    }}>
      {current && <div className="prg-view">
        <button type="button" aria-label="Fechar vídeo" onClick={() => dialog.current?.close()}>×</button>
        <video key={current.id} aria-label={current.alt} muted controls playsInline autoPlay loop
          poster={'/posters/galeria/' + current.id + '.webp'} src={'/previews/galeria/' + current.id + '.mp4'} />
        <a className="prg-go" href={(current.idea
          ? '/create/film?' + new URLSearchParams({ intent_campaign: 'perrengue', language: 'pt', prompt: current.idea })
          : '/create/cartoon?intent_campaign=perrengue&character=fynn') + utms}>
          {current.idea ? 'Usar esta ideia' : 'Criar com o Fynn'} <span aria-hidden="true">→</span>
        </a>
      </div>}
    </dialog>
  </section>
}
