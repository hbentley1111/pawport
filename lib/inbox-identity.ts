type Identity={name?:string|null;species?:string|null;breed?:string|null;birthDate?:string|null;microchip?:string|null};
const norm=(v:string)=>v.trim().toLowerCase().replace(/\s+/g," ");
const species=(v:string)=>(norm(v)==="cat"?"feline":norm(v)==="dog"?"canine":norm(v));
export function birthDay(value:string){
 const input=value.trim();
 const iso=/^\d{4}-\d{2}-\d{2}$/.test(input);
 const long=/^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(input);
 if(!iso&&!long)return null;
 const d=new Date(iso?input+"T00:00:00Z":input+" UTC");
 if(!Number.isFinite(d.valueOf()))return null;
 const canonical=d.toISOString().slice(0,10);
 if(iso)return canonical===input?canonical:null;
 return d.toLocaleDateString("en-US",{timeZone:"UTC",year:"numeric",month:"long",day:"numeric"}).toLowerCase()===input.toLowerCase()?canonical:null;
}
function absent(value:string|null|undefined){
 return !value || /^(?:unknown|not recorded|n\/a|none|not available|[-–—]*)$/i.test(value.trim());
}
export function compareInboxIdentity(document:Identity,pet:Identity){
 const conflicts:string[]=[];const matches:string[]=[];const missing:string[]=[];
 for(const field of ["name","species","breed","birthDate","microchip"] as const){
 const a=document[field],b=pet[field];
 if(!a||!b||absent(a)||absent(b)){missing.push(field);continue;}
 const normalize=field==="species"?species:field==="birthDate"?birthDay:norm;
 const x=normalize(a),y=normalize(b);
 if(!x||!y)conflicts.push(field);else if(x===y)matches.push(field);else conflicts.push(field);
 }
 return {status:conflicts.length?"mismatch":matches.includes("name")&&matches.includes("microchip")?"match":"unknown",conflicts,matches,missing} as const;
}
