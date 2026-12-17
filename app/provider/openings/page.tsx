import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,availableTimes,slotLabel,providerPath,type Site,type Offer} from "@/lib/linked-demo";
import {BookingNotice,ProviderReview,OfferDetails} from "@/components/linked-booking";
import {MarketRefresh} from "@/components/market-refresh";
import {changeBooking} from "@/app/openings/linked-actions";
import {ServicesShell} from "@/components/services/shell";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
async function snapshot(request?:string){
 const {db}=await ownerSession();
 const [a,b]=await Promise.all([db.rpc("linked_demo_list",{p_view:"sites"}),db.rpc("linked_demo_list",{p_view:"provider",p_request:request??null})]);
 return {sites:(a.data??[]) as Site[],offers:(b.data??[]) as Offer[],failed:!!(a.error||b.error),times:availableTimes(Date.now())};
}
export default async function ProviderOpenings({searchParams}:{searchParams:Promise<{request?:string;notice?:string}>}){
 if(!linkedDemo)notFound();
 const {request,notice}=await searchParams;
 if(request!==undefined&&!z.uuid().safeParse(request).success)notFound();
 const {sites,offers,failed,times}=await snapshot(request);
 return <ServicesShell><main className="care-page ep-inbox">
 <Link className="document-link" href={request?providerPath:"/provider/dashboard"}>← {request?"All openings":"Business dashboard"}</Link>
 <header><p className="eyebrow">PROVIDER · PRIVATE DEMO</p><h1>{request?"Review appointment":"Smart Openings"}</h1>
 <p>Only authorized location staff can respond. No real bookings. Test emails require an explicit send to the configured inbox.</p></header>
 <BookingNotice code={notice}/>
 {failed?<p role="alert">Couldn’t load your schedule.</p>:!sites.length?<p>This account has no enrolled scheduling location.</p>:<>
 <MarketRefresh delay={30000}/>
 {!request&&<section className="account-card"><h2>Fill a cancellation</h2>
 <form action={changeBooking} style={{display:"grid",gap:14,minWidth:0}}>
 <input type="hidden" name="action" value="publish"/>
 <label>Location<select name="id" required>{sites.map(s=><option key={s.id} value={s.id}>{s.provider} · {s.zip}</option>)}</select></label>
 <label>Service<select name="service"><option>Grooming</option><option>Nail trim</option><option>Bath</option></select></label>
 <label>Start time · Eastern<select name="starts" required defaultValue=""><option disabled value="">Choose a time</option>{times.map(t=><option value={t} key={t}>{slotLabel(t)}</option>)}</select></label>
 <label>Original price in USD<input name="price" required type="number" min="0.01" max="1000" step="0.01" defaultValue="85"/></label>
 <label>Discount (%)<input name="discount" required type="number" min="0" max="100" step="1" defaultValue="10"/></label>
 <button className="button">Publish demo opening</button>
 </form></section>}
 {!offers.length&&<p>{request?"This request expired, was answered, or is unavailable.":"No upcoming openings."}</p>}
 {offers.map(o=><article className="account-card" key={o.id}><OfferDetails offer={o}/><ProviderReview offer={o}/></article>)}
 </>}
 </main></ServicesShell>;
}
