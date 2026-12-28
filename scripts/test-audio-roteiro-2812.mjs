// Clique no áudio recém-concluído e no áudio guardado. Só a tela local e o armazenamento da aba.
import assert from 'node:assert/strict'
import { tela } from './test-support/pessoa-na-tela-2712.mjs'

const roteiro = 'Echoes.  More echoes.\n\n'.repeat(90).slice(0, 1996) + 'FIN.'
const antigo = 'A wave rolls in.\n'.repeat(80) + 'A lighthouse.'
const casa = u => u === '/api/audio' ? [{ audios: [{ url: '/antigo.mp3', text: antigo }] }]
  : u === '/api/audio/generate' ? [{ url: '/novo.mp3' }] : null
const t = await tela({ perfil: { plan: 'basic' } }, 'app/(dashboard)/audio/AudioClient.tsx', {}, '/audio', casa)
t.fala()
const { takeLibraryFilmDraft } = t.aba.m('lib/create/libraryFilmDraft')
const salvar = t.sessao.setItem
t.sessao.setItem = () => { throw new Error('QuotaExceededError') }
await t.clica(t.botao(/Use in Studio/))
assert.equal(t.idas.length, 0)
assert.ok(t.acha(p => p.role === 'alert').some(no => t.texto(no).includes('draft')))
t.sessao.setItem = salvar
await t.clica(t.botao(/Use in Studio/))
assert.equal(takeLibraryFilmDraft('u1').text, antigo)
await t.aba.escrever(p => p['aria-label'] === 'Your script', roteiro)
await t.clica(t.botao(/Generate audio/))
await t.clica(t.botao(/Make a film from this script/))
assert.deepEqual(t.idas, ['/create/film', '/create/film'])
assert.equal(takeLibraryFilmDraft('u1').text, roteiro)
await t.clica(t.botao(/Make a film from this script/))
assert.equal(takeLibraryFilmDraft('outra-conta'), null)
t.aba.m('@/components/AccountActorContext').useAccountActor = () => 'outra-conta'
await t.aba.escrever(p => p['aria-label'] === 'Your script', 'A new line.')
await t.clica(t.botao(/Make a film from this script/))
assert.equal(t.idas.length, 3, 'a galeria antiga não transfere o texto para a conta nova')
assert.equal(takeLibraryFilmDraft('outra-conta'), null)
await t.aba.desmontar()
console.log('OK · áudio da galeria e roteiro integral da estreia na mesma conta')
