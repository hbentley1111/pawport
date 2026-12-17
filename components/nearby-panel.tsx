import Link from "next/link";
import {MapPin,Bell,Search,CalendarDays,ChevronLeft} from "lucide-react";
import {BookingNotice,OfferDetails} from "./linked-booking";
import {changeBooking,watchOpenings} from "@/app/openings/linked-actions";
import {radii,services} from "@/lib/opening-search";
import type {Offer} from "@/lib/linked-demo";
export type Watch={enabled:boolean;zip?:string;radius?:number;category?:string};
type Props={zip:string;radius:number;category:string;watch:Watch|null;offers:(Offer&{distance:number})[];pets:{id:string;name:string}[];notice?:string;valid:boolean;failed?:boolean};
export function NearbyPanel({zip,radius,category,watch,offers,pets,notice,valid,failed}:Props){
 const same=watch?.enabled&&watch.zip===zip&&watch.radius===radius&&watch.category===category;
 const hidden=<><input type="hidden" name="zip" value={zip}/><input type="hidden" name="radius" value={radius}/><input type="hidden" name="category" value={category}/></>;
 return <main className="op-shell">
 <Link href="/openings" className="op-back"><ChevronLeft size={16}/> Openings</Link>
 <header className="op-heading"><p>SMART OPENINGS <span>Demo</span></p><h1>Nearby appointments</h1>
 <div>Find a time for your pet. No real bookings or charges.</div></header>
 <BookingNotice code={notice}/>
 <section className="op-panel">
 <form className="op-search" key={zip+radius+category} method="get">
 <label>ZIP code<input required name="zip" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} defaultValue={zip}/></label>
 <label>Within<select name="radius" defaultValue={radius}>{radii.map(r=><option value={r} key={r}>{r} miles</option>)}</select></label>
 <label>Service<select name="category" defaultValue={category}>{services.map(c=><option key={c} value={c}>{c==="All"?"All services":c}</option>)}</select></label>
 <button className="button"><Search size={18}/> Search</button></form>
 <div className="op-alert"><div><Bell size={18}/><span>{watch?.enabled?"Alerts on · "+watch.category+" within "+watch.radius+" mi of "+watch.zip:"Get notified about new matches"}</span></div>
 <form action={watchOpenings}>{hidden}
 {valid&&!same&&<button name="action" value="save">{watch?.enabled?"Update alert":"Turn on alerts"}</button>}
 {watch?.enabled&&<button name="action" value="stop">Turn off</button>}</form></div></section>
 {!valid?<p role="alert">Choose a valid US ZIP code, distance and service.</p>:failed?<p role="alert">Openings are temporarily unavailable.</p>:<>
 <div className="op-count"><h2>{offers.length===1?"1 appointment":offers.length+" appointments"}</h2><span><MapPin size={15}/> Approx. ZIP center distance</span></div>
 {!offers.length?<section className="op-panel op-empty"><CalendarDays size={30}/><h3>No matching times</h3><p>Try a larger radius or turn on alerts. Demo providers can publish in 28027.</p></section>:
 <div className="op-results">{offers.map(o=><article className="op-panel op-offer" key={o.id}>
 <OfferDetails offer={o} distance={o.distance}/>
 {o.state==="open"?pets.length?<form action={changeBooking}>
 {hidden}<input type="hidden" name="id" value={o.id}/>
 <label>Pet<select name="pet" required defaultValue=""><option disabled value="">Select pet</option>{pets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <button className="button" name="action" value="claim">Claim this spot</button>
 </form>:<p>Add a pet before claiming.</p>:<Link className="op-back" href={o.state==="confirmed"?"/appointments":"/notifications"}>{o.state==="confirmed"?"Confirmed · View calendar":"Awaiting provider · View updates"}</Link>}
 </article>)}</div>}
 {!!offers.length&&<p className="op-note">Claims are held for up to 10 minutes while the provider responds.</p>}</>}
 </main>;
}
