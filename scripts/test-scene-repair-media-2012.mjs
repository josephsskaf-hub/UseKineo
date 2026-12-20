// Optional integration rehearsal. Requires local ffmpeg and ffprobe with libx264.
// Only synthetic video and audio buffers are used. No URLs, files or external service.
import {strict as assert} from 'node:assert'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs:25000})
const {sourceFrameClock,rehearseSceneRepair:rehearse} = load('lib/cinematic/sceneRepairRehearsal.ts')
import {grid,fixture} from './test-support/scene-repair-fixture.mjs'

import {execFileSync} from 'node:child_process'

function media(exe,args,input) {
 return execFileSync(process.platform==='win32'?exe:exe.replace('.exe',''),args,{input,timeout:30000,maxBuffer:10*1024*1024,windowsHide:true})
}
const baseFlags=['-protocol_whitelist','pipe,file']
const ff=(args,input)=>media('ffmpeg.exe',['-nostdin','-hide_banner','-loglevel','error','-filter_threads','1','-filter_complex_threads','1','-threads','1',...baseFlags,...args],input)
const timing=input=>JSON.parse(media('ffprobe.exe',['-loglevel','error',...baseFlags,'-i','pipe:0','-show_packets','-show_entries','packet=stream_index,pts_time','-of','json'],input)).packets
const video=['-c:v','libx264','-preset','ultrafast','-threads','1','-g','30','-qp','0','-pix_fmt','yuv420p','-fps_mode','passthrough','-enc_time_base','1/48000','-video_track_timescale','48000']
const box=['-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','pipe:1']
const size=32*18
for(const lengths of grid) {
 const target=Math.floor(lengths.length*3/2)
 const {master,blocks,review,candidate}=fixture(lengths,30,target)
 const plan=rehearse(master,blocks,review,candidate)
 assert.equal(plan.mode,'simulation')
 const {start,end}=plan.cut
 const raw=Buffer.alloc(size*master.frames)
 for(let i=0;i<master.frames;i++)raw.fill(7+i%188,i*size,(i+1)*size)
 const base=ff(['-f','rawvideo','-pix_fmt','gray','-s','32x18','-r','30','-i','pipe:0',
 '-f','lavfi','-i','sine=frequency=590:sample_rate=48000:duration='+master.frames/30,...video,'-c:a','aac',...box],raw)
 const originals=timing(base)
 const videoTicks=originals.filter(v=>v.stream_index===0).map(v=>Math.round(Number(v.pts_time)*48000))
 const {first:firstPts,step,delay:lag}=sourceFrameClock(master,videoTicks,48000)
 const timingRule='N*'+step+'+'+firstPts+'+gt(N\\,0)*'+lag
 const slices=plan.slices.map(({source,from,to},i)=>source==='original'?
   '[0:v]trim=start_frame='+from+':end_frame='+to+',setpts=PTS-STARTPTS[v'+i+']':
   'color=white:s=32x18:r=30,format=yuv420p,trim=end_frame='+(to-from)+',setpts=PTS-STARTPTS[v'+i+']')
 slices.push('[v0][v1][v2]concat=n=3:v=1:a=0,settb=1/48000,setpts='+timingRule+'[new]')
 const output=ff(['-i','pipe:0','-filter_complex',slices.join(';'),'-map','[new]','-map','0:a:0',...video,'-c:a','copy',...box],base)
 const after=timing(output)
 const readVideo=b=>ff(['-i','pipe:0','-map','0:v:0','-pix_fmt','gray','-fps_mode','passthrough','-f','rawvideo','pipe:1'],b)
 const frames=readVideo(output),src=readVideo(base)
 const packets=b=>ff(['-i','pipe:0','-map','0:a:0','-c:a','copy','-f','adts','pipe:1'],b)
 const inAudio=packets(base),outAudio=packets(output)
 const pts=(a,i)=>a.filter(v=>v.stream_index===i).map(v=>v.pts_time)
 assert.ok(inAudio.length>0 && inAudio.equals(outAudio),'AAC changed')
 assert.equal(src.length,size*master.frames)
 assert.equal(frames.length,src.length)
 const untouched=(a,b)=>frames.subarray(a*size,b*size).equals(src.subarray(a*size,b*size))
 assert.ok(untouched(0,start) && untouched(end,master.frames),'outside cut changed')
 for(let i=start;i<end;i++)assert.ok(!untouched(i,i+1),'unchanged replacement')
 for(const k of [0,1]){
   const a=pts(originals,k),b=pts(after,k)
   assert.equal(a.length,b.length)
   const diffs=a.filter((v,i)=>v!==b[i])
   if(diffs.length) console.log('PTS difference',k,diffs.length,a.slice(0,2),b.slice(0,2))
   assert.equal(diffs.length,0)
 }
 console.log('PASS synthetic fragmented MP4 H264 lossless + AAC copy',master.frames/30,'seconds',master.frames,'frames',inAudio.length,'AAC bytes',lag,'initial offset at 48k')
}
