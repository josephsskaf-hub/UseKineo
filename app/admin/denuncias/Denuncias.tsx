'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Action, Queue } from '@/lib/admin/contentReports'
import '@/components/admin/painel/painel.css'
import './denuncias.css'

const labels = { remove: 'Tirar do ar', suspend: 'Suspender conta', reactivate: 'Reativar conta', resolve: 'Resolver' }
const reasons = { sexual: 'Conteúdo sexual', minor: 'Proteção de menores', violence: 'Violência', hate: 'Ódio',
  person: 'Uso de imagem', copyright: 'Direitos autorais', other: 'Outro motivo' }

export default function Denuncias({ reports, accounts, prova }: Queue & { prova: string | null }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [choice, setChoice] = useState<{ action: Action; target: string; title: string }>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const open = reports.filter(r => !r.closed).length
  const button = (action: Action, target: string, title: string) =>
    <button type="button" data-action={action} disabled={busy} onClick={() => {
      setChoice({ action, target, title })
      setNotice('')
      dialog.current?.showModal()
    }}>{labels[action]}</button>
  const accountButton = (a: Queue['reports'][number]['owner'], target: string) =>
    a && !a.missing && button(a.suspended ? 'reactivate' : 'suspend', target, 'Conta ' + a.id.slice(0,8))
  return <main className="pn kd"><div className="pn-w">
    <header className="pn-topo"><a className="pn-logo" href="/admin">‹ Kineo</a><span>Administração</span></header>
    <h1>Denúncias <small>{open} em aberto</small></h1>
    <p className="kd-line"><b>Última prova da trava</b> · {prova}</p>
    <p role="status">{notice}</p>
    <div className="kd-grid"><section>
      {!reports.length && <p>Nenhuma denúncia recebida.</p>}
      {reports.map(r => <article key={r.id}>
        {r.url && <video controls playsInline preload="metadata" src={r.url} aria-label={'Filme de ' + r.code} />}
        <div>
          <div className="kd-line"><b>{r.code}</b> · {new Date(r.date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })} · {r.closed ? 'Resolvida' : 'Aberta'}</div>
          <h2>{reasons[r.kind]}</h2>
          {r.details && <p dir="auto">{r.details}</p>}
          {r.owner && <div className="kd-line">Autor · {r.owner.id.slice(0,8)} · {r.owner.country}{r.owner.missing ? ' · Conta indisponível' : r.owner.suspended && ' · Suspensa'}</div>}
          {!r.url && <p>{r.removed ? 'Filme em quarentena' : r.filmId ? 'Filme indisponível' : 'Sem filme vinculado'}</p>}
          {r.pending.length > 0 && <div role="alert" style={{ color: 'var(--alerta)', marginBottom: 14 }}>
            Filme oculto na Kineo. Retirada incompleta.
            {r.pending.map(file => <div key={file.label}>
              <strong>{file.label}</strong> · {file.external
                ? 'O arquivo externo continua acessível a quem já tem o link. Solicite a retirada na origem e confirme o bloqueio.'
                : 'A transferência para o armazenamento privado não foi confirmada. Tente retirar novamente.'}
            </div>)}
          </div>}
          <div className="kd-actions">
            {r.filmId && !r.removed && (!r.pending.length || r.pending.some(file => !file.external)) && r.owner && button('remove', r.id, r.code)}
            {accountButton(r.owner, r.id)}
            {!r.closed && button('resolve', r.id, r.code)}
          </div>
        </div>
      </article>)}
    </section><aside>
      <h2>Recusas graves</h2><p>3 ou mais nas últimas 24 horas</p>
      {!accounts.some(a => a.count) && <p>Nenhuma conta nesse período.</p>}
      {accounts.map(a => <div className="kd-person" key={a.id}>
        <strong>{a.id.slice(0,8)} · {a.country}</strong>
        <p>{a.count ? a.count + ' recusas' : 'Fora do limite de alerta'}{a.missing ? ' · Conta indisponível' : a.suspended && ' · Suspensa'}</p>
        {accountButton(a, a.id)}
      </div>)}
    </aside></div>
    <dialog ref={dialog} aria-labelledby="kd-title" onCancel={e => { if (busy) e.preventDefault() }} onClose={() => setChoice(undefined)}>
      {choice && <form onSubmit={async e => {
        e.preventDefault()
        const reason = String(new FormData(e.currentTarget).get('reason') || '').trim()
        if (!reason || busy) return
        setBusy(true)
        try {
          const result = await fetch('/api/admin/denuncias', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: choice.action, target: choice.target, reason, confirm: true }) })
          if (!result.ok || !(await result.json()).ok) throw new Error()
          setNotice(choice.title + ' · Ação registrada.')
        } catch { setNotice(choice.action === 'remove' ? 'Retirada não confirmada. Confira as pendências na denúncia ' + choice.title + '.' : 'Ação não confirmada. Confira a conta antes de tentar novamente.') }
        finally { dialog.current?.close(); setBusy(false); router.refresh() }
      }}>
        <h2 id="kd-title">{labels[choice.action]}?</h2><p>{choice.title}</p>
        <label>Motivo<textarea name="reason" onInput={e => e.currentTarget.setCustomValidity(e.currentTarget.value.trim() ? '' : 'Informe o motivo.')} required maxLength={500} rows={3} /></label>
        <div className="kd-actions"><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="submit" disabled={busy}>Confirmar</button></div>
      </form>}
    </dialog>
  </div></main>
}
