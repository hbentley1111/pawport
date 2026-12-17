"use client";
import {Analytics} from "./analytics";
import type {Channel,Row} from "@/lib/channel-report";
import {Visits,type Visit} from "./visits";
import {useState,type ReactNode} from "react";
import Link from "next/link";
import Image from "next/image";
import {LayoutDashboard,CalendarDays,Users,ChartColumn,Settings,ArrowUpRight,ShieldCheck} from "lucide-react";
import {slotLabel,type Offer} from "@/lib/linked-demo";
import {discountedCents} from "@/lib/private-market";

const people=[
 ["Bella","Avery Martin","Labrador Retriever","bella","Full groom","Use a quiet dryer."],
 ["Cooper","Sam Reed","Golden Retriever","dog","Bath & brush","Brush behind ears."],
 ["Luna","Jamie Chen","Domestic Shorthair","cat","Nail trim","Book the quiet room."],
 ["Scout","Alex Patel","Mixed breed","dog","Full groom","Short summer cut."],
];
const days=[["9 AM","10:30 AM","1 PM","3 PM"],["9:30 AM","11 AM","2 PM","4 PM"]];
const fees=[8500,6000,2500,9000];
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0}).format(n/100);
const tabs=["Overview","Calendar","Customers","Analytics","Business"];
const icons=[LayoutDashboard,CalendarDays,Users,ChartColumn,Settings];
export function Studio({name,offers,children,initial=0,visits,report,examples,channel="combined"}:{examples?:Row[];report?:Row[]|null;channel?:Channel;visits?:Visit[]|null;name:string;offers:Offer[]|null;children:ReactNode;initial?:number}){
 const [samples,setSamples]=useState(visits===undefined||visits?.length===0);
 const [tab,setTab]=useState(initial);
 const [day,setDay]=useState(0);
 const [filter,setFilter]=useState("");
 const [records,setRecords]=useState(["Current","Missing","Current","Expired"]);
 const [cancelled,setCancelled]=useState<number[]>([]);
 const [period,setPeriod]=useState(4);
 const [week,setWeek]=useState(0);
 const bookings=offers?.filter(o=>o.state==="confirmed")??[];
 const pending=offers?.filter(o=>o.state==="pending")??[];
 const total=bookings.reduce((sum,o)=>sum+discountedCents(o.cents,o.discount),0);
 const revenue=[18500,31250,26400,40500,29600,47500,38300,52100].slice(-period);
 const sum=revenue.reduce((a,b)=>a+b,0);
 const ready=records.filter(x=>x==="Current").length;
 const rows=people.map((_,i)=>(i+day*2)%4);
 const visit=(i:number)=>{setFilter(people[i][0]);setTab(2)};
 const photo=(i:number)=><Image unoptimized width={44} height={44} src={"/demo-pets/"+people[i][3]+".jpg"} alt=""/>;
 const chart=<article className="st-card">
 <div className="st-line"><h2>Recovered revenue</h2><select aria-label="Weeks of sample history" value={period} onChange={e=>{setPeriod(+e.target.value);setWeek(0)}}><option value="4">4 weeks</option><option value="8">8 weeks</option></select></div>
 <strong className="st-value">{money(sum)}</strong>
 <p>Completed visits from refilled slots · Sample</p>
 <div className="st-bars">{revenue.map((v,i)=><button key={i} aria-pressed={i===week} aria-label={"Week "+(i+1)+", "+money(v)} onClick={()=>setWeek(i)}><span style={{height:Math.round(v/Math.max(...revenue)*96)}}/>W{i+1}</button>)}</div>
 <p aria-live="polite">Week {week+1} · {money(revenue[week])} recovered</p>
 </article>;
 const compliance=<article className="st-card"><h2>Vaccination records</h2>
 <div className="st-ring" style={{background:"conic-gradient(#50e4cb "+ready*25+"%,#30425b 0)"}}><strong>{ready}/4</strong></div>
 <p>{ready} current · {4-ready} need follow-up</p>
 <button className="st-link" onClick={()=>{setTab(2);setFilter("")}}>Review records <ArrowUpRight size={16}/></button></article>;
 return <div className="studio">
 <nav aria-label="Provider workspace">{tabs.map((label,i)=>{const Icon=icons[i];return <button key={label} aria-pressed={tab===i} onClick={()=>{setTab(i);setFilter("")}}><Icon size={18}/>{label}</button>})}</nav>
 {tab===4?children:<>
 <div className="st-heading"><div><p className="st-tag">PROVIDER · {tabs[tab]}</p><h1>{name}</h1></div><div className="st-actions"><Link className="st-primary" href="/provider/marketing">Marketing <ArrowUpRight size={17}/></Link><Link className="st-primary" href="/provider/openings">Smart Openings <ArrowUpRight size={17}/></Link></div></div>
 {tab===3?<Analytics examples={examples} rows={report} initial={channel}/>:<>
 {(tab===0||tab===1)&&<article className="st-card st-live"><h2>All bookings · Connected demo accounts</h2>
 {offers===null?<p>Schedule unavailable. Try again shortly.</p>:<>
 <div className="st-metrics">{[[offers.filter(o=>o.state==="open").length,"Open slots"],[pending.length,"Pending requests"],[bookings.length,"Confirmed"],[money(total),"Upcoming booking value"]].map(([v,k])=><div key={k}><strong>{v}</strong><p>{k}</p></div>)}</div>

 {(tab===1?offers:[...pending,...bookings].slice(0,2)).map(o=><Link className="st-row" key={o.id} href={o.state==="pending"&&o.request?"/provider/openings?request="+o.request:"/provider/openings"}><span>{o.service} · {slotLabel(o.starts)}</span><b>{o.state==="pending"?"Review request":o.state}</b></Link>)}
 </>}</article>}
 {visits!==undefined&&<><Visits rows={visits} tab={tab}/><button aria-expanded={samples} onClick={()=>setSamples(!samples)}>{samples?"Hide sample data":"Explore sample data"}</button></>}
 {samples&&<>
 <p className="st-caption">Sample data below · Changes reset on reload. No messages are sent.</p>
 {(tab===0)&&<div className="st-grid">{chart}{compliance}</div>}
 {(tab===0||tab===1)&&<article className="st-card">
 <div className="st-line"><h2>Appointment schedule</h2><select value={day} aria-label="Sample day" onChange={e=>setDay(+e.target.value)}><option value="0">Today · ET</option><option value="1">Tomorrow · ET</option></select></div>
 {rows.map((i,j)=>{const id=day*4+i;const open=cancelled.includes(id);return <div className="st-row" key={i}><time>{days[day][j]}</time>
 {open?<><span>Available · {money(fees[i])}</span><button onClick={()=>setCancelled(cancelled.filter(n=>n!==id))}>Restore visit</button></>:<>
 <button className="st-client" onClick={()=>visit(i)}>{photo(i)}<span>{people[i][0]}<small>{people[i][4]} · {money(fees[i])}</small></span></button>
 <button className={records[i]==="Current"?"st-ok":"st-warn"} onClick={()=>visit(i)}>{records[i]==="Current"?"Records current":records[i]+" record"}</button>
 {tab===1&&<button onClick={()=>setCancelled([...cancelled,id])}>Cancel visit</button>}</>}</div>})}
 </article>}
 {tab===2&&<><input type="search" aria-label="Find a pet or owner" placeholder="Find a pet or owner" value={filter} onChange={e=>setFilter(e.target.value)}/>
 <div className="st-grid st-directory">{people.map(([pet,owner,breed,,,note],i)=>[pet,owner].join(" ").toLowerCase().includes(filter.trim().toLowerCase())&&<article key={pet} className="st-card">
 <div className="st-client">{photo(i)}<div><h2>{pet}</h2><p>{breed} · {owner}</p></div></div>
 <p>{note}</p><p className={records[i]==="Current"?"st-ok":"st-warn"}><ShieldCheck size={16}/> Rabies certificate · {records[i]}</p>
 {records[i]!=="Current"&&<button onClick={()=>setRecords(records.map((r,j)=>i===j?r==="Requested"?"Current":"Requested":r))}>{records[i]==="Requested"?"Simulate verified record":"Simulate record request"}</button>}
 </article>)}</div>
 {!people.some(x=>x.slice(0,2).join(" ").toLowerCase().includes(filter.trim().toLowerCase()))&&<p>No matches. Try a different name.</p>}</>}
 </>}
 </>}
 </>}
 </div>;
}
