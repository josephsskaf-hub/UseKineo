/**
 * O site tem uma aparência só: escura, para visitante e para quem entrou (dono, 23/12).
 * Um tema claro guardado no navegador antes disso ('kineo:appearance:v1') não é mais lido.
 */
export const DEFAULT_APPEARANCE = 'dark'

// Runs in the head before paint, for pages written outside the app layout.
export const APPEARANCE_BOOT = `document.documentElement.dataset.theme='${DEFAULT_APPEARANCE}'`
