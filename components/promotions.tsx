import Link from "next/link";
import {promotion} from "@/app/deals/actions";
import {changeBooking} from "@/app/openings/linked-actions";
import {slotLabel,type Site} from "@/lib/linked-demo";
import {radii,services,miles} from "@/lib/opening-search";
import {discountedCents} from "@/lib/private-market";
import type {Deal,Pref} from "@/lib/promo-feed";
import "./promotions.css";

const money=(c:number)=>(c/100).toLocaleString("en-US",{style:"currency",currency:"USD"});
function Radius({value=10}:{value?:number}){
 return <label>Distance<select name="radius" defaultValue={value}>{radii.map(r=><option value={r} key={r}>{r} miles</option>)}</select></label>;
}
function Notice({code}:{code?:string}){
 const texts:Record<string,string>={invalid:"Couldn’t save. Check the fields and try an available time.",save:"Preferences saved.",off:"Promotional alerts are off.",mute:"Business muted.",reset:"Businesses unmuted.",seen:"Promotions marked read.",publish:"Campaign published. Manage times in Smart Openings.",error:"Couldn’t load offers. Try again."};
 return code&&Object.hasOwn(texts,code)?<p role="status" className="op-panel">{texts[code]}</p>:null;
}
export type Stats={campaign:string;title:string;audience:string;radius:number;service:string;discount:number;slots:number;available:number;holds:number;bookings:number;redeemed:number;sales:number};
export function Marketing({sites,times,stats,notice}:{sites:Site[];times:string[];stats:Stats[];notice?:string}){
 return <section className="op-shell promotions">
 <Link className="op-back" href="/provider/dashboard">← Business dashboard</Link>
 <header className="op-heading"><p>EVERPAW BUSINESS</p><h1>Marketing</h1><p>Promote available times in Deals Near You. Only opted-in owners receive in-app offers. No advertising charges.</p></header>
 <Notice code={notice}/>
 {sites.length?<section className="op-panel"><h2>Create a promotion</h2>
 <form className="op-publish" action={promotion}>
 <label>Campaign name<input name="title" minLength={3} maxLength={70} required placeholder="Holiday grooming special"/></label>
 {sites.length===1?<div className="op-location">Location<input type="hidden" name="site" value={sites[0].id}/><span>{sites[0].provider} · {sites[0].zip}</span></div>:<label>Location<select name="site">{sites.map(s=><option value={s.id} key={s.id}>{s.provider} · {s.zip}</option>)}</select></label>}
 <label>Service<select name="service">{["Grooming","Bath","Nail trim","Boarding","Veterinary care"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Standard price ($)<input type="number" name="price" min=".01" max="1000" step=".01" required defaultValue="85"/></label>
 <label>Discount (%)<input name="discount" type="number" min="1" max="100" required defaultValue="20"/></label>
 <label>Audience<select name="audience"><option value="nearby">Nearby owners</option><option value="returning">Past customers only</option><option value="either">Nearby or past customers</option></select></label>
 <Radius value={50}/>
 {[0,1,2].map(i=><label key={i}>Time {i+1} · Eastern{i?" (optional)":""}<select required={!i} name="times" defaultValue=""><option value="">Select a time</option>{times.map(t=><option key={t} value={t}>{slotLabel(t)}</option>)}</select></label>)}
 <button name="op" value="publish" className="button">Publish promotion</button>
 </form><p className="op-note">One booking per time. Past customers have a paid visit at this location and can qualify beyond the local radius. Each offer expires at its start time.</p>
 </section>:<p>No authorized scheduling locations.</p>}
 <div className="op-count"><h2>Campaign performance</h2><Link className="op-back" href="/provider/openings">Manage times →</Link></div>
 {!stats.length&&<p>Publish your first promotion to track bookings and redemptions.</p>}
 <div className="op-results">{stats.map(s=><article key={s.campaign} className="op-panel">
 <span className="op-saving">{s.discount}% off · {s.service}</span><h3>{s.title}</h3>
 <p>{s.audience==="returning"?"Past customers":s.radius+" miles"+(s.audience==="either"?" or past customers":"")} · {s.slots} listed</p>
 <p>{s.available} open · {s.holds} held · {s.bookings} confirmed</p>
 <progress aria-label="Confirmed share of listed times" value={s.bookings} max={s.slots}/>
 <strong>{money(s.sales)} paid · {s.redeemed} redeemed</strong>
 </article>)}</div><p className="op-note">Redemptions count visits marked completed and paid. No payment is collected here.</p></section>;
}
export function Deals({offers,pets,pref,zip,radius,notice}:{offers:Deal[];pets:{id:string;name:string}[];pref:Pref;zip:string;radius:number;notice?:string}){
 const enabled=pref.nearby||pref.returning_ok;
 return <main className="op-shell promotions">
 <header className="op-heading"><p>EVERPAW · LOCAL OFFERS</p><h1>Deals Near You</h1><p>Browse without subscribing. Distances use approximate ZIP centers.</p></header>
 <Notice code={notice}/>
 <section className="op-panel"><form className="op-publish" action="/deals"><label>Search ZIP<input name="zip" defaultValue={zip} inputMode="numeric" pattern="[0-9]{5}" required/></label><Radius value={radius}/><button className="button">Find deals</button></form>
 <details><summary>Promotional alerts · {enabled?"On":"Off"}</summary>
 <p className="op-note">In-app only. Appointment alerts and medical requests stay separate. Up to two active campaigns appear in Notifications.</p>
 <form action={promotion} className="op-publish">
 <label>Alert ZIP<input required name="zip" defaultValue={pref.zip??zip} inputMode="numeric" pattern="[0-9]{5}"/></label><Radius value={pref.radius??radius}/>
 <label>Category<select name="category" defaultValue={pref.category??"All"}>{services.map(c=><option key={c}>{c}</option>)}</select></label>
 <label className="promo-check"><input type="checkbox" name="nearby" defaultChecked={!!pref.nearby}/>Nearby businesses</label>
 <label className="promo-check"><input type="checkbox" name="returning" defaultChecked={!!pref.returning_ok}/>Past providers at any distance</label>
 <button className="button" name="op" value="save">Save preferences</button></form>
 <form action={promotion}>{enabled&&<button name="op" value="off" className="button secondary">Stop all promotions</button>} {!!pref.muted?.length&&<button name="op" value="reset" className="button secondary">Unmute all ({pref.muted.length})</button>}</form>
 </details></section>
 {!offers.length&&<p className="op-panel">No available deals for this search. Try a wider radius.</p>}
 <div className="op-results">{offers.map(d=><article className="op-panel op-offer" key={d.id}>
 <p className="eyebrow">{d.provider} · {miles(zip,d.zip)?.toFixed(1)??"—"} mi</p>
 <h2>{d.title}</h2><p>{d.service} · {slotLabel(d.starts)}</p>
 <div className="op-price"><s>{money(d.cents)}</s><strong>{money(discountedCents(d.cents,d.discount))}</strong><span className="op-saving">{d.discount}% off</span></div>
 {pets.length?<form action={changeBooking}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="zip" value={d.zip}/>
 <label>Pet<select required defaultValue="" name="pet"><option disabled value="">Select pet</option>{pets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <button className="button" name="action" value="claim">Request appointment</button></form>:<Link className="op-back" href="/pets/new">Add a pet to book</Link>}
 {enabled&&!pref.muted?.includes(d.site)&&<form action={promotion}><input type="hidden" name="site" value={d.site}/><button name="op" value="mute" className="button secondary">Mute this location’s alerts</button></form>}
 </article>)}</div>
 <p className="op-note">Demo appointments require provider confirmation. No charges.</p></main>;
}
