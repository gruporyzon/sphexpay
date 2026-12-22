// Roteiro do visual do app na vitrine (dados fictícios): abertura, apresentação, saque, ilha, gráfico, placas e volta aos números reais.
// Uso: node scripts/app-ui-check.mjs [saida]
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
const port=4190,base=`http://127.0.0.1:${port}`,out=process.argv[2]||'/tmp/app-ui-check',faults=[]
fs.mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{env:{...process.env,SPX_SHOWCASE:'true',VITE_SUPABASE_URL:'https://sphexpay-qa.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'qa-public-placeholder'},stdio:'ignore'})
for(let i=0;i<200;i++){try{if((await fetch(base)).ok)break}catch{/* aguardando o Vite */};await new Promise(r=>setTimeout(r,150))}
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.QA_BROWSER_PATH||(fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined)}).catch(error=>{server.kill();throw error})
const ok=(label,value)=>{console.log((value?'ok   ':'FALHA ')+label);if(!value)faults.push(label)}
try{for(const mobile of [false,true]){
 const name=mobile?'celular':'pc',context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,colorScheme:'dark'}),page=await context.newPage(),shot=n=>page.screenshot({path:path.join(out,`${name}-${n}.jpg`),type:'jpeg',quality:80})
 page.on('pageerror',e=>faults.push(name+': '+e.message))
 await context.addInitScript(()=>{const raw=JSON.parse(localStorage.getItem('sphexpay-demo-v1')||'{"version":5}');raw.state={...(raw.state||{}),theme:'dark',themePreference:'dark'};localStorage.setItem('sphexpay-demo-v1',JSON.stringify(raw))})
 const stage=fn=>page.evaluate(`import('/src/components/app-ui/presentationStore.ts').then(({useStage})=>(${fn})(useStage.getState()))`)
 await page.goto(base+'/app/apresentacao',{waitUntil:'domcontentloaded'});await page.waitForSelector('.ax-opening');await page.waitForTimeout(1100);await shot('abertura')
 await page.waitForSelector('.ax-stage',{timeout:20000});await page.waitForSelector('.ax-opening',{state:'detached',timeout:8000});ok(name+': abertura termina sozinha',true)
 await page.getByRole('button',{name:'Zero',exact:true}).click();await page.getByRole('button',{name:'Recomeçar com esse valor'}).click()
 if(await page.locator('.ax-hero-button',{hasText:'Pausar'}).count())await page.locator('.ax-hero-button').click()
 ok(name+': começa em zero',await stage('s=>s.rows.length===0&&s.staged'))
 const visit=async route=>{await page.evaluate(r=>{history.pushState({},'',r);dispatchEvent(new PopStateEvent('popstate'))},'/app'+route);await page.waitForTimeout(1300)}
 for(const [route,label] of [['','Dashboard'],['/vendas','Vendas'],['/financeiro','Financeiro'],['/premiacoes','Premiações'],['/relatorios','Relatórios']]){await visit(route);const text=await page.locator('main#workspace-content').innerText();ok(`${name}: ${label} em zero`,!/R\$\s?(?!0,00)[1-9][\d.]*,\d\d(?!\s*em vendas)/.test(text.replace(/Faltam[^·]*·/g,'').replace(/Meta desta placa[^.]*\./g,'').replace(/R\$\s?10 mil/g,'')))}
 await visit('/apresentacao');await page.locator('#ax-start').fill('3000000');await page.getByRole('button',{name:'Recomeçar com esse valor'}).click();ok(name+': valor inicial exato',await stage('s=>s.rows.reduce((a,r)=>a+r.amountCents,0)===3000000'))
 await page.locator('.ax-hero-button').click();await visit('');const before=await page.locator('.ax-tile').first().innerText();await stage('s=>s.configure({notify:false,island:true})');await stage('s=>s.dropNow()');await page.waitForSelector('.ax-island',{timeout:4000});await page.waitForTimeout(900);await shot('ilha');await page.waitForTimeout(700)
 ok(name+': a venda sobe o Dashboard',before!==await page.locator('.ax-tile').first().innerText());ok(name+': venda na lista',await page.locator('.ax-recent li').count()>0)
 const chart=page.locator('.ax-line').first(),box=await chart.boundingBox();await chart.scrollIntoViewIfNeeded();const b2=await chart.boundingBox();if(mobile)await page.touchscreen.tap(b2.x+b2.width*.5,b2.y+90);else await page.mouse.move(b2.x+b2.width*.5,b2.y+90);if(!mobile){await page.waitForTimeout(250);ok(name+': leitura do gráfico',await page.locator('.ax-line.is-reading').count()>0)}void box;await shot('dashboard')
 await stage('s=>s.pause()');await visit('/financeiro');await page.locator('.ax-holder-card').nth(1).click({position:{x:120,y:18}});await page.waitForTimeout(700);ok(name+': cartão vem para a frente',await page.locator('.ax-holder-card').nth(1).getAttribute('aria-current')==='true');await shot('financeiro')
 await page.getByRole('button',{name:'Sacar',exact:true}).last().click();await page.waitForSelector('.ax-slide');await page.getByRole('button',{name:'50%'}).click();await shot('saque-valor')
 const knob=await page.locator('.ax-slide button').boundingBox(),rail=await page.locator('.ax-slide').boundingBox();await page.mouse.move(knob.x+30,knob.y+20);await page.mouse.down();await page.mouse.move(rail.x+rail.width-20,knob.y+20,{steps:12});await page.mouse.up();await page.waitForSelector('.ax-withdraw');await page.waitForTimeout(1500);await shot('saque-cena');await page.getByText('Saque enviado').first().waitFor({timeout:6000});await page.waitForTimeout(500);await shot('saque-fim')
 ok(name+': saque desconta do saldo',await stage('s=>s.withdrawals.length===1&&s.rows.reduce((a,r)=>a+r.netAmountCents,0)-s.withdrawals[0].cents>0'));await page.getByRole('button',{name:'Pronto'}).click()
 await visit('/financeiro/saques');ok(name+': saque aparece em Repasses',await page.locator('.ax-payout').count()===1);await shot('repasses')
 await stage('s=>{s.configure({target:1});}');await visit('/premiacoes');await stage('s=>{s.start("panel")}');for(let i=0;i<10;i++)await stage('s=>s.dropNow()');await page.waitForSelector('.ax-award-scene',{timeout:4000});ok(name+': a décima venda chega na placa',await stage('s=>s.award!==null&&s.rows.reduce((a,r)=>a+r.amountCents,0)===10000000'));await page.waitForTimeout(3200);await shot('conquista');await page.keyboard.press('Escape');await page.waitForTimeout(400);ok(name+': Esc fecha a cena',await page.locator('.ax-award-scene').count()===0)
 await stage('s=>s.configure({target:0,notify:true})');await page.getByRole('button',{name:'Voltar aos meus números'}).click();await page.waitForTimeout(1300);ok(name+': volta aos números reais',await stage('s=>!s.staged&&s.rows.length===0')&&await page.locator('.ax-dock').count()===0)
 await visit('');await shot('conta-vazia');await context.close()
}}catch(error){faults.push(String(error).slice(0,500))}finally{await browser.close();server.kill()}
console.log(faults.length?'\nFALHAS\n'+faults.join('\n'):'\nTudo certo.');process.exitCode=faults.length?1:0
