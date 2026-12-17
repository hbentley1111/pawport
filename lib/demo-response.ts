// The attempt is a locator only. Access always requires the signed-in demo owner.
import {holdState} from "./private-market";

export function responsePath(attempt:string){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attempt))
   throw new Error("Invalid reservation reference");
 return "/openings/market/respond/"+attempt;
}

type Reservation={attempt_id:string;user_id:string;status:string;created_at:string};
type Opening={starts_at:string;owner_id:string};

export function activeResponse(user:string,attempt:string,claim:Reservation|null,slot:Opening|null,now:number){
 if(!user||!claim||!slot||user!==claim.user_id||user!==slot.owner_id||attempt!==claim.attempt_id)return null;
 const state=holdState(Date.parse(slot.starts_at),now,claim);
 return state.state==="held"?state.until:null;
}

export function responseNotice(outcome:unknown){
 if(outcome==="confirmed")return "confirmed";
 if(outcome==="declined")return "declined";
 return "unavailable";
}
