// KINEO-FILTROS-2-3-0112 — guardião dos Filtros 2 e 3 (ordem do dono na Mesa do Gemini, 01/12 22:47). Sem rede, sem banco, sem fal, sem render.
// Executa os módulos REAIS (loader offline) e confere onde a rota, o compose e as telas os ligam. Cada mutante muda UMA fonte e precisa deixar ao
// menos uma verificação vermelha: é a prova de que o guardião morde.
//   (a) o pedido FALADO ao Gemini: referência em linguagem natural (nenhum <IMAGE_REF_n>) e a fala sem aspas;
//   (b), (c) e a lista do (d): na 2ª entrega (mesma branch), com o guardião estendido.
//   (d) close de relógio/placa/documento sem marca nem letra;
//   (F3) uma oferta por vez no /pricing: relógios, cartão de resgate, aviso de saída e modal; a Black Friday some em BF2026_ENDS_AT.
// Rodar: node scripts/test-filtros-2-3-0112.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const raiz = process.cwd()
const lf = (rel) => fs.readFileSync(path.join(raiz, rel), 'utf8').replace(/\r\n/g, '\n')
const F = {
  fala: 'lib/cinematic/falaDosPersonagens2511.ts',
  elenco: 'lib/cinematic/elencoCanonico0112.ts',
  rota: 'app/api/generate-video-cinematic/route.ts',
  genero: 'lib/narration/generoDoNarrador0112.ts',
  nicho: 'lib/narration/niche-mapping.ts',
  composeLib: 'lib/compose.ts',
  compose: 'app/api/compose/route.ts',
  clique: 'lib/audioNoCliqueServer.ts',
  lista: 'lib/meta95/listaPedida0112.ts',
  ideia: 'lib/meta95/ideiaNoEscritor.ts',
  close: 'lib/cinematic/closeSemMarca0112.ts',
  f2: 'lib/growth/funil2Pricing0112.ts',
  pricing: 'app/pricing/PricingClient.tsx',
  hook: 'components/pricing/AnnualOfferCountdown.tsx',
  saida: 'components/ExitIntentOffer.tsx',
  resgate: 'components/Offer290RescueCard.tsx',
  modal: 'components/WelcomeOfferModal.tsx',
  bf: 'components/BlackFridayBanner.tsx',
  popup: 'lib/growth/popupDaVisita0112.ts',
  ugc: 'components/ugc/UgcPages.tsx',
}
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const FIX = JSON.parse(fs.readFileSync(path.join(raiz, 'scripts/test-support/gemini-499143ac.json'), 'utf8'))

function mundo(mutar = {}) {
  const norm = (rel) => String(rel).replace(/\\/g, '/').replace(/^.*?(?=(?:lib|app|components)\/)/, '')
  const load = createOfflineLoader({ env: { OPENAI_API_KEY: 'k' }, source: (rel, src) => { const r = norm(rel); return mutar[r] ? mutar[r](src.replace(/\r\n/g, '\n')) : src } })
  const fonte = (rel) => (mutar[rel] ? mutar[rel](lf(rel)) : lf(rel))
  return { load: (rel) => load('@/' + rel), fonte }
}

async function verificar({ load, fonte }) {
  // ── (a) o pedido falado ao Gemini ─────────────────────────────────────────────────────────────────────────────
  const fala = load(F.fala)
  const lidas = fala.lerFalas2511(['Elias: The storm is coming tonight.', 'Mara: "I hear a boat calling."', 'Elias: Then we give them light.', 'Elias: They made it home.'], [['Elias Ward', 'Elias'], ['Mara Quinn', 'Mara']], 4)
  const VOZES = ["speaks in a clear, natural older man's voice", "speaks in a clear, natural young woman's voice"]
  for (const opcoes of [{}, { semAspas: false }, { semAspas: true }]) {
    const g = fala.geminiFaladoDoKling4(FIX.kling4_input, ['Elias Ward', 'Mara Quinn'], lidas.falas, VOZES, opcoes)
    assert('entrada' in g, '(a) o pedido falado nasce')
    const p = g.entrada.prompt
    assert(!/IMAGE_REF/.test(p), `(a) nenhum <IMAGE_REF_n> no pedido falado (${JSON.stringify(opcoes)})`)
    assert(!/says: "/.test(p) && !/["“”]/.test(p.split('\n').slice(1).map((l) => l.replace(/^.*?says: /, '')).join(' ').replace(/exactly as the author wrote: "[^"]*"/g, '')), `(a) a fala vai sem aspas (${JSON.stringify(opcoes)})`)
    assert(p.includes(' Elias Ward says: The storm is coming tonight.') && p.includes(' Mara Quinn says: I hear a boat calling.'), '(a) "X says: texto"')
    assert(p.includes('REFERENCES: The first reference image shows Elias Ward and the second reference image shows Mara Quinn; each keeps the same look and the same voice'), '(a) o cabeçalho diz qual imagem é quem, em linguagem natural')
    assert(p.includes('the person in the first reference image') && p.includes('the person in the second reference image'), '(a) @Image1/@Image2 viram "the person in the first/second reference image"')
    assert(!p.includes('Mouth closed, no speaking'), '(a) a cauda da boca sai do pedido falado')
  }
  assert.equal(fala.FALA_SEM_ASPAS_3011, 'all', '(a) a chave das aspas vale para todo cliente')

  const rota = fonte(F.rota)
  // ── (d) o close sem marca ──
  const cl = load(F.close)
  const K4 = 'Extreme close-up of an old wristwatch on a wooden table, soft light. Mouth closed, no speaking.'
  assert.equal(cl.planoComCloseSemMarca0112(K4), 'Extreme close-up of an old wristwatch on a wooden table, soft light. Unbranded, no text, no letters. Mouth closed, no speaking.', '(d) close de relógio: a frase antes da cauda da boca')
  assert(cl.planoComCloseSemMarca0112('Close-up of a street sign at dusk').endsWith('. Unbranded, no text, no letters.'), '(d) close de placa')
  assert(cl.planoComCloseSemMarca0112('Macro shot of a contract on the desk, pen beside it').includes('Unbranded, no text, no letters.'), '(d) close de documento')
  for (const fora of ['Wide shot of a street with a sign', 'Close-up of her smiling face', 'Close-up of a sign that reads "OPEN"', 'Close-up of a watch with the brand logo', 'Close-up of a face, no signs, no documents']) {
    assert.equal(cl.planoComCloseSemMarca0112(fora), fora, `(d) fica como está: ${fora}`)
  }
  assert.equal(cl.planoComCloseSemMarca0112(cl.planoComCloseSemMarca0112(K4)), cl.planoComCloseSemMarca0112(K4), '(d) idempotente')
  assert.equal(cl.planoComCloseSemMarca0112('Close-up of a watch. ' + 'x'.repeat(495), 512), 'Close-up of a watch. ' + 'x'.repeat(495), '(d) sem espaço no teto: o plano de antes')
  assert(rota.includes('classicScenePrompts[i] = planoComCloseSemMarca0112(classicScenePrompts[i])') && rota.includes('kling4Prompts[i] = planoComCloseSemMarca0112(kling4Prompts[i], KLING4_PROMPT_MAX)'), '(d) a rota liga o close nos dois trilhos')

  // ── (F3) uma oferta por vez no /pricing ───────────────────────────────────────────────────────────────────────
  const f2 = load(F.f2)
  const calmo = { affiliateChecked: true, affiliateOffer: false, welcome20OnCard: false, monthlyOfferLive: false, annualOfferLive: false, welcomeInBfLive: false, bfOpen: false,
    welcomeOffersChecked: true, ofertaPrincipalVista: false, rescueCardShown: false, popupShown: null }
  const u = (x) => f2.pricingOfertaUnica0112({ ...calmo, ...x })
  igual(u({}), { countdown: true, rescueCard: true, exitIntent: true, welcomeModal: true }, '(F3) visita calma: tudo pode, um de cada vez')
  assert.equal(u({ affiliateOffer: true, monthlyOfferLive: true }).countdown, false, '(F3) o relógio cede à faixa do parceiro')
  assert.equal(u({ welcome20OnCard: true }).countdown, false, '(F3) e à faixa do WELCOME20')
  assert.equal(u({ monthlyOfferLive: true }).countdown, true, '(F3) o relógio sozinho fica')
  for (const campo of ['affiliateOffer', 'welcome20OnCard', 'monthlyOfferLive', 'annualOfferLive', 'welcomeInBfLive', 'bfOpen', 'ofertaPrincipalVista']) {
    const r = u({ [campo]: true })
    assert(!r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) ${campo}: nenhum extra (resgate, saída, modal)`)
  }
  for (const campo of ['affiliateChecked', 'welcomeOffersChecked']) {
    const r = u({ [campo]: false })
    assert(!r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) sem a leitura ${campo}: falha fechada`)
  }
  for (const rescueCardShown of [true, null]) {
    const r = u({ rescueCardShown })
    assert(r.rescueCard && !r.exitIntent && !r.welcomeModal, `(F3) cartão de resgate ${rescueCardShown}: nenhum pop-up junto`)
  }
  igual([u({ popupShown: 'exit_intent' }).welcomeModal, u({ popupShown: 'exit_intent' }).exitIntent], [false, true], '(F3) o aviso de saída abriu: o modal não')
  igual([u({ popupShown: 'welcome_modal' }).exitIntent, u({ popupShown: 'welcome_modal' }).welcomeModal], [false, true], '(F3) o modal abriu: o aviso de saída não')
  const pr = fonte(F.pricing)
  assert(pr.includes('const ofertaUnica0112 = pricingOfertaUnica0112({ ...ofertasDaVisita0112, welcomeOffersChecked: welcomeOffers.checked === true, ofertaPrincipalVista: ofertaPrincipalVista0112, rescueCardShown: rescueCardShown0112, popupShown: popupShown0112 })'), '(F3) o /pricing passa as leituras')
  assert(pr.includes('useEffect(() => { if (principalNaTela0112) setOfertaPrincipalVista0112(true) }, [principalNaTela0112])'), '(F3) a oferta principal vista fica na visita')
  assert(pr.includes('<ExitIntentOffer allowed={ofertaUnica0112.exitIntent} />'), '(F3) o aviso de saída obedece')
  assert(pr.includes('useEffect(() => { setPopupShown0112(popupDaVisita0112()); return ouvirPopupDaVisita0112(() => setPopupShown0112(popupDaVisita0112())) }, [])'), '(F3) o /pricing escuta o pop-up da visita')
  const pop = load(F.popup)
  assert.equal(pop.popupDaVisita0112(), null)
  assert.equal(pop.reservarPopupDaVisita0112('exit_intent'), true, '(F3) a 1ª reserva abre')
  assert.equal(pop.reservarPopupDaVisita0112('exit_intent'), true, '(F3) o mesmo pop-up de novo: pode')
  assert.equal(pop.reservarPopupDaVisita0112('welcome_modal'), false, '(F3) o outro pop-up na mesma visita: não abre')
  assert.equal(pop.popupDaVisita0112(), 'exit_intent')
  assert(pr.includes('{ofertaUnica0112.rescueCard ? <Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} /> : null}') && pr.split('<Offer290RescueCard').length === 2, '(F3) o cartão de resgate obedece')
  assert(pr.includes('}) && ofertaUnica0112.welcomeModal ? <WelcomeOfferModal delayMs={20000} surface="pricing" /> : null}'), '(F3) o modal obedece')
  const relogios = pr.slice(pr.indexOf('{ofertaUnica0112.countdown ? (<>'), pr.indexOf('</>) : null}'))
  assert(relogios.length > 0 && relogios.split('<AnnualOfferCountdown').length - 1 === 3 && pr.split('<AnnualOfferCountdown').length - 1 === 3, '(F3) os 3 relógios ficam dentro da regra')
  const hook = fonte(F.hook)
  assert(hook.includes('.finally(() => { if (alive) setChecked(true) })') && hook.includes('annualWelcomeInBf: welcomeInBf, checked }'), '(F3) a leitura das 3 h diz quando respondeu')
  const saida = fonte(F.saida)
  assert(saida.includes('if (!allowedRef.current) return // KINEO-FILTROS-2-3-0112') && saida.indexOf('if (!allowedRef.current) return') < saida.indexOf('shownRef.current = true'), '(F3) o aviso de saída não abre (nem gasta a vez) sem licença')
  assert(saida.includes("    if (!PROMO_CARDS_LIVE) return // KINEO-SEM-CARD-DE-PROMO-0411\n    if (!reservarPopupDaVisita0112('exit_intent')) return"), '(F3) o aviso de saída reserva a vaga do pop-up antes de abrir')
  const resgate = fonte(F.resgate)
  assert(resgate.includes('if (alive) onEligibilityRef.current?.(!!e?.eligible)') && resgate.includes("if (alive) onEligibilityRef.current?.(false)"), '(F3) o cartão diz se está na tela (erro = não)')
  assert(fonte(F.modal).includes("      if (!reservarPopupDaVisita0112('welcome_modal')) return // KINEO-FILTROS-2-3-0112 — o aviso de saída já abriu nesta visita\n      markWelcomeOfferSeen(Date.now())\n      setOpen(true)"), '(F3) o modal reserva a vaga do pop-up antes de abrir')
  // a Black Friday some por data
  const bf = fonte(F.bf)
  assert(bf.includes('return !Number.isFinite(nowMs) || nowMs >= Date.parse(BF2026_ENDS_AT)'), '(F3) o fim é BF2026_ENDS_AT')
  assert(bf.includes('|| bf2026EncerradaNoNavegador()) { setOpen(false); return }') && bf.includes('if (!alive || bf2026EncerradaNoNavegador()) { if (alive) setOpen(false); return }'), '(F3) passado o fim, a faixa e o selo não pintam')
  assert(bf.includes('fim = setTimeout(() => { if (alive) setOpen(false) }, Math.max(0, Math.min(Date.parse(BF2026_ENDS_AT) - Date.now()'), '(F3) a aba aberta apaga na virada')
  const ugc = fonte(F.ugc)
  assert(ugc.includes('export const bfLinksVisiveis0112 = (nowMs: number = Date.now()): boolean => Number.isFinite(nowMs) && nowMs < Date.parse(BF2026_ENDS_AT)'), '(F3) os links do UGC leem BF2026_ENDS_AT')
  assert(ugc.includes('{bfLinksVisiveis0112() ? <Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link> : null}'), '(F3) o item "Black Friday" do menu some depois do fim')
  assert.equal(ugc.split('semBfDepoisDoFim0112(').length - 1, 2, '(F3) os dois blocos de relacionados filtram a BF')
  assert(/links\.filter\(\(l\) => l\.href !== BF_EN_PATH && l\.href !== BF_PT_PATH\)/.test(ugc), '(F3) o filtro tira EN e PT')
  const bfLib = load('lib/billing/blackFriday2026.ts')
  assert.equal(bfLib.BF2026_ENDS_AT, '2026-12-02T05:00:00.000Z', '(F3) a constante é a de 02/12 05:00Z')
}

await verificar(mundo())
console.log('ok · real: (a) fala natural sem aspas, (d) close sem marca, (F3) uma oferta por vez e fim da BF')

const troca = (a, b) => (src) => {
  assert.equal(src.split(a).length, 2, `mutante sem alvo único: ${a.slice(0, 70)}`)
  return src.replace(a, b)
}
const MUTANTES = [
  ['a1 a referência volta a <IMAGE_REF_n>', { [F.fala]: troca('`the person in the ${ORDINAL_DA_REFERENCIA_0112[Number(n) - 1]} reference image`', '`<IMAGE_REF_${Number(n) - 1}>`') }],
  ['a2 a fala volta entre aspas', { [F.fala]: troca("`${quem[l.ref]} says: ${l.texto.replace(/[\"“”«»]/gu, '').trim()}`", '`${quem[l.ref]} says: "${l.texto}"`') }],
  ['a3 o cabeçalho volta ao <IMAGE_REF_0>', { [F.fala]: troca('    ? `The first reference image shows ${quem[0]} and the second reference image shows ${quem[1]};', '    ? `<IMAGE_REF_0> is ${quem[0]} and <IMAGE_REF_1> is ${quem[1]};') }, ],
  ['d4 close de relógio sem a frase', { [F.close]: troca('(?:wrist)?watch(?:es)?|wristwatch(?:es)?|', '') }],
  ['d5 a frase depois da cauda da boca', { [F.close]: troca("${FRASE_CLOSE_SEM_MARCA_0112}${comCauda ? CAUDA_DO_KLING4 : ''}", "${comCauda ? CAUDA_DO_KLING4 : ''} ${FRASE_CLOSE_SEM_MARCA_0112}") }],
  ['d6 letra pedida de propósito some', { [F.close]: troca(' || PEDE_LETRA_RE.test(lido)', '') }],
  ['F1 o relógio não cede à faixa do parceiro', { [F.f2]: troca('    countdown: !(i.affiliateOffer || i.welcome20OnCard),', '    countdown: true,') }],
  ['F2 o resgate aparece com oferta principal', { [F.f2]: troca(' && !pricingOfertaPrincipalNaTela(i)', '') }],
  ['F3 o pop-up abre junto do cartão de resgate', { [F.f2]: troca('  const popup = extras && i.rescueCardShown === false', '  const popup = extras') }],
  ['F4 a principal vista na visita é esquecida', { [F.f2]: troca(' && !i.ofertaPrincipalVista', '') }],
  ['F5 o resgate monta sem a regra', { [F.pricing]: troca('{ofertaUnica0112.rescueCard ? <Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} /> : null}', '<Offer290RescueCard surface="pricing" onEligibility={setRescueCardShown0112} />') }],
  ['F6 o aviso de saída ignora a licença', { [F.saida]: troca('    if (!allowedRef.current) return // KINEO-FILTROS-2-3-0112', '') }],
  ['F7 a faixa da BF segue depois do fim', { [F.bf]: troca(' || bf2026EncerradaNoNavegador()) { setOpen(false); return }', ') { setOpen(false); return }') }],
  ['F8 o menu do UGC segue com a BF', { [F.ugc]: troca('{bfLinksVisiveis0112() ? <Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link> : null}', '<Link href={pt ? BF_PT_PATH : BF_EN_PATH}>Black Friday</Link>') }],
  ['F10 dois pop-ups na mesma visita', { [F.popup]: troca('  if (aberto !== null && aberto !== nome) return false\n', '') }],
  ['F11 o modal abre sem reservar', { [F.modal]: troca("      if (!reservarPopupDaVisita0112('welcome_modal')) return", '      if (false) return') }],
  ['F9 a leitura das 3 h não fecha', { [F.hook]: troca('      .finally(() => { if (alive) setChecked(true) })', '') }],
]
let mortos = 0
for (const [nome, mutar] of MUTANTES) {
  let morreu = false
  try { await verificar(mundo(mutar)) } catch (e) { morreu = e?.code === 'ERR_ASSERTION' && !String(e?.message ?? '').startsWith('mutante sem alvo'); if (!morreu) console.log('   (erro que não é verificação:', String(e?.message ?? e).slice(0, 160), ')'); if (String(e?.message ?? '').startsWith('mutante sem alvo')) throw e }
  assert(morreu, `mutante vivo (o guardião não morde): ${nome}`)
  mortos++
  console.log(`  ✗ morto: ${nome}`)
}
console.log(`ok · ${mortos}/${MUTANTES.length} mutantes mortos`)
