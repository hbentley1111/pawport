"use client";
import {useActionState,useState} from "react";
import {saveVisit} from "@/app/provider/dashboard/visit";
import {slotLabel} from "@/lib/linked-demo";
export type Visit={id:string;service:string;location:string;client:string|null;pet:string|null;starts:string;price:number;paid:boolean;checked:boolean;seen:boolean;requested:boolean;past:boolean};
const usd=(n:number)=>(n/100).toLocaleString("en-US",{style:"currency",currency:"USD"});
function Update({id,op,label}:{id:string;op:string;label:string}){
 const [status,submit,busy]=useActionState(saveVisit,"");
 return <form action={submit}><input type="hidden" name="id" value={id}/><input type="hidden" name="op" value={op}/>
 <button className="button secondary" disabled={busy}>{busy?"Saving…":label}</button>
 {status&&<p role="status">{status}</p>}</form>;
}
export function VisitInbox({rows,unread}:{rows:Visit[];unread:boolean}){
 return rows.filter(v=>!unread||!v.seen).map(v=><article key={v.id} className="routine-card">
 <strong>{v.location} requested a rabies certificate for {v.pet||"your pet"}</strong>
 <p>{v.service} · {slotLabel(v.starts)}</p>
 <p>Please bring the certificate to your visit or arrange delivery directly with the provider. No records have been shared automatically.</p>
 {!v.seen&&<Update id={v.id} op="seen" label="Acknowledge request"/>}</article>);
}
export function Visits({rows,tab}:{rows:Visit[]|null;tab:number}){
 const [query,setQuery]=useState("");
 if(!rows)return <p role="status">Visit history is unavailable. Refresh to retry.</p>;
 const next=rows.filter(v=>!v.past);
 const paid=rows.filter(v=>v.paid);
 const total=paid.reduce((a,v)=>a+v.price,0);
 const clients=new Set(rows.map(v=>v.client));
 const current=next.filter(v=>v.checked).length;
 const months=new Map<string,number>();
 for(const v of paid){
  const month=new Date(v.starts).toLocaleDateString("en-US",{timeZone:"America/New_York",month:"short",year:"numeric"});
  months.set(month,(months.get(month)??0)+v.price);
 }
 const list=tab===2?rows.filter(v=>[v.client,v.pet,v.service,v.location].join(" ").toLowerCase().includes(query.trim().toLowerCase())):tab===1?[...next,...rows.filter(v=>v.past).reverse()]:[];
 return <section className="st-card">
 <h2>{tab===2?"Customer directory":tab===1?"Confirmed visits":"Smart Openings history"}</h2>
 <div className="st-metrics">{[[clients.size,"Customers"],[current+"/"+next.length,"Certificates checked"],[paid.length,"Paid visits"],[usd(total),"Recorded sales"]].map(([value,label])=><div key={label}><strong>{value}</strong><p>{label}</p></div>)}</div>
 {tab===3&&<><p>Full discounted price of visits marked completed and paid, grouped by visit month. No payments are processed here.</p>
 {Array.from(months).map(([m,value])=><div key={m}><p>{m} · {usd(value)}</p><meter style={{width:"100%",height:22}} max={Math.max(1,...months.values())} value={value}/></div>)}</>}
 {tab===2&&<><p>References are unique to each location. Search by customer, pet reference or service.</p><input type="search" aria-label="Search confirmed visits" placeholder="Search confirmed visits" value={query} onChange={e=>setQuery(e.target.value)}/></>}
 {!rows.length?<p>Confirmed Smart Openings will appear here.</p>:tab===2&&!list.length?<p>No matching visits.</p>:null}
 {list.map(v=><article key={v.id} className="st-row"><div><strong>{v.service} · {usd(v.price)}</strong><p>{v.location} · {slotLabel(v.starts)}</p><p>Customer {v.client} · Pet {v.pet}</p>
 <p>{v.checked?"Certificate checked":v.seen?"Request acknowledged":v.requested?"Certificate requested":"Certificate unchecked"}</p></div>
 {v.paid?<b>Completed and paid</b>:v.past?<details><summary>Record payment</summary><p>Only after the visit is complete and {usd(v.price)} was paid in full. This entry is final.</p><Update id={v.id} op="paid" label="Confirm completed and paid"/></details>:v.checked?null:v.requested?<details><summary>Verify certificate</summary><p>Check the rabies certificate and its validity for this appointment first.</p><Update id={v.id} op="check" label="I checked the certificate"/></details>:<Update id={v.id} op="request" label="Request rabies certificate"/>}
 </article>)}
 </section>;
}
