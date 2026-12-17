// Cache the original demo portraits with the preview. No pet or user data leaves the app.
import { mkdir, writeFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

const photos = { cat:"1514888286974-6c03e2ca1dba", dog:"1552053831-71594a27632d", bella:"1517849845537-4d257902454a" };
if(process.env.VERCEL_ENV==="preview" && process.env.VERCEL_GIT_COMMIT_REF==="everpaw-mobile" && process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co"){
 await mkdir("public/demo-pets",{recursive:true});
 await Promise.all(Object.entries(photos).map(async ([key,id])=>{
  for(const query of ["w=480&h=480&fit=crop&crop=faces&fm=jpg&q=85","w=600&fm=jpg"]){
   try{
    const response=await fetch(`https://images.unsplash.com/photo-${id}?${query}`,{signal:AbortSignal.timeout(10000)});
    if(!response.ok || !response.headers.get("content-type")?.startsWith("image/jpeg")) continue;
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes.length<1000 || bytes.length>2000000 || bytes.readUInt16BE(0)!==0xffd8) continue;
    await writeFile(`public/demo-pets/${key}.jpg`,bytes);
    console.log("Demo portrait",key,bytes.length);
    return;
   }catch{continue;}
  }
  console.warn("Missing demo portrait",key);
 }));
}
