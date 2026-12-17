type Identity={name?:string|null;species?:string|null;breed?:string|null;birthDate?:string|null;microchip?:string|null};
const norm=(v:string)=>v.trim().toLowerCase().replace(/\s+/g," ");
const species=(v:string)=>(norm(v)==="cat"?"feline":norm(v)==="dog"?"canine":norm(v));
function date(v:string){const d=new Date(v);return Number.isNaN(d.valueOf())?null:d.toISOString().slice(0,10);}
export function compareInboxIdentity(document:Identity,pet:Identity){
 const conflicts:string[]=[];const matches:string[]=[];const missing:string[]=[];
 for(const field of ["name","species","breed","birthDate","microchip"] as const){
 const a=document[field],b=pet[field];
 if(!a||!b){missing.push(field);continue;}
 const normalize=field==="species"?species:field==="birthDate"?date:norm;
 const x=normalize(a),y=normalize(b);
 if(!x||!y)missing.push(field);else if(x===y)matches.push(field);else conflicts.push(field);
 }
 return {status:conflicts.length?"mismatch":matches.includes("name")&&matches.includes("microchip")?"match":"unknown",conflicts,matches,missing} as const;
}
