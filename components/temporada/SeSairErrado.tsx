// TEMPORADA-2612 — o que acontece se um episódio sair errado, ou não sair. É o que a fila faz (lib/temporada2612/fila.ts e season_request_remake_2612), sem prometer prazo nem devolução.
export default function SeSairErrado({ t, pronta = false }: { t: (en: string) => string; /** História pronta: o primeiro episódio já existe. */ pronta?: boolean }) {
  return <details className="tp-errado"><summary>{t('If an episode comes out wrong')}</summary>
    <p>{t('You get one free retake for every 4 episodes. Each episode can be retaken once.')}{pronta && ' ' + t('The first one is already filmed, so it isn’t retaken.')}</p>
    <p>{t('If filming an episode fails, we try up to 3 times. If it still fails, your season goes on hold and our team takes over.')}</p>
    <p>{t('If a retake fails, you keep the original and get that free retake back.')} {t('Free retakes stop if 3 films in one season are made but never arrive.')}</p></details>
}
