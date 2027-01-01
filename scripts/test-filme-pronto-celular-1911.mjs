import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../app/(dashboard)/generate/GenerateClient.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

function problems(code) {
  const errors = []
  const check = (pass, description) => { if (!pass) errors.push(description) }
  // KINEO-UM-QUADRO-3011 [dono 30/11 "muito confuso"; CEO] — o cabeçalho ganhou data-ff-quem e os atalhos (Next film / More credits / Change
  // plan) foram para o "More", depois do player; o download e a oferta continuam antes do player no HTML
  const heading = code.indexOf('<div className="done-result-heading"')
  const download = code.indexOf('data-testid="done-download-top"', heading)
  const exits = code.indexOf('<FilmReadyExits ', heading)
  const offer = code.indexOf('<div className="done-ready-offer"', heading)
  const player = code.indexOf('<div className="done-result-preview">', heading)
  const hero = code.indexOf('<CinemaHero ', heading)
  const actions = code.slice(hero, code.indexOf('followUp={', hero))
  check(hero > heading && /actions=\{<>\s*<a\s+href=\{finalVideoUrl\}[\s\S]*?void handleDownload\(e\)[\s\S]*?data-testid="done-download-top"[\s\S]*?<\/a>\s*<\/>\}/.test(actions),
    'O MP4 fica nas ações do filme e baixa sem abrir a oferta')

  const mais = code.indexOf('<details className="ff-mais"', player)
  check(heading >= 0 && download > heading && offer > download && player > offer && mais > player && exits > mais, 'O download vem antes dos atalhos e da oferta, todos antes do player no HTML')
  check(/className="done-download-primary[^"\n]+"\s+style=\{\{ background: 'var\(--accent\)', color: 'var\(--on-accent\)'/.test(code), 'O download mantém destaque nos dois tamanhos')
  // A retomada retorna antes da tela normal. Cada uma tem um único lugar para a oferta.
  const saved = code.indexOf('const saved = serverActiveRender.delivery')
  const main = code.indexOf('<main data-um-quadro=', saved)
  const recovery = code.slice(saved, main)
  const slot = code.slice(code.indexOf('followUp={<>{readyOfferForFilm(', download), player)
  const exclusive = /readyOfferForFilm\(nextBox && publicVideoId \?\s*<SecondFilm [^>]+>\s*\{fullVersionOfferEligible \? link => <FilmReadyFullVersionUpsell [^>]+differentFilm=\{link\} \/> : undefined\}\s*<\/SecondFilm> : <>/.test(slot)
  check(saved > 0 && main > saved && recovery.includes('saved.owner === initialUserId && episodeActor === initialUserId &&') &&
    recovery.includes('return naLingua(<main') && recovery.includes('{showFull && <FilmReadyFullVersionUpsell videoId={saved.video} actor={saved.owner}') &&
    recovery.split('<FilmReadyFullVersionUpsell ').length === 2 && exclusive && slot.split('<FilmReadyFullVersionUpsell ').length === 3 &&
    code.split('<FilmReadyFullVersionUpsell ').length === 4 && code.split(': firstFilmContinuation}').length === 2, 'Cada oferta tem uma só posição')
  check(/\{fullVersionOfferEligible\s*\? <FilmReadyFullVersionUpsell videoId=\{publicVideoId\} actor=\{initialUserId\} umaOferta=\{umQuadro\} freeFilmSeconds=\{finalVideoSeconds \?\? duration\} \/>\s*: deliveryOfferSlot === 'next_film'\s*\? <FilmDeliveryPlanOffer [^<>]+\/>\s*: firstFilmContinuation\}/.test(code), 'A oferta corresponde à conta e ao filme')
  return errors
}

assert.deepEqual(problems(source), [])
const mutants = [
  ['actions={<>\n                <a\n                  href={finalVideoUrl}', 'actions={<>\n                <a\n                  href="/pricing"', 'O MP4 fica nas ações do filme e baixa sem abrir a oferta'],
  ['</SecondFilm> : <>', '</SecondFilm> : null)}{<>', 'Cada oferta tem uma só posição'],
  ['saved.owner === initialUserId && episodeActor === initialUserId &&', '', 'Cada oferta tem uma só posição'],
  ['<FilmReadyExits videoId={publicVideoId} plan={commercialPlan} showPurchaseLinks={!useUnifiedDeliveryOffer && !sameFilmRequested} showPlanLink={!isPaidAccount && !sameFilmRequested} />', '', 'O download vem antes dos atalhos e da oferta, todos antes do player no HTML'],
  ['<div className="done-ready-offer" ref={fullVersionOfferEligible ? fullVersionOfferRef : undefined}>', '<div className="done-ready-offer" ref={fullVersionOfferEligible ? fullVersionOfferRef : undefined}><FilmReadyFullVersionUpsell videoId={publicVideoId} actor={initialUserId} umaOferta={umQuadro} />', 'Cada oferta tem uma só posição'],
  ['{fullVersionOfferEligible\n', '{!fullVersionOfferEligible\n', 'A oferta corresponde à conta e ao filme'],
  [": deliveryOfferSlot === 'next_film'\n", ": deliveryOfferSlot === 'full_version'\n", 'A oferta corresponde à conta e ao filme'],
]
for (const [original, replacement, expected] of mutants) {
  assert.equal(source.split(original).length, 2, `Âncora única para ${expected}`)
  assert.ok(problems(source.replace(original, replacement)).includes(expected), expected)
}
console.log('Filme pronto: 5 contratos, ' + mutants.length + ' mutações rejeitadas.')
