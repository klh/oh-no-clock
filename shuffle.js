// Keep the last two scenes across rounds and catalogue changes. Only count
// movies that actually start, so failed preloads never shorten the gap.
function createShuffle(){
  let remaining=[], signature='', last, before
  function draw(films){
    const key=films.map(f=>f.sha256+':'+f.scene).join()
    const allowed=f=>f.scene!==last && f.scene!==before
    if(key!==signature || !remaining.some(allowed)){
      signature=key
      remaining=films.slice()
    }
    const counts=new Map()
    for(const f of remaining) counts.set(f.scene,(counts.get(f.scene)||0)+1)
    // Leave room for two other films between every pair of remaining takes.
    const eligible=remaining.filter(allowed)
    const viable=eligible.filter(f=>{
      let max=0,ties=0
      for(const [scene,n] of counts){
        const left=n-(scene===f.scene?1:0)
        if(left>max){max=left;ties=0}
        if(left===max)ties++
        const delay=scene===f.scene?2:scene===last?1:0
        if(delay+3*(left-1)>=remaining.length-1)return false
      }
      return 3*(max-1)+ties<=remaining.length-1
    })
    const pool=viable.length?viable:eligible
    const pick=pool[Math.floor(Math.random()*pool.length)]
    remaining.splice(remaining.indexOf(pick),1)
    return pick
  }
  return {draw,started(f){before=last;last=f.scene}}
}
