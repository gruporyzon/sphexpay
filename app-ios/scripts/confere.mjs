// Abre o app num navegador do tamanho do iPhone com um servidor fictício e percorre as telas.
// Uso: node scripts/confere.mjs <pasta> [cheio|vazio|fora] [dark|light] [altura]
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('../../node_modules/playwright')
const [pasta='/tmp/app',caso='cheio',cor='dark',alt='852']=process.argv.slice(2);mkdirSync(pasta,{recursive:true})
const tipos={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp'}
const srv=createServer((q,r)=>{try{const f=q.url==='/'?'/index.html':q.url;r.setHeader('content-type',tipos[f.split('.').pop()]||'');r.end(readFileSync('dist'+f))}catch{r.statusCode=404;r.end()}}).listen(0)
const base=`http://localhost:${srv.address().port}/`
const b=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||undefined}),cx=await b.newContext({viewport:{width:393,height:+alt},deviceScaleFactor:1.5,colorScheme:cor,hasTouch:true,bypassCSP:false}),p=await cx.newPage()
let falhas=0;const erro=(...a)=>{falhas++;console.log('FALHA',...a)}
p.on('pageerror',e=>erro(e.message));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_|Failed to load/.test(m.text()))erro(m.text())})
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),user={id:'11111111-1111-4111-8111-111111111111',email:'vendedor@exemplo.com',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{full_name:'Loja <b>Exemplo</b>'},created_at:new Date().toISOString()},exp=Math.floor(Date.now()/1e3)+3600
const sessao={access_token:`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:user.id,exp,aal:'aal1'})}.eHg`,token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user}
const agora=Date.now(),D=864e5,tx=[];if(caso==='cheio')for(let i=0;i<70;i++){const t=new Date(agora-i*i*4.2e5-6e4).toISOString(),s=i%9===4?'pending':i%11===5?'refunded':'approved',c=[49700,4790,19700][i%3];tx.push({transaction_id:'t'+i,product_name:['Mentoria <script>','E-book Funil','Curso Tráfego'][i%3],customer_name:'Cliente '+i,payment_method:['pix','card','boleto'][i%3],status:s,amount_cents:c,fee_cents:Math.round(c*.04),net_amount_cents:null,currency:'BRL',occurred_at:t,financial_at:t})}
let cobrancas=[]
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'},js=(r,o,s=200)=>r.fulfill({status:s,headers:H,contentType:'application/json',body:JSON.stringify(o)})
await cx.route(/supabase\.co|sphexpay\.com\.br/,async r=>{const q=r.request(),u=q.url();if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H})
 if(u.includes('/token'))return JSON.parse(q.postData()).password==='certa'?js(r,sessao):js(r,{code:'invalid_credentials',message:'Invalid login credentials'},400)
 if(u.includes('/auth/v1/user'))return js(r,user);if(u.includes('/logout'))return js(r,{})
 if(caso==='fora')return r.abort()
 if(u.includes('payment_transactions'))return js(r,tx);if(u.includes('dashboard_eligible'))return js(r,tx.filter(t=>t.status==='approved').reduce((s,t)=>s+t.amount_cents,0))
 if(u.includes('user_notifications'))return js(r,tx.length?[{id:'n1',kind:'sale',title:'Venda aprovada',description:'R$ 497,00 no Pix',created_at:new Date(agora-3e5).toISOString()}]:[])
 if(u.includes('my_sessions'))return js(r,[{id:'1',current:true,user_agent:'iPhone',last_seen_at:new Date().toISOString()},{id:'2',user_agent:'Macintosh Mac OS X',last_seen_at:new Date(agora-D).toISOString()}])
 if(u.includes('action=charge')){const c=JSON.parse(q.postData());cobrancas.push(c);return js(r,{id:c.requestKey,hostedUrl:'https://exemplo.com/fatura',amountCents:c.amountCents})}
 if(u.includes('view=finance'))return js(r,tx.length?{mode:'live',connected:true,payoutsEnabled:true,balance:{available:[{amountCents:312040,currency:'BRL'}],pending:[{amountCents:845000,currency:'BRL'}]},schedule:{interval:'daily',delayDays:30},payouts:[{id:'po1',amountCents:120000,currency:'BRL',status:'in_transit',createdAt:new Date(agora-D).toISOString(),arrivalDate:new Date(agora+D).toISOString(),destination:{bankName:'Banco Exemplo',last4:'0000'}},{id:'po2',amountCents:98000,currency:'BRL',status:'paid',createdAt:new Date(agora-6*D).toISOString(),arrivalDate:new Date(agora-5*D).toISOString(),destination:null}]}:{mode:'live',connected:false,balance:{available:[],pending:[]},payouts:[]})
 return js(r,{})})
let n=0;const foto=async k=>{await p.screenshot({path:`${pasta}/${String(n++).padStart(2,'0')}-${k}.jpg`,type:'jpeg',quality:84})},toca=(s,o={})=>p.locator(s).first().click({timeout:5000,...o}),esp=t=>p.waitForTimeout(t)
await p.goto(base);await esp(2300);await foto('entrada')
await toca('[data-a=entrar]');await esp(700);await p.fill('#e-mail','vendedor@exemplo.com');await p.fill('#senha','errada');await toca('#blog');await esp(500)
if(!/incorretos/.test(await p.textContent('#erf')))erro('mensagem de senha errada');await foto('login-erro')
await p.fill('#senha','certa');await toca('#blog');await esp(1700);{const e=await p.locator('#erf').textContent().catch(()=>'');if(e)erro('login:',e)}
await toca('[data-a=faceok]');await esp(3300);await foto('cartao');await toca('[data-a=escolheT]');await esp(700);await toca('#fo [data-a="cart:verm"]');await toca('#fo [data-a="cart:azul"]');await foto('tema');await toca('[data-a=comeca]');await esp(1300);await foto('tutorial');await toca('[data-a="tour:9"]');await esp(4500)
for(let k=0;k<5;k++){await toca(`#nv button[data-k="${k}"]`);await esp(1300);await foto('aba'+k);const e=await p.evaluate(k=>{const x=document.getElementById('tb'+k);return[k===3?0:x.scrollHeight-x.clientHeight,document.documentElement.scrollWidth-innerWidth]},k);if(e[0]>1||e[1]>0)erro('tela estoura',k,e)}
if(await p.evaluate(()=>!!document.querySelector('#app script,#app h2 b')))erro('HTML de fora entrou na tela')
if(process.env.CARTOES){const f=process.env.CARTOES.split(',');await toca('#nv button[data-k="0"]');await esp(700);const[esc]=await Promise.all([p.waitForEvent('filechooser'),toca('#tb0 [data-a=poeCartao]')]);await esc.setFiles(f);await esp(3600);await foto('cartao-novo');await toca('#fo [data-a=fecha]');await esp(900);await foto('cartoes-dashboard');if(await p.locator('#tb0 .fts button').count()!==f.length)erro('faltou cartão');const u=p.locator('#tb0 .fts button').first();const k=await u.getAttribute('data-a');await u.click({position:{x:150,y:9}});await esp(900);if(await p.evaluate(()=>[...document.querySelectorAll('#tb0 .fts button')].find(b=>getComputedStyle(b).getPropertyValue('--o').trim()==='0').dataset.a)!==k)erro('cartão não veio para a frente');await foto('cartoes-troca')
 await toca('#tb0 [data-a="ir:cartoes"]');await esp(1100);await foto('cartoes-todos');await toca('.lc [data-a^=tiraCartao]');await esp(400);await foto('cartao-tira');await toca('[data-a=okal]');await esp(300);if(await p.locator('.lc img').count()!==f.length)erro('manter apagou');await toca('.lc [data-a^=tiraCartao]');await toca('[data-a=tiraSim]');await esp(500);if(await p.locator('.lc img').count()!==f.length-1)erro('não removeu');await toca('.ps [data-a=volta]');await esp(700);await toca('#nv button[data-k="2"]');await esp(1400);await foto('cartoes-carteira')
 await p.reload();await esp(3200);await p.evaluate(()=>document.getElementById('sp').classList.contains('of')||0);if(await p.locator('#tb0 .fts button').count()!==f.length-1)erro('cartões não ficaram guardados')}
await toca('#nv button[data-k="2"]');await esp(500);await toca('[data-a=repasse]');await esp(800);await foto('repasse');await p.locator('#fo [data-a=fecha],#fo [data-a^=site],#al [data-a=okal]').first().waitFor({timeout:2000});await p.evaluate(()=>{const x=document.querySelector('#al.on [data-a=okal]');x?x.click():document.getElementById('fd').click()});await esp(600)
await toca('#tb2 [data-a="ir:agenda"]');await esp(800);await foto('agenda');await toca('.ps [data-a=volta]');await esp(700)
await toca('#nv button[data-k="1"]');await esp(500);await toca('#tb1 [data-a=cobrar]');await esp(700);await p.keyboard.press('Tab');await p.focus('#sl');await p.keyboard.press('Enter');await esp(300);if(!/mínimo/.test(await p.textContent('#erf')))erro('cobrança sem valor')
await p.fill('#q-valor','12345');await p.fill('#q-desc','Consultoria');await p.fill('#q-nome','Cliente Teste');await p.fill('#q-mail','cliente@exemplo.com');await foto('cobrar')
const s=await p.locator('#sl i').boundingBox();await p.mouse.move(s.x+40,s.y+25);await p.mouse.down();await p.mouse.move(s.x+320,s.y+25,{steps:12});await p.mouse.up();await esp(caso==='fora'?1500:3600);await foto('cobrado')
if(caso!=='fora'&&(cobrancas.length!==1||cobrancas[0].amountCents!==12345||!Number.isInteger(cobrancas[0].amountCents)))erro('cobrança',cobrancas);await p.evaluate(()=>document.getElementById('fd').click());await esp(600)
await toca('#tb1 [data-a="ir:globo"]');await esp(900);await foto('globo');await toca('.ps [data-a=volta]');await esp(700)
await toca('.tb.on [data-a="ir:perfil"]');await esp(800);await foto('perfil');for(const k of['pers','seg','dados','sup','leg','wid']){await toca(`.ps.on [data-a="ir:${k}"]`);await esp(750);await foto(k);await p.locator('.ps.on [data-a=volta]').last().click();await esp(700)}
await toca('.ps.on [data-a="ir:palco"]');await esp(700);await toca('.ps.on [data-a=liga]');await esp(2600);await foto('palco');await p.locator('.ps.on [data-a=volta]').last().click();await esp(600);await p.locator('.ps.on [data-a=volta]').last().click();await esp(700);await toca('#nv button[data-k="0"]');await esp(1200);await foto('demo')
if(!await p.locator('#tb0 .tg').count())erro('selo de demonstração sumiu')
await p.evaluate(()=>document.querySelector('.tb.on [data-a="ir:perfil"]').click());await esp(700);await p.locator('.ps.on [data-a=sair]').click();await esp(1600);await foto('saiu')
if(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('sphexpay-app')&&/access_token/.test(localStorage[k]))))erro('sessão ficou guardada depois de sair')
console.log(falhas?`${falhas} falha(s)`:'tudo certo',caso,cor,alt);await b.close();srv.close();process.exit(falhas?1:0)
