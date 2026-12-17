import type {Row} from "./channel-report";

export function sampleReport():Row[]{
 const plans=[
  {service:"Grooming",campaign:"holiday",title:"Holiday grooming special",price:6800,discount:1700,counts:[5,6,3,5,4,6,5,2,4,3,5,4]},
  {service:"Bath",campaign:"spa",title:"Midweek bath",price:5400,discount:600,counts:[3,1,4,2,3,1,2,5,3,2,1,3]},
  {service:"Nail trim",campaign:"return",title:"Welcome back · Nail care",price:1800,discount:200,counts:[2,1,2,1,0,2,3,1,2,0,2,1]},
  {service:"Grooming",campaign:null,title:null,price:8500,discount:0,counts:[4,6,3,5,2,5,6,4,5,6,3,4]},
  {service:"Bath",campaign:null,title:null,price:6000,discount:0,counts:[2,4,1,2,3,1,2,2,1,3,4,2]},
  {service:"Nail trim",campaign:null,title:null,price:2000,discount:0,counts:[1,2,3,1,2,2,1,0,2,1,2,1]}
 ];
 return plans.flatMap(({service,campaign,title,price,discount,counts},i)=>[
  ...counts, [2,1,0,3,1,1][i]
 ].map((booked,n):Row=>{
  const future=n===12,paid=future?0:Math.max(0,booked-((n+i)%4===0?1:0));
  return {channel:campaign?"marketing":"openings",week:future?-1:n,service,campaign,title,
   listed:booked+1+(i+n)%2,booked,held:future&&i%3===0?1:0,paid,
   sales:paid*price,savings:paid*discount,upcoming:future?booked*price:0};
 }));
}

export function demoReport(env:Record<string,string|undefined>){
 if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="everpaw-mobile"||
 env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co"||
 env.EVERPAW_ANALYTICS_DEMO==="off")return undefined;
 return sampleReport();
}
