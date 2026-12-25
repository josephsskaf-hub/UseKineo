'use client'

import Link from 'next/link'
import { useNaLingua } from '@/components/NaLingua'
import FilmeDaCena from '@/components/seo/FilmeDaCena'

/** Endereço que não existe: uma cena, o que houve e os caminhos de volta. */
export default function NaoExiste() {
  const naLingua = useNaLingua()
  return <section className="cena-abre">
    <FilmeDaCena nome="astronauta" primeira />
    {naLingua(<h1>This scene didn’t make the final cut.</h1>)}
    {naLingua(<p className="cena-lead">The page you’re looking for doesn’t exist — but your next film does.</p>)}
    {naLingua(<div className="cena-acoes">
      <Link href="/create/film" className="cena-vai">Create a film</Link>
      <Link href="/" className="cena-vidro">Back home</Link>
    </div>)}
    {naLingua(<div className="cena-links">
      <Link href="/made-with-kineo">Made with Kineo</Link>
      <Link href="/pricing">Pricing</Link>
      <Link href="/support">Help</Link>
    </div>)}
  </section>
}
