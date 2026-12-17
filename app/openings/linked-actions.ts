"use server";
import {revalidatePath} from "next/cache";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,providerPath,ownerPath,parseCents,scopedZip} from "@/lib/linked-demo";

export async function changeBooking(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const action=z.enum(["publish","claim","confirm","decline","read"]).parse(form.get("action"));
 const id=z.uuid().parse(form.get("id"));
 const zip=scopedZip(form.get("zip"))??"28027";
 const destination=action==="claim"?ownerPath+"?zip="+zip:action==="read"?"/notifications":providerPath;
 const args:Record<string,string|number>={p_action:action,p_id:id};
 if(action==="publish"){
  const cents=parseCents(String(form.get("price")));
  const discount=z.coerce.number().int().min(0).max(100).safeParse(form.get("discount"));
  const starts=z.iso.datetime().safeParse(form.get("starts"));
  const service=z.enum(["Grooming","Nail trim","Bath"]).safeParse(form.get("service"));
  if(!cents||!discount.success||!starts.success||!service.success)redirect(providerPath+"?notice=invalid");
  Object.assign(args,{p_cents:cents,p_discount:discount.data,p_service:service.data,p_start:starts.data});
 }
 if(action==="claim"){
  const pet=z.uuid().safeParse(form.get("pet"));
  if(!pet.success)redirect(destination+"&notice=invalid");
  args.p_pet=pet.data;
 }
 const result=await db.rpc("linked_demo_change",args);
 const outcome=!result.error&&["published","busy","held","confirmed","declined","read"].includes(result.data)?result.data:"unavailable";
 for(const path of [providerPath,ownerPath,"/notifications","/appointments"])revalidatePath(path);
 if(action==="read"&&outcome==="read")return;
 redirect(destination+(action==="claim"?"&":"?")+"notice="+outcome);
}
