import { timingSafeEqual, createHash } from "node:crypto";
import { importGraphInboxMetadata } from "@/lib/graph-inbox-import";
export const runtime="nodejs";
export const maxDuration=60;
export async function POST(req:Request){
  const secret=process.env.EVERPAW_GRAPH_SYNC_SECRET;
  if(process.env.EVERPAW_GRAPH_IMPORT_ENABLED!=="true" || !secret || secret.length<32 || process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co") return new Response("Disabled",{status:503});
  const hash=(s:string)=>createHash("sha256").update(s).digest();
  if(!timingSafeEqual(hash(req.headers.get("authorization")||""),hash("Bearer "+secret))) return new Response("Unauthorized",{status:401});
  try { return Response.json(await importGraphInboxMetadata(),{headers:{"Cache-Control":"no-store"}}); }
  catch { return new Response("Sync failed",{status:503}); }
}
