import {readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync} from 'node:fs'
// Both Windows executables embed the films. Keep their combined ZIP below 100 MiB.
const preferred=new Set('0 1 3 5 6 lake-rise lake-step mist-open mist-reach mist-still sea-wings solo-arc solo-turn'.split(' '))
const films=JSON.parse(readFileSync('site/films.json')).sort((a,b)=>Number(preferred.has(b.id))-Number(preferred.has(a.id))).slice(0,13)
const dir='build/offline'
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir+'/films',{recursive:true})
for(const {id} of films)copyFileSync('site/films/'+id+'.mp4',dir+'/films/'+id+'.mp4')
writeFileSync(dir+'/films.json',JSON.stringify(films))
writeFileSync(dir+'/catalogue.js','const bundledFilms = '+JSON.stringify(films)+'\n')
