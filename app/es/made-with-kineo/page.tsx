import Link from 'next/link'
import { MadeWithKineoGallery, showcaseMetadata, showcasePageNumber } from '@/components/MadeWithKineo'
import styles from '@/app/made-with-kineo/showcase.module.css'
import { capasDaVitrine, DESENHOS, FILMES } from '@/lib/home/vitrineKineo'
import { TEXTO_DA_VITRINE } from '@/lib/home/vitrineTexto'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const metadata = showcaseMetadata('es')

/** Oito filmes da casa que não são largos, com o nome em espanhol (a 1ª coluna de TEXTO_DA_VITRINE), para a página nunca abrir vazia. */
const CASA = [...FILMES.filter(f => !f.larga).slice(0, 6), ...DESENHOS.slice(0, 2)]

export default function Page({ searchParams }: { searchParams: { page?: string | string[] } }) {
  return <MadeWithKineoGallery locale="es" page={showcasePageNumber(searchParams.page)} casa={
    <section aria-label="Ejemplos de Kineo" className={`${styles.grid} ${styles.casa}`}>{CASA.map(f => <Link key={f.id} href={f.kind === 'film' ? '/made-with-kineo#films' : '/made-with-kineo#cartoons'}>
      {/* eslint-disable-next-line @next/next/no-img-element -- capa pronta em dois tamanhos */}
      <img src={f.poster} srcSet={capasDaVitrine(f)} sizes="(max-width: 860px) 46vw, 24vw" alt="" width={720} height={960} loading="lazy" />
      {TEXTO_DA_VITRINE[f.title]?.[0] ?? f.title}
    </Link>)}</section>} />
}
