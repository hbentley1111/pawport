import {CancellationImport} from "./cancellation-import";
import Link from "next/link";
import {slotLabel,providerPath,type Site,type Offer} from "@/lib/linked-demo";
import {BookingNotice,ProviderReview,OfferDetails} from "@/components/linked-booking";
import {changeBooking} from "@/app/openings/linked-actions";
export function OpeningSchedule({sites,offers,failed,times,request,notice}:{sites:Site[];offers:Offer[];failed?:boolean;times:string[];request?:string;notice?:string}){
 return <section className="op-shell op-provider">
 <Link className="document-link" href={request?providerPath:"/provider/dashboard"}>← {request?"All openings":"Business dashboard"}</Link>
 {!request&&<Link className="op-back" href="/provider/dashboard?analytics=openings">Smart Openings analytics →</Link>}
 <header className="op-heading"><p className="eyebrow">PROVIDER <span>Demo</span></p><h1>{request?"Review appointment":"Smart Openings"}</h1>
 <div>Publish a time or respond to a request. No real bookings.</div></header>
 <BookingNotice code={notice}/>
 {failed?<p role="alert">Couldn’t load your schedule.</p>:!sites.length?<p>This account has no enrolled scheduling location.</p>:<>
 
 {!request&&<CancellationImport sites={sites} times={times}/>}
 {!request&&<section className="op-panel"><h2>Fill a cancellation</h2>
 <form action={changeBooking} className="op-publish">
 <input type="hidden" name="action" value="publish"/>
 {sites.length===1?<div className="op-location">Location<input type="hidden" name="id" value={sites[0].id}/><span>{sites[0].provider} · {sites[0].zip}</span></div>:<label>Location<select name="id" required>{sites.map(s=><option key={s.id} value={s.id}>{s.provider} · {s.zip}</option>)}</select></label>}
 <label>Service<select name="service"><option>Grooming</option><option>Nail trim</option><option>Bath</option><option>Veterinary care</option><option>Boarding</option></select></label>
 <label>Start time · Eastern<select name="starts" required defaultValue=""><option disabled value="">Choose a time</option>{times.map(t=><option value={t} key={t}>{slotLabel(t)}</option>)}</select></label>
 <label>Original price in USD<input name="price" required type="number" min="0.01" max="1000" step="0.01" defaultValue="85"/></label>
 <label>Discount (%)<input name="discount" required type="number" min="0" max="100" step="1" defaultValue="10"/></label>
 <button className="button">Publish demo opening</button>
 </form></section>}
 {!offers.length&&<p>{request?"This request expired, was answered, or is unavailable.":"No upcoming openings."}</p>}
 <div className="op-results">{offers.map(o=><article className="op-panel op-offer" key={o.id}><OfferDetails offer={o}/><ProviderReview offer={o}/>
 <details><summary>Cancel opening</summary><p>This removes the spot and notifies the owner if there is an active booking.</p>
 <form action={changeBooking}><input type="hidden" name="id" value={o.id}/><button className="button secondary" name="action" value="cancel">Confirm cancellation</button></form></details></article>)}</div>
 </>}
 </section>;
}
