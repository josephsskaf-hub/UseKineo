import { randomBytes } from 'crypto'
import { PLUGIN_FIRST_PROMPT } from '@/lib/mcp/pluginNextStep'

const styles = `
*{box-sizing:border-box}
body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px 16px;background:#050505;color:#f5f5f7;font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{width:100%;max-width:492px;min-width:0;overflow-wrap:anywhere}
.brand{font-size:23px;letter-spacing:-1.1px;font-weight:750;margin:0 0 16px}
.card{background:#121214;border:1px solid #2c2c30;border-radius:22px;padding:26px}
h1,h2,p,ul{margin:0}
h1{font-size:25px;line-height:1.17;letter-spacing:-.7px;text-wrap:balance}
.account,.details,.hint{color:#bcbcc5;font-size:14px}
.account{margin-top:6px}
ul{margin:18px 0 12px;padding-left:19px;color:#e4e4e9}
li+li{margin-top:5px}
li::marker{color:#79baff}
.details{border-top:1px solid #313135;padding-top:12px}
section{background:#101e2e;border:1px solid #274664;padding:15px 17px;border-radius:15px;margin:20px 0}
header,.actions{display:flex;align-items:center;gap:12px}
header{justify-content:space-between}
h2{font-size:15px;color:#88c5ff}
#prompt{font-size:18px;font-weight:600;line-height:1.32;letter-spacing:-.2px;margin:7px 0;user-select:all}
.hint{color:#c2cfde}
button{font:inherit;font-weight:650;cursor:pointer;color:inherit;border:1px solid #414146;background:transparent;border-radius:999px;min-height:46px;flex:1}
button:focus-visible{outline:3px solid white;outline-offset:3px}
button:hover{filter:brightness(1.15)}
.allow{background:#0a84ff;color:#050505;border-color:transparent}
#copy{flex:none;background:#203956;color:#edf6ff;border-color:#43617f;min-height:34px;padding:4px 12px;font-size:14px}
@media(max-width:520px),(max-height:735px){
body{padding:12px;font-size:14px;line-height:1.35}
.brand{margin:0 0 9px 4px;font-size:21px}
.card{padding:17px;border-radius:18px}
h1{font-size:22px}
ul{margin:12px 0 10px}
.details,.account,.hint{font-size:13px}
.details{padding-top:10px}
section{padding:11px 13px;margin:14px 0}
#prompt{font-size:16px}
}
`

const copyScript = `
const copy = document.getElementById('copy')
const promptText = document.getElementById('prompt')
if (navigator.clipboard?.writeText) {
  copy.hidden = false
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(promptText.textContent)
      copy.textContent = 'Copied'
    } catch {
      window.getSelection()?.selectAllChildren(promptText)
      copy.textContent = 'Copy manually'
    }
  })
}
`

export function pluginConsentPage(account: string, host: string, path: string, hidden: string) {
  // Keep the script nonce independent from the form's CSRF proof.
  // No form-action: browsers apply it to every redirect after the submit, and ChatGPT chooses where its own return goes.
  const nonce = randomBytes(18).toString('base64')
  const csp = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Connect ChatGPT · Kineo</title><style nonce="${nonce}">${styles}</style></head>
<body><main><div class="brand">Kineo</div><div class="card">
<h1>Allow ChatGPT to use your Kineo account?</h1>
<p class="account">Signed in as ${account}</p>
<ul><li>Read your credit balance and recent videos.</li>
<li>Create videos and spend credits only after you confirm the length and credit cost of each video.</li></ul>
<p class="details">You’ll return to <strong>${host}</strong>. Access renews automatically until you remove the plugin in ChatGPT, and ends after 30 days without a renewal.</p>
<section aria-labelledby="next"><header><h2 id="next">Next, in ChatGPT</h2>
<button id="copy" type="button" hidden aria-live="polite">Copy</button></header>
<p id="prompt">${PLUGIN_FIRST_PROMPT}</p>
<p class="hint">Type your own idea the same way. You see the length and the credits before anything is filmed.</p></section>
<form method="post" action="${path}">${hidden}<div class="actions">
<button name="action" value="deny" type="submit">Cancel</button>
<button class="allow" name="action" value="allow" type="submit">Allow</button>
</div></form></div></main><script nonce="${nonce}">${copyScript}</script></body></html>`
  return { html, csp }
}
