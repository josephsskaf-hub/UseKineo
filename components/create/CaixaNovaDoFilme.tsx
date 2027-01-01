'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

import { publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'

// The Film box uses the same Studio draft and generation handoff. More edits optional settings in place.
import { useFilmAdvanced } from './FilmAdvancedSettings'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { useFilmReadyPermission } from '@/components/video/FilmReadyNotice1112'
import CreateTabs from './CreateTabs'
import CreateNavConta from './CreateNavConta'
import CaixaDeCriar, { type ChipDaCaixa, type ExemploDaCaixa } from './CaixaDeCriar'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { SHOWCASE_FILMS, SHOWCASE_ROTATION_FASE1 } from '@/lib/home/twoDoorsShowcase'
import { CREATE_EVENTS, CREATE_EXAMPLES, FILM_IDEA_MAX_CHARS } from '@/lib/create/tabs'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { LINHA_DO_FILME_GRATIS } from '@/lib/growth/filmeGratisNaCaixa'
import { MOTOR_PADRAO, ROTULO_PADRAO, kling4AoVivo, duracoesDoMotor, durationOnSwitch } from '@/lib/create/motorOpcional'
import { KLING4_PAID_COPY } from '@/lib/kling4PaidPresentation'
import { engineDisplayName } from '@/lib/enginePlanGate'
import { CAIXA_NOVA_CONFIANCA_GRATIS, CAIXA_NOVA_CONFIANCA, CAIXA_NOVA_EXEMPLOS_DICA, CAIXA_NOVA_EXEMPLOS_TITULO, CAIXA_NOVA_FOTO_FILME, CAIXA_NOVA_PLACEHOLDER, CAIXA_NOVA_TITULO } from '@/lib/create/caixaNovaTexto'
import '@/app/recreate/recreate.css'
import './create.css'
import './estudio-cinema.css'
import GoogleNoTopo from './GoogleNoTopo' // KINEO-GOOGLE-NO-TOPO-0112
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { CREATE_EDITION_CSS } from '@/components/siteNovo/createEditionStyle'
import FundoDeCinema from './FundoDeCinema' // KINEO-ESTUDIO-PAREDE-0812
import FilmReferencePlayer from './FilmReferencePlayer'
import type { FilmReference } from '@/lib/create/filmReference'

const ICONE = {
  tempo: <svg viewBox="0 0 16 16" width="15" height="15"><circle cx="8" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 5.5v3l2 1.4M6.5 1.5h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  formato: <svg viewBox="0 0 16 16" width="15" height="15"><rect x="4" y="1.5" width="8" height="13" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>,
  voz: <svg viewBox="0 0 16 16" width="15" height="15"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3 8a5 5 0 0 0 10 0M8 13v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  motor: <svg viewBox="0 0 16 16" width="15" height="15"><path d="M8 1.5l1.6 4.2 4.4.3-3.4 2.8 1.1 4.3L8 10.7l-3.7 2.4 1.1-4.3L2 6l4.4-.3z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>,
  mais: <svg viewBox="0 0 16 16" width="15" height="15"><path d="M2 4h7M13 4h1M2 12h1M7 12h7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="11" cy="4" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="5" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>,
}

// KINEO-ATIVACAO-1O-FILME-0112 [dono 01/12: "Foco de hoje: ativação Conta -> 1º Filme (subir de 27,9% para 40%)"]
// 1) Quem tem o 1º filme grátis vê só a ideia e o "First film free": os 5 ajustes ficam atrás de "Advanced options" (fechado), para
//    um toque acidental não trocar o grátis por cobrança. 2) 3 ideias de 1 toque logo abaixo do texto (as mesmas 3 da caixa da home).
// 3) Eventos: ideia tocada e, no Generate, de onde veio o texto (chip, exemplo, link, digitado).
export const ATIVACAO_EVENTO_CHIP = 'create_idea_chip_clicked'
export const ATIVACAO_EVENTO_ORIGEM = 'create_film_text_origin'
export const ATIVACAO_EVENTO_AVANCADO = 'create_advanced_opened'

export function registrarExemplo(vistos: Set<string>, nome: typeof CREATE_EVENTS.exampleFilmShown | typeof CREATE_EVENTS.exampleFilmSound, example: string) {
  const chave = nome + '/' + example
  if (vistos.has(chave)) return
  vistos.add(chave)
  void trackClosedEvent(nome, { example }, '/create/film')
}

// [dono 01/12: "3 nichos diferentes"] — 1 história/mistério viral (a da vitrine), 1 anúncio curto de produto, 1 cena cinematográfica.
// Todas cabem no filme grátis: 15 s, realista, narrador, sem pessoa real nem marca.
// KINEO-HOME-FILMES-REAIS-0812 — a prateleira da home trocou os mistérios por filmes realistas; o mistério do editor continua o Mary Celeste (mesmo item, da lista da fase 1)
const MISTERIO = [...SHOWCASE_FILMS, ...SHOWCASE_ROTATION_FASE1.film].find((f) => f.id === 'mary' && f.idea) ?? SHOWCASE_FILMS.find((f) => Boolean(f.idea))
export const IDEIAS_DE_UM_TOQUE: readonly { id: string; titulo: string; ideia: string }[] = [
  ...(MISTERIO?.idea ? [{ id: 'misterio', titulo: MISTERIO.title, ideia: MISTERIO.idea }] : []),
  // [Gemini, Mesa pedido 14b, 01/12: a caneca com mão e texto é a mais fraca (texto inventado, mão deformada, caneca mudando)]:
  // sem mão, sem gente, sem texto nem logo na caneca.
  { id: 'anuncio', titulo: 'Coffee mug ad', ideia: 'A 15-second product ad for a minimalist matte black ceramic coffee mug with no text or logo, on a dark stone counter. Golden morning sunlight hits the steam rising from dark espresso; crisp slow-motion macro shots, studio commercial lighting, no hands, no people. Calm narrator voice about starting the morning unhurried.' },
  { id: 'cena', titulo: 'Neon rooftop scene', ideia: 'A cinematic night scene: a lone detective in a long coat stands on a rain-soaked rooftop above neon city streets. Slow push-in, thunder in the distance, rain on the camera. One line of narration: "Some cities never sleep. This one never forgets."' },
]
export type OrigemDoTexto = 'chip' | 'exemplo' | 'link' | 'pre_preenchido' | 'digitado'

const linguaCurta =(l: string) => l === 'auto' ? 'Auto voice' : NARRATION_LANGUAGES.find(x => x.code === l)?.native ?? l

export function chipsDoFilme(c: CaixaNaMoldura, advanced: ReturnType<typeof useFilmAdvanced>, t: (v: string) => string = v => v): ChipDaCaixa[] {
  const routeHint = (key: string) => {
    if (key === 'hollywood' && !kling4AoVivo(c.kling4)) return <small>{t('Check Kling availability or choose Standard.')}</small>
    const choices = duracoesDoMotor(key, kling4AoVivo(c.kling4))
    const next = durationOnSwitch(c.duracao, choices)
    if (!next) return null
    return <small className="cx-engine-guide">
      {t(key === MOTOR_PADRAO ? 'Start here for a narrated story' : 'Vertical film with narration')}
      <span>{choices.join(' · ')} s</span>
      {c.motor !== key && <span data-switch-duration={next}>{t(next === c.duracao ? 'Keep this length' : 'Length changes')} · {next === c.duracao ? next : c.duracao+' → '+next} s</span>}
    </small>
  }
  const opcao = (pressed: boolean, rotulo: string, aoClicar: () => void, dado: Record<string, string>) =>
    <button key={rotulo} type="button" className="cx-opcao" aria-pressed={pressed} onClick={aoClicar} {...dado}>{rotulo}</button>
  return [
    { id: 'duracao', nome: 'Length', icone: ICONE.tempo, valor: `${c.duracao} s`,
      menu: f => <div className="cx-opcoes cx-durations">{c.opcoesDuracao.map(d => <button type="button" key={d} className="cx-opcao" aria-pressed={c.duracao === d} data-studio-duration={String(d)} onClick={() => { c.setDuracao(d); f() }}><b>{d} s</b><small>{t(d === 15 ? 'One scene' : d <= 35 ? 'Short story' : 'Full episode')}</small></button>)}</div> },
    { id: 'formato', nome: 'Format', icone: c.formato === '16:9' ? <span style={{display:'flex',transform:'rotate(90deg)'}}>{ICONE.formato}</span> : ICONE.formato, valor: c.formato,
      menu: f => <div className="cx-opcoes">{c.formatos.map(x => opcao(c.formato === x, x, () => { c.setFormato(x); f() }, { 'data-studio-format': x }))}</div> },
    { id: 'narracao', nome: 'Narration', icone: ICONE.voz, valor: linguaCurta(c.lingua) + (c.palavraPorPalavra ? ' · word for word' : ''),
      menu: () => <div className="cx-pilha">
        <label className="cx-rotulo" htmlFor="cx-lingua">Language of the voice</label>
        <select id="cx-lingua" className="cx-sel" value={c.lingua} onChange={e => c.setLingua(e.target.value)}><option value="auto">Same as my text</option>{NARRATION_LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.native}</option>)}</select>
        <label className="cx-marcar"><input type="checkbox" checked={c.palavraPorPalavra} onChange={e => c.setPalavraPorPalavra(e.target.checked)} />Narrate my text word for word</label>
      </div> },
    // KINEO-MOTOR-OPCIONAL-1011 — OPCIONAL: sem abrir, o filme sai no padrão ("Standard"). Abrir lê as flags (c.abrirMotores) e lista só o que
    // a conta pode usar; trancado leva aos planos e nunca vira o motor do pedido. Selo honesto: o nome é o do motor real (engineDisplayName).
    { id: 'motor', nome: 'Engine', icone: ICONE.motor, valor: c.motor === MOTOR_PADRAO ? ROTULO_PADRAO : engineDisplayName(c.motor), aoAbrir: c.abrirMotores,
      menu: f => <div className="cx-pilha" data-create-engine="">
        {c.motoresEstado === 'lendo' ? <p className="cx-nota-menu" role="status">{t('Checking available engines…')}</p> : null}
        {c.motores ? <div className="cx-lista" role="group" aria-label="Engine">
          <button type="button" className="cx-opcao cx-opcao-larga" aria-pressed={c.motor === MOTOR_PADRAO} data-studio-engine={MOTOR_PADRAO} onClick={() => { c.escolherMotor(MOTOR_PADRAO); f() }}>{ROTULO_PADRAO}{routeHint(MOTOR_PADRAO)}</button>
          {c.motores.map(o => o.estado === 'livre'
            ? <button key={o.key} type="button" className="cx-opcao cx-opcao-larga" aria-pressed={c.motor === o.key} data-studio-engine={o.key} onClick={() => { c.escolherMotor(o.key); f() }}>{o.nome}{routeHint(o.key)}</button>
            : o.estado === 'trancado'
              ? <a key={o.key} className="cx-opcao cx-opcao-larga cx-trancado" href={o.href} data-studio-engine-locked={o.key}>{o.nome}<small>{o.aviso}</small></a>
              : <button key={o.key} type="button" className="cx-opcao cx-opcao-larga" disabled aria-disabled="true" data-studio-engine-paused={o.key}>{o.nome}<small>{o.aviso}</small></button>)}
        </div> : null}
        {c.motoresEstado === 'falhou' ? <p className="cx-nota-menu" role="status">{t('Only Standard is available right now.')}</p> : null}
        {c.motor === 'hollywood' && kling4AoVivo(c.kling4) ? <p className="cx-nota-menu" data-kling4-film-limits="">{t(KLING4_PAID_COPY.limits)}</p> : null}
        {c.motores ? <p className="cx-nota-menu">{t('Review the cost on Generate.')}</p> : null}
      </div> },
    { id: 'mais', nome: 'Advanced setup', icone: ICONE.mais, valor: 'More', inline: true, aoAbrir: advanced.open, menu: () => advanced.panel },
  ]
}

export default function CaixaNovaDoFilme({ c, preco, showRecreate, showClip, reference }: { reference?: FilmReference; c: CaixaNaMoldura; preco: number | null; showRecreate: boolean; showClip: boolean }) {
  const t = useUiCopy()
  const advanced = useFilmAdvanced(c)
  const standardOffer = !c.deviceFilm && c.motor === MOTOR_PADRAO && !c.temFilmeGratis && !c.firstFilmFree && !c.checkingAccount && !advanced.starActive && !advanced.blocked ? publicStandardShortFilmLabel(c.duracao, c.formato) : null
  const exemplos = CREATE_EXAMPLES.film
  const [ativo, setAtivo] = useState<ExemploDaCaixa | null>(null)
  const [editedReference, setEditedReference] = useState<FilmReference>()
  const palco = ativo ?? exemplos[0] ?? null

  useEffect(() => { void trackClosedEvent(CREATE_EVENTS.tabViewed, { tab: 'film', box: 'caixa_nova' }) }, [])

  // KINEO-ATIVACAO-1O-FILME-0112 — o modo do 1º filme grátis liga quando o servidor provou o grátis (c.firstFilmFree) e fica até a pessoa
  // abrir "Advanced options". Pedir outra duração no texto não troca o botão em silêncio: a linha abaixo explica.
  const [avancado, setAvancado] = useState(false)
  const filmReadyPermission = useFilmReadyPermission()
  const [jaFoiGratis, setJaFoiGratis] = useState(false)
  const [usouAjustes, setUsouAjustes] = useState(false)
  const [isChatGpt, setIsChatGpt] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    // KINEO-GEMINI-100-0112: leitura defensiva (location/sessionStorage podem faltar: guardiões, navegador sem storage).
    try {
      const p = new URLSearchParams(window.location?.search ?? '')
      const explicitParam = (
        p.get('source')?.toLowerCase() === 'chatgpt' ||
        p.get('from')?.toLowerCase() === 'chatgpt' ||
        p.get('chatgpt') === '1' ||
        p.get('utm_source')?.toLowerCase().includes('chatgpt') ||
        Boolean(p.get('chatgpt_quickstart'))
      )
      let postSignupWithChatGpt = false
      try {
        postSignupWithChatGpt = !c.visitor && (
          sessionStorage.getItem('kineo_signup_source') === 'chatgpt' ||
          sessionStorage.getItem('kineo_first_touch_chatgpt') === '1'
        )
      } catch { /* sem storage: só o parâmetro conta */ }
      if (explicitParam || postSignupWithChatGpt) setIsChatGpt(true)
    } catch { /* recepção do ChatGPT é só texto: nunca quebra a caixa */ }
  }, [c.visitor])
  useEffect(() => { if (c.firstFilmFree) setJaFoiGratis(true) }, [c.firstFilmFree])
  // Enquanto a conta é conferida (logado), já começa recolhido: quem é novo não vê os menus piscarem; conta paga os vê ao fim da leitura.
  // Quem já mexeu nos ajustes nunca os vê sumir no meio do uso (revisor 01/12).
  const modoGratis = (jaFoiGratis || Boolean(c.firstFilmFree) || Boolean(c.checkingAccount)) && !avancado && !usouAjustes
  // Origem do texto no Generate. Texto que chegou sem passar por aqui (link na montagem, ideia da home, rascunho depois do cadastro)
  // é 'pre_preenchido'; 'link' é o que já estava na montagem. Editar depois soma '_editado'.
  const origem = useRef<OrigemDoTexto | null>(c.texto.trim() ? 'link' : null)
  const editado = useRef(false)
  const ultimoTexto = useRef(c.texto)

  function escrever(v: string) {
    setEditedReference(v.trim() ? preview : undefined)
    if (!v.trim()) { origem.current = null; editado.current = false }
    else if (origem.current === null || ultimoTexto.current !== c.texto) { origem.current = ultimoTexto.current !== c.texto && c.texto.trim() ? 'pre_preenchido' : 'digitado'; editado.current = origem.current !== 'digitado' }
    else if (origem.current !== 'digitado') editado.current = true
    ultimoTexto.current = v
    c.escrever(v)
  }

  function usarIdeia(i: { id: string; ideia: string }, posicao: number) {
    setEditedReference(undefined)
    const texto = i.ideia.slice(0, FILM_IDEA_MAX_CHARS)
    origem.current = 'chip'; editado.current = false; ultimoTexto.current = texto
    c.escrever(texto) // a ideia de 1 toque só preenche: nada gera sozinho
    void trackEvent(ATIVACAO_EVENTO_CHIP, { idea: i.id, position: posicao, free_mode: modoGratis })
    window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="studio-simple-generate"]')?.focus())
  }

  function gerar() {
    if (c.texto.trim() && !c.checkingAccount && !advanced.blocked) {
      if (!c.visitor) filmReadyPermission.requestOnGenerate()
      if (ultimoTexto.current !== c.texto) { origem.current = 'pre_preenchido'; editado.current = false; ultimoTexto.current = c.texto }
      const base = origem.current ?? 'digitado'
      void trackEvent(ATIVACAO_EVENTO_ORIGEM, { origin: editado.current && base !== 'digitado' ? `${base}_editado` : base, free_mode: modoGratis, first_film_free: Boolean(c.firstFilmFree), visitor: Boolean(c.visitor), chars: c.texto.trim().length })
    }
    advanced.generate() // KINEO-ATIVACAO-1O-FILME-0112: o Generate é o gerar() do Studio
  }

  function escolher(e: ExemploDaCaixa) {
    const ideia = exemplos.find(x => x.id === e.id)?.idea
    setAtivo(e)
    if (ideia) { origem.current = 'exemplo'; editado.current = false; ultimoTexto.current = ideia.slice(0, FILM_IDEA_MAX_CHARS); c.escrever(ideia.slice(0, FILM_IDEA_MAX_CHARS)) } // só PREENCHE: o filme nunca começa sozinho
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'film', example: e.id, box: 'caixa_nova' })
    window.requestAnimationFrame(() => c.caixa.current?.focus())
  }

  const siteNovoActive = useSiteNovoActive()
  const preview = siteNovoActive && !ativo && c.texto ? reference ?? editedReference : undefined
  const textoVazioOuIdeia = !c.texto.trim() || IDEIAS_DE_UM_TOQUE.some(i => i.ideia.slice(0, FILM_IDEA_MAX_CHARS) === c.texto)
  const ideias = textoVazioOuIdeia ? <div className="cx-ideias" role="group" aria-label="Quick ideas" data-cx-ideias="">
    <span className="cx-ideias-rotulo">Try:</span>
    {IDEIAS_DE_UM_TOQUE.map((i, n) => <button key={i.id} type="button" className="cx-ideia" aria-pressed={c.texto === i.ideia.slice(0, FILM_IDEA_MAX_CHARS)} data-cx-ideia={i.id} onClick={() => usarIdeia(i, n + 1)}>{i.titulo}</button>)}
  </div> : null
  // Só quando o próprio texto pede mais que 15 s; se o servidor negou o grátis, o alerta dele (c.aviso) já explica.
  const avisoGratis = !c.deviceFilm && modoGratis && !c.firstFilmFree && !c.checkingAccount && !c.aviso
    ? <p className="cx-gratis-aviso" role="status" data-cx-gratis-aviso="">This idea asks for a longer film, so it uses credits. Your free film is 15 s.</p> : null

  return <main className={siteNovoActive ? 'recreate create-shell cx-tela edition-palette site-film-edition' : 'recreate create-shell cx-tela'} data-create-shell="film" data-caixa-nova-tela="">
    {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + CREATE_EDITION_CSS }} />}
    {siteNovoActive && !preview && <FundoDeCinema />}
    <header className="rc-nav ct-nav"><Link href="/" className="rc-brand"><KineoBrandIcon size={28} /><span>Kineo</span></Link><CreateTabs active="film" showRecreate={showRecreate} showClip={showClip} signedIn={!c.visitor} />{!c.visitor && <CreateNavConta />}</header>
    <div className="cx-area" data-film-reference={preview?.id}>
      {preview && <FilmReferencePlayer settings={{ format: c.formato, seconds: c.duracao }} film={preview} key={preview.id} />}
      <div className="cx-coluna">
        <CaixaDeCriar
          titulo={preview ? t('Make it yours') : isChatGpt ? (c.firstFilmFree ? 'Paste your ChatGPT script — your first 15s film is free' : 'Paste your ChatGPT script') : t(CAIXA_NOVA_TITULO) /* KINEO-GEMINI-100-0112: "free" só com o grátis provado (fora da lista de países ou conta paga, não há grátis) */}
          filmStylePicker={c.filmStylePicker}
          filmVoicePicker={c.filmVoicePicker}
          texto={c.texto} aoEscrever={escrever} caixaRef={c.caixa} placeholder={isChatGpt ? 'Paste your ChatGPT script here…' : t(CAIXA_NOVA_PLACEHOLDER)} aviso={c.aviso} limiteMax={c.limiteMax}
          foto={modoGratis ? null : { tipo: 'settings', rotulo: CAIXA_NOVA_FOTO_FILME.rotulo, dica: CAIXA_NOVA_FOTO_FILME.dica }}
          chips={chipsDoFilme(c, advanced, t).map(ch => ({ ...ch, aoAbrir: () => { setUsouAjustes(true); ch.aoAbrir?.() } }))}
          chipsRecolhidos={modoGratis ? { rotulo: t('Advanced options'), aoAbrir: () => { setAvancado(true); void trackEvent(ATIVACAO_EVENTO_AVANCADO, { has_text: Boolean(c.texto.trim()) }) } } : undefined}
          ideias={<>{ideias}{avisoGratis}{c.dica ? <p className="cx-gratis-aviso" role="status">{c.dica}</p> : null}</>}
          depoisDosAjustes={<><p className="cx-linha-filme" data-cx-linha-filme="">{c.firstFilmFree ? 'Free 15s film · voiced, scored & captioned automatically' : t('Voiced, scored and captioned automatically')}</p>{standardOffer && <p className="cx-linha-filme" data-standard-film-15s="">{standardOffer}.</p>}</>}
          gerar={{ aoClicar: gerar, disabled: advanced.blocked, custo: c.deviceFilm || c.checkingAccount || (c.firstFilmFree && !advanced.surcharge) || preco === null ? null : preco + advanced.surcharge, label: c.firstFilmFree && !advanced.surcharge ? 'First film free' : c.checkingAccount ? 'Checking credits…' : undefined, checking: c.checkingAccount, testId: 'studio-simple-generate' }}
          confianca={c.firstFilmFree && !c.checkingAccount && !advanced.blocked && !advanced.surcharge ? CAIXA_NOVA_CONFIANCA_GRATIS : CAIXA_NOVA_CONFIANCA}
          nota={c.visitor ? <GoogleNoTopo c={c} /> : <>{c.temFilmeGratis && <p className="cx-gratis" data-testid="studio-free-film-line">{LINHA_DO_FILME_GRATIS}</p>}{filmReadyPermission.option}</>}
          exemplos={exemplos} exemplosTitulo={CAIXA_NOVA_EXEMPLOS_TITULO} exemplosDica={CAIXA_NOVA_EXEMPLOS_DICA}
          exemploAtivo={ativo?.id ?? null} aoEscolherExemplo={escolher}
        />
      </div>
      {!preview && palco ? <aside className="cx-palco" aria-label="Film example">
        <header className="cx-palco-caption">
          <span className="cx-palco-tag">Film example</span>
          <h2 className="cx-palco-nome">{palco.title}</h2>
        </header>
        <div className="cx-palco-video">
          <video key={palco.id} src={palco.video} poster={palco.poster} muted loop playsInline autoPlay preload="metadata" aria-label={palco.title} />
        </div>
        <p className="cx-palco-legenda">Made with Kineo. Tap an example to use its idea.</p>
      </aside> : null}
    </div>
  </main>
}
