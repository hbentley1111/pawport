import {sendBookingTest} from "@/app/provider/openings/mail";
import Link from "next/link";
import {ownerSession} from "@/lib/pet-data";
import {discountedCents} from "@/lib/private-market";
import {linkedDemo,ownerPath,providerPath,slotLabel,type Offer} from "@/lib/linked-demo";
import {changeBooking,watchOpenings} from "@/app/openings/linked-actions";
const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const messages=new Map([
 ["watching","Alerts are on. New matches will appear in Notifications."],["stopped","Opening alerts are off."],["cancelled","Opening cancelled. Any affected owner can see the update in Notifications."],
 ["disabled","Test delivery is off. A preview-only sender and sending key are required."],
 ["mailFailed","Email acceptance could not be confirmed. The appointment has not changed."],
 ["accepted","The email service accepted this test message. Delivery is unconfirmed."],
 ["invalid","Check your ZIP code or appointment details."],["busy","That spot is already taken or listed."],
 ["held","Your spot is on hold. Watch Notifications for a response."],["published","Opening published to the demo marketplace."],
 ["confirmed","Confirmed. The owner can see the appointment on their calendar."],["declined","Declined. The opening is available again."],
 ["unavailable","That action is unavailable. Check whether the hold expired or the opening changed."]
]);
export function BookingNotice({code}:{code?:string}){
 const message=messages.get(code??"");
 return message?<p className="routine-card" role="status">{message}</p>:null;
}
export function OfferDetails({offer:o,distance}:{offer:Offer;distance?:number}){
 return <>
  <p className="eyebrow">{o.provider} · {o.zip}{distance!==undefined&&<> · {distance===0?"Same ZIP":"~"+distance.toFixed(1)+" mi"}</>}</p>
  <h3>{o.service}</h3>
  <time dateTime={o.starts}>{slotLabel(o.starts)}</time>
  <p className="op-price">{o.discount>0&&<><s>{money.format(o.cents/100)}</s>{" "}</>}<strong>{money.format(discountedCents(o.cents,o.discount)/100)}</strong>{o.discount>0&&<span className="op-saving">Save {money.format((o.cents-discountedCents(o.cents,o.discount))/100)} · {o.discount}%</span>}</p>
  {o.state==="pending"&&o.expires&&<p>Held until {slotLabel(o.expires)}</p>}
 </>;
}
export function ResponseButtons({request}:{request:string}){
 return <form action={changeBooking} style={{display:"flex",flexWrap:"wrap",gap:12}}>
  <input type="hidden" name="id" value={request}/>
  <button className="button" name="action" value="confirm">Confirm appointment</button>
  <button className="button secondary" name="action" value="decline">Decline</button>
 </form>;
}
export function ProviderReview({offer}:{offer:Offer}){
 if(offer.state!=="pending"||!offer.request)return <strong>{offer.state==="confirmed"?"Confirmed":"Available"}</strong>;
 return <><ResponseButtons request={offer.request}/>
 <details><summary>Preview provider email</summary>
 <p>An owner requested {offer.service} for {slotLabel(offer.starts)}. Sign in with your authorized business account to respond.</p>
 <Link className="button secondary" prefetch={false} href={providerPath+"?request="+offer.request}>Review request</Link>
 <form action={sendBookingTest}><input type="hidden" name="request" value={offer.request}/><button className="button secondary">Send to configured test inbox</button></form>
 </details></>;
}
export async function BookingUpdates({calendar=false,pet="",unread=false}:{calendar?:boolean;pet?:string;unread?:boolean}){
 if(!linkedDemo)return null;
 const {db}=await ownerSession();
 const {data,error}=await db.rpc("linked_demo_list",{p_view:calendar?"calendar":"updates"});
 if(error)return <p role="status">Booking updates unavailable.</p>;
 const matching=calendar?null:await db.rpc("linked_demo_list",{p_view:"matches"});
 const alerts=((matching?.data??[]) as Offer[]).filter(o=>!unread||!o.seen);
 const rows=(data as Offer[]).filter(o=>(!pet||o.pet===pet)&&(!unread||!o.seen));
 if(!rows.length&&!alerts.length)return null;
 return <section className="account-card">
  <h2>{calendar?"Confirmed demo appointments":"Smart Openings · Demo updates"}</h2>
  {alerts.length>0&&<><h3>New openings near you</h3>
 {alerts.map(o=><article key={o.id} className="routine-card"><OfferDetails offer={o}/><Link className="document-link" href={ownerPath+"?zip="+o.zip+"&radius=5&category=All"}>View availability</Link></article>)}
 {alerts.some(o=>!o.seen)&&<form action={watchOpenings}><button className="button secondary" name="action" value="seen">Mark opening alerts read</button></form>}</>}
 {rows.map(o=><article className="routine-card" key={o.request}>
   <strong>{o.state==="confirmed"?"Appointment confirmed":o.state==="cancelled"?"Cancelled by provider · Remove any saved calendar copy":"Request declined"}</strong>
   <OfferDetails offer={o}/>
   {calendar&&o.request&&<><a className="button secondary" href={"/api/openings/calendar/"+o.request} download>Add to personal calendar</a><p className="muted">Downloads an .ics file. Changes won’t sync automatically.</p></>}
   {!calendar&&<Link className="document-link" href={o.state==="confirmed"?"/appointments":ownerPath+"?zip="+o.zip}>{o.state==="confirmed"?"View calendar":"Find another spot"}</Link>}
   {!calendar&&!o.seen&&o.request&&<form action={changeBooking}><input type="hidden" name="id" value={o.request}/><button className="button secondary" name="action" value="read">Mark read</button></form>}
  </article>)}
 </section>;
}
