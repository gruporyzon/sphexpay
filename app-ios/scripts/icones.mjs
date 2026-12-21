// Gera os ícones do app (1024 px) com os mesmos degradês da tela Personalização. Uso: node scripts/icones.mjs
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('../../node_modules/playwright')
const f=readFileSync('web/app.js','utf8').match(/const ICO=(\[\[.*?\]\])\n/)[1],ICO=(0,eval)(f),m='data:image/png;base64,'+readFileSync('../public/brand/sphex-symbol-mask.png').toString('base64')
const b=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||undefined}),p=await b.newPage({viewport:{width:1024,height:1024}})
for(let k=0;k<ICO.length;k++){await p.setContent(`<body style="margin:0;width:1024px;height:1024px;display:grid;place-items:center;background:${ICO[k][1]}"><i style="width:415px;height:602px;background:${ICO[k][2]};-webkit-mask:url(${m}) center/contain no-repeat"></i>`);await p.waitForTimeout(150);await p.screenshot({path:`icones/${k?'Icone'+k:'AppIcon'}.png`})}
await p.setViewportSize({width:200,height:290});await p.setContent(`<body style="margin:0;background:transparent"><i style="display:block;width:200px;height:290px;background:#000;-webkit-mask:url(${m}) center/contain no-repeat"></i>`);await p.screenshot({path:'icones/Marca.png',omitBackground:true})
await b.close()
