import Link from "next/link";
import {notFound} from "next/navigation";
import {AppFrame} from "@/components/app-frame";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,scopedZip,type Offer} from "@/lib/linked-demo";
import {BookingNotice,OfferDetails} from "@/components/linked-booking";
import {MarketRefresh} from "@/components/market-refresh";
import {changeBooking} from "../linked-actions";
export const dynamic="force-dynamic";
export default async function Nearby({searchParams}:{searchParams:Promise<{zip?:string;notice?:string}>}){
 if(!linkedDemo)notFound();
 const q=await searchParams;
 const zip=scopedZip(q.zip??"28027");
 const {db}=await ownerSession();
 const [slots,pets]=await Promise.all([db.rpc("linked_demo_list",{p_view:"owner",p_zip:zip}),db.from("pets").select("id,name").order("name")]);
 const offers=(slots.data??[]) as Offer[];
 return <AppFrame><main className="care-page ep-inbox">
 <Link href="/openings" className="document-link">← Openings</Link>
 <header><p className="eyebrow">SMART OPENINGS · TWO-ACCOUNT DEMO</p><h1>Nearby appointments</h1>
 <p>Search by exact ZIP code. Demo appointments only. No charges or emails.</p></header>
 <form className="account-card" method="get"><label>ZIP code<input required name="zip" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} defaultValue={zip??""}/></label><button className="button">Find openings</button></form>
 <BookingNotice code={q.notice}/>
 <MarketRefresh delay={30000}/>
 {!zip?<p>Enter a five-digit ZIP code.</p>:slots.error||pets.error?<p role="alert">Couldn’t load nearby appointments.</p>:!offers.length?<p>No openings in {zip}. Ask the demo provider to publish a cancellation in 28027.</p>:offers.map(o=>
 <article className="account-card" key={o.id}><OfferDetails offer={o}/>
 {o.state==="open"?pets.data?.length?<form action={changeBooking}>
 <input type="hidden" name="zip" value={zip}/><input type="hidden" name="id" value={o.id}/>
 <label>Choose your pet<select name="pet" required defaultValue=""><option disabled value="">Select a pet</option>{pets.data.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <button className="button" name="action" value="claim">Claim this spot</button>
 <p className="muted">We’ll hold the spot for up to 10 minutes while the provider responds.</p>
 </form>:<p>Add a pet before claiming.</p>:<Link className="document-link" href={o.state==="confirmed"?"/appointments":"/notifications"}>{o.state==="confirmed"?"Confirmed · View calendar":"Awaiting provider · View updates"}</Link>}
 </article>)}
 </main></AppFrame>;
}
