// No login, registration, handoff, render or provider call. Requires explicit --live.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const host='https://plugin.usekineo.com'
const path='/api/mcp/chatgpt'
const film=path+'/film'
const audience=host+film
const protectedUrl=host+'/.well-known/oauth-protected-resource'+film
const expected=['kineo_facts','create_video_handoff','kineo_account','kineo_create_video','kineo_video_status','kineo_list_videos']
// SHA-256 over uncompressed body and stable application headers from 39700128d.
// Proxies add their own request ID, date, encoding and routing headers.
const baseline = {
  initialize:'b61351dc91b31ca096aeb26396929ec0873cb80a92eda25d2faf609f03d68e02',
  'tools/list':'eab3cfb98c7c248cc488e67f883e0502655cf48135d58cd2db87a8021a1a1d15',
  ping:'fcd8c77a7e0a0e2c93bf89cbf8b02c66255a80aca8114b348de69523a4f6d640',
}
export async function smoke(request) {
  const send=(url,method,params={})=>request(url,{redirect:'error',signal:AbortSignal.timeout(20000),...(method?{
    method:'POST',headers:{'content-type':'application/json',accept:'application/json, text/event-stream'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}:{})})
  for(const method of ['initialize','tools/list','ping']){
    const res=await send(host+path,method)
    assert.equal(res.status,200)
    const bytes=Buffer.from(await res.arrayBuffer())
    const hash=createHash('sha256').update(bytes).digest('hex')
    const headers=Object.fromEntries([...res.headers].filter(([name])=>name.startsWith('access-control-') || ['content-type','cache-control'].includes(name)))
    assert.equal(hash,baseline[method],method+' body differs from 39700128d')
    assert.deepEqual(headers,{
      'access-control-allow-headers':'Content-Type, Accept, MCP-Protocol-Version',
      'access-control-allow-methods':'POST, OPTIONS','access-control-allow-origin':'*',
      'cache-control':'no-store','content-type':'application/json',
    })
    if(method==='tools/list') assert.deepEqual(JSON.parse(bytes).result.tools.map(t=>t.name),expected.slice(0,2))
  }
  const read=async(url,method)=>{
    const res=await send(url,method)
    assert.equal(res.status,200)
    return res.json()
  }
  const metadata=await read(protectedUrl)
  assert.equal(metadata.resource,audience)
  assert.deepEqual(metadata.authorization_servers,[audience])
  const issuer=await read(host+'/.well-known/oauth-authorization-server'+film)
  assert.equal(issuer.issuer,audience)
  for (const [key,verb] of Object.entries({authorization:'authorize',registration:'register',token:'token',revocation:'revoke'}))
    assert.equal(issuer[key+'_endpoint'],'https://www.usekineo.com'+film+'/oauth/'+verb)
  assert.deepEqual(issuer.code_challenge_methods_supported,['S256'])
  const {tools}=(await read(audience,'tools/list')).result
  assert.deepEqual(tools.map(t=>t.name),expected)
  for (const [i,tool] of tools.entries()) {
    assert.deepEqual(tool.securitySchemes,i<2?[{type:'noauth'}]:[{type:'oauth2',scopes:['kineo:video']}])
    assert.deepEqual(tool._meta.securitySchemes,tool.securitySchemes)
  }
  const res=await send(audience,'tools/call',{name:'kineo_account',arguments:{}})
  assert.equal(res.status,200)
  const challenge=res.headers.get('www-authenticate')
  assert.ok(challenge?.includes('resource_metadata="'+protectedUrl+'"') && challenge.includes('scope="kineo:video"'))
  const {result}=await res.json()
  assert.equal(result.isError,true)
  assert.deepEqual(result._meta['mcp/www_authenticate'],[challenge])
  console.log('PASS · published endpoint, discovery, 2 public + 4 OAuth, sign-in challenge')
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv[2],'--live','Supply --live only after publication')
  await smoke(fetch)
}
