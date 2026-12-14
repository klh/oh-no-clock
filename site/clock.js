const $ = s => document.querySelector(s)
const body = document.body, video = $('video'), face = $('time')
const saver = location.hash === '#saver'
body.classList.toggle('saver',saver)
const palette = ['#f5321c','#1949ed','#d52036']
const paper = '#fffdf6'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const calendar = new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'})
$('#city').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replaceAll('_',' ')
// Each file stays intact. Two seconds for the first dancer, plus one per additional dancer.
const dancers=[1,2,3,4,1,3,4]
let previous = -1, animation, objectURL, phase, started, index, firstSecond
let cycle = Math.floor(Date.now()/10000)
let hour = Math.floor(Date.now()/3600000)

async function count(){
  body.classList.remove('film')
  phase='loading'
  started=performance.now()
  previous=-1
  const now=new Date()
  firstSecond=Math.floor(+now/1000)
  const currentHour=Math.floor(+now/3600000)
  index=now.getMinutes()===0 && (currentHour!==hour || now.getSeconds()<10 && !video.src) ? dancers.length-1 : cycle%(dancers.length-1)
  hour=currentHour
  tick()
  if(objectURL) URL.revokeObjectURL(objectURL)
  const url='films/'+index+'.mp4?v=12'
  try {
    // Local WebKit screensavers read directly from the bundle.
    if(location.protocol==='file:') video.src=url.split('?')[0]
    else {
      const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
      if(!response.ok) throw new Error('Film HTTP '+response.status)
      objectURL=URL.createObjectURL(await response.blob())
      video.src=objectURL
    }
    video.load()
    phase='counting'
  } catch(error) {
    console.warn(error)
    phase='failed'
  }
}

function next(){
  if(phase!=='playing' && phase!=='failed') return
  video.pause()
  cycle++
  count()
}
video.addEventListener('ended',next)
video.addEventListener('error',()=>{
  if(phase==='playing') next()
  else if(phase==='counting') phase='failed'
})
function tick(){
  if(phase==='playing'){
    if(video.currentTime>=dancers[index]+1) next()
    return
  }
  if(phase==='starting') return
  const elapsed=performance.now()-started
  if(elapsed>=5000 && (saver || !document.hidden)){
    if(phase==='failed') return next()
    if(phase==='counting' && video.readyState>=2){
      phase='starting'
      video.play().then(()=>{
        phase='playing'
        body.classList.add('film')
      }).catch(()=>{phase='failed'})
      return
    }
  }
  const now=new Date(), epoch=Math.floor(+now/1000)
  if(epoch!==previous){
    const part=Math.max(0,epoch-firstSecond)
    previous=epoch
    const ink=palette[index%3], light=epoch%2===1
    const bg=light?paper:ink, fg=light?ink:paper
    body.style.color=fg
    body.style.setProperty('--last',part?fg:bg)
    body.style.setProperty('--bg',bg)
    const value=now.toTimeString().slice(0,8)
    face.dateTime=value
    face.innerHTML=value.replaceAll(':','<i></i>')
    $('#date').textContent=calendar.format(now)
    animation?.cancel()
    if(part>0 && !reduced.matches){
      const cut=['0 100% 0 0','100% 0 0 0','0 0 0 100%','0 0 100% 0'][(part-1+2*(cycle%2))%4]
      animation=$('#wipe').animate([{clipPath:'inset('+cut+')'},{clipPath:'inset(0)'}],
        {duration:245,easing:'cubic-bezier(.22,.7,.2,1)',delay:-now.getMilliseconds()})
    }
  }
}
count()
setInterval(tick,16)
document.addEventListener('visibilitychange',()=>{
  if(saver || phase!=='playing') return
  if(document.hidden) video.pause()
  else video.play().catch(next)
})
const audio=$('audio'), sound=$('#sound')
sound.onclick=async()=>{
  if(audio.paused) await audio.play()
  else audio.pause()
  sound.setAttribute('aria-pressed',String(!audio.paused))
  $('#sound span').textContent=audio.paused?'Sound off':'Sound on'
}
$('#download').onclick=()=>$('dialog').showModal()
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled) $('#full').style.display='none'
let timer
function active(){
  body.classList.add('active')
  clearTimeout(timer)
  timer=setTimeout(()=>body.classList.remove('active'),2000)
}
for(const type of ['pointermove','pointerdown','keydown']) addEventListener(type,active)
active()
