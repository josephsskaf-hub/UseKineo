export const grid = [[15],[15,15],[12,12,11],[15,15,15],[15,15,15,15]]
export function fixture(durations,fps=30,target=1) {
  const seconds = durations.reduce((a,b)=>a+b,0)
  const shape = {width:32,height:18,fps}
  const master = {...shape,frames:seconds*fps,revision:'master-v1',manual:false,attempts:0}
  const shots = []
  let offset=0
  const blocks = durations.map(length=>{
    const lines = ['The fox holds the red key.','The fox lifts the red key.','The girl opens the blue box.']
    const times = [0,4,8,length]
    const rows = lines.map((s,i)=>{
      const index=shots.length
      shots.push({index,startFrame:(offset+times[i])*fps,endFrame:(offset+times[i+1])*fps,verdict:index===target?'object':'pass'})
      return times[i]+'-'+times[i+1]+' s (shot '+(i+1)+', hard cut): '+s
    })
    offset+=length
    return {seconds:length,prompt:['Test film',...rows].join('\n'),lines}
  })
  const review = {revision:'master-v1',source:'frames',shots}
  const candidate = {...shape,frames:shots[target].endFrame-shots[target].startFrame,
    index:target,forRevision:'master-v1',candidate:'new-cut-v2',reviewedCandidate:'new-cut-v2',
    subjectMatches:true,actionMatches:true,propsMatch:true,entryMatches:true,exitMatches:true}
  return {master,blocks,review,candidate}
}
