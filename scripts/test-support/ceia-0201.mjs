import { pedirFilme } from './rota-do-filme-2412.mjs'

export const ideia = 'A gray tabby jumps onto the dinner table, steals a ham and races between the chairs with the whole family chasing the cat.'
export const ceia = {
  start:'One small gray tabby cat faces the near edge of the table, paws on the floor',
  props:['one rectangular dining table in the middle', 'one white platter at the near edge', 'one glazed ham on the platter', 'four chairs around the table'],
  present:'the family seated at the table',counts:'exactly one cat and exactly one ham',
  states:['','the white platter stays empty. The only ham stays in the cat’s mouth',''],changes:[]
}
export const gato = {kind:'story',why:'The cat wants dinner first.',given:ideia,object:'ham',arrival:'none',pose:'moving',
  place:'in the dining room under a warm lamp',
  s1:'The small gray tabby cat jumps onto the same dining table',
  s2:'The same cat lifts the whole ham off the white platter with its teeth',
  s3:'The same cat runs between the same chairs carrying the ham as the family gives chase',
  l1:'Our cat never used to join us at the table until tonight.',
  l2:'We blinked just once and the whole ham was gone before we could eat.',
  l3:'Now we all have to catch our dinner before the cat gets away.',map:ceia}

export function filmarCeia({ arquivos, source, email, perfil, id, obra, falhar, corpo, bancoDoCredito, aoEnviar }) {
  const fotos = new Map()
  const leitura = { set_read:[
    [0,1,'rectangular dining table','right',4,'ok'],[1,1,'white platter','on',0,'ok'],
    [2,1,'glazed ham','on',1,'ok'],[3,4,'chairs','beside',0,'ok'],
    [4,1,'small gray tabby cat','frame_left',-1,'ok'],[5,1,'family','behind',0,'ok']
  ],set_extra:['one bowl on the left'],set_at:[],set_skip:[] }
  return pedirFilme({arquivos,source,email,perfil,bancoDoCredito,
    tabelas:{events:[{name:'script_proof_2212',user_id:id,metadata:obra.prova}]},
    script:obra.res.body.script,idea:ideia,segundosDaVoz:14,
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...corpo},
    redeAntes:async (url,init)=>{
      if (init.method==='POST') aoEnviar?.(url,init.body)
      if (!url.includes('/requests/') || url.endsWith('/status')) return null
      if(falhar==='sem-url'||falhar && url.includes('qwen-image'))return Response.json({images:[]})
      if(!fotos.has(url)) fotos.set(url,'https://v3.fal.media/files/'+(url.includes('qwen-image')?'qwen':'flux')+fotos.size+'.jpg')
      return Response.json({images:[{url:fotos.get(url),width:720,height:1280}]})
    },
    iaAntes:(t,p)=>{
      if(p.response_format?.json_schema?.name==='idade_texto_0201')return '{"minor":false}'
      if(t.includes('required boolean minor'))return JSON.stringify({medium:'photo',turned:'no',minor:false,...leitura})
      if(t.includes('fal.media/files/'))return JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95,...leitura})
      if(p.response_format?.json_schema?.name==='abertura_3112') return '{"main":"The small gray tabby cat","kind":"animal","gender":"unknown"}'
      if(/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if(/props master of a short film/.test(t)) return '{"object":null}'
      if(/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if(/You are the casting director/.test(t)) return '{"characters":[]}'
    }})
}
