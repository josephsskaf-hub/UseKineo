'use client'

import Link from 'next/link'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { capaZero } from '@/lib/home/homeZeroCenas'
import { trackEvent } from '@/lib/analytics'

/** Ninguém tem filme no primeiro dia: a tela diz o que vai morar aqui e leva às duas criações. */
export default function LibraryVazia() {
  const t = useUiCopy()
  const conta = (destino: 'film' | 'cartoon') => () => void trackEvent('library_create_clicked', { tab: 'videos', video_count: 0, placement: 'empty', destination: destino })
  return <section className="la-vazia" aria-label={t('Empty library')}>
    <div>
      <h2>{t('Your screening room is ready')}</h2>
      <p>{t('Your finished films will appear here.')}</p>
      <div className="la-acoes">
        <Link href="/create/film" className="la-vai" onClick={conta('film')}>{t('Create your first film')}</Link>
        <Link href="/create/cartoon" className="la-vidro" onClick={conta('cartoon')}>{t('Create your first cartoon')}</Link>
      </div>
    </div>
    <div className="la-leque" aria-hidden="true">
      {['robo', 'raposinha', 'baleia'].map(nome => (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img key={nome} src={capaZero(nome, true)} alt="" decoding="async" />
      ))}
    </div>
  </section>
}
