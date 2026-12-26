'use client'

// O tamanho do filme, em três toques. O mesmo seletor na home e na página de preços: quem chama guarda a escolha e dá a roupa.
import { trackEvent } from '@/lib/analytics'
import { TAMANHOS_DO_FILME, TAMANHO_ESCOLHIDO_EVENTO, creditosPorFilme, type TamanhoDoFilme } from '@/lib/contaDeFilmes'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612

/** O que é um filme desta conta: segundos e créditos, sempre juntos do número grande. */
export function CadaFilme({ filmes, segundos }: { filmes: number; segundos: TamanhoDoFilme }) {
  const t = useTextoZero()
  const regra = useRegraDaCompra()
  return <small>{t(filmes === 1 ? '{s} seconds, {n} credits' : '{s} seconds, {n} credits each').replace('{s} ', `${segundos}\u00a0`).replace('{n} ', `${creditosPorFilme(segundos, regra)}\u00a0`)}</small>
}

export default function SeletorDeTamanho({ valor, muda, onde, classe }: { valor: TamanhoDoFilme; muda: (segundos: TamanhoDoFilme) => void; onde: 'home' | 'pricing'; classe: string }) {
  const t = useTextoZero()
  function escolhe(segundos: TamanhoDoFilme) {
    if (segundos === valor) return
    muda(segundos)
    void trackEvent(TAMANHO_ESCOLHIDO_EVENTO, { seconds: segundos, surface: onde })
  }
  return <div className={classe} data-film-length={valor}>
    <span aria-hidden="true">{t('Film length')}</span>
    <div role="group" aria-label={t('Film length')}>
      {TAMANHOS_DO_FILME.map(s => <button type="button" key={s} aria-pressed={s === valor} onClick={() => escolhe(s)}>{t('{s} s').replace('{s} ', `${s}\u00a0`)}</button>)}
    </div>
  </div>
}
