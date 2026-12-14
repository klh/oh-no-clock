import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const root=resolve(process.env.OH_AI_DIR || fileURLToPath(new URL('../oh-ai/',import.meta.url)))
const {register}=await import(pathToFileURL(resolve(root,'register.mjs')).href)
const slug='oh-no-clock'
const file=new URL('./site/index.html',import.meta.url)
const html=readFileSync(file,'utf8')
const canonical=html.match(/<link rel="canonical" href="([^"]+)">/)?.[1]
if (!canonical || !canonical.endsWith('/')) throw Error('Missing clock canonical URL')
await import('./catalogue.mjs')
const urls=register('oh-no-clock',[slug],{check:process.argv.includes('--check')})
const next=html.replaceAll(canonical,urls[slug])
if(next!==html){
  if(process.argv.includes('--check'))throw Error('Stale clock metadata')
  writeFileSync(file,next)
}
console.log('Registered '+urls[slug])
