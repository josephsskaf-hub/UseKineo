import Link from 'next/link'

export type LinhaDeCusto = { segundos: number; creditos: number }

/** O que gasta. Os números chegam prontos do catálogo do conector, nunca digitados aqui. */
export default function Custo({ linhas, planos }: { linhas: readonly LinhaDeCusto[]; planos: string }) {
  return <section id="credits" className="cnx-custo" aria-labelledby="cnx-custo-titulo">
    <h2 id="cnx-custo-titulo">You see the cost first.</h2>
    <dl>{linhas.map(l => <div key={l.segundos}>
      <dt>{l.segundos}-second film</dt>
      <dd><small>from</small> <b>{l.creditos}</b> <small>credits</small></dd>
    </div>)}</dl>
    <div className="cnx-pe">
      <p>Adding Kineo is free. A film uses the credits in your Kineo account, the same as on the site. Without enough credits nothing is charged, and you get a link to the plans.</p>
      <Link className="cnx-vidro" href={planos}>See plans</Link>
    </div>
  </section>
}
