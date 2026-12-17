import {parseCents,slotLabel} from "./linked-demo";

export function cancellationExample(start:string){
 return ["Service: Grooming","When: "+slotLabel(start),"Price: $85","Discount: 10%"].join("\n");
}

// Resolve wall time against offered slots rather than guessing the browser timezone.
export function parseCancellation(body:string,times:string[]){
 if(body.length>1500)return null;
 const fields=new Map<string,string>();
 for(const line of body.trim().split(/\r?\n/)){
  if(!line.trim())continue;
  const match=/^\s*(service|when|price|discount)\s*:\s*(.+)$/i.exec(line);
  if(!match||fields.has(match[1].toLowerCase()))return null;
  fields.set(match[1].toLowerCase(),match[2].trim());
 }
 const service=["Grooming","Bath","Nail trim","Boarding","Veterinary care"].find(s=>s.toLowerCase()===fields.get("service")?.toLowerCase());
 const cents=parseCents((fields.get("price")??"").replace(/^\$/,""));
 const promo=/^(100|[1-9]?\d)%$/.exec(fields.get("discount")??"0%");
 const normalize=(value:string)=>value.toLowerCase().replace(/,/g,"").replace(/\s+/g," ").trim();
 const when=normalize(fields.get("when")??"");
 const matches=times.filter(t=>normalize(slotLabel(t))===when);
 if(!service||!cents||!promo||matches.length!==1)return null;
 return {service,starts:matches[0],price:(cents/100).toFixed(2),discount:Number(promo[1])};
}
