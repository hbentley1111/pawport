"use server";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo} from "@/lib/linked-demo";
import {revalidatePath} from "next/cache";
import {z} from "zod";
export async function saveVisit(previous:string,form:FormData){
 const id=z.uuid().safeParse(form.get("id"));
 const op=z.enum(["seen","check","request","paid"]).safeParse(form.get("op"));
 if(!linkedDemo||!id.success||!op.success)return "Invalid request.";
 const {db}=await ownerSession();
 const {error,data}=await db.rpc("demo_visit_log",{p_action:op.data,p_id:id.data});
 revalidatePath("/provider/dashboard");
 revalidatePath("/notifications");
 return error||data!==true?"Update unavailable. Refresh to check the visit.":"Saved";
}
