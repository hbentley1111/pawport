"use server";
import {previewMailConfig,reviewAfterClaim} from "@/lib/booking-test-mail";
import {radii,services,searchAreas,miles} from "@/lib/opening-search";
import {revalidatePath} from "next/cache";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,providerPath,ownerPath,parseCents,scopedZip} from "@/lib/linked-demo";

export async function changeBooking(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const action=z.enum(["publish","claim","confirm","decline","read","cancel"]).parse(form.get("action"));
 const id=z.uuid().parse(form.get("id"));
 const zip=scopedZip(form.get("zip"))??"28027";
 const params=new URLSearchParams({zip,radius:String(form.get("radius")??10),category:String(form.get("category")??"All")});
 const destination=action==="claim"?ownerPath+"?"+params:action==="read"?"/notifications":providerPath;
 const args:Record<string,string|number>={p_action:action,p_id:id};
 if(action==="publish"){
  const cents=parseCents(String(form.get("price")));
  const discount=z.coerce.number().int().min(0).max(100).safeParse(form.get("discount"));
  const starts=z.iso.datetime().safeParse(form.get("starts"));
  const service=z.enum(["Grooming","Nail trim","Bath","Boarding","Veterinary care"]).safeParse(form.get("service"));
  if(!cents||!discount.success||!starts.success||!service.success)redirect(providerPath+"?notice=invalid");
  Object.assign(args,{p_cents:cents,p_discount:discount.data,p_service:service.data,p_start:starts.data});
 }
 if(action==="claim"){
  const pet=z.uuid().safeParse(form.get("pet"));
  if(!pet.success)redirect(destination+"&notice=invalid");
  args.p_pet=pet.data;
 }
 const result=await db.rpc("linked_demo_change",args);
 const outcome=!result.error&&["published","busy","held","confirmed","declined","read","cancelled"].includes(result.data)?result.data:"unavailable";
 if(action==="claim"&&outcome==="held"){
  const mail=await reviewAfterClaim(previewMailConfig(),process.env.EVERPAW_BOOKING_AUTO_TEST,id,String(args.p_pet),async()=>{
   const areas=await db.rpc("linked_watch",{p_action:"areas"});
   if(areas.error||!Array.isArray(areas.data))throw new Error("Areas unavailable");
   const rows=await db.rpc("linked_demo_list",{p_view:"owner",p_zip:areas.data.join(",")});
   if(rows.error)throw new Error("Booking lookup unavailable");
   return rows.data??[];
  },fetch);
  if(mail!=="disabled"&&mail!=="accepted")console.warn("Demo booking review unavailable",mail);
 }
 for(const path of [providerPath,ownerPath,"/notifications","/appointments"])revalidatePath(path);
 if(action==="read"&&outcome==="read")return;
 redirect(destination+(action==="claim"?"&":"?")+"notice="+outcome);
}

export async function watchOpenings(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const action=z.enum(["save","stop","seen"]).parse(form.get("action"));
 const zip=scopedZip(form.get("zip"));
 const radius=Number(form.get("radius"));
 const category=String(form.get("category"));
 const args:Record<string,unknown>={p_action:action};
 if(action==="save"){
  if(!zip||miles(zip,zip)===null||!radii.includes(radius)||!services.includes(category))redirect(ownerPath+"?notice=invalid");
  const areas=await db.rpc("linked_watch",{p_action:"areas"});
  if(areas.error||!Array.isArray(areas.data))redirect(ownerPath+"?notice=unavailable");
  Object.assign(args,{p_zip:zip,p_radius:radius,p_category:category,p_targets:searchAreas(zip,radius,areas.data)});
 }
 const result=await db.rpc("linked_watch",args);
 revalidatePath(ownerPath);revalidatePath("/notifications");
 if(result.error||!result.data)redirect(ownerPath+"?notice=unavailable");
 if(action==="seen")redirect("/notifications");
 redirect(ownerPath+"?notice="+(action==="save"?"watching":"stopped"));
}
