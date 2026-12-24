// Confere os cinco temas nas telas principais: cor aplicada, contraste e nada fora do lugar.
// Uso: node scripts/confere-temas.mjs <pasta> [dark|light] [altura] [idioma] [azul|verm]
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {mkdirSync,readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('../../node_modules/playwright')
const [pasta='/tmp/temas',cor='dark',alt='852',lingua='pt-BR',cart='azul']=process.argv.slice(2);mkdirSync(pasta,{recursive:true})
const LEI=JSON.parse(readFileSync('../src/content/legal.json')),tipos={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',mp3:'audio/mpeg'}
const srv=createServer((q,r)=>{try{const f=q.url==='/'?'/index.html':q.url;r.setHeader('content-type',tipos[f.split('.').pop()]||'');r.end(readFileSync('dist'+f))}catch{r.statusCode=404;r.end()}}).listen(0),base=`http://localhost:${srv.address().port}/`
const b=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROME||undefined})
let falhas=0,n=0;const erro=(...a)=>{falhas++;console.log('FALHA',...a)},D=864e5,ag=Date.now(),iso=t=>new Date(t).toISOString(),b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),user={id:'11111111-1111-4111-8111-111111111111',email:'vendedor@exemplo.com',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{full_name:'Loja Exemplo'},created_at:iso(ag)},exp=Math.floor(ag/1e3)+3600
const sessao={access_token:`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:user.id,exp,aal:'aal1'})}.eHg`,token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user}
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},js=(r,o,s=200)=>r.fulfill({status:s,headers:H,contentType:'application/json',body:JSON.stringify(o)})
const H0=new Date().setHours(0,0,0,0),venda=(i,t,c)=>({transaction_id:'t'+i,product_name:['Mentoria Conecta','E-book Funil'][i%2],customer_name:'Cliente '+i,payment_method:['pix','card'][i%2],status:'approved',amount_cents:c,fee_cents:300,net_amount_cents:null,currency:'BRL',occurred_at:iso(t),financial_at:iso(t)})
const cobr=[['Marina Alves','marina','Mentoria script',49700,'paid'],['Caio Prado','caio','Consultoria',129000,'open'],['Marina Alves','marina','Antiga',100,'paid'],['Renata Lima','renata','E-book Funil',4790,'paid']].map((c,i)=>({id:'c'+i,customer_name:c[0],customer_email:c[1]+'@exemplo.com',description:c[2],amount_cents:c[3],status:c[4],due_date:'2027-01-10',hosted_url:'https://exemplo.com/f'+i,created_at:iso(ag-(i+1)*D),paid_at:null}))
const abre=async(o)=>{
 const cx=await b.newContext({viewport:{width:393,height:+alt},deviceScaleFactor:2,colorScheme:cor,hasTouch:true}),p=await cx.newPage(),e={cob:[],pedidos:[],...o}
 p.on('pageerror',x=>erro(x.message));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_|Failed to load|navigator\.vibrate/.test(m.text()))erro(m.text())})
 await cx.route(/supabase\.co|sphexpay\.com\.br|er-api/,async r=>{const q=r.request(),s=q.url();if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H})
  if(s.includes('er-api'))return js(r,{rates:{EUR:.164823,USD:.17615}});if(/\/(otp)/.test(s)){e.pedidos.push('codigo');return js(r,{})}if(s.includes('/verify')){const c=JSON.parse(q.postData());return c.token==='12345678'?js(r,sessao):js(r,{code:'otp_expired',message:'Token has expired or is invalid'},403)}
  if(s.includes('/auth/v1/user'))return js(r,o.adm?{...user,app_metadata:{role:'admin'}}:user);if(s.includes('/logout'))return js(r,{});if(s.includes('security_audit_log'))return js(r,[{id:1}])
  if(s.includes('/api/account/delete')){if(q.method()==='GET')return e.semRota?js(r,{},404):js(r,{success:true,hasRecords:!!e.tx.length,activeSubscriptions:e.ass||0});e.pedidos.push('excluir:'+q.postData());return e.falha?js(r,{message:'Não foi possível concluir agora. Tente de novo em alguns minutos.'},500):js(r,{success:true,kept:true})}
  if(s.includes('custom_charges'))return js(r,s.includes('select=status')?[{status:'open'}]:e.cobr||[]);if(s.includes('my_abandoned'))return js(r,[])
  if(s.includes('payment_transactions'))return js(r,s.includes('offset=0')||!s.includes('offset')?e.tx:[]);if(s.includes('dashboard_eligible'))return js(r,e.tot??e.tx.reduce((a,t)=>a+t.amount_cents,0))
  if(s.includes('/products'))return js(r,e.prod||[]);if(s.includes('/api/wallet/pass'))return js(r,{success:true,ready:true,pass:'UEsD'.repeat(60)})
  if(s.includes('action=charge')){const c=JSON.parse(q.postData());e.cob.push(c);return js(r,{id:c.requestKey,hostedUrl:'https://exemplo.com/fatura'})}
  if(s.includes('view=finance'))return js(r,{mode:'live',connected:!!e.conecta,payoutsEnabled:!!e.conecta,balance:{available:[],pending:[]},payouts:[]});if(/my_sessions|user_notifications|app_wallet|app_account/.test(s))return js(r,[]);return js(r,{})})
 await p.addInitScript(([s,g])=>{if(localStorage.getItem('sphexpay-gosto'))return;localStorage.setItem('sphexpay-app',s);localStorage.setItem('sphexpay-gosto',g)},[JSON.stringify(o.adm?{...sessao,user:{...user,app_metadata:{role:'admin'}}}:sessao),JSON.stringify({visto:true,facePerg:true,nv:o.nv??0,saque:false,som:false,lingua,cart,legal:user.id+'|'+LEI.versao,...o.gosto})])
 const t={p,e,cx,esp:x=>p.waitForTimeout(x),foto:async k=>p.screenshot({path:`${pasta}/${String(n++).padStart(2,'0')}-${k}.jpg`,type:'jpeg',quality:88}),toca:s=>p.locator(s).first().click({timeout:5000}),txt:s=>p.locator(s).first().innerText()}
 t.fora=async onde=>{const l=await p.evaluate(()=>{const o=[],a=document.getElementById('app').getBoundingClientRect(),z=document.querySelector('.cq')||[...document.querySelectorAll('.ps.on')].at(-1)||document.querySelector('.tb.on');for(const e of z.querySelectorAll('b,h1,h2,p,small,button,.n')){const r=e.getBoundingClientRect();if(!r.width||e.closest('.tr0,.vt0,.sx3,.fit,.ey,.kb2,.kb3'))continue;if(r.right>a.right+1||r.left<a.left-1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&e.clientWidth)o.push(e.className+'|'+e.textContent.slice(0,30)+'|'+e.scrollWidth+'>'+e.clientWidth)}return o});if(l.length)erro('texto fora do lugar em',onde,l.slice(0,5))}
 if(process.env.SELO)await p.addInitScript(x=>{window.__selo={imagem:x,largura:190,altura:61}},readFileSync(process.env.SELO).toString('base64'))
 await p.goto(base);await t.esp(o.ja||3600);return t}
const vai=async(t,k)=>{await t.p.evaluate(k=>[...document.querySelectorAll(`.ps.on [data-a="ir:${k}"],.tb.on [data-a="ir:${k}"]`)].at(-1).click(),k);await t.esp(900)}
const tx=[];for(let i=0;i<14;i++)tx.push(venda(i,ag-i*D/2-6e4,[49700,4790,129000][i%3]))
{const t=await abre({tx,conecta:1,tot:1.2e7,nv:2,cobr});const vistos=new Set
 for(const k of['azul','verm','violeta','ouro','titanio']){
  await vai(t,'perfil');await vai(t,'pers');await t.toca(`[data-a="cart:${k}"]`);await t.esp(900);if(k!=='azul'&&k!=='verm')await t.foto(k+'-escolha');await t.fora('escolha '+k)
  const r=await t.p.evaluate(()=>{const a=document.getElementById('app'),s=getComputedStyle(a),c=document.createElement('canvas').getContext('2d');c.fillStyle=s.getPropertyValue('--ac').trim();const h=c.fillStyle,[R,G,B]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}),l=.2126*R+.7152*G+.0722*B;return{h,branco:1.05/(l+.05),guardado:JSON.parse(localStorage.getItem('sphexpay-gosto')).cart}})
  if(r.guardado!==k)erro('tema não guardou',k);if(r.branco<3.4)erro('texto branco fraco no botão',k,r.branco.toFixed(2));vistos.add(r.h)
  if(await t.p.locator('.tm2 [aria-pressed=true]').count()!==1)erro('seleção',k)
  while(await t.p.locator('.ps.on').count()){await t.p.locator('.ps.on [data-a=volta]').last().click();await t.esp(600)}
  for(const[n,q]of[['dash',0],['vendas',1],['fin',2],['rel',4]]){await t.toca(`#nv button[data-k="${q}"]`);await t.esp(1500);if(k!=='azul'&&k!=='verm')await t.foto(k+'-'+n);await t.fora(n+' '+k)}
  await t.toca('#nv button[data-k="0"]');await t.esp(500)}
 if(vistos.size!==5)erro('temas com a mesma cor',[...vistos])
 await t.cx.close()}
console.log(falhas?falhas+' falha(s)':'tudo certo',pasta);await b.close();srv.close();process.exit(falhas?1:0)
