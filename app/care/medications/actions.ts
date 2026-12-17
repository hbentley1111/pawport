"use server";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo} from "@/lib/linked-demo";
import {revalidatePath} from "next/cache";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
export async function medication(form:FormData){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const op=z.enum(["add","given","skipped","stop"]).parse(form.get("op"));
 const id=z.uuid().parse(form.get("id"));
 const args:Record<string,unknown>={id};
 if(op==="add"){
  for(const key of ["first","last","zone","medicine","directions"])args[key]=form.get(key);
  args.times=form.getAll("times").filter(Boolean);
 }
 const result=await db.rpc("medication_tracker",{op,args});
 for(const path of ["/care","/care/medications","/notifications"])revalidatePath(path);
 redirect("/care/medications?notice="+(result.error||!result.data?op==="add"?"invalid":"stale":op));
}
