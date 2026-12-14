import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const createShuffle=runInNewContext(readFileSync('site/shuffle.js','utf8')+';createShuffle')
const films=JSON.parse(readFileSync('site/films.json'))
const shuffle=createShuffle()
const history=[]
for(let round=0;round<10000;round++){
  const seen=new Set()
  for(const _ of films){
    const pick=shuffle.draw(films)
    assert(!history.includes(pick.sha256))
    history.push(pick.sha256)
    if(history.length>2)history.shift()
    seen.add(pick.sha256)
    shuffle.started(pick)
  }
  assert.equal(seen.size,films.length)
}
for(let i=0;i<1000;i++){
  const pick=shuffle.draw(i%7?films:films.slice(0,-1))
  assert(!history.includes(pick.sha256))
  if(i%5===0)continue // simulate preload failure
  history.shift()
  history.push(pick.sha256)
  shuffle.started(pick)
}
console.log(films.length+' films, 10,000 rounds plus catalogue changes and failed loads passed')
// Identical scene labels and catalogue reordering must not constrain the draw.
const same=films.map(f=>({...f,scene:'lake'}))
const first=runInNewContext(readFileSync('site/shuffle.js','utf8')+';createShuffle()', {Math:{random:()=>0,floor:Math.floor}})
const seen=new Set()
for(let i=0;i<same.length;i++){
  const pick=first.draw(i%2?[...same].reverse():same)
  seen.add(pick.sha256)
  first.started(pick)
}
assert.equal(seen.size,same.length)
let snapshot
const storage={getItem:()=>snapshot,setItem:(_,value)=>{snapshot=value}}
const recent=[]
for(let i=0;i<100;i++){
  const round=new Set()
  for(const _ of films){
    const player=createShuffle(storage)
    const f=player.draw(films)
    assert(!recent.includes(f.sha256))
    player.started(f)
    recent.unshift(f.sha256)
    recent.length=2
    round.add(f.sha256)
  }
  assert.equal(round.size,films.length)
}
console.log('100 rounds with a reload between every film passed')
