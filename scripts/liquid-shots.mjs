// Capturas locais do app autenticado (shell Liquid) com dados fictícios.
// Uso: node scripts/liquid-shots.mjs [saida] [rotas separadas por vírgula]
// Só roda contra localhost; nenhuma API real é chamada.
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'

const port=4188,base=`http://127.0.0.1:${port}`
const out=process.argv[2]||'/tmp/liquid-shots'
const routes=(process.argv[3]||'vendas,produtos,financeiro,configuracoes,assinaturas,relatorios').split(',').map(r=>r.trim())
const widths=(process.env.QA_WIDTHS||'393,1440').split(',').map(Number)
const themes=(process.env.QA_THEMES||'dark,light').split(',')
fs.mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{env:{...process.env,VITE_SUPABASE_URL:'https://sphexpay-qa.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'qa-public-placeholder',VITE_ENABLE_LIQUID_APP:'true'},stdio:'ignore'})
for(let i=0;i<200;i++){try{if((await fetch(base)).ok)break}catch{/* aguardando o Vite */};await new Promise(r=>setTimeout(r,150))}
const user={id:'00000000-0000-4000-8000-000000000001',email:'gruporyzon@gmail.com',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email'},user_metadata:{full_name:'Grupo Ryzon'},created_at:'2026-10-01T12:00:00Z',factors:[]}
const stamp='2026-12-18T12:00:00Z'
const products=[{id:'00000000-0000-4000-8000-000000000002',seller_id:user.id,name:'Mentoria Conecta Founders',slug:'mentoria',description:'Programa de 12 semanas.',category:'Cursos',tags:[],price_cents:199700,currency:'BRL',product_type:'digital',status:'active',billing_type:'one_time',created_at:stamp,updated_at:stamp,product_offers:[],payment_transactions:[]}]
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],executablePath:process.env.QA_BROWSER_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'})
const errors=[]
try{
 for(const width of widths)for(const theme of themes){
  const mobile=width<768
  const context=await browser.newContext({viewport:{width,height:mobile?852:900},deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile,colorScheme:theme})
  await context.route('https://sphexpay-qa.invalid/**',async route=>{
   const url=new URL(route.request().url()),table=url.pathname.split('/').at(-1)
   let data=[]
   if(url.pathname.endsWith('/auth/v1/user'))data=user
   else if(table==='products')data=products
   else if(table==='profiles')data={id:user.id,full_name:'Grupo Ryzon',onboarding_completed:true}
   else if(table==='get_dashboard_demo_access')data=true
   if(Array.isArray(data)&&route.request().headers().accept?.includes('vnd.pgrst.object+json'))data=data[0]||null
   await route.fulfill({status:200,contentType:'application/json',headers:{'content-range':'0-0/1'},body:JSON.stringify(data)})
  })
  await context.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({mode:'live',configured:false,connected:false,payoutsEnabled:false,balance:{available:[],pending:[]},schedule:null,payouts:[],disputes:[],onboardingStatus:'not_connected',requirements:{currentlyDue:[],eventuallyDue:[],pastDue:[]},items:[],rows:[]})}))
  await context.routeWebSocket(/sphexpay-qa\.invalid/,ws=>ws.close())
  await context.addInitScript(({user,theme})=>{
   const body=btoa(JSON.stringify({sub:user.id,role:'authenticated',aal:'aal2',exp:Math.floor(Date.now()/1000)+3600})).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
   localStorage.setItem('sb-sphexpay-qa-auth-token',JSON.stringify({access_token:'eyJhbGciOiJIUzI1NiJ9.'+body+'.fixture',refresh_token:'fixture-only',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}))
   try{sessionStorage.setItem('sphexpay:kyc-prompt-dismissed:'+user.id,'1')}catch{/* ignora */}
   try{const raw=JSON.parse(localStorage.getItem('sphexpay-demo')||'{}');raw.state={...(raw.state||{}),theme,themePreference:theme};localStorage.setItem('sphexpay-demo',JSON.stringify(raw))}catch{/* ignora */}
  },{user,theme})
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(`${width}/${theme}: ${e.message}`))
  for(const route of routes){
   await page.goto(`${base}/app/${route}`,{waitUntil:'domcontentloaded'})
   await page.waitForTimeout(2500)
   await page.evaluate(async t=>{try{const {useDemoStore}=await import('/src/store/useDemoStore.ts');useDemoStore.getState().setTheme(t)}catch{/* ignora */}},theme)
   await page.waitForTimeout(500)
   if(process.env.QA_ACTION==='profile'){await page.locator('.spx-top .spx-profile-trigger').first().click();await page.waitForTimeout(700)}
   if(process.env.QA_ACTION==='more'){await page.locator('.lq-tabbar-more, .spx-bottom-nav button[aria-label="Mais"]').first().click();await page.waitForTimeout(700)}
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   const file=path.join(out,`${route.replace(/\//g,'_')||'home'}${process.env.QA_ACTION?'-'+process.env.QA_ACTION:''}-${width}-${theme}.jpg`)
   await page.screenshot({path:file,type:'jpeg',quality:72,fullPage:!!process.env.QA_FULL})
   console.log(file,overflow>0?`OVERFLOW ${overflow}px`:'')
  }
  await context.close()
 }
}finally{await browser.close();server.kill()}
if(errors.length)console.log('ERRORS',[...new Set(errors)].slice(0,15).join('\n'))
