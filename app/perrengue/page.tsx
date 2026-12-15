import type { Metadata } from 'next'
import KineoBolt from '@/components/KineoBolt'
import { BRAND_URL } from '@/lib/brandIdentity'
import { perrengueSocial } from '@/lib/seo/socialCards'
import Scenes from './Scenes'
import './perrengue.css'

export const metadata: Metadata = {
  title: { absolute: 'Seu perrengue daria um filme? | Kineo' },
  description: 'Veja três cenas feitas com IA na Kineo e transforme a sua história em filme ou desenho.',
  alternates: { canonical: BRAND_URL + '/perrengue' },
  ...perrengueSocial,
}

export default function PerrenguePage() {
  return <main lang="pt-BR" className="prg">
    <div className="prg-inner">
      <nav aria-label="Kineo">
        <a className="prg-brand" href="/" aria-label="Kineo, início"><KineoBolt size="0.92em" style={{color: '#ffb157'}} />Kineo</a>
        <a href="/pricing">Ver planos ↗</a>
      </nav>
      <div className="prg-stage">
        <div className="prg-copy">
          <span className="prg-label">Curtas com IA</span>
          <h1>Seu perrengue<br/><em>daria um filme?</em></h1>
          <p>Conta o que aconteceu. A Kineo transforma a sua história em filme ou desenho.</p>
          <div className="prg-actions">
            <a className="prg-go" href="/create/film?intent_campaign=perrengue&language=pt">Criar meu filme <span aria-hidden="true">→</span></a>
            <a href="/create/cartoon?intent_campaign=perrengue&character=fynn">Criar desenho</a>
          </div>
          <small>Abrir o editor não gasta créditos.</small>
        </div>
        <Scenes />
      </div>
    </div>
  </main>
}
