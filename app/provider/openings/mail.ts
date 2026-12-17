"use server";
import {redirect,notFound} from "next/navigation";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,providerPath,type Offer} from "@/lib/linked-demo";
import {sendTestReview,previewMailConfig} from "@/lib/booking-test-mail";
export async function sendBookingTest(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const id=z.uuid().safeParse(form.get("request"));
 if(!id.success)redirect(providerPath+"?notice=unavailable");
 const r=await db.rpc("linked_demo_list",{p_view:"provider",p_request:id.data});
 const offer=(r.data as Offer[]|null)?.[0];
 if(r.error||!offer||offer.request!==id.data)redirect(providerPath+"?notice=unavailable");
 const status=await sendTestReview(previewMailConfig(),offer,fetch,Date.now());
 redirect(providerPath+"?notice="+status);
}
