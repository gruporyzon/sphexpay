import {lazy,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {Outlet,useLocation,useNavigate} from "react-router-dom";
import {MotionConfig} from "framer-motion";
import {ArrowLeftRight,BarChart3,Bell,ChevronRight,CreditCard,LayoutDashboard,Link2,Package,Plug,Repeat2,Settings,ShieldCheck,Ticket,Users,Wallet,Landmark,ReceiptText,Truck,Gift,UserRound,Store,Trophy,CircleHelp,Presentation as PresentationIcon} from "lucide-react";
import {useAuth} from "../../hooks/useAuth";
import {useActiveSeller} from "../../hooks/useActiveSeller";
import {useWorkspaceStore,type Workspace} from "../../store/useWorkspaceStore";
import {useDemoStore} from "../../store/useDemoStore";
import {teamService} from "../../services/teamService";
import {memberCanOpen} from "../../lib/teamAccess";
import {MemberRouteGuard} from "../../features/team/WorkspaceSwitcher";
import {NotificationBell} from "../notifications/NotificationBell";
import {WorkspaceHelp} from "../navigation/WorkspaceHelp";
import {LanguagePicker} from "../navigation/LanguagePicker";
import {WorkspaceSelectMenu} from "../navigation/WorkspaceSelectMenu";
import {KycCompletionPrompt} from "../../features/kyc/KycCompletionPrompt";
import {LocaleDocument} from "../../i18n";
import {useNotificationAudio} from "../../hooks/useNotificationAudio";
import {referralService} from "../../services/referralService";
import {DesktopSidebar,type RealSidebar} from "./DesktopSidebar";
import {BottomNav} from "./Navigation";
import {ProfileMenu} from "./ProfileMenu";
import {canAccessDemo,normalizeDemoEmail} from "../../lib/demoAccess";
import {readSidebarState,writeSidebarState,type SideEntry} from "./sidebarModel";
import {RealLiquidDashboard} from "./RealLiquidDashboard";
import {useRealLiquidData,ready} from "./useRealLiquidData";
import {balanceFor,methodLabel} from "../../features/finance/financeSummary";
import type {PeriodFilter} from "../../types";
import "./liquid.css";
import "./liquid-modules.css";
import {liquidUiEnabled} from "./liquidUi";
import {moduleGlyph} from "./glyphs";
import {TabBar} from "./TabBar";
import {usePresentationData} from "./usePresentationData";
import {PresentationToast} from "./PresentationToast";
import {isShowcase} from "../../preview/showcase";
import {appUiEnabled,applyTint,readTint} from "../app-ui/appUi";
import {FusedSidebar} from "../app-ui/FusedSidebar";
import {AppDashboard} from "../app-ui/AppDashboard";
import {PresentationProvider,useStageSnapshot} from "../app-ui/PresentationProvider";
import {PresentationDock} from "../app-ui/PresentationDock";
import {PresentationPanel} from "../app-ui/PresentationPanel";
import {PanelEvents} from "../app-ui/PanelEvents";
import {StageAwardWatcher} from "../app-ui/AwardStage";
import {LightOpening,openingPending} from "../app-ui/LightOpening";
import {useStage} from "../app-ui/presentationStore";
import {showEvent} from "../app-ui/eventStore";
import {useStageLink} from "../app-ui/useStageLink";
import {syncedRow} from "../../services/accountSync";
import {SyncAccount} from "../app-ui/SyncAccount";
import {panelCurrency} from "../../lib/panelCurrency";
import {PanelTranslator} from "../../i18n/PanelTranslator";
import {uiLocale} from "../../i18n/localeStore";
import "../app-ui/app-ui.css";

const LiquidPresentation=lazy(()=>import("./LiquidPresentation"));

const items={
 "Visão geral":{path:"/app",icon:LayoutDashboard},"Relatórios":{path:"/app/relatorios",icon:BarChart3},
 "Vendas":{path:"/app/vendas",icon:ArrowLeftRight},"Vendas ao vivo":{path:"/app/vendas-ao-vivo",icon:ArrowLeftRight},
 "Assinaturas":{path:"/app/assinaturas",icon:Repeat2},"Clientes":{path:"/app/relatorios/clientes",icon:Users},
 "Produtos":{path:"/app/produtos",icon:Package},"Checkouts":{path:"/app/produtos/checkout",icon:CreditCard},"Links de pagamento":{path:"/app/produtos/links",icon:Link2},"Cupons":{path:"/app/produtos/cupons",icon:Ticket},"Fretes":{path:"/app/produtos/fretes",icon:Truck},
 "Financeiro":{path:"/app/financeiro",icon:Wallet},"Repasses":{path:"/app/financeiro/saques",icon:Landmark},"Cobranças":{path:"/app/financeiro/cobrancas",icon:ReceiptText},"Taxas":{path:"/app/financeiro/taxas",icon:CreditCard},"Reserva de imposto":{path:"/app/financeiro/impostos",icon:ShieldCheck},
 "Integrações":{path:"/app/integracoes",icon:Plug},"Configurações":{path:"/app/configuracoes",icon:Settings},"Notificações":{path:"/app/notificacoes",icon:Bell},
 "Verificação":{path:"/app/verificacao",icon:ShieldCheck},"Afiliados":{path:"/app/afiliados",icon:Users},"Premiações":{path:"/app/premiacoes",icon:Gift},"Competição":{path:"/app/competicao",icon:Trophy},"Vitrine":{path:"/app/vitrine",icon:Store},"Social":{path:"/app/social",icon:UserRound},
} as const;
type Name=keyof typeof items;
const lm=liquidUiEnabled(),ax=appUiEnabled();
const entry=(name:Name,children?:Name[]):SideEntry=>({name,icon:(lm&&moduleGlyph[name])||items[name].icon,children:children?.map(n=>entry(n))});
const groups=[{label:"Visão",entries:[entry("Visão geral"),entry("Relatórios")]},{label:"Vendas",entries:[entry("Vendas",["Vendas ao vivo"]),entry("Assinaturas"),entry("Clientes"),entry("Produtos",["Checkouts","Links de pagamento","Cupons","Fretes"])]},{label:"Dinheiro",entries:[entry("Financeiro"),entry("Repasses"),entry("Cobranças"),entry("Taxas"),entry("Reserva de imposto")]},{label:"Sistema",entries:[entry("Integrações"),entry("Configurações"),entry("Verificação"),entry("Afiliados"),entry("Premiações"),entry("Competição"),entry("Vitrine"),entry("Social")]}];
const aliases:Record<string,Name>={"Cobrar":"Cobranças","Link de pagamento":"Links de pagamento","Abrir links de pagamento":"Links de pagamento","Sacar":"Repasses","Perfil":"Configurações","Dados da empresa":"Configurações","Nova ação":"Cobranças"};
const brl=(cents:number)=>new Intl.NumberFormat(uiLocale(),{style:"currency",currency:panelCurrency(),notation:Math.abs(cents)>=100000000?"compact":"standard"}).format(cents/100);
const emptyRows:[]=[];

export default function RealLiquidApp(){
 const [opening,setOpening]=useState(()=>ax&&openingPending());
 useLayoutEffect(()=>{if(!ax)return;const root=document.documentElement;root.setAttribute("data-spx-ax","");applyTint(readTint());return()=>root.removeAttribute("data-spx-ax")},[]);
 const {user}=useAuth(),workspace=useWorkspaceStore(s=>s.workspace),setWorkspace=useWorkspaceStore(s=>s.setWorkspace);
 const [checked,setChecked]=useState<{id:string;options:Workspace[]}|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  if(!user?.id)return;
  let active=true;setError(false);
  teamService.workspaces().then(options=>{
   if(!active)return;
   const current=useWorkspaceStore.getState().workspace;
   if(current)setWorkspace(options.find(row=>row.ownerId===current.ownerId)??null);
   setChecked({id:user.id,options});
  }).catch(()=>{if(active)setError(true)});
  return()=>{active=false}
 },[user?.id,setWorkspace,retry]);
 const waiting=!user?.id||checked?.id!==user.id;
 if(waiting&&opening&&!error)return <LightOpening ready={false} onDone={()=>setOpening(false)}/>;
 if(!user?.id||checked?.id!==user.id)return <div className="spx-real-gate" role="status">{error?<><p>Não foi possível validar o acesso à conta.</p><button onClick={()=>setRetry(v=>v+1)}>Tentar novamente</button></>: "Validando sua conta…"}</div>;
 const shell=<RealShell key={user.id+":"+(workspace?.ownerId??user.id)} options={checked.options}/>;
 return ax?<><PanelTranslator/><SyncAccount userId={user.id}/><PresentationProvider>{shell}</PresentationProvider>{opening&&<LightOpening ready onDone={()=>setOpening(false)}/>}</>:shell;
}
function RealShell({options}:{options:Workspace[]}){
 useNotificationAudio();
 const {user,signOut}=useAuth(),{sellerId,workspace,can}=useActiveSeller(),navigate=useNavigate(),{pathname}=useLocation();
 const scope="real-"+user!.id+"-"+sellerId+"-";
 const [collapsed,setCollapsed]=useState(()=>readSidebarState<boolean|null>(scope+"collapsed",null)??matchMedia("(max-width:1279px)").matches);
 const [period,setPeriod]=useState<PeriodFilter>({preset:"7d"}),[scrolled,setScrolled]=useState(false);
 const [visitStart,setVisitStart]=useState(()=>readSidebarState<string>(scope+"last-sales-visit",new Date().toISOString()));
 const preference=useDemoStore(s=>s.themePreference),theme=useDemoStore(s=>s.theme),setTheme=useDemoStore(s=>s.setTheme);
 const allowed=(name:Name)=>memberCanOpen(workspace?.role,items[name].path);
 const canFinance=can("finance.read"),canSubscriptions=can("subscriptions.read"),canProducts=can("catalog.write"),canSales=can("sales.read");
 const presentationAllowed=!workspace&&canAccessDemo(user?.email)&&normalizeDemoEmail(user?.email)==="gruporyzon@gmail.com";
 const presenting=presentationAllowed&&pathname.replace(/\/$/,"")==="/app/apresentacao";
 // Só a conta pessoal já autorizada, autenticada fora da vitrine pública, usa a prévia visual limpa.
 const privateTestView=presentationAllowed&&!isShowcase&&!presenting;
 const realSnapshot=useRealLiquidData(sellerId!,period,visitStart,{finance:canFinance,subscriptions:canSubscriptions,products:canProducts},ax||!presenting);
 const staged=useStage(s=>s.staged)&&ax,stage=useStageSnapshot(period);
 const staging=presenting&&lm&&!ax,simulated=staging||(isShowcase&&lm&&!ax),show=usePresentationData(simulated,period),snapshot=ax&&stage?stage:simulated&&show.snapshot?show.snapshot:realSnapshot;
 const realSales=ready(realSnapshot.data.sales);
 const {data}=snapshot,sales=ready(data.sales),finance=ready(data.finance),subs=ready(data.subscriptions);
 const active=(Object.keys(items) as Name[]).sort((a,b)=>items[b].path.length-items[a].path.length).find(n=>n!=="Visão geral"&&(pathname===items[n].path||pathname.startsWith(items[n].path+"/")))??"Visão geral";
 const here=ax&&presenting?"Apresentação":active;
 const toggle=()=>setCollapsed(v=>{writeSidebarState(scope+"collapsed",!v);return !v});
 useEffect(()=>{const mq=matchMedia("(max-width:1279px)");const sync=()=>{if(readSidebarState<boolean|null>(scope+"collapsed",null)===null)setCollapsed(mq.matches)};const handler=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="b"&&matchMedia("(min-width:768px)").matches){e.preventDefault();setCollapsed(v=>{writeSidebarState(scope+"collapsed",!v);return !v})}};mq.addEventListener("change",sync);window.addEventListener("keydown",handler);return()=>{mq.removeEventListener("change",sync);window.removeEventListener("keydown",handler)}},[scope]);
 useEffect(()=>{if(preference!=="system")return;const mq=matchMedia("(prefers-color-scheme:dark)"),sync=()=>setTheme("system");mq.addEventListener("change",sync);return()=>mq.removeEventListener("change",sync)},[preference,setTheme]);
 useLayoutEffect(()=>{const root=document.documentElement;root.setAttribute("data-spx-liquid-theme",theme);if(lm)root.setAttribute("data-spx-lm","");return()=>{root.removeAttribute("data-spx-liquid-theme");root.removeAttribute("data-spx-lm")}},[theme]);
 useEffect(()=>{if(user?.id)void referralService.claimPending()},[user?.id]);
 useEffect(()=>{if(readSidebarState<string|null>(scope+"last-sales-visit",null)===null)writeSidebarState(scope+"last-sales-visit",visitStart)},[scope,visitStart]);
 useEffect(()=>{if(active==="Vendas"||active==="Vendas ao vivo"){const now=new Date().toISOString();writeSidebarState(scope+"last-sales-visit",now);setVisitStart(now)}},[active,scope]);
 useEffect(()=>{document.querySelector(".spx-liquid")?.scrollTo({top:0});setScrolled(false)},[pathname]);
 const name=String(user?.user_metadata?.full_name||user?.email?.split("@")[0]||"Minha conta"),identity={name,email:user?.email??"",account:workspace?.ownerName||"Minha conta"};
 const chooseAccount=(value:string)=>{if(value==="add"){navigate("/app/configuracoes");return}useWorkspaceStore.getState().setWorkspace(options.find(w=>w.ownerId===value)??null);location.assign("/app")};
 useEffect(()=>{if(!staging)return;const key=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector("[role=dialog]"))navigate("/app")};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[staging,navigate]);
 // A apresentação é só da conta autorizada: trocar de conta ou perder o acesso encerra na hora.
 useEffect(()=>{if(ax&&!presentationAllowed)useStage.getState().detach()},[presentationAllowed]);
 useEffect(()=>{if(!ax)return;return()=>useStage.getState().detach()},[]);
 useStageLink(ax&&presentationAllowed?user?.id:undefined);
 // Na prévia da Vercel o painel já abre com vendas fictícias, para avaliar todos os módulos.
 const goods=useStage(s=>s.products.length);
 useEffect(()=>{if(!ax||!isShowcase||!goods||!presentationAllowed)return;const timer=setTimeout(()=>{if(useStage.getState().staged||syncedRow().stage_at)return;useStage.getState().configure({ini:820000,ontem:true,de:90000,ate:160000});useStage.getState().start("panel")},700);return()=>clearTimeout(timer)},[presentationAllowed,goods]);
 // Venda real que chega com o painel aberto abre a ilha no topo.
 const known=useRef<Set<string>|null>(null);
 useEffect(()=>{if(!ax||staged||!canSales||realSales===undefined)return;const list=realSales.today.filter(r=>r.status==="approved"),before=known.current;known.current=new Set(list.map(r=>r.transactionId));if(!before)return;const fresh=list.find(r=>!before.has(r.transactionId)&&Date.now()-Date.parse(r.occurredAt)<600000);if(fresh)showEvent({kind:"sale",place:"island",title:"Venda aprovada no "+methodLabel(fresh.paymentMethod),detail:fresh.productName,cents:fresh.amountCents,currency:fresh.currency})},[realSales,staged,canSales]);
 const onAction=(name:string)=>{
  if(name==="Apresentação"){if(presentationAllowed)navigate(staging?"/app":"/app/apresentacao");return}
  if(name==="Perfil"){navigate("/app/configuracoes?secao=Perfil");return}
  if(name==="Sair"){useWorkspaceStore.getState().setWorkspace(null);void signOut().then(()=>navigate("/entrar",{replace:true}));return}
  if(name==="Nova ação"){const target=(["Cobranças","Links de pagamento","Produtos"] as Name[]).find(allowed);if(target)navigate(items[target].path);return}
  if(name==="Suporte"){document.querySelector<HTMLButtonElement>(".reference-help-trigger")?.click();return}
  const target=aliases[name]??name as Name;
  if(target in items&&allowed(target))navigate(items[target].path);
 };
 const visibleGroups=groups.map(g=>({...g,entries:[...g.entries,...(ax&&presentationAllowed&&g.label==="Visão"?[{name:"Apresentação",icon:(lm&&moduleGlyph["Apresentação"])||PresentationIcon} as SideEntry]:[])].filter(e=>e.name==="Apresentação"||allowed(e.name as Name)).map(e=>({...e,children:e.children?.filter(c=>allowed(c.name as Name))}))})).filter(g=>g.entries.length);
 const footer=[entry("Notificações"),{name:"Suporte",icon:(lm&&moduleGlyph.Suporte)||CircleHelp}];
 const accounts=[{value:"own",label:"Minha conta"},...options.map(w=>({value:w.ownerId,label:w.ownerName||w.ownerEmail}))];
 const activity=useMemo(()=>{
  const approved=(sales?.today??[]).filter(r=>r.status==="approved"&&r.currency===panelCurrency()),todayAmount=approved.reduce((sum,r)=>sum+(r.grossAmountCents??r.amountCents),0);
  const step=Math.max(1,Math.ceil(approved.length/24));let accumulated=0;
  const points:string[]=[];[...approved].reverse().forEach((row,i)=>{accumulated+=row.grossAmountCents??row.amountCents;if(i%step===0||i===approved.length-1)points.push("L"+(1+46*(i+1)/Math.max(1,approved.length)).toFixed(1)+" "+(17-15*accumulated/Math.max(1,todayAmount)).toFixed(1))});
  return{todayAmount,sparkline:"M1 17 "+points.join(" "),signature:approved.slice(0,40).map(r=>r.transactionId).join("|")};
 },[sales?.today]);
 const events=useMemo(()=>({Vendas:(sales?.sinceVisit??[]).filter(r=>r.status==="approved").map(r=>r.transactionId),Repasses:finance?.mode==="live"?finance.payouts.filter(p=>p.status==="failed"||p.status==="pending").map(p=>p.id+":"+p.status):[],Assinaturas:subs&&!subs.truncated?subs.items.filter(r=>r.status==="past_due"||r.status==="inactive").map(r=>r.id+":"+r.status+":"+r.statusChangedAt):[]}),[sales,finance,subs]);
 const real:RealSidebar={scope,groups:visibleGroups,footer,accounts,account:workspace?.ownerId??"own",onAccount:chooseAccount,identity,events,today:simulated?brl(show.todayCents):sales&&canSales?brl(activity.todayAmount):"—",balance:finance?.mode==="live"&&finance.connected?brl(balanceFor(finance.balance.available)):"—",sparkline:activity.sparkline,signature:activity.signature,presentation:presentationAllowed,actions:[{id:"link",name:"Abrir links de pagamento",group:"Ações",icon:Link2,target:"Links de pagamento"},{id:"withdraw",name:"Sacar",group:"Ações",icon:Wallet,target:"Repasses"},{id:"charge",name:"Cobrar",group:"Ações",icon:ReceiptText,target:"Cobranças"}].filter(r=>allowed(r.target as Name))};
 const visibleEntries=visibleGroups.flatMap(g=>g.entries.flatMap(e=>[e,...(e.children??[])]));
 if(presenting&&!lm)return <Suspense fallback={<div className="spx-real-gate" role="status">Preparando apresentação…</div>}><LiquidPresentation theme={theme} onExit={()=>navigate("/app")} onSettings={()=>navigate("/app/configuracoes?secao=Apresenta%C3%A7%C3%A3o")}/></Suspense>;
 return <MotionConfig reducedMotion="user"><div className={"spx-liquid spx-real-app spx-"+theme+(lm?" spx-lm":"")+(ax?" spx-ax":"")+(collapsed?" side-collapsed":"")} onScroll={e=>setScrolled(e.currentTarget.scrollTop>60)}>
  <LocaleDocument/><WorkspaceSelectMenu/>{!simulated&&!staged&&<KycCompletionPrompt/>}
  {ax?<FusedSidebar real={real} active={here} collapsed={collapsed} onCollapse={toggle} onNavigate={onAction} theme={preference} setTheme={setTheme}/>:<DesktopSidebar real={real} active={here} collapsed={collapsed} onCollapse={toggle} onNavigate={onAction} theme={preference} setTheme={setTheme} rows={emptyRows} onTransaction={()=>{}}/>}
  <div className="spx-main"><header className={"spx-top "+(scrolled?"is-scrolled":"")}><div className="spx-top-left"><div className="spx-breadcrumb">Operacional <ChevronRight size={13}/><b>{here}</b></div><span className="spx-mobile-greeting">{scrolled||here!=="Visão geral"?here:"Olá, "+name.split(" ")[0]}</span></div><div className="spx-top-right"><LanguagePicker/><NotificationBell/><ProfileMenu identity={identity} theme={preference} setTheme={setTheme} onAction={onAction} accounts={accounts} account={real.account} onAccount={chooseAccount} presentation={presentationAllowed} presenting={ax?presenting:staging}/></div></header>
  <main id="workspace-content" tabIndex={-1}><MemberRouteGuard>{ax&&presenting?<div className="internal-app-shell spx-real-module"><div className="internal-page-content reference-page"><div className="page-enter ax-page"><div className="page-title spx-page-heading"><div><h1>Apresentação</h1><p className="spx-page-caption">Mostre o SphexPay funcionando, sem mexer nas suas vendas reais.</p></div></div><PresentationPanel/></div></div></div>:ax&&pathname.replace(/\/$/,"")==="/app"?<AppDashboard name={name.split(" ")[0]} snapshot={snapshot} period={period} setPeriod={setPeriod} canFinance={canFinance} canSubscriptions={canSubscriptions} canReports={allowed("Relatórios")} canCharge={allowed("Cobranças")} onAction={onAction} staged={staged}/>:pathname.replace(/\/$/,"")==="/app"||staging?<RealLiquidDashboard snapshot={snapshot} period={period} setPeriod={setPeriod} canFinance={canFinance} canSubscriptions={canSubscriptions} onAction={onAction} allowedActions={["Cobrar","Link de pagamento","Sacar","Produtos"].filter(n=>allowed(aliases[n]??n as Name))} canReports={allowed("Relatórios")}/>:<div className="internal-app-shell spx-real-module"><div className="internal-page-content reference-page"><Outlet context={{presentationAllowed,liquid:lm}}/></div></div>}</MemberRouteGuard></main></div>
  {lm?<TabBar active={here} allowedEntries={visibleEntries} onAction={onAction} onNavigate={onAction}/>:<BottomNav active={active} allowedEntries={visibleEntries} onAction={onAction} onNavigate={onAction}/>}<WorkspaceHelp keyboardShortcut={false}/>{ax&&<PanelEvents privateTestView={privateTestView}/>}{ax&&presentationAllowed&&<><StageAwardWatcher/>{!presenting&&!privateTestView&&<PresentationDock onSettings={()=>navigate("/app/apresentacao")} onLeave={()=>{}}/>}</>}{simulated&&<PresentationToast event={show.event} onClose={show.closeEvent} quiet/>}
 </div></MotionConfig>;
}
