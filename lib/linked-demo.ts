export const linkedDemo=process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co";
export const providerPath="/provider/openings";
export const ownerPath="/openings/nearby";
export type Site={id:string;provider:string;zip:string};
export type Offer=Site&{service:string;starts:string;cents:number;discount:number;request:string|null;state:"open"|"pending"|"confirmed"|"declined"|"cancelled";expires:string|null;seen:boolean|null;pet:string|null};
export function slotLabel(value:string){
 return new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",dateStyle:"medium",timeStyle:"short"}).format(new Date(value))+" ET";
}
export function availableTimes(now:number){
 const start=Math.ceil((now+900000)/900000)*900000;
 const hour=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"numeric",hourCycle:"h23"});
 return Array.from({length:288},(_,i)=>new Date(start+i*900000))
 .filter(d=>Number(hour.format(d))>=8&&Number(hour.format(d))<19).map(d=>d.toISOString());
}
export function parseCents(input:string){
 if(!/^\d{1,4}(?:\.\d{1,2})?$/.test(input))return null;
 const [whole,fraction=""]=input.split(".");
 const value=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 return value>0&&value<=100000?value:null;
}
export function scopedZip(value:unknown){
 return typeof value==="string"&&/^\d{5}$/.test(value)?value:null;
}
