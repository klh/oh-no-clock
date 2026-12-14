// Draw without replacement. Only playback starts count towards the repeat gap.
function createShuffle(){
  const drawn=new Set()
  let last,before
  function draw(films){
    const allowed=films.filter(f=>f.sha256!==last && f.sha256!==before)
    let pool=allowed.filter(f=>!drawn.has(f.sha256))
    if(!pool.length){
      drawn.clear()
      pool=allowed
    }
    const pick=pool[Math.floor(Math.random()*pool.length)]
    drawn.add(pick.sha256)
    return pick
  }
  return {draw,started(f){before=last;last=f.sha256}}
}
