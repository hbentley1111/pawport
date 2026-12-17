export function holdState(start:number,now:number,claim?:{status:string;created_at:string}){
 if(!Number.isFinite(start)||start<=now)return {state:"closed",until:start};
 if(!claim||claim.status==="declined")return {state:"open",until:start};
 if(claim.status==="confirmed")return {state:"confirmed",until:start};
 const until=Math.min(start,Date.parse(claim.created_at)+600000);
 if(claim.status!=="pending"||!Number.isFinite(until))return {state:"unavailable",until:start};
 return until<=now?{state:"open",until:start}:{state:"held",until};
}

export function discountedCents(price:number,discount:number){
 if(!Number.isSafeInteger(price)||price<0||price>2147483647||!Number.isInteger(discount)||discount<0||discount>100)throw new Error("Invalid offer");
 return Math.round(price*(100-discount)/100);
}
