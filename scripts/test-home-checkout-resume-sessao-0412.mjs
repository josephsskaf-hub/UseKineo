import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
const {loader}=require('../docs/studio-na-moldura-1011/runtime.cjs')
const banner='components/CheckoutResumeBanner.tsx', question='components/checkout/PerguntaSaidaCheckout.tsx'
const names=[banner,question]
const tick=()=>new Promise(r=>setImmediate(r))
async function mount(file,{cookie='',id=null,abort=false,error=null}={},override={}) {
  const calls=[],effects=[],cleanups=[]
  let finish
  globalThis.document={cookie}
  globalThis.localStorage=globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}}
  globalThis.fetch=async(url,options)=>{calls.push([url,options.method]);return {ok:true,json:async()=>({available:false})}}
  const react={...require('react'),useState:v=>[v,()=>{}],useRef:v=>({current:v}),useEffect:fn=>effects.push(fn)}
  const read=loader({
    react,'@/components/Maestro2912':{useMensagem:(_,s)=>s===true,useTelaCoordenada:()=>false},'next/link':{},'next/navigation':{usePathname:()=>'/'},
    './CheckoutResumeBanner.module.css':{},'@/lib/analytics':{},
    '@/lib/checkoutTelemetry':{useCheckoutLaunch:()=>({pending:null}),useStalledCheckout:()=>null},
    '@/components/useCheckoutResumeFilm':{useCheckoutResumeFilm:()=>null},
    '@/components/InterfaceLanguage':{useInterfaceLanguage:()=>'en'},
    '@/components/checkout/ConviteFilmeGratisAntes':{},
    '@/lib/supabase/client':{createClient:()=>({auth:{getSession:()=>new Promise(resolve=>{
      finish=()=>resolve({error,data:{session:id?{user:{id}}:null}})
    })}})}
  },override)
  read(file.replace(/\.tsx$/,'')).default({origem:'retorno'})
  for(const fn of effects)cleanups.push(fn())
  if(abort)for(const fn of cleanups)fn?.()
  finish?.()
  await tick()
  await tick()
  return calls
}
const cookie='sb-local-auth-token.0=fixture'
for(const file of names) {
  const url=file===banner?'/api/stripe/checkout/resume':'/api/stripe/checkout/resume?surface=exit_question'
  assert.deepEqual(await mount(file),[])
  assert.deepEqual(await mount(file,{cookie:'sb-local-auth-token-code-verifier=fixture'}),[])
  assert.deepEqual(await mount(file,{cookie}),[])
  assert.deepEqual(await mount(file,{cookie,id:'sample',error:{message:'offline'}}),[])
  assert.deepEqual(await mount(file,{cookie,id:'sample',abort:true}),[])
  assert.deepEqual(await mount(file,{cookie,id:'sample'}),[[url,'GET']])
  const old=readFileSync(file,'utf8'), mutant=old.replace(/withCheckoutSession\(\w+\.signal, \(\) => fetch\(/,'(fetch(')
  assert.notEqual(old,mutant)
  assert.deepEqual(await mount(file,{cookie},{[file]:mutant}),[[url,'GET']],'mutante consulta com sessão ausente')
}
console.log('OK · banner e pergunta montados: sem cookie, verificador, sessão expirada, erro de autenticação, desmontagem e conta logada. Dois mutantes detectados.')
