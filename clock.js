const $ = s => document.querySelector(s)
const body = document.body, video = $('video'), face = $('time')
const embedMode=new URLSearchParams(location.search).get('embed')
const saver = location.hash === '#saver' || ['1','pair'].includes(embedMode)
body.classList.toggle('saver',saver)
const palette = ['#e31f26','#fcb315','#1949ed','#a36aa5']
const paper = '#ffffff'
const theme=$('meta[name="theme-color"]'), playFilm=$('#play-film')
video.defaultMuted=true
video.muted=true
video.playsInline=true
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const calendar = new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'})
$('#city').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replaceAll('_',' ')
let selected
let previous = -1, animation, phase, started, firstSecond
let cycle = Math.floor(Date.now()/10000)
const beat=()=>Math.floor(Date.now()/1000)*1000
let colourStart=beat(), colourIndex=cycle%palette.length
function currentColour(now){
  const steps=Math.floor((now-colourStart)/8000)
  if(steps>0){
    colourIndex=(colourIndex+steps)%palette.length
    colourStart+=steps*8000
  }
  return palette[colourIndex]
}
let historyStore
try{if(!saver)historyStore=window.localStorage}catch{}
const shuffle=createShuffle(historyStore)
const hourHand=$('#hour-hand'), minuteHand=$('#minute-hand'), secondHand=$('#second-hand')
function setHands(now){
  const seconds=now.getSeconds(), minutes=now.getMinutes()+seconds/60
  const hours=now.getHours()%12+minutes/60
  hourHand.setAttribute('transform','rotate('+hours*30+' 16 16)')
  minuteHand.setAttribute('transform','rotate('+minutes*6+' 16 16)')
  secondHand.setAttribute('transform','rotate('+seconds*6+' 16 16)')
}
const faces=[face], wipes=[$('#wipe')]
let mirrorFrame
if(embedMode==='pair'){
  body.classList.add('pair')
  const portrait=document.createElement('section')
  portrait.setAttribute('aria-hidden','true')
  portrait.innerHTML='<canvas></canvas><div class="portrait-clock"><div class="wipe"></div><time></time></div>'
  body.append(portrait)
  faces.push(portrait.querySelector('time'))
  wipes.push(portrait.querySelector('.wipe'))
  const canvas=portrait.querySelector('canvas'), context=canvas.getContext('2d')
  // Render the same decoded frame in both formats, with one network request.
  mirrorFrame=()=>{
    if(phase!=='playing')return
    if(canvas.width!==video.videoWidth || canvas.height!==video.videoHeight){
      canvas.width=video.videoWidth
      canvas.height=video.videoHeight
    }
    context.drawImage(video,0,0)
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(mirrorFrame)
    else requestAnimationFrame(mirrorFrame)
  }
}

async function count(){
  body.classList.remove('film')
  phase='loading'
  started=performance.now()
  previous=-1
  const now=new Date()
  firstSecond=Math.floor(+now/1000)
  selected=shuffle.draw(films)
  video.dataset.scene=selected.scene

  tick()
  playFilm.hidden=true
  try {
    if(location.protocol==='file:'){
      if(isLocal(selected)) video.src='films/'+selected.id+'.mp4'
      else {
        const data=await getCached(selected.sha256)
        if(!data) throw Error('Missing cached movie')
        video.src='data:video/mp4;base64,'+data
      }
    } else {
      // Let mobile Safari request byte ranges and decide how much to preload.
      video.src='films/'+selected.id+'.mp4?v='+selected.sha256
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
  if(phase==='playing')colourStart=beat()
  video.autoplay=false
  video.pause()
  cycle++
  count()
}
video.addEventListener('ended',next)
video.addEventListener('error',()=>{
  if(phase==='playing') next()
  else if(['counting','starting','blocked'].includes(phase)) phase='failed'
})
// Native autoplay can start after Safari has rejected the initial play()
// request. Both paths use the same video element and the same start event.
video.addEventListener('playing',()=>{
  if(phase!=='starting' && phase!=='blocked')return
  playFilm.hidden=true
  shuffle.started(selected)
  phase='playing'
  mirrorFrame?.()
  body.classList.add('film')
})
function startFilm(){
  phase='starting'
  playFilm.hidden=true
  video.muted=true
  video.autoplay=true
  video.play().catch(error=>{
    if(phase!=='starting')return
    if(error.name==='NotAllowedError'){
      phase='blocked'
      playFilm.hidden=false
    }else phase='failed'
  })
}
playFilm.onclick=startFilm
$('main').addEventListener('click',()=>{
  if(phase==='blocked')startFilm()
})
function tick(){
  const elapsed=performance.now()-started
  if(elapsed>=5000 && (saver || !document.hidden)){
    if(phase==='failed') return next()
    // iOS may defer the first decoded frame until play() is requested.
    if(phase==='counting') startFilm()
  }
  const now=new Date(), epoch=Math.floor(+now/1000)
  if(epoch!==previous){
    // Commit the palette and the wipe together on the same clock beat.
    const accent=currentColour(epoch*1000)
    const part=Math.max(0,epoch-firstSecond)
    previous=epoch
    if(!saver)setHands(now)
    const inverted=epoch%2===1
    const bg=inverted?paper:accent, fg=inverted?accent:paper
    theme.content=bg
    if(embedMode!=='pair'){
      document.documentElement.style.backgroundColor=bg
      body.style.backgroundColor=bg
    }
    if(phase==='playing')return
    body.style.color=fg
    body.style.setProperty('--last',part?body.style.getPropertyValue('--bg'):bg)
    body.style.setProperty('--bg',bg)
    const value=now.toTimeString().slice(0,8)
    for(const clock of faces){
      clock.dateTime=value
      clock.innerHTML=value.replaceAll(':','<i></i>')
    }
    $('#date').textContent=calendar.format(now)
    animation?.forEach(effect=>effect.cancel())
    if(part>0 && !reduced.matches){
      const cut=['0 100% 0 0','100% 0 0 0','0 0 0 100%','0 0 100% 0'][(part-1+2*(cycle%2))%4]
      animation=wipes.map(wipe=>wipe.animate([{clipPath:'inset('+cut+')'},{clipPath:'inset(0)'}],
        {duration:245,easing:'cubic-bezier(.22,.7,.2,1)',delay:-now.getMilliseconds()}))
    }
  }
}
count()
watchFilms()
function frame(){
  tick()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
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
$('#download').onclick=()=>$('#screensavers').showModal()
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
if(location.hash==='#screensavers') $('#screensavers').showModal()
const shareUrl=document.querySelector('link[rel=canonical]').href
let notice
function notifyCopy(text){
  $('output').textContent=text
  clearTimeout(notice)
  notice=setTimeout(()=>$('output').textContent='',2400)
}
$('#share').onclick=async()=>{
  if(navigator.share){
    try {return await navigator.share({title:'Oh No Clock',url:shareUrl})}
    catch(e){if(e.name==='AbortError')return}
  }
  try {
    await navigator.clipboard.writeText(shareUrl)
    notifyCopy('Link copied')
  } catch {prompt('Copy this link',shareUrl)}
}

const format=$('#format'), snippet=$('#snippet'), statusText=$('#copy-status')
function renderSnippet(){
  const pair=format.value==='pair'
  const ratio={landscape:'3/2',portrait:'9/16',pair:'67/32'}[format.value]
  snippet.value='<iframe title="Oh No Clock" src="'+shareUrl+'?embed='+(pair?'pair':'1')+'" style="display:block;width:100%;aspect-ratio:'+ratio+';border:0" allow="autoplay" loading="lazy"></iframe>'
  statusText.textContent=''
}
format.onchange=renderSnippet
snippet.onclick=()=>snippet.select()
async function copyEmbed(){
  const dialog=$('#embed-dialog')
  try{
    await navigator.clipboard.writeText(snippet.value)
    if(dialog.open)statusText.textContent='Copied'
    else notifyCopy('Embed code copied')
  }catch{
    if(!dialog.open)dialog.showModal()
    snippet.focus()
    snippet.select()
    statusText.textContent='Copy the selected HTML'
  }
}
$('#copy-code').onclick=copyEmbed
$('#embed').onclick=()=>{
  format.value='landscape'
  renderSnippet()
  return copyEmbed()
}
if(!saver && location.hash==='#embed'){
  renderSnippet()
  $('#embed-dialog').showModal()
}
