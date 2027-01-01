'use client'

import { useEffect, useState } from 'react'
import { call, message } from '../api'
import { rules } from '@/lib/perrengue/offer'
import '../perrengue.css'
import '../offer.css'

type Entry = { id: string; text: string; name: string; chosen: boolean }
export default function Selection() {
  const [stories, set] = useState<Entry[]>([])
  const [busy, wait] = useState(true)
  const [error, report] = useState('')
  async function read(id?: string) {
    wait(true)
    report('')
    try {
      set((await call(id ? 'choose' : 'list', { invite: location.hash.slice(1), id })).stories)
    } catch (err) { report(message(err)) }
    finally { wait(false) }
  }
  useEffect(() => { void read() }, [])
  const chosen = stories.filter(s => s.chosen).length
  return <main lang="pt-BR" className="prg br"><div className="br-list">
    <span className="prg-label">Seleção do parceiro</span>
    <h1>Perrengues <em>de hoje</em></h1>
    <p>{chosen} de {rules.picks} escolhidos · Horário de Brasília</p>
    <button disabled={busy} onClick={() => read()}>Atualizar</button>
    {error && <p role="alert">{error}</p>}
    {!busy && !error && !stories.length && <p>Ainda não chegou nenhuma história.</p>}
    {stories.map(s => <article key={s.id}><strong>{s.name}</strong><p>{s.text}</p>
      <button className="prg-go" disabled={busy || s.chosen || chosen >= rules.picks} onClick={() => read(s.id)}>
        {s.chosen ? 'Escolhido ✓' : 'Escolher'}
      </button></article>)}
  </div></main>
}
