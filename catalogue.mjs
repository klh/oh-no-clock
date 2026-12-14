import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const durations = [2,3,4,5,2,4,5]
const films = readdirSync('site/films').filter(f=>f.endsWith('.mp4')).sort().map(file=>{
  const id=file.slice(0,-4)
  if(!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(id))throw Error(file)
  const seconds=Number(id.match(/-([2-5])s$/)?.[1] || durations[id] || 5)
  const path='site/films/'+file
  const data=readFileSync(path)
  const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path])).streams[0]
  if(stream.codec_name!=='h264'||!(Number(stream.duration)>=seconds)||data.length>32*1024*1024)throw Error(file)
  return {id,seconds,hourly:id==='6',sha256:createHash('sha256').update(data).digest('hex')}
})
if(!films.some(f=>!f.hourly)||films.length>100)throw Error('Expected 1–100 films')
writeFileSync('site/films.json',JSON.stringify(films,null,2)+'\n')
writeFileSync('site/catalogue.js','const bundledFilms = '+JSON.stringify(films)+'\n')
