import {ownerSession} from "@/lib/pet-data";
import {linkedDemo} from "@/lib/linked-demo";
import {medicationCalendar,type Medication} from "@/lib/medication";
import {z} from "zod";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!linkedDemo||!z.uuid().safeParse(id).success)return new Response(null,{status:404});
 const {db}=await ownerSession();
 const result=await db.rpc("medication_tracker",{op:"calendar",args:{id}});
 const plan=(result.data as Medication[]|null)?.[0];
 if(result.error||!plan?.doses.length)return new Response(null,{status:404});
 return new Response(medicationCalendar(plan.doses,new Date()),{headers:{"Cache-Control":"private, no-store","Content-Type":"text/calendar; charset=utf-8","Content-Disposition":"attachment; filename=everpaw-reminders.ics"}});
}
