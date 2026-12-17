import {slotLabel,type Offer} from "./linked-demo";

type Config={host?:string;preview?:string;branch?:string;database?:string;recipient?:string;sender?:string;key?:string};
const address=/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;
export function mailReady(c:Config){
 return c.preview==="preview"&&c.branch==="everpaw-mobile"&&
  c.database==="https://pmkqdzbjvotawouzgzjl.supabase.co"&&
  /^[a-z0-9-]+-harold-bentleys-projects\.vercel\.app$/.test(c.host??"")&&!!c.key?.trim()&&address.test(c.recipient??"")&&address.test(c.sender??"");
}
export async function sendTestReview(c:Config,o:Offer,send:typeof fetch,now:number){
 if(!mailReady(c))return "disabled";
 if(o.state!=="pending"||!o.request||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(o.request)
   ||!o.expires||!(Date.parse(o.expires)>now)||!(Date.parse(o.starts)>now)||
   !["Grooming","Nail trim","Bath","Boarding","Veterinary care"].includes(o.service))return "unavailable";
 const link="https://"+c.host+"/provider/openings?request="+o.request;
 const body={
  from:c.sender,to:[c.recipient],subject:"EverPaw demo | Review an appointment request",
  text:["Fictional test only. No real booking, payment or customer data.",
    o.service+" · "+slotLabel(o.starts)+(o.discount?" · "+o.discount+"% off":""),
    "Please respond before "+slotLabel(o.expires)+".",
    "Sign in to the authorized provider demo account and choose Confirm or Decline. Opening the link alone will not change anything.",
    link,"EverPaw Health ID"].join("\n\n")
 };
 try{
  const result=await send("https://api.resend.com/emails",{method:"POST",redirect:"error",cache:"no-store",
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+c.key,"Idempotency-Key":"everpaw-demo-review/"+o.request},
   body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});
  if(!result.ok)return "mailFailed";
  const accepted=await result.json();
  return typeof accepted?.id==="string"&&accepted.id.length>0?"accepted":"mailFailed";
 }catch{return "mailFailed";}
}
