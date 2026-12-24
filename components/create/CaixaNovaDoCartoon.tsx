'use client'

import { ShortSpeechHint } from '@/components/kidsCartoon/ShortSpeechHint'

// KINEO-CARTOON-IGUAL-FILM-0812 [dono 08/12 23:41, com a foto do /create/film e do /create/cartoon: "eu quero o fluxo dos cartoons igual ao fluxo
// dos vídeos normais. Vamos deixar pelo menos essas coisas iguais."] — o /create/cartoon no MESMO esqueleto do /create/film (CaixaNovaDoFilme):
// a parede de filmes atrás, "What do you want to make?", a caixa da ideia, "Try:" com ideias, os ajustes em chips (personagem, duração, narração,
// legenda), o botão com o custo, a linha de confiança e a fileira "Try one".
// SÓ DESENHA. Estado, pedido, débito, regra da Cora, visitante → cadastro, retomada e planos são do editor de sempre (KidsCartoonTemplate, que
// chama esta casca pelo prop `moldura`). O número do botão é o `cost` dele: kidsCartoonCost → creditCostForDuration, a MESMA conta do servidor.
// Nada começa sozinho: ideia, exemplo e personagem só preenchem; o 1º botão escreve a história para revisar; o filme só sai no "Make my cartoon".
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { CartoonNaCaixa } from '@/components/kidsCartoon/KidsCartoonTemplate'
import { KIDS_TEMPLATE_CSS } from '@/components/kidsCartoon/KidsCartoonTemplate'
import { KineoBrandIcon } from '@/components/KineoBolt'
import CreateTabs from './CreateTabs'
import CreateNavConta from './CreateNavConta'
import CaixaDeCriar, { type ChipDaCaixa, type ExemploDaCaixa } from './CaixaDeCriar'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import SubscriberUpgradeNudge from '@/components/billing/SubscriberUpgradeNudge'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { CARTOON_IDEA_MAX_CHARS, CARTOONS_DA_FILEIRA, CREATE_EVENTS } from '@/lib/create/tabs'
import { CAIXA_NOVA_CARTOON_CONFIANCA, CAIXA_NOVA_CARTOON_PLACEHOLDER, CAIXA_NOVA_EXEMPLOS_DICA, CAIXA_NOVA_EXEMPLOS_TITULO, CAIXA_NOVA_TITULO } from '@/lib/create/caixaNovaTexto'
import { CARTOON_FREE_FILM_HREF } from '@/lib/kidsCartoon/cartoonFreeFilm'
import { KIDS_CARTOON_DURATIONS, KIDS_HANDOFF_PROMPT_MAX_CHARS, KIDS_IDEAS, isKidsCartoonLanguage, type KidsIdeaId, type KidsCharacterId } from '@/lib/kidsCartoon/kidsCartoon'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { CREATE_EDITION_CSS } from '@/components/siteNovo/createEditionStyle'
import FundoDeCinema from './FundoDeCinema'
import { CARTOON_WORLDS, worldFor } from '@/lib/create/cartoonWorld'
import StoryGuests from './StoryGuests'
import PreviousCartoon from './PreviousCartoon'
import FilmReferencePlayer from './FilmReferencePlayer'
import { conflictingDoor } from '@/lib/cinematic/sceneAnchor'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { CartoonCast, CartoonPaths } from './CartoonPaths'
import '@/app/recreate/recreate.css'
import './create.css'
import './estudio-cinema.css'
import { cartoonBeats } from '@/lib/kidsCartoon/reviewBeats'

const ICONE = {
  tempo: <svg viewBox="0 0 16 16" width="15" height="15"><circle cx="8" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 5.5v3l2 1.4M6.5 1.5h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  voz: <svg viewBox="0 0 16 16" width="15" height="15"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3 8a5 5 0 0 0 10 0M8 13v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  legenda: <svg viewBox="0 0 16 16" width="15" height="15"><rect x="1.5" y="3" width="13" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M4.5 10h3M9.5 10h2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
}

/** Rótulo curto de cada ideia pronta no "Try:" (inglês). A ideia que vai ao servidor é a de sempre: ideaId, com o texto vazio. */
const IDEIA_CURTA: Readonly<Record<KidsIdeaId, string>> = {
  share: 'Sharing toys', dark: 'Afraid of the dark', seed: 'A tiny seed', teeth: 'Brushing teeth', bird: 'Baby bird home', rain: 'Rainy day fun',
}

export const CARTOON_CAIXA_CSS = `
.cx-tela[data-create-shell="cartoon"] .cx-foto-avatar{padding:0;border-style:solid;border-color:color-mix(in srgb,var(--rc-accent) 55%,var(--rc-line));overflow:visible;border-radius:50%;transform:none}
.cx-foto-avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}
.cx-foto-troca{position:absolute;right:-4px;bottom:-4px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--rc-card);border:1px solid var(--rc-line);color:var(--rc-text);font-size:10px}
.cx-chip-rosto{width:20px;height:20px;border-radius:50%;object-fit:cover;display:block}
.cx-rostos{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:8px}
.cx-rosto{display:flex;flex-direction:column;align-items:center;gap:5px;padding:6px 2px;border:1px solid transparent;border-radius:12px;background:none;color:var(--rc-body);font-size:12px;font-weight:650;cursor:pointer}
.cx-rosto img{width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid transparent}
.cx-rosto:hover{background:var(--rc-input)}
.cx-rosto[aria-pressed="true"]{color:var(--rc-text)}
.cx-rosto[aria-pressed="true"] img{border-color:var(--rc-accent)}
.cx-rosto:disabled{opacity:.5;cursor:not-allowed}
.cx-tela[data-create-shell="cartoon"] .cx-menu{width:330px}
.cx-acoes{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.cx-acao{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--rc-line);background:var(--rc-input);color:var(--rc-text);font-size:13px;font-weight:600;cursor:pointer}
.cx-acao:hover{border-color:var(--rc-accent)}
.cx-custo-linha{display:flex;align-items:center;gap:8px;margin:12px 0 0;font-size:13px;font-weight:650;color:var(--rc-body)}
.cx-custo-linha i{width:7px;height:7px;flex:none;border-radius:50%;background:#12B76A}
.cx-custo-linha[data-enough="false"]{color:var(--danger,#d7263d)}.cx-custo-linha[data-enough="false"] i{background:var(--danger,#d7263d)}
.cx-debaixo{display:flex;flex-direction:column;gap:10px;margin:12px 4px 0}
.cx-debaixo:empty{display:none}
.cx-sala{border:1px solid var(--rc-line);border-radius:22px;background:var(--rc-card);padding:18px}
.recreate.cx-tela.edition-palette.site-film-edition[data-create-shell="cartoon"] .cx-corpo::before{content:attr(data-cartoon-label)}

.recreate.cx-tela.edition-palette.site-film-edition .cx-foto-avatar{border-color:color-mix(in srgb,var(--sp-action,#e9a74b) 70%,transparent)}
.recreate.cx-tela.edition-palette.site-film-edition .cx-rosto[aria-pressed="true"] img{border-color:var(--sp-action,#e9a74b)}
.recreate.cx-tela.edition-palette.site-film-edition .cx-sala{background:rgba(18,18,20,.78);border-color:rgba(255,255,255,.1)}
.recreate.cx-tela.edition-palette.site-film-edition .cx-acao{border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:rgba(242,240,235,.88)}
.recreate.cx-tela.edition-palette.site-film-edition .cx-acao:hover{border-color:var(--sp-action,#e9a74b)}
/* The review uses the selected portrait, never unrelated footage. */
.recreate.cx-tela[data-cartoon-etapa="review"] {
  --paper:var(--sp-paper,var(--rc-card)); --ink:var(--sp-text,var(--rc-text));
  --quiet:var(--sp-muted,var(--rc-body)); --line:color-mix(in srgb,var(--ink) 17%,transparent);
  --field:color-mix(in srgb,var(--ink) 5%,var(--paper));
  --reading:system-ui,-apple-system,"Segoe UI",sans-serif;
  background:var(--sp-base,var(--rc-bg)); color:var(--ink);
}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area {
  display:grid;grid-template-columns:minmax(0,680px) minmax(0,430px);align-items:stretch;
  max-width:1220px;justify-content:center;gap:clamp(24px,4vw,64px);padding:clamp(24px,6vh,72px) 36px;
}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-coluna {grid-area:1/1;align-self:center}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-titulo {
  color:var(--ink);font:650 clamp(26px,3.2vw,44px)/1.13 var(--reading);
  letter-spacing:-.038em;text-shadow:none;margin:0 0 18px;text-wrap:balance
}
.toon-cover{position:relative;grid-area:1/2;min-height:500px;overflow:hidden;border-radius:26px;background:#17191c;margin:0}
.toon-cover img,.toon-cover::after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 44%}
.toon-cover::after{content:'';background:linear-gradient(0deg,rgba(7,10,17,.92),transparent 42%)}
.toon-cover figcaption{position:absolute;z-index:1;bottom:28px;left:28px;color:white;display:grid;gap:5px;font:550 16px/1.28 var(--reading)}
.toon-cover strong{font:500 56px/1.05 Georgia,serif;letter-spacing:-.04em}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-caixa {
  padding:20px;border:1px solid var(--line);background:var(--paper);box-shadow:0 8px 36px #1014200c;
  font:400 16px/1.5 var(--reading);backdrop-filter:none
}
.recreate.cx-tela.edition-palette.site-film-edition[data-create-shell="cartoon"][data-cartoon-etapa="review"] .cx-area .cx-corpo::before{content:none}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-caixa textarea.cx-texto {
  font:400 18px/1.56 var(--reading);letter-spacing:normal;color:var(--ink);caret-color:var(--ink);
  min-height:154px;max-height:360px;resize:vertical;scrollbar-width:thin;scrollbar-color:var(--quiet) transparent
}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-corpo {
  padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--field)
}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-corpo:focus-within{outline:2px solid var(--sp-action,var(--rc-accent))}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-caixa textarea.cx-texto::placeholder{color:var(--quiet)}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area :is(.cx-chip,.cx-acao) {
  color:var(--ink);background:transparent;border-color:var(--line);font:550 14px/1.25 var(--reading);min-height:44px
}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area :is(.cx-chip,.cx-acao):hover{background:var(--field)}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area :is(.cx-base,.cx-acoes){gap:8px;border-color:var(--line)}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area :is(.cx-conta,.cx-confianca,.toon-info){color:var(--quiet);font:450 14px/1.45 var(--reading)}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-custo-linha[data-enough="true"]{color:var(--ink)}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-custo-linha{font-size:14px;line-height:1.45}
.recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-confianca li{background:transparent;color:var(--quiet);padding:0;border:none;font-size:13px}
.toon-info{margin-top:4px}
.toon-info summary{cursor:pointer;padding:8px 0;width:fit-content}
.toon-info p{margin:4px 0}
@media(max-width:900px) {
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area{grid-template-columns:minmax(0,680px);gap:16px;padding:14px 14px 44px}
 .toon-cover{grid-area:1/1;min-height:0;height:clamp(128px,18svh,205px);border-radius:18px}
 .toon-cover img{width:70%;left:auto;object-position:50% 40%}
 .toon-cover::after{background:linear-gradient(90deg,#11141b 31%,rgba(17,20,27,.9) 38%,transparent 72%)}
 .toon-cover figcaption{left:18px;bottom:18px;font-size:14px}
 .toon-cover strong{font-size:36px}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-coluna{grid-area:2/1}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-titulo{margin:0 0 12px;font-size:25px}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-caixa{padding:12px}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-corpo{padding:12px}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-caixa textarea.cx-texto{font-size:17px;max-height:clamp(154px,23svh,275px)}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-base{margin-top:10px;padding-top:10px;flex-wrap:wrap}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-gerar{padding-inline:14px}
 .recreate.cx-tela[data-cartoon-etapa="review"] .cx-area .cx-acao{padding-inline:10px}
}
@media(max-width:640px){.cx-foto-avatar{border-radius:50%}.cx-tela[data-create-shell="cartoon"] .cx-menu{width:auto}}
`

export default function CaixaNovaDoCartoon({ k, showRecreate, showClip }: { k: CartoonNaCaixa; showRecreate: boolean; showClip: boolean }) {
  const caixaRef = useRef<HTMLTextAreaElement>(null)
  const exemplos = CARTOONS_DA_FILEIRA // KINEO-CARTOON-IGUAL-FILM-0812 — 4 cartões, como o Film (os três de sempre + o lobinho)
  const [ativo, setAtivo] = useState<ExemploDaCaixa | null>(null)
  const palco = ativo ?? exemplos[0] ?? null
  const siteNovoActive = useSiteNovoActive()
  const signedIn = !k.visitante

  useEffect(() => { void trackClosedEvent(CREATE_EVENTS.tabViewed, { tab: 'cartoon', box: 'caixa_nova' }) }, [])

  const t = useUiCopy()
  const revisando = k.reviewing
  const reviewDoor = revisando && conflictingDoor(k.idea, k.script)
  const [editing, setEditing] = useState(false)
  const fullScript = editing || Boolean(k.editedRefusal) || !k.script.trim() || reviewDoor
  useEffect(() => { if (!revisando) setEditing(false) }, [revisando])
  const preview = revisando && !fullScript ? <ol className="toon-beats" data-complete={k.duration === 15 || undefined} lang={k.language} translate="no">
    {cartoonBeats(k.script, k.duration).map((beat,i) => <li key={i}><span aria-hidden="true">0{i+1}</span><p dir="auto">{beat}</p></li>)}
  </ol> : undefined
  const review = {
    en: { title: 'Edit your story', info: 'Narration & guidelines' },
    pt: { title: 'Edite sua história', info: 'Narração e orientações' },
    es: { title: 'Edita tu historia', info: 'Narración y pautas' },
  }[k.ideaLang]
  const parent = !revisando && !k.renderView && k.sequel ? k.previousVideoId : undefined
  const world = !parent && !revisando && !k.renderView ? worldFor(k.character) : undefined
  const [previous, setPrevious] = useState<{ idea: string; ideaId: KidsIdeaId | null } | null>(null)
  const isPath = world?.paths.some(path => path.idea === k.idea)
  const ideiaPronta = k.ideaId ? KIDS_IDEAS.find(i => i.id === k.ideaId) ?? null : null
  // A ideia pronta vai ao servidor como sempre (ideaId com o texto vazio); a caixa só a MOSTRA escrita, com o nome do personagem.
  const textoDaIdeia = k.idea || (ideiaPronta ? `${k.char.name} ${ideiaPronta[k.ideaLang]}` : '')

  function chooseLead(id: KidsCharacterId) {
    if (k.busy || k.character === id) return
    const next = worldFor(id)
    k.setCharacter(id)
    // Change our own story suggestion, never someone's edits or a ready-idea ID.
    if (!k.ideaId && (isPath || !k.idea.trim())) k.setIdea(next?.paths[0].idea ?? '')
    if (!next) setPrevious(null)
    setAtivo(null)
  }
  function choosePath(idea: string) {
    if (k.busy || k.idea === idea) return
    if (!isPath && (k.idea.trim() || k.ideaId)) setPrevious({ idea: k.idea, ideaId: k.ideaId })
    k.setIdeaId(null)
    k.setIdea(idea)
  }
  function restoreIdea() {
    if (!previous || k.busy) return
    k.setIdea(previous.idea)
    k.setIdeaId(previous.ideaId)
    setPrevious(null)
  }
  function escreverIdeia(v: string) { setPrevious(null); k.setIdea(v.slice(0, CARTOON_IDEA_MAX_CHARS)); k.setIdeaId(null) } // o mesmo do textarea antigo (maxLength 300)
  function usarIdeia(id: KidsIdeaId, posicao: number) {
    k.setIdeaId(id); k.setIdea('') // o mesmo clique do chip antigo: só escolhe; nada gera sozinho
    void trackEvent('create_cartoon_idea_chip_clicked', { idea: id, position: posicao }) // nome próprio: não mistura com o create_idea_chip_clicked da ativação do Film
    window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="cartoon-caixa-generate"]')?.focus())
  }
  function escolherExemplo(e: ExemploDaCaixa) {
    const ideia = exemplos.find(x => x.id === e.id)?.idea
    const source = CARTOON_WORLDS.find(item => item.example === e.id)
    if (source) {
      k.setCharacter(source.id)
      choosePath(source.paths[0].idea)
    } else if (ideia) {
      escreverIdeia(ideia)
    }
    setAtivo(e)
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'cartoon', example: e.id, box: 'caixa_nova' })
    window.requestAnimationFrame(() => caixaRef.current?.focus())
  }

  const chipLegenda: ChipDaCaixa = { id: 'legenda', nome: k.t.captionsToggle, icone: ICONE.legenda, valor: t(k.captions ? 'Captions on' : 'No captions'),
    menu: () => <div className="cx-pilha">
      <label className="cx-marcar" data-kids-captions="1"><input type="checkbox" checked={k.captions} onChange={e => k.setCaptions(e.target.checked)} />{k.t.captionsToggle}</label>
      <p className="cx-nota-menu">{k.t.captionsHint}</p>
    </div> }
  // Na revisão a história já foi escrita para este personagem, língua e duração: só a legenda muda (como na tela de sempre).
  const chips: ChipDaCaixa[] = revisando ? [chipLegenda] : [
    // eslint-disable-next-line @next/next/no-img-element
    { id: 'personagem', nome: k.t.character, icone: <img className="cx-chip-rosto" src={k.char.portrait} alt="" />, valor: k.char.name,
      menu: f => <div className="cx-rostos" role="group" aria-label={k.t.character}>
        {k.characters.map(c => <button key={c.id} type="button" className="cx-rosto" aria-pressed={k.character === c.id} disabled={k.busy} data-kids-character={c.id}
          onClick={() => { chooseLead(c.id); f() }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.portrait} alt="" loading="lazy" /><span>{c.name}</span>
        </button>)}
      </div> },
    { id: 'duracao', nome: k.t.duration, icone: ICONE.tempo, valor: `${k.duration} s`,
      menu: f => <div className="cx-opcoes cx-durations">{KIDS_CARTOON_DURATIONS.map(d => <button type="button" key={d} className="cx-opcao" aria-pressed={k.duration === d} data-kids-duration={String(d)} disabled={k.busy} onClick={() => { k.setDuration(d); f() }}><b>{d} s</b><small>{t(d === 15 ? 'One scene' : d <= 35 ? 'Short story' : 'Full episode')}</small></button>)}</div> },
    { id: 'narracao', nome: k.t.language, icone: ICONE.voz, valor: k.languageLabel,
      menu: () => <div className="cx-pilha">
        <label className="cx-rotulo" htmlFor="cx-lingua-desenho">{k.t.language}</label>
        <select id="cx-lingua-desenho" className="cx-sel" value={k.language} disabled={k.busy} onChange={e => { if (isKidsCartoonLanguage(e.target.value)) k.setLanguage(e.target.value) }}>
          {NARRATION_LANGUAGES.map(l => <option key={l.code} value={l.code} lang={l.code} dir={l.rtl ? 'rtl' : 'ltr'}>{l.native}</option>)}
        </select>
        <p className="cx-nota-menu">{k.t.rules}</p>
      </div> },
    chipLegenda,
  ]

  // O botão: o MESMO lugar e o MESMO custo do Film. Sem plano (servidor disse), ele leva aos planos; nunca gera.
  const semSaldo = revisando && k.costLine.enough === false
  const importedStory = revisando && k.character === 'lumi' && !k.idea && !k.ideaId
  const gerar = importedStory && k.visitante
    ? { aoClicar: () => { void k.write() }, disabled: !k.script.trim() || Boolean(k.editedRefusal), custo: null,
        label: t('Sign in to continue'), testId: 'cartoon-caixa-generate' }
    : revisando && k.semPlano && !k.visitante
    ? { aoClicar: k.plansFromReview, custo: null, label: k.t.plans, sempreAtivo: true, testId: 'cartoon-caixa-generate' }
    : revisando
    ? semSaldo
      ? (k.recargaPintou
        ? { aoClicar: () => {}, disabled: true, custo: k.cost, label: k.t.make, testId: 'cartoon-caixa-generate' }
        : { aoClicar: k.plansFromReview, custo: null, label: k.t.plans, sempreAtivo: true, testId: 'cartoon-caixa-generate' })
      : { aoClicar: () => { void k.make() }, disabled: !k.script.trim() || Boolean(k.editedRefusal), custo: k.cost, label: k.t.make, testId: 'cartoon-caixa-generate' }
    : k.semPlano && !k.visitante
      ? { aoClicar: k.irAosPlanos, custo: null, label: k.t.plans, sempreAtivo: true, testId: 'cartoon-caixa-generate' }
      : { aoClicar: () => { void k.write() }, disabled: k.busy, checking: k.stage === 'writing', custo: k.cost, label: k.stage === 'writing' ? k.t.writing : k.t.write, testId: 'cartoon-caixa-generate' }

  const ideias = revisando
    ? <div data-kids-story="1">
      <div className="cx-acoes">
        <button type="button" className="cx-acao toon-edit" data-edit-cartoon="" aria-expanded={Boolean(fullScript)}
          disabled={Boolean(k.editedRefusal) || !k.script.trim() || reviewDoor}
          onClick={() => {
            setEditing(!fullScript)
            if (!fullScript) window.requestAnimationFrame(() => caixaRef.current?.focus())
          }}>{t(fullScript ? 'Show summary' : 'Edit script')}</button>
        {fullScript && !importedStory && <button type="button" className="cx-acao" onClick={() => { void k.write() }}>{k.t.again}</button>}
        <button type="button" className="cx-acao" onClick={k.backToIdea}>{k.t.back}</button>
      </div>
    </div>
    : k.sequel ? <div className="toon-carry" data-cartoon-continuation={k.character}>
      <img alt="" width="38" height="38" src={k.char.portrait} />
      <span>{k.episodeNumber && <small>{t('Chapter')} {k.episodeNumber}</small>}<b>{k.char.name}</b> · Standard · {k.duration} s{k.nextTitle && <> · {k.nextTitle}</>}</span>
    </div>
    : world ? <CartoonPaths world={world} cast={k.characters} idea={k.idea} busy={k.busy}
      choose={choosePath} revert={previous && isPath ? restoreIdea : undefined} />
    : (!k.idea.trim() || k.ideaId) ? <div className="cx-ideias" role="group" aria-label="Quick ideas" data-cx-ideias="">
      <span className="cx-ideias-rotulo">Try:</span>
      {KIDS_IDEAS.map((i, n) => <button key={i.id} type="button" className="cx-ideia" aria-pressed={k.ideaId === i.id} disabled={k.busy} data-kids-idea={i.id} onClick={() => usarIdeia(i.id, n + 1)}>{k.ideaLang === 'en' ? IDEIA_CURTA[i.id] : i[k.ideaLang]}</button>)}
    </div> : null

  const depoisDosAjustes = revisando
    ? <>{reviewDoor && <p role="status" data-scene-warning="door" style={{ color:'var(--accent)',fontWeight:600 }}>{t('The door changes location. Check the story before generating.')}</p>}
      {fullScript && <details className="toon-info"><summary>{t(review.info)}</summary><p>{k.t.storyHint}</p><p>{k.t.rules}</p></details>}
      {!k.editedRefusal && <ShortSpeechHint ui={k.ui} language={k.language} duration={k.duration} script={k.script}
        onEdit={fullScript || k.busy ? undefined : () => {
          setEditing(true)
          window.requestAnimationFrame(() => caixaRef.current?.focus())
        }} />}
      {k.pairInput}
      <p className="cx-custo-linha" data-kids-cost="1" data-enough={String(k.costLine.enough)}><i aria-hidden="true" />{k.costLine.text}</p></>
    : <><p className="cx-linha-filme" data-cx-linha-filme="">{t('Standard · Narrated cartoon')} · {k.languageLabel} · {t(k.captions ? 'Captions on' : 'No captions')}</p>{k.series}</>

  const debaixo = revisando
    ? <div className="cx-debaixo">
      {fullScript && !k.semPlano && !k.visitante && k.costLine.enough !== false ? <BuyCreditsLink surface="kids_cartoon" idea={k.idea.trim() || null} onOpen={k.guardarRascunho} /> : null}
      {!k.semPlano && !importedStory && semSaldo && k.shorterFits ? <button type="button" className="cx-acao" onClick={() => { k.setDuration(15); void k.write(15) }}>{k.shorterLabel}</button> : null}
      {k.stage === 'failed' && k.needPlans && !k.recargaPintou ? <p className="cx-nota-menu"><Link className="cx-link" href={k.plansHref} onClick={k.keepForPlans}>{k.t.plans}</Link></p> : null}
      {!k.semPlano && !k.visitante && (semSaldo || (k.stage === 'failed' && k.needPlans)) ? (
        <SubscriberUpgradeNudge surface="kids_cartoon_sem_saldo" topup idea={k.idea.trim() || null}
          onShown={() => k.setRecargaPintou(true)}
          plansHref={k.plansHref}
          onChoice={(choice) => choice === 'plans' ? k.keepForPlans() : k.guardarRascunho()}
          onDone={(b) => { if (typeof b === 'number') k.setBalance(b); else k.readBalance() }} />
      ) : null}
    </div>
    : <div className="cx-debaixo">
      {k.semPlano && k.filmeGratis && !k.visitante ? <p className="cx-gratis" data-kineo="kids-filme-gratis">{k.t.freeFilmNote} <Link className="cx-link" href={CARTOON_FREE_FILM_HREF} onClick={event => { void trackEvent('kids_cartoon_free_film_clicked', { surface: 'top' }); k.openFreeFilm(event) }}>{k.t.freeFilmCta} →</Link></p> : null}
      {k.episodioGratis}
    </div>

  return <main className={siteNovoActive ? 'recreate create-shell cx-tela edition-palette site-film-edition' : 'recreate create-shell cx-tela'} data-create-shell="cartoon" data-caixa-nova-tela=""
    data-kids-cartoon="template" data-stage={k.stage} data-cartoon-etapa={revisando ? 'review' : k.renderView ? 'render' : 'idea'}>
    {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + CREATE_EDITION_CSS }} />}
    <style dangerouslySetInnerHTML={{ __html: CARTOON_CAIXA_CSS + (k.renderView ? KIDS_TEMPLATE_CSS : '') }} />
    {siteNovoActive && !parent && !world && !revisando && !k.renderView && <FundoDeCinema cartoon />}
    <header className="rc-nav ct-nav"><Link href="/" className="rc-brand"><KineoBrandIcon size={28} /><span>Kineo</span></Link><CreateTabs active="cartoon" showRecreate={showRecreate} showClip={showClip} signedIn={signedIn} />{signedIn && <CreateNavConta />}</header>
    <div className="cx-area" data-cartoon-world={world?.id} data-film-reference={parent ? 'previous' : world?.id}>
      {parent && <PreviousCartoon key={parent + k.character} id={parent} character={k.character} part={k.episodeNumber} />}
      {world && !('example' in world) && <figure className="film-ref toon-portrait" key={world.id} data-portrait={world.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={k.char.portrait} alt={k.char.kind.en} />
        <figcaption><span>{t('Character portrait')}</span><strong>{k.char.name}</strong><em>{t(world.title)}</em></figcaption>
      </figure>}
      {world && 'example' in world && <FilmReferencePlayer key={world.id} film={{
        id: world.id, title: t(world.title), poster: k.char.portrait,
        src: k.char.portrait.replace('/posters/', '/previews/').replace(/\.webp$/, '.mp4'),
      }} />}
      {revisando && <figure className="toon-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={k.char.portrait} alt="" />
        <figcaption><strong>{k.char.name}</strong><span>{k.duration} s · {k.languageLabel}</span></figcaption>
      </figure>}
      <div className="cx-coluna">
        {!revisando && !k.renderView && !k.sequel && <CartoonCast cast={k.characters} selected={k.character} busy={k.busy} choose={chooseLead} />}
        {k.renderView ? <section className="cx kkc" aria-labelledby="cx-titulo">
          <h1 id="cx-titulo" className="cx-titulo" aria-live="polite">{k.renderTitle}</h1>
          <div className="cx-sala">{k.estreia}</div>
        </section> : <CaixaDeCriar
          storyPreview={preview}
          editLabel={revisando ? t(review.title) : undefined}
          titulo={revisando ? t(fullScript ? review.title : 'Your story at a glance') : k.sequel ? t('Next episode') : world ? t('What happens to {name}?').replace('{name}', k.char.name) : t(CAIXA_NOVA_TITULO)}
          texto={revisando ? k.script : textoDaIdeia}
          aoEscrever={revisando ? (v => k.setScript(v.slice(0, KIDS_HANDOFF_PROMPT_MAX_CHARS))) : escreverIdeia}
          caixaRef={caixaRef}
          placeholder={revisando ? k.t.storyHint : t(CAIXA_NOVA_CARTOON_PLACEHOLDER)}
          aviso={revisando ? (k.editedRefusal ?? k.error) : k.error}
          limiteMax={revisando ? KIDS_HANDOFF_PROMPT_MAX_CHARS : CARTOON_IDEA_MAX_CHARS}
          foto={revisando ? null : { tipo: 'avatar', src: k.char.portrait, rotulo: `${k.t.character}: ${k.char.name}`, dica: t('Change the character'), chip: 'personagem' }}
          chips={chips}
          ideias={<>{ideias}
            {!revisando && !k.sequel && <StoryGuests key={k.character} lead={k.char} cast={k.characters}
              idea={textoDaIdeia} language={k.language} busy={k.busy} onChange={escreverIdeia} />}
          </>}
          depoisDosAjustes={depoisDosAjustes}
          gerar={gerar}
          confianca={revisando ? CAIXA_NOVA_CARTOON_CONFIANCA.slice(1) : CAIXA_NOVA_CARTOON_CONFIANCA}
          nota={debaixo}
          exemplos={revisando || parent ? [] : exemplos} exemplosComTitulo exemplosTitulo={CAIXA_NOVA_EXEMPLOS_TITULO} exemplosDica={CAIXA_NOVA_EXEMPLOS_DICA}
          exemploAtivo={ativo?.id ?? null} aoEscolherExemplo={escolherExemplo}
        />}
        {k.episodios}
      </div>
      {!world && !revisando && !k.renderView && palco ? <aside className="cx-palco" aria-label="Cartoon example">
        <header className="cx-palco-caption">
          <span className="cx-palco-tag">Cartoon example</span>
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
