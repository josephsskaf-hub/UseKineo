// KINEO-SITE-NOVO-0812 — "Luz de set" styling for Account.
// Strictly scoped behind SITE_NOVO_SALVIA_0712; zero CSS emitted when the flag is false.

// O desenho da tela Account mora em components/conta/conta.css. Aqui ficam só a barra de cima e a janela de entrar.
export const ACCOUNT_EDITION_CSS = `
html:has(.edition-account) .edition-palette {
  --set-night-base: #050607;
  --set-night-paper: #0d0f11;
  --set-night-rule: #24282c;
}
html:has(.edition-account) body::before {
  display: none!important;
}
html:has(.edition-auth) .kineo-auth-modal {
  background: color-mix(in srgb, var(--sp-base) 54%, transparent)!important;
}
html:has(.edition-auth) .kineo-auth-modal > [role="dialog"] {
  border-radius: 7px!important;
  border-color: var(--sp-rule)!important;
  background: var(--sp-paper)!important;
  box-shadow: 0 22px 70px #0006!important;
}
`
