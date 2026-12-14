const $ = s => document.querySelector(s)
const body = document.body, video = $('video'), face = $('time')
const saver = location.hash === '#saver'
body.classList.toggle('saver',saver)
const palette = ['#f5321c','#1949ed','#d52036']
const paper = '#fffdf6'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const calendar = new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'})
$('#city').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replaceAll('_',' ')
let pending = false
let previous = -1, loaded = -1, lastPhase = -1, animation
function tick(){
  const now = new Date(), seconds = now.getSeconds()
  const epoch = Math.floor(+now/1000), cycle = Math.floor(epoch/10)
  const part = seconds%10, film = part>=5
  const index = !now.getMinutes() && seconds<10 ? 6 : cycle%6
  if(index!==loaded){
    loaded=index
    video.src='films/'+index+'.mp4'
    video.load()
  }
  if(epoch!==previous){
    previous=epoch
    const ink=palette[index%3], light=part%2===1
    const bg=light?paper:ink, fg=light?ink:paper
    body.style.color=fg
    body.style.setProperty('--last',part?fg:bg)
    body.style.setProperty('--bg',bg)
    const value=now.toTimeString().slice(0,8)
    face.dateTime=value
    face.innerHTML=value.replaceAll(':','<i></i>')
    $('#date').textContent=calendar.format(now)
    animation?.cancel()
    if(part>0 && !film && !reduced.matches){
      const cut=['0 100% 0 0','100% 0 0 0','0 0 0 100%','0 0 100% 0'][(part-1+2*(cycle%2))%4]
      animation=$('#wipe').animate([{clipPath:'inset('+cut+')'},{clipPath:'inset(0)'}],
        {duration:245,easing:'cubic-bezier(.22,.7,.2,1)',delay:-now.getMilliseconds()})
    }
  }
  if(!film){
    if(!video.paused) video.pause()
    body.classList.remove('film')
  }else if(lastPhase!==cycle || video.paused){
    lastPhase=cycle
    if(!pending && video.readyState>=2 && !video.ended){
      video.currentTime=part-5+now.getMilliseconds()/1000
      pending=true
      video.play().then(()=>{if(new Date().getSeconds()%10>=5)body.classList.add('film')}).catch(()=>{}).finally(()=>{pending=false})
    }
  }
}
tick()
setInterval(tick,40)
document.addEventListener('visibilitychange',()=>{lastPhase=-1;tick()})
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
