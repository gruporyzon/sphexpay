// Prévia de vitrine (dados fictícios) fotografada em todos os módulos, sem servidor nem API real.
// Uso: node scripts/app-ui-shots.mjs [saida] [rotas] · QA_WIDTHS, QA_THEMES, QA_REAL=1 (conta vazia), QA_FULL=1
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
const port=4189,base=`http://127.0.0.1:${port}`,out=process.argv[2]||'/tmp/app-ui',routes=(process.argv[3]??',vendas,financeiro,financeiro/saques,premiacoes,relatorios,assinaturas,produtos,apresentacao').split(',')
const widths=(process.env.QA_WIDTHS||'393,1440').split(',').map(Number),themes=(process.env.QA_THEMES||'dark,light').split(',')
fs.mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{env:{...process.env,SPX_SHOWCASE:'true',VITE_SUPABASE_URL:'https://sphexpay-qa.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'qa-public-placeholder'},stdio:'ignore'})
for(let i=0;i<200;i++){try{if((await fetch(base)).ok)break}catch{/* aguardando o Vite */};await new Promise(r=>setTimeout(r,150))}
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],executablePath:process.env.QA_BROWSER_PATH||(fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined)}).catch(error=>{server.kill();throw error}),problems=new Set()
try{for(const width of widths)for(const theme of themes){
 const mobile=width<768,context=await browser.newContext({viewport:{width,height:mobile?852:900},deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile,colorScheme:theme})
 await context.addInitScript(({theme,empty})=>{sessionStorage.setItem('spx-opening-seen','1');if(empty)sessionStorage.setItem('qa-empty','1');const raw=JSON.parse(localStorage.getItem('sphexpay-demo-v1')||'{"version":5}');raw.state={...(raw.state||{}),theme,themePreference:theme};localStorage.setItem('sphexpay-demo-v1',JSON.stringify(raw))},{theme,empty:!!process.env.QA_REAL})
 const page=await context.newPage();page.on('pageerror',e=>problems.add(`${width}/${theme}: ${e.message}`));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|WebSocket|net::/.test(m.text()))problems.add(`${width}/${theme} console: ${m.text().slice(0,300)}`)})
 for(const route of routes){
  await page.goto(`${base}/app/${route}`,{waitUntil:'domcontentloaded'});await page.waitForSelector('.spx-main',{timeout:30000});await page.waitForTimeout(500)
  if(process.env.QA_REAL)await page.evaluate(async()=>{const {useStage}=await import('/src/components/app-ui/presentationStore.ts');useStage.getState().leave()})
  await page.waitForTimeout(2600)
  const info=await page.evaluate(()=>{const w=innerWidth,bad=[];for(const n of document.querySelectorAll('.spx-main *')){const r=n.getBoundingClientRect();if(!r.width||r.right<=w+1)continue;let p=n.parentElement,clip=false;while(p&&!p.classList.contains('spx-main')){const o=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(o.overflowX)){clip=true;break}p=p.parentElement}if(!clip)bad.push(n.className||n.tagName)}return{over:document.documentElement.scrollWidth-w,bad:[...new Set(bad.map(String))].slice(0,4)}})
  if(info.over>0||info.bad.length)problems.add(`${width}/${theme} /${route} sai da tela: ${info.over}px ${info.bad.join(' | ')}`)
  if(process.env.QA_SCROLL)await page.evaluate(y=>document.querySelector('.spx-liquid')?.scrollTo(0,y),Number(process.env.QA_SCROLL)),await page.waitForTimeout(500)
  const file=path.join(out,`${route.replace(/\//g,'_')||'home'}-${width}-${theme}.jpg`);await page.screenshot({path:file,type:'jpeg',quality:80});console.log(file)
 }
 await context.close()
}}finally{await browser.close();server.kill()}
console.log(problems.size?'PROBLEMAS\n'+[...problems].join('\n'):'Sem erros e nada fora da tela.')
