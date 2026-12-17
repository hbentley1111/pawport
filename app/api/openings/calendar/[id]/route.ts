import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,type Offer} from "@/lib/linked-demo";
import {appointmentCalendar} from "@/lib/opening-calendar";
export const dynamic="force-dynamic";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!linkedDemo||!z.uuid().safeParse(id).success)return new Response(null,{status:404});
 const {db}=await ownerSession();
 const result=await db.rpc("linked_demo_list",{p_view:"calendar"});
 const offer=(result.data as Offer[]|null)?.find(o=>o.request===id&&o.state==="confirmed");
 if(result.error||!offer)return new Response(null,{status:404});
 return new Response(appointmentCalendar(offer,new Date().toISOString()),{headers:{
 "Content-Type":"text/calendar; charset=utf-8","Cache-Control":"private, no-store",
 "Content-Disposition":'attachment; filename="EverPaw-appointment.ics"',"X-Content-Type-Options":"nosniff"}});
}
