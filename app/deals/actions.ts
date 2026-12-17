"use server";
import {notFound,redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,parseCents} from "@/lib/linked-demo";
import {radii,services,miles} from "@/lib/opening-search";
import {z} from "zod";
export async function promotion(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const op=z.enum(["save","off","mute","reset","seen","publish"]).parse(form.get("op"));
 const dest=op==="publish"?"/provider/marketing":"/deals";
 const args:Record<string,unknown>={};
 const radius=Number(form.get("radius"));
 if(op==="publish"||op==="save"){
  if(!radii.includes(radius))redirect(dest+"?notice=invalid");
  args.radius=radius;
 }
 if(op==="publish"||op==="mute")args.site=z.uuid().parse(form.get("site"));
 if(op==="save"){
  const zip=String(form.get("zip")),category=String(form.get("category"));
  if(miles(zip,zip)===null||!services.includes(category))redirect(dest+"?notice=invalid");
  Object.assign(args,{zip,category,nearby:form.has("nearby"),returning:form.has("returning")});
 }
 if(op==="publish"){
  const price=parseCents(String(form.get("price")));
  const times=form.getAll("times").filter(Boolean);
  const title=String(form.get("title")??"").trim();
  if(!price||title.length<3||title.length>70||!times.length||times.length>12||times.some(t=>!z.iso.datetime().safeParse(t).success))redirect(dest+"?notice=invalid");
  Object.assign(args,{price,title,times,discount:Number(form.get("discount")),audience:form.get("audience"),service:form.get("service")});
 }
 const r=await db.rpc("demo_promotions",{op,args});
 for(const path of ["/notifications","/deals","/provider/marketing","/provider/openings","/provider/dashboard"])revalidatePath(path);
 redirect(dest+"?notice="+(r.error||!r.data?"invalid":op));
}
