import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {activeResponse,responseNotice} from "@/lib/demo-response";
import {discountedCents} from "@/lib/private-market";
import {MarketRefresh} from "@/components/market-refresh";

export const dynamic="force-dynamic";
export const metadata={title:"Review a practice appointment | EverPaw",robots:{index:false,follow:false},referrer:"no-referrer" as const};
const market="/openings/market";
const date=new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"medium",timeZone:"America/New_York"});
const dollars=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
function guard(){
 if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co")notFound();
}

// Only SELECT queries are allowed on page load. No mailbox scanner can submit the form by visiting a URL.
async function readReservation(attempt:string){
 const {db,user}=await ownerSession();
 const {data:claim}=await db.from("market_claims").select("opening_id,attempt_id,user_id,created_at,status")
  .eq("attempt_id",attempt).eq("user_id",user.id).maybeSingle();
 if(!claim)return null;
 const {data:slot}=await db.from("market_openings").select("id,owner_id,provider,service,starts_at,price_cents,discount")
  .eq("id",claim.opening_id).eq("owner_id",user.id).maybeSingle();
 const now=Date.now();
 const until=activeResponse(user.id,attempt,claim,slot,now);
 return slot&&until?{slot,until,delay:until-now}:null;
}

export default async function ResponsePage({params}:{params:Promise<{attempt:string}>}){
 guard();
 const {attempt}=await params;
 if(!z.uuid().safeParse(attempt).success)notFound();
 const reservation=await readReservation(attempt);
 if(!reservation)return <main className="care-page ep-inbox"><section className="account-card">
  <h1>This practice link is unavailable</h1>
  <p>The hold may have ended, or someone already responded. No changes were made.</p>
  <Link className="button" href={market}>View openings</Link>
 </section></main>;
 const {slot,until,delay}=reservation;
 const openingId=slot.id;
 async function respond(form:FormData){
  "use server";
  guard();
  const {db}=await ownerSession();
  const choice=z.enum(["confirm","decline"]).safeParse(form.get("decision"));
  if(!choice.success)redirect(market+"?notice=unavailable");
  const result=await db.rpc("market_demo_action",{p_opening:openingId,p_attempt:attempt,p_action:choice.data,p_pet:null});
  const notice=responseNotice(result.error?null:result.data);
  revalidatePath(market);
  if(notice==="confirmed")redirect(market);
  redirect(market+"?notice="+(notice==="declined"?"declined":"stale"));
 }
 return <main className="care-page ep-inbox" style={{maxWidth:620,marginInline:"auto"}}>
  <MarketRefresh delay={delay}/>
  <Link className="document-link" href={market}>← Back to openings</Link>
  <section className="account-card">
   <p className="eyebrow">EVERPAW · PROVIDER DEMO</p>
   <h1>Review appointment</h1>
   <p>{slot.provider}</p><h2>{slot.service}</h2>
   <time dateTime={slot.starts_at}>{date.format(new Date(slot.starts_at))} ET</time>
   <p>{dollars.format(discountedCents(slot.price_cents,slot.discount)/100)}{slot.discount>0?" · "+slot.discount+"% off":""}</p>
   <p>Respond by {date.format(until)} ET. Declining makes this spot available again.</p>
   <form action={respond} style={{display:"flex",flexWrap:"wrap",gap:12}}>
    <button type="submit" className="button" name="decision" value="confirm">Confirm appointment</button>
    <button type="submit" className="button secondary" name="decision" value="decline">Decline</button>
   </form>
   <p className="muted">Practice only. No message, charge or real booking will be created.</p>
  </section>
 </main>;
}
