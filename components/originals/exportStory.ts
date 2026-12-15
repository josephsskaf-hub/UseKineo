import { artFile, artwork, type Story } from '@/lib/originals/story'

// A local, silent cut for Stories. A link sticker belongs in the social app.
// Neither the URL, the script, the votes nor an account id is drawn into frames.
const w=1080, h=1920
const ease=(t:number)=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3)
type Pen=CanvasRenderingContext2D
const gold='#ffca79',ink='#070d17'
function canvas() {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
function cover(p:Pen,v:HTMLVideoElement,x:number,y:number,width:number,height:number) {
  const scale=Math.max(width/v.videoWidth,height/v.videoHeight)
  const sw=width/scale,sh=height/scale
  p.drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)*.35,sw,sh,x,y,width,height)
}
function line(p:Pen,str:string,y:number,size:number,max:number,color:string,style='800',font='Manrope, sans-serif') {
  p.font=style+' '+size+'px '+font
  p.fillStyle=color
  p.fillText(str,w/2,y,max)
}
function wrap(p:Pen,text:string,max:number) {
  const lines:string[]=[]
  let part=''
  for (const word of text.trim().split(/\s+/)) {
    if (part && p.measureText(part+' '+word).width>max) {lines.push(part);part=word}
    else part=part?part+' '+word:word
  }
  return [...lines,part]
}

function artworkRow(story:Story,atlas?:HTMLImageElement) {
  const layer=canvas(),p=layer.getContext('2d')!
  p.textAlign='center';p.textBaseline='middle'
  const art=artwork(story)
  story.paths.forEach(({title:label},i)=>{
    p.save()
    const x=58+328*i,y=1190,bw=307,bh=398
    p.beginPath();p.roundRect(x,y,bw,bh,30);p.clip()
    if (art && atlas) {
      const tw=atlas.naturalWidth/3,th=atlas.naturalHeight/2
      p.drawImage(atlas,i*tw+2,(art==='sea'?th:0)+2,tw-4,th-4,x,y,bw,bw*1.5)
    } else {
      const wash=p.createLinearGradient(x,y,x+bw,y+bh)
      wash.addColorStop(0,['#245667','#674268','#412921'][i]);wash.addColorStop(1,ink)
      p.fillStyle=wash;p.fillRect(x,y,bw,bh)
    }
    const shadow=p.createLinearGradient(0,y+130,0,y+bh)
    shadow.addColorStop(0,'#02050a00');shadow.addColorStop(1,'#01050bfa')
    p.fillStyle=shadow;p.fillRect(x,y,bw,bh)
    p.fillStyle='#090f19b3';p.beginPath();p.arc(x+54,y+56,34,0,Math.PI*2);p.fill()
    p.fillStyle='white';p.font='800 34px Manrope, sans-serif';p.fillText('ABC'[i],x+54,y+56)
    p.font='800 38px Manrope, sans-serif'
    const words=wrap(p,label,bw-36)
    words.forEach((part,n)=>p.fillText(part,x+bw/2,y+bh-53-44*(words.length-1-n),bw-30))
    p.restore()
  })
  return layer
}
const coverFile=(screen:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>{
  screen.toBlob(blob=>blob?resolve(blob):reject(Error('cover')),'image/jpeg',.94)
})

async function record(screen:HTMLCanvasElement,v:HTMLVideoElement,draw:(final?:boolean)=>void,signal:AbortSignal,progress:(n:number)=>void) {
  const codec=typeof MediaRecorder!=='undefined' && ['video/mp4;codecs=avc1.42E028','video/mp4;codecs=avc1','video/mp4']
    .find(type=>MediaRecorder.isTypeSupported?.(type))
  if (!codec || !screen.captureStream) {draw(true);return coverFile(screen)}
  const stream=screen.captureStream(24)
  let recorder:MediaRecorder|undefined, animation=0, timer=0
  try {
    const active=new MediaRecorder(stream,{mimeType:codec,videoBitsPerSecond:7_000_000})
    recorder=active
    const length=Math.min(v.duration,8)
    const parts:Blob[]=[]
    return await new Promise<Blob>((resolve,reject)=>{
      const cancel=()=>reject(Error('Video interrupted'))
      const clear=()=>signal.removeEventListener('abort',cancel)
      signal.addEventListener('abort',cancel,{once:true})
      active.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      active.onerror=()=>{clear();cancel()}
      active.onstop=()=>{
        clear()
        if (!parts.length || v.currentTime<length-.25) return cancel()
        resolve(new Blob(parts,{type:'video/mp4'}))
      }
      timer=window.setTimeout(cancel,16500)
      const tick=()=>{
        if (document.hidden || signal.aborted || v.error) return cancel()
        draw()
        progress(Math.min(99,Math.floor(v.currentTime/length*100)))
        if (v.ended || v.currentTime>=length) {active.stop();return}
        animation=requestAnimationFrame(tick)
      }
      v.play().then(()=>{
        if(signal.aborted || document.hidden) return cancel()
        active.start()
        tick()
      }).catch(cancel)
    })
  } catch(e) {
    if (signal.aborted || document.hidden) throw e
    draw(true)
    return coverFile(screen)
  } finally {
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    if (recorder?.state==='recording') recorder.stop()
    stream.getTracks().forEach(t=>t.stop())
  }
}

export async function exportStory(src:string,title:string,story:Story,signal:AbortSignal,progress:(n:number)=>void) {
  const v=document.createElement('video')
  v.playsInline=true;v.muted=true;v.crossOrigin='anonymous'
  let timer=0
  try {
    const ready=new Promise<void>((resolve,reject)=>{
      const cancel=()=>reject(Error('Could not load film'))
      signal.addEventListener('abort',cancel,{once:true})
      v.onloadeddata=()=>{signal.removeEventListener('abort',cancel);resolve()}
      v.onerror=cancel
      timer=window.setTimeout(cancel,12000)
      v.src=src.split('#')[0]
      v.load()
    })
    const atlas=artwork(story)?new Image():undefined
    if (atlas) atlas.src=artFile
    await Promise.all([ready,document.fonts.ready,atlas?.decode()])
    if (signal.aborted || !Number.isFinite(v.duration) || v.duration<=0 || !v.videoWidth) throw Error('Missing video')
    const screen=canvas(),p=screen.getContext('2d',{alpha:false})!
    const paint=artworkRow(story,atlas)
    const length=Math.min(v.duration,8)
    const portrait=v.videoHeight>v.videoWidth
    p.textBaseline='middle';p.textAlign='center'
    const text=title.length>28?72:108
    p.letterSpacing='-3px'
    p.font='italic '+text+'px Georgia,serif'
    const words=wrap(p,title,940)
    const lines=words.length>2?[words[0],words.slice(1).join(' ')]:words
    p.imageSmoothingQuality='high'
    const draw=(final=false)=>{
      // Move the title and the image boundary together. Never double-expose
      // text or cover the reveal with the last frame of the opening.
      const t=final?1:v.currentTime/length
      const f=Math.max(0,Math.min(1,(t-.18)/.19))
      const lift=f*f*(3-2*f)
      const top=portrait?0:Math.round(210*(1-lift))
      const frameHeight=portrait?Math.round(h-(h-1150)*lift):1150
      p.fillStyle=ink;p.fillRect(0,0,w,h)
      cover(p,v,0,top,w,frameHeight)
      const fade=p.createLinearGradient(0,top,0,top+frameHeight)
      fade.addColorStop(0,portrait?'#050912b0':ink)
      fade.addColorStop(.28,'#03081200')
      fade.addColorStop(.54,'#03081200')
      fade.addColorStop(.85,'#050c16cc')
      fade.addColorStop(.995,ink)
      p.fillStyle=fade;p.fillRect(0,top,w,frameHeight)
      p.letterSpacing='6px'
      line(p,'KINEO  /  ORIGINALS',188,34,910,gold)
      p.letterSpacing='-3px'
      const size=text-lift*6
      const y=(portrait?1460:1350)*(1-lift)+970*lift
      lines.forEach((part,i)=>line(p,part,y-(lines.length-1-i)*size,size,944,'#fff9ec','italic','Georgia,serif'))
      if(f<.5) {
        p.letterSpacing='4px';p.globalAlpha=1-f*2
        line(p,'YOU PICK THE NEXT SCENE',y+106,31,950,gold)
      }
      p.letterSpacing='0px'
      if(f>.5){
        p.globalAlpha=f*2-1
        line(p,'What happens next?',y+135,57,950,'#fff')
        for(let i=0;i<3;i++){
          const inView=ease((t-.335-i*.045)/.11)
          if(inView===0) continue
          const x=58+i*328
          p.globalAlpha=inView
          p.drawImage(paint,x,1190,307,398,x,1190+Math.round(75*(1-inView)),307,398)
        }
      }
      p.globalAlpha=1
    }

    draw()
    return await record(screen,v,draw,signal,progress)
  } finally {
    window.clearTimeout(timer)
    v.pause();v.onloadeddata=null;v.onerror=null
    v.removeAttribute('src');v.load()
  }
}
