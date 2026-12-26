// KINEO-BLOQUEIO-VISIVEL-2026-08-30 — a conta barrada por digital para de
// parecer órfã para as varreduras de reparo.
//
// O INCIDENTE: o farmer VN (digital b01e05b4660b) foi barrado em 2 contas às
// 19h de 30/08. Às 21h11 o auto-reparo de trial órfão devolveu 25cr para as
// DUAS — porque a assinatura no banco de uma conta BLOQUEADA era idêntica à
// de um cadastro que perdeu o grant por bug: trial_status NULL + 0 créditos.
// O anti-abuso virava gerador de crédito: a cada bloqueio, +25 na hora
// seguinte, para sempre.
//
// Rodar: node scripts/test-bloqueio-visivel-2026-08-30.mjs
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const R = join(dirname(fileURLToPath(import.meta.url)), '..')
let ok = 0, bad = 0
const chk = (n, c, d = '') => { if (c) { ok++; console.log(`  ✓ ${n}`) } else { bad++; console.log(`  ✗ ${n}${d ? ' — ' + d : ''}`) } }
const ler = (p) => readFileSync(join(R, p), 'utf8')

console.log('\n═══ BLOQUEIO VISÍVEL — o farmer não é mais recreditado ═══\n')

const rt = ler('lib/reverseTrial.ts')
const cod = rt.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  .replaceAll("{ trial_status: 'blocked', ...marcaDaRegra }", "{ trial_status: 'blocked' }") // KINEO-CREDITO-POR-SEGUNDO-2612 — a mesma marca, com a regra do crédito junto

chk('o bloqueio marca trial_status = blocked',
  cod.includes("update({ trial_status: 'blocked' })"),
  'sem a marca, toda varredura de órfão lê a conta barrada como vítima')
chk('a marca é guardada por trial_status NULL (nunca sobrescreve trial real)',
  /update\(\{ trial_status: 'blocked' \}\)[\s\S]{0,120}\.is\('trial_status', null\)/.test(cod))
// KINEO-DESCARTAVEIS-2026-09-27 — REANCORADO, mesma intenção e mais estrito: o ramo
// de e-mail descartável (que vem ANTES no arquivo) ganhou a MESMA marca, e o
// indexOf da 1ª ocorrência passou a achar a dele. Agora a busca parte de
// `outcome: 'blocked'` (a marca de digital continua entre ele e o evento
// trial_blocked_fingerprint) e SOMA a prova de que a outra marca mora dentro do
// ramo de descartável — e que não existe uma terceira fora dos dois ramos.
const MARCA = "update({ trial_status: 'blocked' })"
const iOutcome = cod.indexOf("outcome: 'blocked'")
const iMarcaDigital = iOutcome >= 0 ? cod.indexOf(MARCA, iOutcome) : -1
chk('a marca fica DENTRO do ramo de bloqueio (só quem foi barrado)',
  iOutcome >= 0 && iMarcaDigital > iOutcome &&
  iMarcaDigital < cod.indexOf("name: 'trial_blocked_fingerprint'"))
const iDesc = cod.indexOf('if (isDisposableEmail(args.email)) {')
const iDescFim = iDesc >= 0 ? cod.indexOf("return { activated: false, reason: 'disposable_email' }", iDesc) : -1
const iMarcaDesc = iDesc >= 0 ? cod.indexOf(MARCA, iDesc) : -1
// Reancorado 07/10 (KINEO-SAIDA-REGIAO-2026-10-07 [TRAVA 8.2 — "vai pra tudo" do fundador 07/10]), mesma intenção: o filme grátis de
// região passa pela MESMA digital do aparelho e, quando ela estoura, ganha a MESMA marca — DENTRO do próprio ramo
// (digitalBarraFilmeDeRegiao), entre o registro 'blocked' da digital e o evento trial_blocked_fingerprint. Continua não existindo
// marca fora dos ramos de bloqueio: com o ramo da região são três; sem ele, as duas de sempre.
const iRegiao = cod.indexOf('async function digitalBarraFilmeDeRegiao(')
const iRegiaoOutcome = iRegiao >= 0 ? cod.indexOf("outcome: 'blocked'", iRegiao) : -1
const iMarcaRegiao = iRegiaoOutcome >= 0 ? cod.indexOf(MARCA, iRegiaoOutcome) : -1
const iRegiaoEvento = iMarcaRegiao >= 0 ? cod.indexOf("name: 'trial_blocked_fingerprint'", iMarcaRegiao) : -1
const iRegiaoFim = iRegiao >= 0 ? cod.indexOf('async function concederFilmeDeRegiao(', iRegiao) : -1
const regiaoDentro = iRegiao < 0 || (iRegiaoOutcome > iRegiao && iMarcaRegiao > iRegiaoOutcome && iRegiaoEvento > iMarcaRegiao && iRegiaoFim > iRegiaoEvento)
chk('a marca do ramo de descartável também fica DENTRO do ramo, e não há marca fora dos ramos de bloqueio (descartável, digital do teste e, se existir, digital do filme de região)',
  iDesc >= 0 && iMarcaDesc > iDesc && iMarcaDesc < iDescFim && regiaoDentro && cod.split(MARCA).length - 1 === (iRegiao >= 0 ? 3 : 2))
chk('falha-aberto: erro ao marcar não derruba o bloqueio (só loga)',
  cod.includes('could not mark blocked profile'))
chk('o contrato silencioso continua (fingerprint_limit, sem copy acusatória)',
  cod.includes("return { activated: false, reason: 'fingerprint_limit' }"))
chk('o evento de auditoria segue sendo escrito',
  cod.includes("name: 'trial_blocked_fingerprint'"))

// A varredura de órfão (código e vigia) filtra por trial_status NULL: com a
// marca, o bloqueio some do radar delas por construção.
chk('o grant só roda com trial_status NULL (a marca basta para blindar)',
  rt.includes(".is('trial_status', null)"))

console.log(`\n═══ ${ok} passaram, ${bad} falharam ═══\n`)
process.exit(bad === 0 ? 0 : 1)
