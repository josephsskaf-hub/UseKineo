'use client'

import { useCampoDaAba } from '@/lib/create/useTextoPublico'

import Link from 'next/link'
import { useEffect, useRef, useState, type ClipboardEvent, type MouseEvent } from 'react'
import { useEarlyIdea } from '@/lib/create/useEarlyIdea'
import { comNumeros, mesmaIdeia, useFluxoCopy, useIdeiaDoExemplo } from './useFluxoCopy'
import { colarPorCima2512 } from '@/lib/create/colarPorCima2512'
import { KIDS_TEMPLATE_CSS, type CartoonNaCaixa } from '@/components/kidsCartoon/KidsCartoonTemplate'
import { ShortSpeechHint } from '@/components/kidsCartoon/ShortSpeechHint'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import SubscriberUpgradeNudge from '@/components/billing/SubscriberUpgradeNudge'
import StoryGuests from '@/components/create/StoryGuests'
import PreviousCartoon from '@/components/create/PreviousCartoon'
import { CartoonCast, CartoonPaths } from '@/components/create/CartoonPaths'
import OwnCharacter from '@/components/create/OwnCharacter'
import { CARTOON_CAIXA_CSS } from '@/components/create/CaixaNovaDoCartoon'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { conflictingDoor } from '@/lib/cinematic/sceneAnchor'
import { CAIXA_NOVA_CARTOON_CONFIANCA, CAIXA_NOVA_CARTOON_PLACEHOLDER } from '@/lib/create/caixaNovaTexto'
import { worldFor } from '@/lib/create/cartoonWorld'
import { DESENHO_NUMA_TELA_2512 } from '@/lib/create/desenhoNumaTela2512'
import { CARTOON_IDEA_MAX_CHARS, CREATE_EVENTS } from '@/lib/create/tabs'
import { EXEMPLO_COM_FALA_2512, LINHA_DA_FALA_2512, VOZ_DO_DESENHO_SEGUNDOS_2512, pedidoComFala2512 } from '@/lib/create/vozDoDesenho2512'
import { useCustoDoFilme } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { filmVoiceEnabled } from '@/lib/cinematic/filmVoice2511'
import { miniZero } from '@/lib/home/homeZeroCenas'
import { CARTOON_FREE_FILM_HREF } from '@/lib/kidsCartoon/cartoonFreeFilm'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { KIDS_CARTOON_DURATIONS, KIDS_HANDOFF_PROMPT_MAX_CHARS, KIDS_IDEAS, isKidsCartoonLanguage, isKidsCharacterId, type KidsCharacterId, type KidsIdeaId } from '@/lib/kidsCartoon/kidsCartoon'
import { cartoonBeats } from '@/lib/kidsCartoon/reviewBeats'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { Ajustes, CaixaDaIdeia, Cartas, Fundo, LugarDoAviso, Palco, Topo, Vai, tamanhoDoTexto, useAlturaDoCampo, type Ajuste } from './Palco'
import { cenaPorId, cenasDe, filmeDaCena, luzDaCena } from './cenas'
import { Ideias } from './DepoisDoToque'
import FilmeEmAndamento from './FilmeEmAndamento'
import { HISTORIAS_PRONTAS, capaDaIdeia, retratoGrande, rostoPequeno, trechoDaIdeia } from './ideiasProntas'
import { useCelular } from './useCelular'
import './desenhoNumaTela.css'

const CENAS = cenasDe('cartoon')
const restoreDraftLabel: Record<string, string> = {
  en: 'Restore previous draft', es: 'Recuperar el borrador anterior', pt: 'Recuperar rascunho anterior',
  hi: 'पिछला ड्राफ़्ट वापस लाएँ', fr: 'Restaurer le brouillon précédent', de: 'Vorherigen Entwurf wiederherstellen',
  it: 'Ripristina la bozza precedente', nl: 'Vorig concept herstellen', pl: 'Przywróć poprzedni szkic',
  tr: 'Önceki taslağı geri yükle', ru: 'Вернуть предыдущий черновик', uk: 'Відновити попередню чернетку',
  ar: 'استعادة المسودة السابقة', ur: 'پچھلا مسودہ بحال کریں', id: 'Pulihkan draf sebelumnya',
  vi: 'Khôi phục bản nháp trước', he: 'שחזור הטיוטה הקודמת',
}
/** DESENHO-NUMA-TELA-2512: as ferramentas na caixa. Em 'off', o elenco segue como uma etapa entre a ideia e a história. */
const UMA_TELA = DESENHO_NUMA_TELA_2512 === 'public'
// O aviso de cookies entra na coluna, como no Film. Sem isto ele cobriria a ideia e o botão.

/** Idea, Cast, Script, Filming e Ready do Cartoon. Estado, pedido, débito, planos e retomada são do editor de sempre. */
export default function CartoonNoFluxo({ k, falaNoDesenho = false, initialSample }: { k: CartoonNaCaixa; initialSample?: string; showRecreate: boolean; showClip: boolean; falaNoDesenho?: boolean }) {
  const t = useFluxoCopy(), ideiaDe = useIdeiaDoExemplo()
  const creditCostForDuration = useCustoDoFilme() // KINEO-CREDITO-POR-SEGUNDO-2612
  const celular = useCelular()
  const campo = useRef<HTMLTextAreaElement>(null)
  const revisando = k.reviewing
  const signedIn = !k.visitante
  const pronta = k.ideaId ? KIDS_IDEAS.find(i => i.id === k.ideaId) ?? null : null
  // A ideia pronta segue indo ao servidor pelo código dela; aqui ela só aparece escrita.
  const ideia = k.idea || (pronta ? `${k.char.name} ${pronta[k.ideaLang]}` : '')
  const [etapa, setEtapa] = useState<'idea' | 'cast'>(!UMA_TELA && ideia.trim() && !k.sequel ? 'cast' : 'idea')
  const [cenaId, setCenaId] = useState((CENAS.find(c => c.personagem === k.character) ?? CENAS[0]).nome)
  const [ideias, setIdeias] = useState(false)
  useEffect(() => Ideias?.preparar?.(() => setIdeias(true)), [])
  const [falta, setFalta] = useState(false)
  // Na tela única a cena é a de quem estrela; quem não tem cena própria aparece num cartão ao lado das quatro.
  const cenaDele = CENAS.find(c => c.personagem === k.character)
  const cena = (UMA_TELA ? cenaDele : undefined) ?? cenaPorId(cenaId) ?? CENAS[0]
  const tela = k.renderView ? (k.stage === 'done' ? 'ready' : 'filming') : revisando ? 'script' : k.sequel ? 'idea' : etapa
  const anterior = !revisando && !k.renderView && k.sequel ? k.previousVideoId : undefined

  useEffect(() => { void trackClosedEvent(CREATE_EVENTS.tabViewed, { tab: 'cartoon', box: 'caixa_nova' }) }, [])

  // Ideia que chega de fora (home, rascunho, volta do cadastro) já abre o elenco. O que a pessoa digita aqui não pula de tela.
  // A URL or a restored draft can contain the exact words of a suggestion.
  const sample = useRef(initialSample)
  const daqui = useRef(ideia)
  useEffect(() => {
    if (!UMA_TELA && ideia !== daqui.current && ideia.trim()) setEtapa('cast')
    daqui.current = ideia
  }, [ideia])

  // No celular a fileira rola: quem está escolhido aparece inteiro, sem a pessoa procurar.
  const elenco = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (tela !== 'cast' || !celular) return
    const dela = elenco.current?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (dela) dela.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [tela, celular, k.character])

  const world = !anterior && !revisando && !k.renderView ? worldFor(k.character) : undefined
  const caminho = world?.paths.some(path => path.idea === k.idea)
  const [antes, setAntes] = useState<{ idea: string; ideaId: KidsIdeaId | null } | null>(null)

  // VOZ-NO-DESENHO-2512 — com a fala ligada a tela só MOSTRA 15 s, English e "From your idea": o tamanho, a língua, a legenda e o personagem que a pessoa escolheu ficam guardados no
  // editor, então voltar ao narrador (ou recarregar a página) devolve tudo. Só a ideia nossa que estava na caixa dá lugar ao exemplo com fala, e ela também volta.
  const podeFalar = UMA_TELA && falaNoDesenho && filmVoiceEnabled() && !revisando && !k.renderView && !k.sequel
  // A new character link starts with its cast. Only a reload of this entry can recover speech.
  const [falando, setFalando] = useCampoDaAba('cartoon-voice', false, undefined, 24 * 3600_000)
  const fala = podeFalar && falando
  const antesDaFala = useRef<{ idea: string; ideaId: KidsIdeaId | null } | null>(null)
  const [avisoDaFala, setAvisoDaFala] = useState<string | null>(null)
  const saindo = useRef({ em: 0, texto: '' })
  function escolherVoz(sim: boolean) {
    if (k.busy || sim === fala) return
    void trackEvent('film_voice_selected', { voice_mode: sim ? 'characters' : 'narrator', was: fala ? 'characters' : 'narrator', surface: 'cartoon' })
    setFalta(false); setAvisoDaFala(null); setIdeias(false)
    const nossa = Boolean(k.ideaId || caminho || CENAS.some(x => mesmaIdeia(x.frase, k.idea)) || HISTORIAS_PRONTAS.some(h => mesmaIdeia(h.ideia, k.idea)))
    if (sim && nossa) { antesDaFala.current = { idea: k.idea, ideaId: k.ideaId }; escrever(EXEMPLO_COM_FALA_2512, true) }
    if (!sim) {
      const era = antesDaFala.current
      antesDaFala.current = null
      if (era && k.idea.trim() === EXEMPLO_COM_FALA_2512) { sample.current = era.idea; daqui.current = era.idea; k.setIdea(era.idea); k.setIdeaId(era.ideaId) }
    }
    setFalando(sim)
  }
  /** O mesmo pedido do Films com Cartoon e a fala. Um clique, um pedido. */
  function gerarComFala(texto: string) {
    if (saindo.current.texto === texto && Date.now() - saindo.current.em < 6_000) return
    try {
      const destino = pedidoComFala2512(texto, k.visitante, k.actor)
      saindo.current = { em: Date.now(), texto }
      void trackEvent('studio_simple_generate_clicked', { engine: 'seedance', duration: VOZ_DO_DESENHO_SEGUNDOS_2512, aspect: '9:16', language: 'en', verbatim: false, chars: texto.trim().length, surface: 'cartoon' })
      window.location.assign(destino)
    } catch { setAvisoDaFala('Your browser could not save this draft. Allow session storage and try again.') }
  }

  function escolherPersonagem(id: KidsCharacterId) {
    if (k.busy || k.character === id) return
    const novo = worldFor(id)
    k.setCharacter(id)
    // Só a nossa sugestão muda com o personagem. O texto da pessoa e a ideia pronta ficam.
    if (!k.ideaId && (caminho || !k.idea.trim())) {
      sample.current = novo?.paths[0].idea
      k.setIdea(sample.current ?? '')
    }
    if (!novo) setAntes(null)
  }
  function escolherCaminho(idea: string) {
    if (k.busy || k.idea === idea) return
    if (!caminho && (k.idea.trim() || k.ideaId)) setAntes({ idea: k.idea, ideaId: k.ideaId })
    k.setIdeaId(null)
    sample.current = idea
    k.setIdea(idea)
  }
  function restaurar() {
    if (!antes || k.busy) return
    k.setIdea(antes.idea)
    k.setIdeaId(antes.ideaId)
    setAntes(null)
  }
  function escrever(v: string, exemplo = false) {
    sample.current = exemplo ? v : undefined
    setAntes(null)
    setFalta(false)
    const texto = v.slice(0, CARTOON_IDEA_MAX_CHARS)
    daqui.current = texto
    k.setIdea(texto)
    k.setIdeaId(null)
  }
  /** COLAR-POR-CIMA-2512 — o texto colado entra no lugar da nossa sugestão, e não atrás dela. */
  function colar(e: ClipboardEvent<HTMLTextAreaElement>) {
    if (sample.current !== k.idea) return
    const f = e.currentTarget
    if (f && f.selectionStart !== f.selectionEnd && f.selectionEnd - f.selectionStart < f.value.length) return
    const nossa = !revisando && !k.sequel && ((UMA_TELA && Boolean(caminho)) || CENAS.some(x => mesmaIdeia(x.frase, k.idea)))
    const v = colarPorCima2512(nossa, e.clipboardData?.getData('text/plain'))
    if (v === null) return
    e.preventDefault()
    escrever(v)
  }
  function abrirCena(nome: string) {
    const nova = cenaPorId(nome)
    if (!nova || k.busy) return
    setCenaId(nome)
    if (isKidsCharacterId(nova.personagem ?? '', false)) k.setCharacter(nova.personagem as KidsCharacterId)
    if (!ideia.trim() || (UMA_TELA && caminho) || CENAS.some(x => ideiaDe(x.frase) === k.idea)) escrever(ideiaDe(nova.frase), true)
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'cartoon', example: nome, box: 'caixa_nova' })
  }
  function usarIdeia(id: KidsIdeaId, posicao: number) {
    k.setIdeaId(id)
    k.setIdea('')
    setIdeias(false)
    void trackEvent('create_cartoon_idea_chip_clicked', { idea: id, position: posicao })
    aoElenco()
  }
  function usarHistoria(id: KidsCharacterId, idea: string) {
    k.setCharacter(id)
    escolherCaminho(idea)
    setIdeias(false)
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'cartoon', example: id, box: 'caixa_nova' })
    aoElenco()
  }
  const aoElenco = () => {
    setFalta(false)
    // Uma ideia pronta só preenche: o próximo toque é o do botão.
    if (UMA_TELA) { window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="fluxo-ideia-segue"]')?.focus()); return }
    setEtapa('cast')
    window.scrollTo?.(0, 0)
  }
  /** Na tela única o botão escreve a história. Visitante vai ao cadastro e conta sem plano abre os planos: quem decide é o editor. */
  function comecar() {
    if (k.busy) return
    setFalta(false)
    if (gratis) { irGratis(); return }
    void k.write()
  }
  /** O botão está sempre aceso: sem texto, ele leva à caixa e diz o que falta. */
  function pedir(texto: string) {
    if (texto.trim() && fala) { gerarComFala(texto); return }
    if (texto.trim()) { if (UMA_TELA) comecar(); else aoElenco(); return }
    setFalta(true)
    campo.current?.focus()
  }
  // DESENHO-GRATIS-2512 [auditoria de 25/12: a home promete o 1º filme grátis e o desenho terminava em "See plans"] — quem ainda tem o filme grátis faz o
  // desenho dele de graça: a ideia vai para Films, com estilo de desenho e 15 s. Tamanho maior ou sem legenda é dos planos, e o botão muda.
  const podeGratis = UMA_TELA && !revisando && !k.renderView && !k.sequel && (k.visitante ? k.gratisNoPais : k.semPlano && k.filmeGratis)
  const gratis = podeGratis && k.duration === TRIAL_FREE_FILM_SECONDS && k.captions
  const precoDaFala = fala && signedIn && !podeGratis ? creditCostForDuration('cinematic_ai', true, VOZ_DO_DESENHO_SEGUNDOS_2512) : null
  // Até a pessoa escolher outro tamanho aqui, vale o do filme grátis. O rascunho da home e o de antes chegam com 35 s.
  useEffect(() => { if (podeGratis && !k.duracaoRestaurada && k.duration !== TRIAL_FREE_FILM_SECONDS) k.setDuration(TRIAL_FREE_FILM_SECONDS, false) }, [podeGratis, k])
  function irGratis() {
    void trackEvent('kids_cartoon_free_film_clicked', { surface: 'box', visitor: k.visitante, character: k.character })
    k.openFreeFilm({ button: 0, preventDefault() {} } as MouseEvent)
  }
  const aIdeia = () => { setEtapa('idea'); window.requestAnimationFrame(() => campo.current?.focus({ preventScroll: true })) }

  // Texto escrito antes de a página acordar está só no campo: entra no estado logo que ela acorda.
  useEffect(() => { const noCampo = campo.current?.value ?? ''; if (UMA_TELA && !ideia && noCampo.trim()) escrever(noCampo) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- só ao acordar

  // A história pronta de um personagem começa pelo verbo; na caixa ela aparece com o nome dele.
  const naCaixa = UMA_TELA && caminho ? `${k.char.name} ${k.idea}` : ideia
  const exemploNaCaixa = !revisando && !k.sequel && ideia && (pronta || sample.current === k.idea)
  useEarlyIdea(campo, exemploNaCaixa ? naCaixa : undefined, text => {
    const query = new URLSearchParams(window.location.search)
    if (query.has('draft') && (query.get('resume') === '1' || query.get('volta') === '1')) {
      sample.current = undefined
      return
    }
    escrever(text)
  })
  useAlturaDoCampo(campo, revisando ? k.script : naCaixa, tela)

  const legenda: Ajuste = { id: 'legenda', nome: k.t.captionsToggle, valor: t(k.captions ? 'Captions on' : 'No captions'), naLinha: true,
    menu: () => <div className="cx-pilha">
      <label key={k.t.captionsToggle} className="cx-marcar" data-kids-captions="1"><input type="checkbox" checked={k.captions} onChange={e => k.setCaptions(e.target.checked)} />{k.t.captionsToggle}</label>
      <p className="cx-nota-menu">{k.t.captionsHint}</p>
    </div> }
  // Na revisão a história já nasceu para este personagem, língua e duração: só a legenda ainda muda.
  const ajustes: Ajuste[] = revisando ? [legenda] : [
    { id: 'duracao', nome: k.t.duration, valor: `${k.duration} s`, naLinha: true, disabled: k.busy,
      menu: f => <div className="cx-opcoes cx-durations">{KIDS_CARTOON_DURATIONS.map(d => <button type="button" key={d} className="cx-opcao" aria-pressed={k.duration === d} data-kids-duration={String(d)} disabled={k.busy} onClick={() => { k.setDuration(d); f() }}><b>{t(`${d} s`)}</b><small>{t(d === 15 ? 'One scene' : d <= 35 ? 'Short story' : 'Full episode')}</small></button>)}</div> },
    { id: 'narracao', nome: k.t.language, valor: k.languageLabel, naLinha: true, disabled: k.busy,
      menu: () => <div className="cx-pilha">
        <label className="cx-rotulo" htmlFor="cx-lingua-desenho">{k.t.language}</label>
        <select id="cx-lingua-desenho" className="cx-sel" value={k.language} disabled={k.busy} onChange={e => { if (isKidsCartoonLanguage(e.target.value)) k.setLanguage(e.target.value) }}>
          {NARRATION_LANGUAGES.map(l => <option key={l.code} value={l.code} lang={l.code} dir={l.rtl ? 'rtl' : 'ltr'}>{l.native}</option>)}
        </select>
        <p className="cx-nota-menu">{k.t.rules}</p>
      </div> },
    legenda,
  ]

  const quemEstrela: Ajuste = { id: 'personagem', nome: k.t.character, valor: k.char.name, rosto: rostoPequeno(k.char), naLinha: true, disabled: k.busy,
    menu: f => <div className="cx-rostos" role="group" aria-label={k.t.character}>
      {k.characters.map(c => <button key={c.id} type="button" className="cx-rosto" aria-pressed={k.character === c.id} disabled={k.busy} data-kids-character={c.id} onClick={() => { escolherPersonagem(c.id); f() }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={rostoPequeno(c)} alt="" width={68} height={68} loading="lazy" /><span>{c.name}</span>
      </button>)}
    </div> }
  const vozes = [[false, 'Narrator tells the story', null], [true, 'The character talks', LINHA_DA_FALA_2512]] as const
  const voz: Ajuste = { id: 'voz', nome: 'Voice', valor: fala ? 'The character talks' : 'Narrator', naLinha: true, disabled: k.busy,
    menu: f => <div className="cx-pilha">
      <div className="cx-opcoes fa-vozes" role="group" aria-label={t('Voice')}>{vozes.map(([sim, nome, linha]) => <button type="button" key={nome} className="cx-opcao" aria-pressed={fala === sim} data-voz={sim ? 'characters' : 'narrator'} disabled={k.busy} onClick={() => { escolherVoz(sim); f() }}><b>{t(nome)}</b>{linha && <small>{t(linha)}</small>}</button>)}</div>
      <p className="cx-nota-menu">{t('When the character talks, it comes from your idea. Write the idea in English.')}</p>
    </div> }
  const fixo = (id: string, nome: string, valor: string): Ajuste => ({ id, nome, valor, naLinha: true, disabled: true, menu: () => null })
  const ferramentas = fala
    ? [fixo('duracao', k.t.duration, `${VOZ_DO_DESENHO_SEGUNDOS_2512} s`), fixo('personagem', k.t.character, 'From your idea'), voz, fixo('narracao', k.t.language, 'English')]
    : [ajustes[0], quemEstrela, ...(podeFalar ? [voz] : []), ...ajustes.slice(1)]

  const semSaldo = revisando && k.costLine.enough === false
  const importada = revisando && k.character === 'lumi' && !k.idea && !k.ideaId
  const naPorta = revisando && conflictingDoor(k.idea, k.script)
  const semTexto = !(revisando ? k.script : ideia).trim()
  // O mesmo botão de hoje, com o mesmo caminho para cada caso. Só o lugar mudou.
  const botao: { ir: () => void; rotulo: string; custo?: number; parado?: boolean } = importada && k.visitante
    ? { ir: () => { void k.write() }, rotulo: t('Sign in to continue'), parado: semTexto || Boolean(k.editedRefusal) }
    : revisando && ((k.semPlano && !k.visitante) || (semSaldo && !k.recargaPintou))
      ? { ir: k.plansFromReview, rotulo: k.t.plans }
      : revisando
        ? { ir: () => { if (!semSaldo) void k.make() }, rotulo: k.t.make, custo: k.cost, parado: semTexto || semSaldo || Boolean(k.editedRefusal) }
        : k.semPlano && !k.visitante
          ? { ir: k.irAosPlanos, rotulo: k.t.plans }
          : { ir: () => { void k.write() }, rotulo: k.stage === 'writing' ? k.t.writing : k.sequel ? k.t.write : t('Choose {name}').replace('{name}', k.char.name), parado: semTexto || k.busy }

  const passo = tela === 'ready' ? 'Ready' : tela === 'filming' ? 'Filming' : tela === 'script' ? 'Script' : 'Idea'
  const rosto = retratoGrande(k.character) ?? k.char.portrait
  // A carta da frente da revisão é a cena da ideia escolhida, na abertura ou em More ideas. Texto da pessoa segue com o retrato.
  const escolhida = HISTORIAS_PRONTAS.find(h => h.id === k.character && h.midia && (h.midia === CENAS.find(c => c.personagem === k.character && mesmaIdeia(c.frase, k.idea, true))?.nome || k.idea.startsWith(h.ideia)))?.midia
  const daFrente = escolhida ? { imagem: capaDaIdeia(escolhida), video: trechoDaIdeia(escolhida) } : { imagem: rosto }
  const retrato = { id: k.character, capa: rosto, foco: '50% 40%' }

  // A caixa clara é da primeira tela. Continuação e revisão seguem com o texto grande.
  const caixa = tela === 'idea' && !k.sequel
  const escrita = <textarea id="cx-ideia" ref={campo} className="fa-texto" data-testid="caixa-nova-idea" rows={caixa ? 3 : 1} dir="auto" data-kids-story={revisando ? '1' : undefined}
    data-tam={caixa ? undefined : semTexto ? 'g' : tamanhoDoTexto(revisando ? k.script : ideia)} value={revisando ? k.script : naCaixa} disabled={!revisando && k.busy}
    aria-label={t(revisando ? 'Your script' : 'Your idea')} placeholder={revisando ? k.t.storyHint : fala ? EXEMPLO_COM_FALA_2512 : t(CAIXA_NOVA_CARTOON_PLACEHOLDER)}
    data-early-idea="" data-idea-sample={exemploNaCaixa ? '' : undefined}
    onPaste={colar} onChange={e => revisando ? k.setScript(e.target.value.slice(0, KIDS_HANDOFF_PROMPT_MAX_CHARS)) : escrever(e.target.value)}
    onKeyDown={e => { if (!revisando && e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !semTexto && !k.busy) { e.preventDefault(); if (k.sequel) botao.ir(); else pedir(e.currentTarget.value) } }} />

  return <Palco tela={tela} luz={luzDaCena(CENAS.find(c => c.personagem === k.character)?.nome ?? cena.nome)}
    fundo={<Fundo filme={tela === 'idea' && !anterior ? filmeDaCena(cena, celular) : retrato} apagado={tela !== 'idea' || Boolean(anterior) || fala} />}
    dados={{ 'data-uma-tela': UMA_TELA ? '' : undefined, 'data-create-shell': 'cartoon', 'data-caixa-nova-tela': '', 'data-kids-cartoon': 'template', 'data-stage': k.stage, 'data-cartoon-etapa': revisando ? 'review' : k.renderView ? 'render' : 'idea' }}>
    <style dangerouslySetInnerHTML={{ __html: CARTOON_CAIXA_CSS + (k.renderView ? KIDS_TEMPLATE_CSS : '') }} />
    <Topo produto="cartoon" passo={passo} voltar={revisando ? { Idea: k.backToIdea } : undefined} visitante={k.visitante} compra={{ ideia: k.idea, antes: k.guardarRascunho }} />

    {k.renderView ? <div className="fa-sala">{k.estreia}</div> : <>
      {tela === 'cast' && <div className="fa-elenco" ref={elenco} data-ocupado={k.busy || undefined}><CartoonCast cast={k.characters} selected={k.character} busy={k.busy} choose={escolherPersonagem} foto={retratoGrande} /></div>}
      {anterior && <div className="fa-anterior"><PreviousCartoon key={anterior + k.character} id={anterior} character={k.character} part={k.episodeNumber} /></div>}
      {revisando && <Cartas rotulo={t('Scene')} cartas={cartoonBeats(k.script, k.duration).map((beat, i) => ({ id: 'cena-' + i, texto: beat, ...(i ? { imagem: rosto } : daFrente) }))} legenda={`${k.char.name} · ${t(`${k.duration} s`)} · ${k.languageLabel}`} />}

      <section className="fa-coluna" aria-labelledby="fa-titulo">
        {tela === 'cast'
          ? <><h1 id="fa-titulo" className="fa-titulo" aria-live="polite">{k.char.name}</h1><p className="fa-ideia"><bdi>{ideia ? (world?.paths.some(p => ideia.startsWith(p.idea)) ? `${k.char.name} ${ideia}` : ideia) : k.char.kind[k.ideaLang]}</bdi> <button type="button" onClick={aIdeia} disabled={k.busy}>{t('Edit idea')}</button></p></>
          : <h1 id="fa-titulo" className={caixa ? 'fa-pergunta' : 'fa-leitor'}>{revisando ? t('Your script') : k.sequel ? t('Next episode') : t('What do you want to make?')}</h1>}
        {anterior !== undefined || (tela === 'idea' && k.sequel) ? <p className="fa-suave" data-cartoon-continuation={k.character}>{k.episodeNumber ? `${t('Chapter')} ${k.episodeNumber} · ` : ''}{k.char.name} · {t(`${k.duration} s`)}{k.nextTitle ? ` · ${k.nextTitle}` : ''}</p> : null}
        {signedIn && <FilmeEmAndamento />}
        {tela !== 'cast' && (caixa ? <CaixaDaIdeia campo={campo} falta={falta} pe={<>
          {fala ? <span /> : <button type="button" className="fa-mais-ideias" aria-haspopup="dialog" aria-expanded={ideias} onClick={() => setIdeias(true)}>{t('More ideas')}</button>}
          <Vai data-testid="fluxo-ideia-segue" onClick={() => pedir(campo.current?.value ?? ideia)} aria-busy={k.busy || undefined} custo={UMA_TELA && signedIn && !k.semPlano && !k.busy ? precoDaFala ?? k.cost : precoDaFala}>{UMA_TELA && k.busy ? k.t.writing : t((fala ? podeGratis : gratis) ? 'First film free' : 'Generate video')}</Vai>
        </>}>{escrita}{UMA_TELA && <Ajustes ajustes={ferramentas} extra={fala ? undefined : fechar => <div className="fa-caminhos fa-historia">
          {world && <CartoonPaths world={world} cast={k.characters} idea={k.idea} busy={k.busy} choose={idea => { escolherCaminho(idea); fechar() }} revert={antes && caminho ? restaurar : undefined} />}
          <StoryGuests key={k.character} lead={k.char} cast={k.characters} idea={naCaixa} language={k.language} busy={k.busy} onChange={escrever} />
          <OwnCharacter busy={k.busy} />
          {k.series}
        </div>} />}</CaixaDaIdeia> : escrita)}
        {tela === 'idea' && k.restorePrevious && <p className="fa-suave"><button type="button" className="fa-link" disabled={k.busy} onClick={k.restorePrevious}>{restoreDraftLabel[k.ui] ?? restoreDraftLabel.en}</button></p>}
        {tela === 'idea' && k.sequel && semTexto && <p className="fa-suave">{t(CAIXA_NOVA_CARTOON_PLACEHOLDER)}</p>}
        {fala && <p className="fa-suave" data-desenho-fala={podeGratis ? 'gratis' : 'creditos'}>{t(LINHA_DA_FALA_2512)}{podeGratis && <>. {comNumeros(t, `Your first ${VOZ_DO_DESENHO_SEGUNDOS_2512} s cartoon is free.`)}</>}</p>}
        {avisoDaFala && fala && <p className="fa-aviso" role="alert">{t(avisoDaFala)}</p>}
        {tela === 'idea' && !fala && (podeGratis
          ? <p className="fa-suave" data-desenho-gratis={gratis ? 'sim' : 'plano'}>{gratis
            ? comNumeros(t, `Your first ${TRIAL_FREE_FILM_SECONDS} s cartoon is free. With a plan, {name} looks the same in every episode.`).replace('{name}', k.char.name)
            : `${k.fechouPlanos ? t('Your text is saved.') + ' ' : ''}${t('This one comes with a plan.')}`} {gratis ? <Link href={k.plansHref} onClick={k.keepForPlans}>{k.t.plans}</Link> : <button type="button" className="fa-link" onClick={irGratis} disabled={k.busy || semTexto}>{k.t.freeFilmCta}</button>}</p>
          : k.fechouPlanos ? <div className="fa-parado" role="status" data-parede=""><p>{t('Your text is saved.')} {t('This one comes with a plan.')}</p><Link href={k.plansHref} onClick={k.keepForPlans}>{t('View plans')}</Link></div> // SAIDA-DA-PAREDE-2712
          : <p className="fa-suave">{t('Included in paid plans')}{k.semPlano && signedIn && <> <Link href={k.plansHref} onClick={k.keepForPlans}>{k.t.plans}</Link></>}</p>)}
        {!revisando && ideia.length > CARTOON_IDEA_MAX_CHARS * .8 && tela === 'idea' && <p className="fa-suave" aria-live="polite">{ideia.length} / {CARTOON_IDEA_MAX_CHARS}</p>}

        {tela === 'cast' && <div className="fa-caminhos">
          {world && <CartoonPaths world={world} cast={k.characters} idea={k.idea} busy={k.busy} choose={escolherCaminho} revert={antes && caminho ? restaurar : undefined} />}
          <StoryGuests key={k.character} lead={k.char} cast={k.characters} idea={ideia} language={k.language} busy={k.busy} onChange={escrever} />
        </div>}

        {(revisando ? k.editedRefusal ?? k.error : k.error) && <p className="fa-aviso" role="alert">{t((revisando ? k.editedRefusal ?? k.error : k.error) ?? '')}</p>}
        {naPorta && <p className="fa-aviso" role="status" data-scene-warning="door">{t('The door changes location. Check the story before generating.')}</p>}
        {revisando && !k.editedRefusal && <ShortSpeechHint ui={k.ui} language={k.language} duration={k.duration} script={k.script} onEdit={k.busy ? undefined : () => campo.current?.focus()} />}
        {revisando && k.pairInput}

        {(tela !== 'idea' || k.sequel) && <Ajustes ajustes={ajustes} antes={revisando ? <>
          {!importada && <button type="button" disabled={k.busy} onClick={() => { void k.write() }}>{k.t.again}</button>}
          <button type="button" onClick={k.backToIdea}>{k.t.back}</button>
        </> : undefined}
          extra={revisando ? <div className="cx-pilha"><p className="cx-nota-menu">{k.t.storyHint}</p><p className="cx-nota-menu">{k.t.rules}</p></div> : k.series ?? undefined} />}

        <div className="fa-acoes">
          {!caixa && <Vai data-testid="cartoon-caixa-generate" onClick={botao.ir} disabled={botao.parado} custo={botao.custo ?? null} aria-describedby="fa-confianca">{botao.rotulo}</Vai>}
          {semSaldo && !k.semPlano && !importada && k.shorterFits && <button type="button" className="fa-vidro" onClick={() => { k.setDuration(15); void k.write(15) }}>{t(k.shorterLabel)}</button>}
          {revisando && !k.semPlano && !k.visitante && k.costLine.enough !== false && <BuyCreditsLink surface="kids_cartoon" idea={k.idea.trim() || null} onOpen={k.guardarRascunho} />}
        </div>
        {revisando && <p className="fa-suave" data-kids-cost="1" data-enough={String(k.costLine.enough)}>{t(k.costLine.text)}</p>}
        {k.stage === 'failed' && k.needPlans && !k.recargaPintou && <p className="fa-suave"><Link href={k.plansHref} onClick={k.keepForPlans}>{k.t.plans}</Link></p>}
        {revisando && !k.semPlano && !k.visitante && (semSaldo || (k.stage === 'failed' && k.needPlans)) && <SubscriberUpgradeNudge surface="kids_cartoon_sem_saldo" topup idea={k.idea.trim() || null}
          onShown={() => k.setRecargaPintou(true)} plansHref={k.plansHref}
          onChoice={choice => choice === 'plans' ? k.keepForPlans() : k.guardarRascunho()}
          onDone={b => { if (typeof b === 'number') k.setBalance(b); else k.readBalance() }} />}
        {!revisando && !fala && !podeGratis && k.semPlano && k.filmeGratis && !k.visitante && <p className="fa-suave" data-kineo="kids-filme-gratis">{k.t.freeFilmNote} <Link href={CARTOON_FREE_FILM_HREF} onClick={event => { void trackEvent('kids_cartoon_free_film_clicked', { surface: 'top' }); k.openFreeFilm(event) }}>{k.t.freeFilmCta}</Link></p>}
        {!revisando && k.episodioGratis}
        {(tela !== 'idea' || (UMA_TELA && caixa)) && <ul className="fa-confianca" id="fa-confianca" aria-label={t('Before you generate')}>{(revisando ? CAIXA_NOVA_CARTOON_CONFIANCA.slice(1) : UMA_TELA && caixa ? CAIXA_NOVA_CARTOON_CONFIANCA.slice(fala ? 1 : 0, 2) : CAIXA_NOVA_CARTOON_CONFIANCA).map(f => <li key={f}>{t(f)}</li>)}</ul>}
        <LugarDoAviso />
      </section>

      {tela === 'idea' && !k.sequel && !fala && <nav className="fa-cenas" aria-label={t('Try one')}>
        {UMA_TELA && !cenaDele && <span className="fa-lead" data-lead={k.character}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={retratoGrande(k.character) ?? k.char.portrait} width={160} height={160} alt={k.char.name} loading="lazy" decoding="async" />
        </span>}
        {CENAS.map(x => <button key={x.nome} type="button" aria-pressed={UMA_TELA ? x === cenaDele : x === cena} data-cx-exemplo={x.nome} aria-label={t(x.frase)} onClick={() => abrirCena(x.nome)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={miniZero(x.nome)} width={640} height={360} alt="" loading="lazy" decoding="async" />
        </button>)}
      </nav>}
    </>}
    {k.episodios && <div className="fa-depois">{k.episodios}</div>}

    {ideias && <Ideias fechar={() => setIdeias(false)} cartas={HISTORIAS_PRONTAS.flatMap(h => {
      const ator = k.characters.find(x => x.id === h.id)
      const filme = h.midia
      return ator ? [{ id: h.chave, titulo: h.daAbertura ? undefined : ator.name, texto: t(h.frase), filme, imagem: filme ? undefined : ator.portrait, selo: h.original ? 'Kineo Originals' : undefined, dados: { 'data-cx-exemplo': h.chave }, usar: () => usarHistoria(h.id, h.daAbertura ? ideiaDe(h.ideia) : h.ideia) }] : []
    })}>
      <div className="fa-prontas" role="group" aria-label={t('Quick ideas')} data-cx-ideias="">{KIDS_IDEAS.map((i, n) => <button key={i.id} type="button" data-kids-idea={i.id} disabled={k.busy} onClick={() => usarIdeia(i.id, n + 1)}>{i[k.ideaLang]}</button>)}</div>
    </Ideias>}
  </Palco>
}
