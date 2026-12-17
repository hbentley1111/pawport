import {ownerSession} from "@/lib/pet-data";
import {AppFrame} from "@/components/app-frame";
import {MarketRefresh} from "@/components/market-refresh";
import {discountedCents,holdState} from "@/lib/private-market";
import {revalidatePath} from "next/cache";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
export const dynamic="force-dynamic";
const path="/openings/market";
function guard(){
 if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co")notFound();
}
const notices=new Map([
 ["busy","Another hold is active. Review the current reservation."],
 ["booked","This opening is already confirmed."],
 ["expired","That hold expired. Choose a new time or claim the spot again."],
 ["closed","The appointment time has passed."],
 ["stale","That reservation has changed. Check the current details."],
 ["unavailable","We couldn’t update this opening. Check the details and try again."],
 ["declined","The simulated provider declined. The spot is open again."]
]);
const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const date=new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"short",timeZone:"America/New_York"});

async function loadMarket(){
 const {db}=await ownerSession();
 const now=Date.now();
 const [o,c,p]=await Promise.all([
  db.from("market_openings").select("*").gt("starts_at",new Date(now).toISOString()).order("starts_at").limit(50),
  db.from("market_claims").select("opening_id,pet_id,status,created_at,attempt_id").order("created_at",{ascending:false}),
  db.from("pets").select("id,name").order("name")
 ]);
 return {o,c,p,now};
}

export default async function Market({searchParams}:{searchParams:Promise<{notice?:string}>}){
 guard();
 const notice=notices.get((await searchParams).notice??"");
 const [o,c,p]=await Promise.all([
  db.from("market_openings").select("*").gt("starts_at",new Date().toISOString()).order("starts_at").limit(50),
  db.from("market_claims").select("opening_id,pet_id,status,created_at,attempt_id").order("created_at",{ascending:false}),
  db.from("pets").select("id,name").order("name")
 ]);
 async function simulate(){
  "use server";
  guard();
  const {db,user}=await ownerSession();
  const r=await db.from("market_openings").insert({owner_id:user.id,provider:"Demo Grooming Studio",service:"Full-service grooming",postal_code:"28027",starts_at:new Date(Date.now()+86400000).toISOString(),price_cents:8500,discount:10});
  revalidatePath(path);
  redirect(r.error?path+"?notice=unavailable":path);
 }
 async function act(form:FormData){
  "use server";
  guard();
  const {db}=await ownerSession();
  const action=z.enum(["hold","confirm","decline"]).safeParse(form.get("action"));
  const opening=z.uuid().safeParse(form.get("opening"));
  const key=z.uuid().safeParse(form.get(form.get("action")==="hold"?"pet":"attempt"));
  if(!action.success||!opening.success||!key.success)redirect(path+"?notice=unavailable");
  const result=await db.rpc("market_demo_action",{
    p_opening:opening.data,p_action:action.data,
    p_pet:action.data==="hold"?key.data:null,p_attempt:action.data==="hold"?null:key.data
  });
  revalidatePath(path);
  if(!result.error&&["confirmed","held"].includes(result.data))redirect(path);
  redirect(path+"?notice="+(!result.error&&notices.has(result.data)?result.data:"unavailable"));
 }
 const cards=(o.data??[]).map(slot=>{
  const claim=c.data?.find(row=>row.opening_id===slot.id);
  return {slot,claim,...holdState(Date.parse(slot.starts_at),now,claim)};
 }).filter(row=>row.state!=="closed");
 const next=Math.min(...cards.map(card=>card.until));
 return <AppFrame><main className="care-page ep-inbox">
  <header><p className="eyebrow">SMART OPENINGS · PRIVATE DEMO</p><h1>Nearby openings</h1>
  <p className="muted">Practice a cancellation and booking. No real appointments, charges or emails.</p></header>
  {notice&&<p role="status">{notice}</p>}
  <form action={simulate}><button className="button">Simulate cancellation</button></form>
  {Number.isFinite(next)&&<MarketRefresh delay={Math.max(0,next-now)}/>}
  {o.error||c.error||p.error?<p role="alert">Unable to load openings.</p>:!cards.length?<p>No upcoming openings. Simulate a cancellation to try a booking.</p>:cards.map(({slot,claim,state,until})=>
   <article key={slot.id} className="account-card">
    <p className="eyebrow">{slot.discount?"SAVE "+slot.discount+"%":"OPENING"}</p>
    <h2>{slot.service}</h2><p>{slot.provider} · {slot.postal_code}</p>
    <time dateTime={slot.starts_at}>{date.format(new Date(slot.starts_at))} ET</time>
    <p>{slot.discount>0&&<s>{money.format(slot.price_cents/100)}</s>} <strong>{money.format(discountedCents(slot.price_cents,slot.discount)/100)}</strong></p>
    {state==="open"?(p.data?.length?<form action={act}>
      <input type="hidden" name="opening" value={slot.id}/>
      <label>Pet<select name="pet" required defaultValue=""><option value="" disabled>Select pet</option>{p.data.map(pet=><option key={pet.id} value={pet.id}>{pet.name}</option>)}</select></label>
      <button className="button" name="action" value="hold">Claim this spot</button>
      <p className="muted">Held for up to 10 minutes while awaiting confirmation.</p>
    </form>:<p>Add a pet to try a booking.</p>):state==="confirmed"?<strong>Demo confirmed · {p.data?.find(pet=>pet.id===claim?.pet_id)?.name}</strong>:state==="held"&&claim?
    <section><strong>Reserved for {p.data?.find(pet=>pet.id===claim.pet_id)?.name} until {date.format(until)} ET</strong>
     <form action={act} style={{display:"flex",flexWrap:"wrap",gap:10}}>
      <input type="hidden" name="opening" value={slot.id}/><input type="hidden" name="attempt" value={claim.attempt_id}/>
      <p style={{width:"100%"}}>Simulate the provider’s response</p>
      <button className="button" name="action" value="confirm">Confirm</button>
      <button className="button secondary" name="action" value="decline">Decline</button>
     </form>
    </section>:<p>Unavailable</p>}
   </article>)}
 </main></AppFrame>;
}
