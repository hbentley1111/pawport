import {miles} from "./opening-search";
import type {Offer} from "./linked-demo";
import type {createClient} from "./supabase/server";
export type Deal=Offer&{campaign:string;site:string;radius:number;title:string;past:boolean;audience:string;unread:boolean};
export type Pref={zip?:string;radius?:number;category?:string;nearby?:boolean;returning_ok?:boolean;muted?:string[]};
export function eligible(deals:Deal[],zip:string,radius:number,alerts?:Pref){
 return deals.filter(d=>{
  const distance=miles(zip,d.zip);
  return (d.audience!=="nearby"&&d.past&&(!alerts||alerts.returning_ok))||
   (d.audience!=="returning"&&(!alerts||alerts.nearby)&&distance!==null&&distance<=Math.min(radius,d.radius));
 });
}
export async function promoFeed(db:Awaited<ReturnType<typeof createClient>>){
 const pref=(await db.rpc("demo_promotions",{op:"preferences"})).data as Pref|null;
 if(!pref?.zip||(!pref.nearby&&!pref.returning_ok))return [];
 const {data}=await db.rpc("demo_promotions",{op:"alerts"});
 const matches=eligible(data??[],pref.zip,pref.radius??10,pref);
 return matches.filter((d,i)=>matches.findIndex(x=>x.campaign===d.campaign)===i).slice(0,2);
}
