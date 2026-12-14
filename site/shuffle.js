// Pick by film digest only. Save successful starts, never speculative preloads.
function createShuffle(storage){
  const key='oh-no-clock.round.v1'
  let saved={}
  try{saved=JSON.parse(storage?.getItem(key)||'{}')||{}}catch{}
  const played=new Set(Array.isArray(saved.played)?saved.played.slice(-100):[])
  const failed=new Set()
  let {last,before}=saved
  function draw(films){
    const allowed=films.filter(f=>f.sha256!==last && f.sha256!==before)
    let pool=allowed.filter(f=>!played.has(f.sha256) && !failed.has(f.sha256))
    if(!pool.length){
      played.clear()
      failed.clear()
      pool=allowed
    }
    const pick=pool[Math.floor(Math.random()*pool.length)]
    failed.add(pick.sha256)
    return pick
  }
  function started(f){
    failed.delete(f.sha256)
    played.add(f.sha256)
    before=last
    last=f.sha256
    try{storage?.setItem(key,JSON.stringify({played:[...played],last,before}))}catch{}
  }
  return {draw,started}
}
