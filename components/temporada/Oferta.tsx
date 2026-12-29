'use client'

import { useMensagem } from '@/components/Maestro2912'

// TEMPORADA-2612 — a oferta da temporada nas três portas. O preço vai escrito nela, e quem o vê é contado (lib/temporada2612/viu). O toque leva a história da pessoa para a página da
// temporada; nada é escrito, filmado nem cobrado aqui.
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { descansar, lerOferta, minhaVez, type Lugar, type Oferta } from '@/lib/temporada2612/portas'
import { contarPreco, VER_MS } from '@/lib/temporada2612/viu'
import { PRECO_INTEIRO, useNaTela } from './naTela'
import { useTexto } from './texto'
import './oferta.css'

export default function OfertaDaTemporada({ conta, lugar, oferta, senao = null }: { conta: string; lugar: Lugar; oferta: Oferta; /** O que este espaço mostra quando não é a vez da temporada. */ senao?: ReactNode }) {
  const t = useTexto(), router = useRouter()
  const [vez, setVez] = useState<boolean | null>(null), [indo, setIndo] = useState(false)
  useEffect(() => { setVez(minhaVez(conta, lugar)) }, [conta, lugar])
  const [escrito, setEscrito] = useState<HTMLElement | null>(null), naTela = useNaTela(escrito, PRECO_INTEIRO), { episodios, historia } = oferta, filme = Boolean(historia)
  useEffect(() => { if (!vez || !naTela) return; const x = setTimeout(() => contarPreco(conta, { onde: lugar, episodios, historia: null, piloto: 'none', filme }), VER_MS); return () => clearTimeout(x) }, [vez, naTela, conta, lugar, episodios, filme])
  const mostrar = useMensagem('convite', lugar === 'plans' && !!vez)
  if (lugar === 'plans' && !mostrar) return null
  if (!vez) return vez === null ? null : <>{senao}</>
  const n = String(episodios), com = (en: string) => t(en).replace('{n}', n)
  /** A frase com o preço dentro: o que se mede é o preço na tela, não a frase. */
  const comPreco = (en: string) => { const [antes, depois = ''] = com(en).split('{price}'); return <>{antes}<b ref={setEscrito}>{oferta.preco.texto}</b>{depois}</> }
  async function abrir() {
    if (indo) return
    setIndo(true)
    void trackEvent('season_door_clicked', { place: lugar, own_story: filme, same_character: historia?.mesmo === true })
    if (historia) {
      const [{ guardarRascunho, intactoDaPorta, rascunhoGuardado }, { lerEscolhas }] = await Promise.all([import('@/lib/temporada2612/rascunho'), import('@/lib/temporada2612/regras')])
      const ja = rascunhoGuardado(conta)
      // O que ela já tem começado não se perde: nem a temporada escrita, nem a ideia que ela mesma digitou.
      if (!ja?.temporada && !ja?.escrevendo && (!ja?.ideia.trim() || intactoDaPorta(ja))) {
        const daPorta = { ideia: historia.ideia, escolhas: lerEscolhas({ lingua: historia.lingua, visual: historia.visual, ...(historia.filme ? { filme: historia.filme } : {}) }) }
        guardarRascunho(conta, { ...daPorta, temporada: null, feitaCom: null, daPorta })
      }
    }
    descansar(conta)
    router.push('/create/series')
  }
  const fechar = () => { descansar(conta); setVez(false); void trackEvent('season_door_closed', { place: lugar }) }
  const dados = { 'data-temporada-porta': lugar, 'data-mesmo': historia?.mesmo || undefined }
  if (lugar === 'box') return <p className="to-caixa" {...dados}>
    <button type="button" disabled={indo} onClick={() => void abrir()}>{t('Make it a season')}</button>
    <span>{comPreco(historia?.mesmo ? '{n} new episodes with the same character · {price}, one payment' : '{n} new episodes · {price}, one payment')}</span>
  </p>
  if (lugar === 'plans') return <aside className="to-planos" {...dados}>
    <p><strong>{t('Just one story?')}</strong> {comPreco('A season of {n} episodes is {price}, one payment.')}</p>
    <button type="button" disabled={indo} onClick={() => void abrir()}>{t('See seasons')}</button>
  </aside>
  return <aside className="to-library" {...dados}>
    <div><h2>{t('Your story can be a season')}</h2>
      <p>{com(historia?.mesmo ? '{n} new episodes, 30 seconds each, with the same character as your film.' : '{n} new episodes, 30 seconds each, with one cast from start to end.')}</p></div>
    <div><button type="button" className="la-claro" disabled={indo} onClick={() => void abrir()}>{t('Write my season')}</button>
      <small>{comPreco('Free to read. {price} to film all {n}, one payment.')}</small></div>
    <button type="button" className="to-fecha" aria-label={t('Not now')} title={t('Not now')} onClick={fechar}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
  </aside>
}

/** Para as telas que não têm a oferta à mão. Sem resposta, ou com a de outra conta, nada aparece. */
export function OfertaBuscada({ conta, lugar, senao = null }: { conta: string; lugar: Exclude<Lugar, 'box'>; senao?: ReactNode }) {
  const [lida, setLida] = useState<{ conta: string; oferta: Oferta | null } | null>(null)
  useEffect(() => {
    const c = new AbortController()
    fetch('/api/temporada/oferta?place=' + lugar, { signal: c.signal, cache: 'no-store', credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(d => { setLida({ conta, oferta: d?.dono === conta ? lerOferta(d.oferta) : null }) }).catch(() => { if (!c.signal.aborted) setLida({ conta, oferta: null }) })
    return () => c.abort()
  }, [conta, lugar])
  // Uma oferta por vez: até a resposta chegar, nenhuma das duas aparece para depois trocar.
  if (lida?.conta !== conta) return null
  return lida.oferta ? <OfertaDaTemporada conta={conta} lugar={lugar} oferta={lida.oferta} senao={senao} /> : <>{senao}</>
}
