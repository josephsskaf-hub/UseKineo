'use client'

// KINEO-ADMIN-LIVE-2026-08-19 — "quem está no site AGORA", no topo da tela CEO.
// Pedido do fundador depois do caso wongzeehern (SG, veio do ChatGPT, foi ao
// checkout em 2 min e hesitou): ele quer ver a pessoa quente ENQUANTO ela está
// online, com e-mail ao lado e o que ela testou, pra mandar o e-mail na hora.
//
// Auto-refresh de 60s, somente com a aba visível. E-mail é clicável: abre o Gmail com assunto já
// escrito conforme o CALOR do visitante — 🚨 no checkout ganha um assunto
// diferente de quem só está navegando.
import { useLiveNow } from '@/components/admin/LiveNowData'
import VisitJourneyDetails from './admin/VisitJourneyDetails'
import { finalPaths } from '@/lib/admin/visitJourney'
import type { LiveData, LiveVisitor } from '@/app/api/admin/live/route'
import { EmailBotao, PessoaLink } from '@/components/admin/PessoaLink' // KINEO-ADMIN-PESSOA-1910
import { NumerosDaEmpresa, UltimosCadastros, useNumerosEmpresa } from '@/components/admin/NumerosEmpresa' // KINEO-ADMIN-NUMEROS-0311
import { PlacarFilmeGratis } from '@/components/admin/PlacarFilmeGratis' // KINEO-PLACAR-FILME-GRATIS-1611
import countryNames from '@/lib/admin/countryNames.pt-BR.json'


function PaisDaVisita({ country }: { country: string | null }) {
  const code = country?.trim().toUpperCase()
  if (!code || !Object.prototype.hasOwnProperty.call(countryNames, code)) {
    return <span>país não identificado</span>
  }
  return (
    <span className="lnp-country">
      <img src={`/admin-flags/${code.toLowerCase()}.svg`} width={20} height={15} alt="" />
      <span>{countryNames[code as keyof typeof countryNames]} <small>{code}</small></span>
    </span>
  )
}

// Assunto por calor: quem está no checkout recebe a pergunta direta; quem só
// navega recebe o convite de ajuda. Copy no padrão da casa (curta, de gente).
function mailtoSubjectFor(v: LiveVisitor): string {
  return v.heat === 3
    ? 'Anything I can fix at checkout?'
    : v.heat === 2
      ? 'Saw you making a video — need a hand?'
      : 'Founder here — anything I can help with?'
}

function heatColor(heat: number): string {
  return heat === 3 ? '#FF8787' : heat === 2 ? '#FFBF58' : '#9AA3B2'
}

// ═══ KINEO-CHECKOUT-HONESTO-2026-10-07 — "Pagamento · 24h" em três linhas ═══════════════════════════════════════════
// O fundador viu "9 checkouts" aqui e 1–2 na Stripe: o número único contava TODO checkout_started, e desde a compra sem
// login isso inclui robô seguindo link e teste da casa. O card só DESENHA o que o servidor calculou e escreveu
// (lib/admin/checkoutHonesto.ts → /api/admin/live): pessoa · robô ou rajada · pagou, a conta que fecha e os avisos.
const LINHA_COR: Record<string, string> = { pessoas: '#FFBF58', robo: '#9AA3B2', pagou: '#5FD4A4' }

export function CheckoutHonestoCard({ loaded, value, cardStyle }: {
  loaded: boolean
  value: LiveData['checkout_honesto']
  cardStyle: React.CSSProperties
}) {
  return (
    <div className="px-3 py-2.5" style={{ ...cardStyle, gridColumn: 'span 2' }} title={value?.cartao.regra}>
      <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--muted2)' }}>Pagamento · 24h</div>
      {!value && (
        <div className="font-black" style={{ fontSize: '1.25rem', color: '#FFBF58' }}>
          —{loaded && <span className="ml-2 text-[10px] font-normal" style={{ color: 'var(--muted2)' }}>não deu para ler agora</span>}
        </div>
      )}
      {value && (
        <>
          {/* KINEO-CARTAO-PAGAMENTO-CLARO-2026-10-09 — dois números grandes lado a lado; robô e teste da casa na linha cinza. */}
          <div className="mt-1 grid grid-cols-2 gap-3">
            {value.cartao.linhas.filter((l) => l.chave !== 'robo').map((l) => (
              <div key={l.chave}>
                <div className="font-black" style={{ fontSize: '1.6rem', lineHeight: 1.1, color: LINHA_COR[l.chave] ?? 'var(--text)' }}>{l.valor.toLocaleString('pt-BR')}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text)' }}>{l.rotulo}</div>
                {l.detalhe && <div style={{ fontSize: '0.66rem', color: 'var(--muted2)' }}>{l.detalhe}</div>}
              </div>
            ))}
          </div>
          <div className="mt-1" style={{ fontSize: '0.66rem', color: 'var(--muted2)' }}>{value.cartao.conta}</div>
          {value.cartao.avisos.map((a) => (
            <div key={a} style={{ fontSize: '0.66rem', color: '#FFBF58' }}>{a}</div>
          ))}
        </>
      )}
    </div>
  )
}

export default function LiveNowPanel({ summaryAlreadyShown = false }: { summaryAlreadyShown?: boolean }) {
  const { data, err } = useLiveNow()
  const numeros = useNumerosEmpresa()

  const CARD: React.CSSProperties = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14 }
  const endings = finalPaths(data?.recentes ?? [])

  return (
    <section className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="inline-block w-2 h-2 rounded-full animate-pulse" style={{ background: '#5FD4A4' }} />
        <h2 className="font-black tracking-tight" style={{ fontSize: '0.88rem', color: 'var(--muted2)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Presença no site
        </h2>
      </div>

      {/* Placar de tráfego: 7 dias · 24h · agora */}
      <div className="grid gap-3 mb-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
        {[
          ...(!summaryAlreadyShown ? [
            ['Sessões brutas · 7 dias', data?.visitors_7d, 'var(--text)'],
            ['Sessões brutas · 24 h', data?.visitors_24h, 'var(--text)'],
            ['Online · 5 min', data?.online_now, 'var(--success)'],
          ] : []),
          ['Signups 24h', data?.signups_24h, '#8DB4FF'],
          ['Videos 24h', data?.videos_24h, '#C4B5FD'],
          // KINEO-CHECKOUT-HONESTO-2026-10-07 — o 'Checkouts 24h' (um número só) saiu daqui: virou o card de três
          // linhas logo abaixo (CheckoutHonestoCard).
        ].map(([label, value, color]) => (
          <div key={label as string} className="px-3 py-2.5" style={CARD}>
            <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--muted2)' }}>{label}</div>
            <div className="font-black" style={{ fontSize: '1.25rem', color: color as string }}>
              {typeof value === 'number' ? value.toLocaleString('en-US') : '—'}
            </div>
          </div>
        ))}
        <CheckoutHonestoCard loaded={data !== null} value={data?.checkout_honesto ?? null} cardStyle={CARD} />
      </div>

      {/* KINEO-PLACAR-FILME-GRATIS-1611 — CEO 16/11: o placar do 1º filme grátis em largura cheia, logo abaixo do tráfego e antes das duas colunas. */}
      <PlacarFilmeGratis />

      {/* KINEO-ADMIN-HIDRATACAO-0212 (CEO): CSS com aspas não pode ser FILHO de <style> — o servidor escapa (&quot;), o cliente não, e o /admin inteiro perdia a hidratação (#425/#418/#423). */}
      <style dangerouslySetInnerHTML={{ __html: `
        .lnp-paineis { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
        .lnp-atividade { container-type: inline-size; }
        .lnp-atividade [data-presence] { --presence: var(--muted2); }
        .lnp-atividade [data-presence="arrival"] { --presence: var(--accent); background: color-mix(in srgb, var(--presence) 8%, var(--card)); }
        .lnp-atividade [data-presence="online"] { --presence: var(--success, #16865a); }
        .lnp-atividade [data-presence] td:first-child { box-shadow: inset 3px 0 var(--presence); }
        .lnp-presence-line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 7px; font-size: 12px; color: var(--muted2); }
        .lnp-presence-badge { color: var(--presence); font-weight: 800; border: 1px solid currentColor; border-radius: 6px; padding: 2px 6px; }
        .lnp-country { display: inline-flex; align-items: baseline; gap: 5px; max-width: 100%; font-size: 0.84rem; color: var(--text); }
        .lnp-country img { align-self: center; flex: none; }
        .lnp-country small { font-size: 0.72rem; color: var(--muted2); }
        .lnp-tabela { width: 100%; table-layout: fixed; }
        .lnp-tabela th, .lnp-tabela td { overflow-wrap: anywhere; vertical-align: top; }
        .lnp-tabela th:nth-child(1) { width: 25%; }
        .lnp-tabela th:nth-child(2) { width: 28%; }
        .lnp-tabela th:nth-child(3) { width: 19%; }
        @container (max-width: 850px) {
          .lnp-tabela, .lnp-tabela tbody { display: block; }
          .lnp-tabela thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
          .lnp-tabela tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .lnp-tabela td:nth-child(-n+3) { grid-column: 1 / -1; }
          .lnp-tabela td[data-label]::before { content: attr(data-label); display: block; color: var(--muted2); font-size: .7rem; font-weight: 600; }
        }
      ` }} />
      <div className="lnp-paineis">
      {/* Lista de quem está online: mais quente primeiro */}
      <div className="lnp-atividade" style={{ ...CARD, padding: 0 }}>
        {err && <div className="px-4 py-6 text-center text-xs" style={{ color: '#FF8787' }}>Could not load live data.</div>}
        {!err && !data && <div className="px-4 py-6 text-center text-xs" style={{ color: 'var(--muted2)' }}>Loading…</div>}
        {endings.length > 0 && <details style={{ padding: '10px 12px', fontSize: 12 }}>
          <summary style={{ cursor: 'pointer' }}>Onde a atividade parou · {endings.reduce((n, [, count]) => n + count, 0)} contas com percurso</summary>
          <p>Últimas páginas observadas por conta com 5 a 30 minutos sem sinal. Uma sessão por conta. A saída pode ter acontecido depois.</p>
          {endings.map(([path, count]) => <div key={path}>{path} · {count}</div>)}
        </details>}
        {data && data.online.length === 0 && (
          <div className="px-4 py-6 text-center text-xs" style={{ color: 'var(--muted2)' }}>
            Nenhuma conta logada deu sinal nos últimos 5 minutos.
          </div>
        )}
        <style>{'.lnp-cel{display:none}@media (max-width:760px){.lnp-cel{display:block}}'}</style>
        {/* KINEO-PAINEL-30MIN-0311 — fundador 03/11: "coloca não só quem está online, mas também quem entrou na última meia hora… menos medo de não pegar alguém na hora". */}
        {data && [
          { chave: 'online', titulo: null as string | null, lista: data.online },
          { chave: 'recentes', titulo: `Na última meia hora, fora os online (${(data.recentes ?? []).length})`, lista: data.recentes ?? [] },
        ].map(({ chave, titulo, lista }) => (
          <div key={chave}>
          {titulo && (
            <div className="font-black uppercase tracking-widest" style={{ fontSize: '0.62rem', color: 'var(--muted2)', padding: '12px 12px 6px', borderTop: chave === 'recentes' && data.online.length > 0 ? '1px solid var(--border)' : undefined }}>{titulo}</div>
          )}
          {titulo && lista.length === 0 && (
            <div className="px-3 pb-3 text-xs" style={{ color: 'var(--muted2)' }}>Ninguém logado passou por aqui nos últimos 30 minutos.</div>
          )}
          {lista.length > 0 && (
          <table className="lnp-tabela text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.04)' }}>
                {['Quem', 'Atividade · 30 min', 'Saldo e no que gastou', 'Vídeos (total)', 'Conta', 'Origem', 'Último sinal'].map((h) => (
                  <th key={h} className="font-black uppercase tracking-widest" style={{ fontSize: '0.58rem', color: 'var(--muted2)', textAlign: 'left', padding: '8px 12px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.map((v) => (
                <tr key={v.user_id} data-presence={chave === 'recentes' ? 'recent' : v.arrival ? 'arrival' : 'online'} style={{ borderTop: '1px solid var(--border)' }}>
                  <td data-label="Quem" style={{ padding: '9px 12px' }}>
                    <div className="lnp-presence-line">
                      <span className="lnp-presence-badge">{chave === 'recentes' ? 'Saiu há pouco' : v.arrival ? 'Chegou agora' : 'Online'}</span>
                      {chave === 'online' && v.arrival && (
                        <span>há {v.arrival.minutesAgo} min{v.arrival.account === 'new' ? ' · Conta nova' : v.arrival.account === 'returning' ? ' · Cliente que voltou' : ''}</span>
                      )}
                    </div>
                    {/* KINEO-ADMIN-PESSOA-1910 — o e-mail abre a TELA DA PESSOA; escrever e-mail virou o ✉ pequeno ao lado. */}
                    {/* KINEO-ADM-PAIS-2810 — fundador 28/10 no celular: o país na frente do e-mail (a coluna From fica fora da tela). */}
                    <PaisDaVisita country={v.country} />{' '}
                    <PessoaLink id={v.user_id} email={v.email} style={{ color: 'var(--accent)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.8rem' }}>
                      {v.email}
                    </PessoaLink>
                    <EmailBotao email={v.email} assunto={mailtoSubjectFor(v)} title="Email this person now" />
                    <VisitJourneyDetails account={v.user_id} journey={v.journey} />
                    {v.name && <span className="ml-2" style={{ color: 'var(--muted2)', fontSize: '0.75rem' }}>{v.name}</span>}
                    {v.is_paid && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase" style={{ background: 'rgba(52,211,153,.12)', color: '#5FD4A4', border: '1px solid rgba(52,211,153,.35)' }}>sub</span>
                    )}
                    {/* KINEO-SELO-AFILIADO-2026-10-08 — cortesia de parceiro usa plano *_trial: não é o trial de $1. */}
                    {v.is_trial && !v.is_courtesy && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase" title="trial de $1 — vira assinante no dia 8" style={{ background: 'rgba(41,151,255,.12)', color: '#7cc0ff', border: '1px solid rgba(41,151,255,.35)' }}>trial $1</span>
                    )}
                    {v.is_affiliate && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase" title="parceiro do programa de afiliados (código de afiliado ou cortesia de parceiro)" style={{ background: 'rgba(167,139,250,.12)', color: '#C4B5FD', border: '1px solid rgba(167,139,250,.35)' }}>afiliado</span>
                    )}
                    {v.is_courtesy && !v.is_affiliate && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase" title="cortesia ativa que não é de parceiro (cliente, revisor)" style={{ background: 'rgba(255,255,255,.06)', color: 'var(--muted2)', border: '1px solid var(--border)' }}>cortesia</span>
                    )}
                  </td>
                  <td data-label="Atividade · 30 min" style={{ padding: '9px 12px', color: heatColor(v.heat), fontSize: '0.78rem' }}>
                    {v.did.join(' · ')}
                    {/* KINEO-LIVE-V2-2026-08-19 — o selo que explica o caso que
                        o fundador nao conseguiu ler: credito gasto e ZERO
                        video. O credito sai quando a geracao COMECA; o video
                        so existe quando ela TERMINA. Entre os dois, isto. */}
                    {v.rendering && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase"
                        style={{ background: 'rgba(251,191,36,.14)', color: '#FFBF58', border: '1px solid rgba(251,191,36,.35)' }}>
                        rendering
                      </span>
                    )}
                    {/* KINEO-PAINEL-FILME-EM-VOO-0311 — fundador 03/11: "deixa mais claro qual é o filme que está renderizando". */}
                    {v.renderingFilm && (
                      <div style={{ marginTop: 4, color: 'var(--text)', fontWeight: 600, whiteSpace: 'normal', maxWidth: 340 }}>{v.renderingFilm}</div>
                    )}
                    {v.failed > 0 && (
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-black uppercase"
                        title="Geracoes que falharam — dor, nao uso"
                        style={{ background: 'rgba(248,113,113,.12)', color: '#FF8787', border: '1px solid rgba(248,113,113,.35)' }}>
                        {v.failed} failed
                      </span>
                    )}
                  </td>
                  <td data-label="Saldo e no que gastou" style={{ padding: '9px 12px', color: (v.credits ?? 0) <= 5 ? '#FB923C' : 'var(--text)', fontSize: '0.8rem' }}>
                    <span style={{ fontWeight: 700 }}>{v.credits ?? '—'}{v.credits !== null && v.credits !== undefined ? ' cr' : ''}</span>
                    {/* KINEO-LEDGER-2026-08-25 (fundador: "não entendo como o
                        cara pode ter 46") — a equação inteira do saldo, de
                        fontes reais: trial + bônus + compras + estorno − gastos.
                        Se não bater com o saldo, a diferença ganha ⚠ em vez de
                        fingir que fecha. Substitui o rótulo antigo do trial,
                        que contava só um pedaço da história. */}
                    {v.ledger && (
                      <span style={{ color: 'var(--muted2)', fontSize: '0.7rem', marginLeft: 6 }}>{v.ledger}</span>
                    )}
                    {v.ledgerGap !== 0 && (
                      <span
                        title="saldo real menos o que as fontes explicam — furo de dados a investigar (ex.: créditos de plano mensal ainda não entram no razão)"
                        style={{ color: '#FF8787', fontSize: '0.7rem', marginLeft: 6, fontWeight: 800 }}>
                        ⚠ {v.ledgerGap > 0 ? '+' : ''}{v.ledgerGap} sem origem
                      </span>
                    )}
                    {/* KINEO-RAZAO-ASSINANTE-2026-09-17 — falta de registro não é furo: vem em cinza, com o motivo. */}
                    {v.ledgerNote && (
                      <span title="a compra é anterior ao registro de crédito no evento (17/09); o saldo está certo, só a equação não tem a parcela" style={{ color: 'var(--muted2)', fontSize: '0.68rem', marginLeft: 6 }}>
                        · {v.ledgerNote}
                      </span>
                    )}
                    {!v.ledger && v.creditsUsedLabel && (
                      <span style={{ color: 'var(--muted2)', fontSize: '0.7rem', marginLeft: 6 }}>{v.creditsUsedLabel}</span>
                    )}
                    {/* KINEO-LIVE-V3-2026-08-19 — o extrato: EM QUÊ os créditos
                        foram hoje. Era a pergunta que o fundador não conseguia
                        responder olhando a tela. */}
                    {v.spentOn && (
                      <div style={{ color: '#C4B5FD', fontSize: '0.68rem', marginTop: 2 }}>{v.spentOn}</div>
                    )}
                  </td>
                  <td data-label="Vídeos (total)" style={{ padding: '9px 12px', color: 'var(--text)', fontSize: '0.8rem' }}>{v.videos}</td>
                  <td data-label="Conta" style={{ padding: '9px 12px', color: 'var(--muted2)', fontSize: '0.75rem' }}>
                    {v.hoursOld < 1 ? 'novo' : v.hoursOld < 48 ? `${v.hoursOld}h` : `${Math.round(v.hoursOld / 24)}d`}
                  </td>
                  <td data-label="Origem" style={{ padding: '9px 12px', color: 'var(--muted2)', fontSize: '0.75rem' }}>
                    <PaisDaVisita country={v.country} />{v.source ? ` · ${v.source}` : ''}
                  </td>
                  <td data-label="Último sinal" style={{ padding: '9px 12px', color: 'var(--muted2)', fontSize: '0.75rem' }}>
                    {v.minutes_ago === 0 ? 'Agora' : `Há ${v.minutes_ago} min`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
          </div>
        ))}
      </div>
      <p className="text-[10px] mt-2" style={{ color: 'var(--muted2)' }}>
        Chegou agora = início de sessão observado há até 2 min. Online = atividade de conta logada nos últimos 5 min. Saiu há pouco = último sinal entre 5 e 30 min. Atualiza a cada 60 s com a aba visível.
        {' '}<b>rendering</b> = geração em voo: o crédito já saiu, o vídeo ainda não existe — é isso que explica &quot;crédito gasto, zero vídeo&quot;.
      </p>
      <div style={{ minWidth: 0 }}>
        <NumerosDaEmpresa dados={numeros.dados} erro={numeros.erro} />
      </div>
      <div style={{ minWidth: 0 }}>
        <UltimosCadastros dados={numeros.dados} erro={numeros.erro} />
      </div>
      </div>
    </section>
  )
}
