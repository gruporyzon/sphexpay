import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Activity, Building2, ChevronRight, PanelLeftClose, PanelLeftOpen, Pin, Plus, Search } from "lucide-react";
import { Brand } from "./Navigation";
import { GlassSelect } from "./GlassSelect";
import { ProfileMenu } from "./ProfileMenu";
import { CommandPalette, type Result } from "./CommandPalette";
import { money, type Theme, type Transaction } from "./model";
import { readSidebarState, writeSidebarState, sideGroups as demoGroups, sideFooter as demoFooter, unreadEvents, type SideEntry } from "./sidebarModel";

const spring = { type:"spring", stiffness:420, damping:34 } as const;
type Flyout = { anchor: HTMLButtonElement; entry: SideEntry };
export type RealSidebar = {scope:string;groups:{label:string;entries:SideEntry[]}[];footer:SideEntry[];accounts:{value:string;label:string}[];account:string;onAccount:(value:string)=>void;identity:{name:string;email:string;account:string};events:Record<string,string[]>;today:string;balance:string;sparkline:string;signature:string;actions:Result[]};
type Props = { real?:RealSidebar; active: string; collapsed: boolean; onCollapse: () => void; onNavigate: (name: string) => void; theme: Theme; setTheme: (theme: Theme) => void; rows: Transaction[]; onTransaction: (row: Transaction) => void };
const demoAccounts = [
  {value:"ryzon", label:"Grupo Ryzon", icon:<Building2 size={16}/>},
  {value:"demo", label:"Loja demonstrativa", icon:<Building2 size={16}/>},
  {value:"add", label:"Adicionar conta", icon:<Plus size={16}/>},
];
export function DesktopSidebar({active,collapsed,onCollapse,onNavigate,theme,setTheme,rows,onTransaction,real}:Props) {
  const reduced = useReducedMotion(), sidebar = useRef<HTMLElement>(null), navRef = useRef<HTMLElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null), flyRef=useRef<HTMLDivElement>(null), dismissTimer=useRef<ReturnType<typeof setTimeout> | null>(null);
  const sideGroups=real?.groups??demoGroups,sideFooter=real?.footer??demoFooter,sideEntries=sideGroups.flatMap(g=>g.entries),allPages=[...sideEntries.flatMap(e=>[e,...(e.children??[])]),...sideFooter];
  const scope=real?.scope??"";
  const [account,setAccount]=useState(()=>readSidebarState("account","ryzon"));
  const [pinned,setPinned] = useState<string[]>(()=>readSidebarState(scope+"pinned",[]));
  const [expanded,setExpanded]=useState<string[]>(()=>readSidebarState(scope+"expanded",[]));
  const [seen,setSeen]=useState<Record<string,string[]>>(()=>readSidebarState(scope+"seen",{}));
  const [command,setCommand]=useState(false), [fly,setFly]=useState<Flyout|null>(null);
  const [hover,setHover] = useState<string|null>(null);
  const [pulse,setPulse]=useState(false);
  const eventIds=real?.events??unreadEvents(rows);
  const approved=rows.filter(row=>row.status==="Aprovada");
  const saleSignature=real?.signature??approved.map(row=>row.id).join("|");
  const lastSales=useRef("");
  useEffect(()=>{
    const previous=lastSales.current.split("|");
    if(saleSignature && saleSignature.split("|").some(id=>!previous.includes(id))) {
      setPulse(true);
      const timeout=setTimeout(()=>setPulse(false),2300);
      lastSales.current=saleSignature;
      return ()=>clearTimeout(timeout);
    }
    lastSales.current=saleSignature;
  },[saleSignature]);
  const markRead=useCallback((name:string,ids:string[])=>{
    if(!ids.length)return;
    setSeen(old=>{
      const next=[...new Set([...(old[name]??[]),...ids])];
      if(next.length===(old[name]??[]).length)return old;
      const updated={...old,[name]:next};writeSidebarState(scope+"seen",updated);return updated;
    });
  },[scope]);
  useEffect(()=>{
    const current=real?.events??unreadEvents(rows);
    const page=active==="Transações"||active==="Links de pagamento"?"Vendas":active;
    if(current[page])markRead(page,current[page]);
  },[active,rows,real?.events,markRead]);
  const dismissFly=useCallback(()=>{if(dismissTimer.current)clearTimeout(dismissTimer.current);setFly(null);},[]);
  const navigate=(name:string)=>{
    dismissFly();setHover(null);
    const page=name==="Transações"||name==="Links de pagamento"?"Vendas":name;
    markRead(page,eventIds[page]??[]);onNavigate(name);
  };
  const togglePin=(name:string)=>{
    setPinned(old=>{const next=old.includes(name)?old.filter(n=>n!==name):[...old,name];writeSidebarState(scope+"pinned",next);return next;});
  };
  const toggleExpand=(name:string)=>{
    setExpanded(old=>{const next=old.includes(name)?old.filter(n=>n!==name):[...old,name];writeSidebarState(scope+"expanded",next);return next;});
  };
  const closeCommand=useCallback(()=>{setCommand(false);searchButton.current?.focus({preventScroll:true});},[]);
  useEffect(()=>{
    const key=(e:globalThis.KeyboardEvent)=>{
      if(!matchMedia("(min-width: 768px)").matches)return;
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();dismissFly();setCommand(old=>!old);}
      if(e.key==="Escape"&&command){e.preventDefault();e.stopImmediatePropagation();closeCommand();}
    };
    window.addEventListener("keydown",key,true);return()=>window.removeEventListener("keydown",key,true);
  },[command,closeCommand,dismissFly]);
  useEffect(()=>{const media=matchMedia("(min-width: 768px)");const sync=()=>{if(!media.matches){setCommand(false);dismissFly();}};media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);},[dismissFly]);
  useEffect(()=>{if(!collapsed)dismissFly();},[collapsed,dismissFly]);
  useEffect(()=>{
    if(!fly)return;
    const close=()=>dismissFly();
    const outside=(e:PointerEvent)=>{if(!fly.anchor.contains(e.target as Node)&&!flyRef.current?.contains(e.target as Node))dismissFly();};
    window.addEventListener("resize",close);window.addEventListener("scroll",close,true);window.addEventListener("pointerdown",outside,true);
    return()=>{window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true);window.removeEventListener("pointerdown",outside,true);};
  },[fly,dismissFly]);
  const showFly=(entry:SideEntry,anchor:HTMLButtonElement)=>{
    if(!collapsed)return;
    if(dismissTimer.current)clearTimeout(dismissTimer.current);
    setFly({anchor,entry});
  };
  const deferFly=()=>{if(dismissTimer.current)clearTimeout(dismissTimer.current);dismissTimer.current=setTimeout(()=>setFly(null),180);};
  const flyFocus=()=>{
    requestAnimationFrame(()=>flyRef.current?.querySelector<HTMLElement>("button")?.focus());
  };
  const keys=(e:KeyboardEvent<HTMLElement>)=>{
    const target=e.target as HTMLElement;
    const items=Array.from(navRef.current?.querySelectorAll<HTMLButtonElement>("[data-side-nav]")??[]).filter(button=>button.offsetHeight>0);
    const index=items.indexOf(target as HTMLButtonElement);
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      if(index<0||!items.length)return;
      e.preventDefault();items[(index+items.length+(e.key==="ArrowDown"?1:-1))%items.length]?.focus();
    }else if(e.key==="ArrowRight"&&index>=0){
      const entry=allPages.find(page=>page.name===target.dataset.sideNav);
      if(entry?.children){e.preventDefault();if(collapsed){showFly(entry,target as HTMLButtonElement);flyFocus();}else if(!expanded.includes(entry.name))toggleExpand(entry.name);}
    }else if(e.key==="ArrowLeft"&&index>=0){
      const entry=sideEntries.find(page=>page.name===target.dataset.sideNav||page.children?.some(child=>child.name===target.dataset.sideNav));
      if(entry&&expanded.includes(entry.name)){e.preventDefault();toggleExpand(entry.name);items.find(button=>button.dataset.sideNav===entry.name)?.focus();}
    }else if(e.key==="Escape"&&fly){e.stopPropagation();dismissFly();}
  };
  const host=sidebar.current?.closest(".spx-liquid")??null;
  const activeParent=sideEntries.find(entry=>entry.children?.some(child=>child.name===active));
  const activePill=activeParent&&(collapsed||!expanded.includes(activeParent.name))?activeParent.name:active;
  function row(entry:SideEntry,child=false,allowPin=true){
    const Icon=entry.icon;
    const unread=(eventIds[entry.name]??[]).filter(id=>!(seen[entry.name]??[]).includes(id)).length;
    const current=active===entry.name;
    const hasChildren=!child&&!!entry.children?.length;
    const isExpanded=expanded.includes(entry.name);
    return <div className={"spx-side-row"+(child?" is-child":"")+(activePill===entry.name?" is-active":"")+(hover===entry.name?" is-hover":"")} key={entry.name}>
      {hover===entry.name&&activePill!==entry.name&&<motion.div layoutId="spx-side-hover" className="spx-side-hover-surface" transition={reduced?{duration:0}:spring}/>}
      {activePill===entry.name&&<motion.div layoutId="spx-side-selection" className="spx-side-selection" transition={reduced?{duration:0}:spring}/>}
      <button className="spx-side-link" type="button" data-side-nav={entry.name} aria-label={entry.name} aria-current={current?"page":undefined} aria-haspopup={collapsed&&hasChildren?"menu":undefined}
        onClick={()=>navigate(entry.name)} onPointerEnter={e=>{setHover(entry.name);showFly(entry,e.currentTarget);}} onPointerLeave={()=>{setHover(null);deferFly();}}
        onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))showFly(entry,e.currentTarget);}} onBlur={e=>{if(!flyRef.current?.contains(e.relatedTarget as Node))deferFly();}}>
        <span className="spx-side-icon"><Icon size={18} strokeWidth={1.5}/>{collapsed&&unread>0&&<span className={"spx-side-badge is-icon"+(entry.name==="Assinaturas"?" is-failed":"")}>{unread}</span>}</span>
        <span className="spx-side-copy">{entry.name}</span>
        {!collapsed&&unread>0&&<span aria-label={unread+" novos"} className={"spx-side-badge"+(entry.name==="Assinaturas"?" is-failed":"")}>{unread}</span>}
      </button>
      {!collapsed&&allowPin&&<button className={"spx-side-pin"+(pinned.includes(entry.name)?" pinned":"")} aria-label={(pinned.includes(entry.name)?"Desafixar ":"Fixar ")+entry.name} aria-pressed={pinned.includes(entry.name)} onClick={()=>togglePin(entry.name)}><Pin size={13}/></button>}
      {!collapsed&&hasChildren&&<button className="spx-side-expand" aria-label={(isExpanded?"Recolher ":"Expandir ")+entry.name} aria-expanded={isExpanded} onClick={()=>toggleExpand(entry.name)}><motion.span animate={{rotate:isExpanded?90:0}} transition={reduced?{duration:0}:spring}><ChevronRight size={14}/></motion.span></button>}
    </div>;
  }
  const pinnedEntries=pinned.map(name=>allPages.find(page=>page.name===name)).filter((entry):entry is SideEntry=>!!entry);
  const renderEntry=(entry:SideEntry)=>{
    const children=entry.children?.filter(child=>!pinned.includes(child.name))??[];
    return <div key={entry.name}>{row(entry)}<AnimatePresence initial={false}>{!collapsed&&expanded.includes(entry.name)&&children.length>0&&<motion.div className="spx-side-children" initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} transition={reduced?{duration:0}:{duration:.22,ease:"easeInOut"}}>{children.map(child=>row(child,true))}</motion.div>}</AnimatePresence></div>;
  };
  const today=approved.reduce((total,row)=>total+row.amount,0);
  let accumulated=0;
  const sparkline="M1 17 "+[...approved].reverse().map((row,index)=>{
    accumulated+=row.amount;
    return "L"+(1+46*(index+1)/Math.max(1,approved.length)).toFixed(1)+" "+(17-15*accumulated/Math.max(1,today)).toFixed(1);
  }).join(" ");
  const flyRect=fly?.anchor.getBoundingClientRect();
  return <>
    <aside ref={sidebar} className={"spx-desktop-sidebar"+(collapsed?" is-collapsed":"")} aria-label="Barra lateral">
      <div className="spx-side-header"><Brand/><button className="spx-side-collapse" aria-label={collapsed?"Expandir barra lateral":"Recolher barra lateral"} onClick={()=>{dismissFly();onCollapse();}}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button></div>
      <GlassSelect label="Selecionar conta ou adicionar conta" value={real?.account??account} options={real?.accounts??demoAccounts} onChange={value=>{if(real)real.onAccount(value);else if(value==="add")navigate("Adicionar conta");else {setAccount(value);writeSidebarState("account",value);}}} icon={<span className="spx-side-account-icon">{real?real.identity.name.charAt(0).toUpperCase():account==="demo"?"D":"R"}</span>} className="spx-side-account"/>
      <button ref={searchButton} className="spx-side-search" aria-label="Buscar ou ir para…" onClick={()=>{dismissFly();setCommand(true);}}><Search size={18}/><span className="spx-side-copy">Buscar ou ir para…</span><kbd>⌘K</kbd></button>
      <button className="spx-side-today" aria-label="Hoje · vendas e saldo disponível" onClick={()=>navigate("Vendas")}>
        {collapsed?<span className="spx-side-today-icon"><Activity size={19}/><i key={saleSignature} className={pulse?"is-pulse":""}/></span>:<><div className="spx-side-today-head"><span><i key={saleSignature} className={pulse?"is-pulse":""}/> Hoje</span><svg width="48" height="19" viewBox="0 0 48 19" aria-hidden="true"><path d={real?.sparkline??sparkline} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></div><strong>{real?.today??money(today)}</strong><small>Saldo disponível <b>{real?.balance??money(1248234.9,"BRL",true)}</b></small></>}
      </button>
      <LayoutGroup id="spx-desktop-navigation">
        <nav ref={navRef} className="spx-side-navigation" aria-label="Navegação principal" onKeyDown={keys}>
          {pinnedEntries.length>0&&<section className="spx-side-group"><h3>Fixados</h3>{pinnedEntries.map(entry=>renderEntry(entry))}</section>}
          {sideGroups.map(group=>{
            const entries=group.entries.filter(entry=>!pinned.includes(entry.name));
            return entries.length>0&&<section className="spx-side-group" key={group.label}><h3>{group.label}</h3>{entries.map(renderEntry)}</section>;
          })}
        </nav>
        <div className="spx-side-footer">{sideFooter.map(entry=>row(entry,false,false))}<div className="spx-side-profile"><ProfileMenu theme={theme} setTheme={setTheme} onAction={navigate} placement="sidebar" identity={real?.identity}/></div></div>
      </LayoutGroup>
    </aside>
    {host&&createPortal(<AnimatePresence>{collapsed&&fly&&flyRect&&<motion.div ref={flyRef} className="spx-side-flyout spx-glass-material" role={fly.entry.children?"menu":"tooltip"} aria-label={fly.entry.name} style={{left:flyRect.right+12,top:Math.max(12,Math.min(flyRect.top,window.innerHeight-((fly.entry.children?.length??0)*38+60)))}} initial={reduced?false:{opacity:0,x:-5}} animate={{opacity:1,x:0}} exit={{opacity:0}} transition={{duration:reduced?0:.15}} onPointerEnter={()=>{if(dismissTimer.current)clearTimeout(dismissTimer.current);}} onPointerLeave={deferFly} onKeyDown={e=>{
      if(e.key==="Escape"){e.preventDefault();fly.anchor.focus();dismissFly();}
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const buttons=Array.from(e.currentTarget.querySelectorAll("button"));const index=buttons.indexOf(document.activeElement as HTMLButtonElement);buttons[(index+buttons.length+(e.key==="ArrowDown"?1:-1))%buttons.length]?.focus();}
    }}><strong>{fly.entry.name}</strong>{fly.entry.children?.map(child=><button role="menuitem" key={child.name} onClick={()=>navigate(child.name)}><child.icon size={17}/>{child.name}<ChevronRight size={14}/></button>)}</motion.div>}</AnimatePresence>,host)}
    <CommandPalette open={command} close={closeCommand} host={host} rows={rows} onNavigate={navigate} onTransaction={onTransaction} realPages={real?allPages:undefined} realActions={real?.actions}/>
  </>;
}
