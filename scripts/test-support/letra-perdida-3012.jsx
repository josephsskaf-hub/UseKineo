const React = require('react')
const dom = require('react-dom')
const { AccountActorContext } = require('@/components/AccountActorContext')
const Maestro = require('@/components/Maestro2912').default
const { filmEntry } = require('@/lib/create/publicEditor')
const { ideiaDaAba } = require('@/lib/create/ideiaDaAba2512')
const conta = window.caso === 'Visitante' ? null : 'pessoa-teste'
const tipo = window.tipo
const telas = {
  Film: require('@/components/create/StudioNaMoldura').default,
  Cartoon: require('@/components/create/KidsCartoonNaCaixa').default,
  Clip: require('@/components/create/ClipNaMoldura').default,
  Ads: require('@/app/(dashboard)/ads/v2/AdsV2Escolha').default,
  Image: require('@/app/(dashboard)/images/ImagesClient').default,
  Studio: require('@/app/(dashboard)/studio/StudioClient').default,
  Simples: require('@/components/studio/StudioSimples').default,
  Recreate: require('@/app/recreate/RecreateClient').default,
  Series: require('@/components/temporada/TemporadaCriar').default,
}
const padrao = { motor: 'seedance', campanha: 'create_film', showFilmStyle: true, showClip: true, showRecreate: true, fluxoA: true }
const props = {
  Film: { ...padrao, caixaNova: true, entry: filmEntry({}, !conta, true), proximoNaCaixa: !!conta, ideiaInicial: '' },
  Cartoon: { ...padrao, accountId: conta, visitante: false, planSeries: true, falaNoDesenho: true },
  Clip: { measurementActor: conta },
  Ads: { moldura: true, lang: 'en', ownerKey: conta },
  Image: { publicEditor: true, visitor: false },
  Simples: { ...padrao, filmes: [] },
  Recreate: { signedIn: true, accountKey: conta, initialId: 'elevador', internalTools: true, currentFlow: true, flowBasePath: '/recreate' },
  Series: { conta, precos: {} },
}
window.rascunho = () => ideiaDaAba(conta)?.texto
window.versao = React.version
if (window.caso === 'Editar') {
  const { saveEpisodeReview, readEpisodeReview } = require('@/lib/growth/episodeReview1212')
  const parent = new URLSearchParams(location.search).get('episode_review')
  saveEpisodeReview({ owner: conta, parent, script: 'A fox runs home.', choice: null, previousSeconds: 15, previousEngine: null })
  window.rascunho = () => readEpisodeReview(conta, parent)?.script
}

// O setter mantém a identidade. Até as chamadas com valor igual entram na contagem.
let efeito = false
const setters = new WeakMap()
for (const name of ['useEffect', 'useLayoutEffect']) {
  const original = React[name]
  function contar(fn) {
    const anterior = efeito
    efeito = true
    try { return fn() } finally { efeito = anterior }
  }
  React[name] = (fn, deps) => original(() => {
    const cleanup = contar(fn)
    if (cleanup) return () => contar(cleanup)
  }, deps)
}
for (const name of ['useState', 'useReducer']) {
  const original = React[name]
  React[name] = (...args) => {
    const [value, dispatch] = original(...args)
    if (!setters.has(dispatch)) setters.set(dispatch, v => {
      if (efeito && window.letra) window.letra.sets.push(new Error().stack.split('\n')[2])
      dispatch(v)
    })
    return [value, setters.get(dispatch)]
  }
}
if (window.caso === 'Episodio') {
  const { ideia } = require('@/lib/proximoEpisodioStudio').ideiaDoProximoEpisodio({
    ficha: { formato: 'story', origem: 'modelo', fichas: ['Lina, a pilot in a white suit'] },
    titulo: 'The Quiet Orbit', narracao: 'Lina finds a lost satellite.',
    episodio: { title: 'A Knock in the Dark', script: 'HOOK\nLina cuts the radio. The knocking comes from inside her helmet.' },
  })
  const q = { duration: '35', script_mode: 'ai', prompt: ideia, engine: 'seedance', series: '1', continuation_source: 'next_episode_button', series_parent: 'd6190ff0-4a43-4fd7-9d63-6a27cd1ab457' }
  const entry = filmEntry(q, false, true)
  entry.origem = require('@/lib/create/chegadaNaTelaNova2412').chegadaNaTelaNova(q).origem
  Object.assign(props.Film, { entry, ideiaInicial: entry.text, proximoNaCaixa: false })
}
// Quem acabou de criar a conta volta com o rascunho de visitante e continua escrevendo.
if (window.caso === 'Volta') {
  const { saveGuestFilmDraft } = require('@/lib/create/publicEditor')
  const q = saveGuestFilmDraft({ text: 'A boy finds a tiny lantern in the snow.', duration: 15, language: 'auto', aspect: '9:16', verbatim: false, engine: 'seedance', dialogue: null }, localStorage)
  Object.assign(props.Film, { entry: filmEntry(Object.fromEntries(q), false, true), ideiaInicial: '', proximoNaCaixa: false })
}
const Tela = telas[tipo]
dom.createRoot(document.getElementById('app')).render(
  <AccountActorContext.Provider value={conta}><Maestro><Tela {...props[tipo]} /></Maestro></AccountActorContext.Provider>
)
