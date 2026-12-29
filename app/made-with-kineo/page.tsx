// Made with Kineo: a mesma linguagem da home. Em cima, os filmes da casa (components/vitrine, lista em lib/home/vitrineKineo.ts).
// No fim, fechado, o que a página já dizia e os filmes que os donos escolheram mostrar (KINEO-VITRINE-FILMES-2610: só com
// consentimento, lidos a cada visita). As páginas de cada filme, /pt e /es seguem em components/MadeWithKineo.tsx.
import Link from 'next/link'
import { showcaseMetadata, showcasePageNumber } from '@/components/MadeWithKineo'
import Sobre from '@/components/homeZero/Sobre'
import TopoZero from '@/components/homeZero/TopoZero'
import RotuloDaVitrine from '@/components/vitrine/Rotulo'
import Vitrine from '@/components/vitrine/Vitrine'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { FILEIRAS_DA_VITRINE, PAREDE_DA_VITRINE } from '@/lib/home/vitrineKineo'
import { createEntryForContentHref } from '@/lib/create/entry'
import { showcasePath } from '@/lib/madeWithKineo'
import { SHOWCASE_COPY, showcaseCreateHref, showcaseProductionLine } from '@/lib/madeWithKineoCopy'
import { getShowcaseFilms } from '@/lib/madeWithKineoServer'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const metadata = {
  ...showcaseMetadata('en'),
  description: 'AI clips, images and narrated films made with Kineo. Pick one and make your own in the same style.',
}

export default async function Page({ searchParams }: { searchParams: { page?: string | string[] } }) {
  const page = showcasePageNumber(searchParams.page)
  const [{ data: { user } }, { films, hasNext }] = await Promise.all([createClient().auth.getUser(), getShowcaseFilms(page)])
  const signedIn = Boolean(user)
  const copy = SHOWCASE_COPY.en
  return (
    <main className="klp edition-palette edition-home vit" data-made-with-kineo="">
      <TopoZero signedIn={signedIn} atual="/made-with-kineo" cadastro="/signup?utm_source=made_with_kineo" />
      <Vitrine signedIn={signedIn} />
      <HouseVideoSchema src={PAREDE_DA_VITRINE[FILEIRAS_DA_VITRINE[1][0]]?.trecho} />
      <Sobre titulo={<RotuloDaVitrine>About these films</RotuloDaVitrine>} resumo={<RotuloDaVitrine>Real renders from the Kineo team</RotuloDaVitrine>}>
        <div className="vt-sobre">
          <p><RotuloDaVitrine formatos>Clips, effects, images and narrated films. Tap one to make yours in the same style.</RotuloDaVitrine></p>
          <section id="shared" aria-labelledby="mwk-shared-title" className="vt-sobre" style={{ padding: 0 }}>
            <h2 id="mwk-shared-title"><RotuloDaVitrine>Films shared by their creators</RotuloDaVitrine></h2>
            <p><RotuloDaVitrine>{copy.intro}</RotuloDaVitrine></p>
            <p className="vt-linguas">{(['en', 'pt', 'es'] as const).map(lang => <Link key={lang} href={showcasePath(lang)} hrefLang={lang} lang={lang} aria-current={lang === 'en' ? 'page' : undefined}>{lang.toUpperCase()}</Link>)}</p>
            {films.length ? (
              <div className="vt-divididos" lang="en">
                {films.map(film => (
                  <article key={film.slug}>
                    <video src={film.playbackUrl} poster={film.posterUrl ?? film.thumbnailUrl} width={360} height={640} style={{ height: 'auto' }} {...{ loading: 'lazy' }} controls playsInline preload="none" aria-label={film.title} />
                    <h3><Link href={showcasePath('en', film.slug)}>{film.title}</Link></h3>
                    <p>{copy.topic}: {film.theme}</p>
                    <p>{film.engine ?? copy.unknown}{film.isInternal ? ` · ${copy.internal}` : ''} · {showcaseProductionLine(film, 'en')}</p>
                    <Link href={createEntryForContentHref('film', showcaseCreateHref('en'), '/studio?utm_source=made_with_kineo&utm_medium=showcase&utm_campaign=vitrine_filmes_2610', signedIn)}>{copy.cta}</Link>
                  </article>
                ))}
              </div>
            ) : (
              <div><h3><RotuloDaVitrine>{copy.empty}</RotuloDaVitrine></h3><p><RotuloDaVitrine>{copy.emptyDetail}</RotuloDaVitrine></p></div>
            )}
            <div role="navigation" aria-label="Pagination" className="vt-linguas">
              {page > 1 ? <Link href={`${showcasePath('en')}?page=${page - 1}`}>← {copy.previous}</Link> : null}
              {hasNext ? <Link href={`${showcasePath('en')}?page=${page + 1}`}>{copy.next} →</Link> : null}
            </div>
            <p><RotuloDaVitrine>{copy.consent}</RotuloDaVitrine></p>
          </section>
        </div>
      </Sobre>
    </main>
  )
}
