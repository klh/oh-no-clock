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
    assert(!history.includes(pick.scene))
    history.push(pick.scene)
    if(history.length>2)history.shift()
    seen.add(pick.sha256)
    shuffle.started(pick)
  }
  assert.equal(seen.size,films.length)
}
for(let i=0;i<1000;i++){
  const pick=shuffle.draw(i%7?films:films.slice(0,-1))
  assert(!history.includes(pick.scene))
  if(i%5===0)continue // simulate preload failure
  history.shift()
  history.push(pick.scene)
  shuffle.started(pick)
}
console.log(films.length+' films, 10,000 rounds plus catalogue changes and failed loads passed')
