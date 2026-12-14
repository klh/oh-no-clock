const home = 'https://klh.github.io/oh-no-clock/'
const cache = window.webkit?.messageHandlers?.filmCache
let films = bundledFilms

function parseFilms(text) {
  if(text.length>65536) throw Error('Oversized catalogue')
  const rows=JSON.parse(text)
  if(!Array.isArray(rows) || rows.length>100 || rows.length<3 || new Set(rows.map(f=>f.sha256)).size!==rows.length ||
    !rows.every(f=>typeof f.id==='string' && /^[a-z0-9][a-z0-9_-]{0,47}$/.test(f.id)
      && /^[a-f0-9]{64}$/.test(f.sha256) && typeof f.scene==='string' && /^[a-z0-9_]+$/.test(f.scene)
      && Number.isFinite(f.seconds) && f.seconds>=5 && f.seconds<=30)) throw Error('Invalid catalogue')
  return rows
}

const isLocal = film => bundledFilms.some(f=>f.id===film.id && f.sha256===film.sha256)
const getCached = key => cache.postMessage({op:'get',key})
async function putCached(key,data) {
  if(!await cache.postMessage({op:'put',key,data})) throw Error('Film cache unavailable')
}
function fetchFilm(film) {
  return fetch(home+'films/'+film.id+'.mp4?v='+film.sha256,{signal:AbortSignal.timeout(60000),redirect:'error'}).then(async response=>{
    if(!response.ok || +response.headers.get('Content-Length')>33554432) throw Error('Film unavailable')
    const blob=await response.blob()
    if(blob.size>33554432) throw Error('Oversized film')
    return blob
  })
}
async function refreshFilms() {
  const response=await fetch(home+'films.json?hour='+Math.floor(Date.now()/3600000),{
    signal:AbortSignal.timeout(15000),redirect:'error',cache:'no-store'
  })
  if(!response.ok) throw Error('Catalogue unavailable')
  const text=await response.text(), rows=parseFilms(text)
  if(cache) {
    for(const film of rows) {
      if(isLocal(film) || await getCached(film.sha256)) continue
      const blob=await fetchFilm(film)
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.onerror=reject
        reader.readAsDataURL(blob)
      })
      // The native handler verifies SHA-256 before committing each MP4.
      await putCached(film.sha256,data)
    }
    await putCached('catalogue',btoa(text))
  }
  films=rows
}
async function watchFilms(){
  if(location.protocol==='file:' && !cache) return
  if(cache) {
    try {
      const saved=await getCached('catalogue')
      if(saved){
        const rows=parseFilms(atob(saved))
        for(const film of rows) if(!isLocal(film) && !await getCached(film.sha256)) throw Error('Missing film')
        films=rows
      }
    } catch(e){console.warn(e)}
  }
  const check=async()=>{
    try {await refreshFilms()} catch(e){console.warn(e)}
    setTimeout(check,3600000)
  }
  await check()
}
