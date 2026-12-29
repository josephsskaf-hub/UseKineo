import { createHash } from 'node:crypto'

// Restore only the four edits made to the transport in this delivery. Check both
// sides so later edits cannot be silently removed. Works in shallow CI checkouts.
export function beforePluginFilma(source) {
  const code = source.replace(/\r\n/g, '\n')
    .replace("import { suspendedError } from '@/lib/safety/accountSuspension'\n", '')
    .replace("    if (mixed.suspended) return NextResponse.json(suspendedError, { status: 403, headers: mixedHeaders })\n", '')
  const blob = s => createHash('sha1').update('blob ' + Buffer.byteLength(s) + '\0' + s).digest('hex')
  const original = 'f76881e219f7fff0c685e5194bcf4a2e36bc91b3' // 44da6e581:app/api/mcp/chatgpt/route.ts
  if (blob(code) === original) return code
  if (createHash('sha256').update(code).digest('hex') !== '9b1754a7a88f5d6cfd5aae71ca1e76aaeb10e2f84d76a1371512d235de5fa746') {
    throw new Error('Unexpected change to the ChatGPT transport. Verify the baseline before updating the guard.')
  }
  const restored = code
    .replace(/^import \{ pluginFilmaEnabled \} from '@\/lib\/mcp\/pluginFilma'\n/m, '')
    .replace(/^export const maxDuration = 300 .+$/m, 'export const maxDuration = 20')
    .replace(/^const mixedHeaders = .+\nexport function OPTIONS\(\).+$/m, 'export function OPTIONS() { return new NextResponse(null, { status: 204, headers }) }')
    .replace(/^  if \(pluginFilmaEnabled\(\)\) \{\n(?:    [^\n]+\n){5}  \}\n/m, '')
  if (blob(restored) !== original) throw new Error('Restored transport is not the 44da6e581 Git blob')
  return restored
}
