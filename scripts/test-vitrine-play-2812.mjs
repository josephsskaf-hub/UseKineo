// A mesma prévia, com e sem permissão para reproduzir automaticamente. Nenhum arquivo é baixado.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

for (const bloqueado of [false, true]) {
  const video = { controls: false, play: async () => { if (bloqueado) throw new Error('NotAllowedError') } }
  const aba = abrir({
    comoNoNavegador: true,
    fontes: {
      'components/homeZero/HomeZero.tsx': 'export function useMenuSobreOFilme() {}',
      'components/homeZero/Parede.tsx': 'export default function Parede(){return null}; export const Trecho = Parede',
    },
    elemento: tipo => tipo === 'video' ? video : { showModal() {}, focus() {}, querySelectorAll: () => [] },
  })
  document.documentElement = { dir: 'ltr' }
  const { FILMES } = aba.m('lib/home/vitrineKineo')
  const previa = FILMES.find(f => !f.inteiro)
  await aba.montar(React.createElement(aba.m('components/vitrine/Vitrine').default, { signedIn: false }))
  await aba.clicar(p => p['data-id'] === previa.id, 'Watch')
  assert.equal(video.controls, bloqueado)
  const janela = aba.um((_, tag) => tag === 'dialog').props
  janela.onTouchStart({ touches: [{ clientX: 150, clientY: 40 }] })
  janela.onTouchEnd({ target: video, changedTouches: [{ clientX: 20, clientY: 40 }] })
  await aba.assentar()
  assert.equal(aba.um((_, tag) => tag === 'video').props.src === previa.src, bloqueado, 'arrastar o controle não troca de filme')
  await aba.desmontar()
}
console.log('OK · prévia com reprodução automática permitida e recusada')
