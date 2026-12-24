// Monta a parte visual do app em dist/ (o Capacitor copia para dentro do projeto do iPhone).
import {build} from 'esbuild'
import {copyFileSync,mkdirSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true});mkdirSync('dist')
await build({entryPoints:['web/app.js','web/estilo.css'],bundle:true,minify:true,outdir:'dist',target:['safari16.4'],format:'iife',loader:{'.png':'file','.webp':'file','.mp3':'file'},assetNames:'img/[name]-[hash]',logLevel:'warning'})
copyFileSync('web/index.html','dist/index.html')
console.log('dist pronto')
