"use client";
import {useState} from "react";
import {showExamples,summarize,type Channel,type Row} from "@/lib/channel-report";
import "./analytics.css";

const usd=(c:number)=>(c/100).toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:c%100?2:0});
const names={combined:"Combined",marketing:"Marketing",openings:"Smart Openings"};
const rate=(n:number,d:number)=>d?Math.round(n/d*100)+"%":"—";
export function Analytics({rows,initial,examples}:{examples?:Row[];rows?:Row[]|null;initial:Channel}){
 const [source,choose]=useState(initial);
 const [period,setPeriod]=useState(4);
 const [index,select]=useState(0);
 const [choice,setSample]=useState<boolean>();
 const sample=showExamples(rows,source,!!examples,choice);
 const {past,future,series,groups}=summarize(sample?examples??[]:rows??[],source,period);
 const peak=Math.max(1,...series.map(w=>w.marketing+w.openings));
 const current=series[period-1-index];
 const label=(n:number)=>n===0?"Last 7 days":(7*n)+"–"+(7*n+6)+" days ago";
 return <section className="channel-report">
 <div className="channel-tabs" role="group" aria-label="Analytics source">
 {(["combined","marketing","openings"] as const).map(c=><button key={c} aria-pressed={source===c} onClick={()=>choose(c)}>{names[c]}</button>)}</div>
 <div className="st-line"><h2>{names[source]} analytics</h2>
 <select value={period} aria-label="Report period" onChange={e=>{setPeriod(+e.target.value);select(0)}}>
 {[4,8,12].map(n=><option key={n} value={n}>Last {n} weeks</option>)}</select></div>
 <div className="st-line"><p>{sample?"Demo data · Fictional sales and bookings only":"Connected accounts · Visit dates in Eastern time"}</p>
 {examples&&rows!=null&&<button onClick={()=>setSample(!sample)}>{sample?"View connected data":"Preview sample data"}</button>}</div>
 {!sample&&rows===null?<p role="alert">Analytics unavailable. Refresh to try again.</p>:<>
 <article className="st-card st-live"><div className="st-metrics">
 {[[usd(past.sales),"Recorded sales"],[past.booked,"Confirmed visits"],[source==="marketing"?past.paid:rate(past.booked,past.listed),source==="marketing"?"Redeemed":"Fill rate"],[source==="marketing"?usd(past.savings):past.paid,source==="marketing"?"Discounts given":"Paid visits"]].map(([v,k])=><div key={k}><strong>{v}</strong><p>{k}</p></div>)}
 </div></article>
 <div className="channel-grid"><article className="st-card">
 <h2>Weekly paid sales</h2>
 <div className="channel-key">{source!=="openings"&&<span>Marketing</span>}{source!=="marketing"&&<span className="opening-key">Smart Openings</span>}</div>
 <div className="channel-bars">{series.map((w,i)=>{
 const n=period-i-1;
 return <button key={n} ref={el=>{if(el&&index===n&&el.parentElement){const parent=el.parentElement;parent.scrollLeft=el.offsetLeft-parent.offsetLeft-parent.clientWidth/2+el.clientWidth/2;}}} aria-pressed={index===n} onClick={()=>select(n)} aria-label={label(n)+", "+usd(w.marketing+w.openings)} title={label(n)+" · "+usd(w.marketing+w.openings)}>
 <span><i style={{height:100*w.marketing/peak+"%"}}/><i style={{height:100*w.openings/peak+"%"}}/></span></button>;
 })}</div>
 <div className="st-line"><small>{period*7} days</small><small>Today</small></div>
 <p aria-live="polite">{label(index)} · <strong>{usd(current.marketing+current.openings)}</strong>{source==="combined"&&<> · Marketing {usd(current.marketing)} · Smart Openings {usd(current.openings)}</>}</p>
 </article>
 <article className="st-card"><h2>{source==="combined"?"Sales by source":source==="marketing"?"Campaign performance":"Service performance"}</h2>
 {!groups.length&&<p>No past appointment times in this period.</p>}
 {groups.map(g=><div key={g.key} className="channel-result">
 <div className="st-line"><strong>{g.label}</strong><b>{usd(g.sales)}</b></div>
 <div className="channel-track"><div style={{width:past.sales?g.sales/past.sales*100+"%":"0%",background:source==="openings"||g.key==="openings"?"#56a2ff":"#52e3cb"}}/></div>
 <small>{g.booked} of {g.listed} booked · {g.paid} paid · {rate(g.sales,past.sales)} of sales</small>
 </div>)}</article></div>
 <article className="st-card"><h2>Upcoming · All future dates</h2>
 <div className="st-metrics">{[[future.listed-future.booked-future.held,"Available"],[future.held,"On hold"],[future.booked,"Confirmed"],[usd(future.upcoming),"Booked value"]].map(([v,k])=><div key={k}><strong>{v}</strong><p>{k}</p></div>)}</div></article>
 <p>Marketing includes appointments published through campaigns. Smart Openings includes all other openings. Each visit counts once. Canceled times are excluded. Sales use the discounted price of visits marked completed and paid. Fill rate is the share of past listed times booked.</p>
 </>}</section>;
}
