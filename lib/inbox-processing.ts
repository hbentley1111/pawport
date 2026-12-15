import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export function inboxAdmin() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.EVERPAW_INBOX_SERVER_KEY;
  if(url!=="https://pmkqdzbjvotawouzgzjl.supabase.co" || !key) throw new Error("Inbox development backend disabled");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export function verifyEnvelope(raw:string, timestamp:string, signature:string, secret:string, now=Date.now()) {
  if(!/^\d{10}$/.test(timestamp)||Math.abs(now/1000-Number(timestamp))>300||!/^[a-f0-9]{64}$/.test(signature)) return false;
  const expected=createHmac("sha256",secret).update(timestamp+"."+raw).digest();
  return timingSafeEqual(expected,Buffer.from(signature,"hex"));
}
export const envelope=z.object({
  recipient:z.email().max(254), messageId:z.string().min(1).max(200),
  sender:z.email().max(254),subject:z.string().max(500),body:z.string().max(30000),
  attachments:z.array(z.object({filename:z.string().min(1).max(200),mime:z.enum(["application/pdf","image/jpeg","image/png"]),base64:z.string().max(4000000)})).max(5)
});
export const extraction=z.object({petName:z.string().nullable(),microchip:z.string().nullable(),clinic:z.string().nullable(),vaccinations:z.array(z.object({name:z.string(),date:z.string().nullable(),due:z.string().nullable(),evidence:z.string()})).max(50),notes:z.string().max(10000)});
export function identityStatus(record:z.infer<typeof extraction>,pet:{name:string;microchip?:string|null}):"match"|"mismatch"|"unknown" {
  const norm=(v:string)=>v.trim().toLowerCase();
  if(record.petName&&norm(record.petName)!==norm(pet.name)) return "mismatch";
  if(record.microchip&&pet.microchip&&norm(record.microchip)!==norm(pet.microchip)) return "mismatch";
  return record.petName&&norm(record.petName)===norm(pet.name)&&record.microchip&&pet.microchip&&norm(record.microchip)===norm(pet.microchip)?"match":"unknown";
}
