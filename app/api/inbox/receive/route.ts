import { inboxAdmin, envelope, verifyEnvelope } from "@/lib/inbox-processing";
import { createHash } from "node:crypto";
export const runtime="nodejs";
export async function POST(req:Request){
 if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) return new Response("Disabled",{status:503});
 const secret=process.env.EVERPAW_INBOX_WEBHOOK_SECRET;
 if(process.env.EVERPAW_INBOX_INGEST!=="true"||!secret||!process.env.EVERPAW_INBOX_DOMAIN) return new Response("Disabled",{status:503});
 const reader=req.body?.getReader(); if(!reader)return new Response("Invalid",{status:400});
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4000000){await reader.cancel();return new Response("Too large",{status:413});}chunks.push(value);}
 const raw=Buffer.concat(chunks).toString("utf8");
 if(!verifyEnvelope(raw,req.headers.get("x-inbox-timestamp")||"",req.headers.get("x-inbox-signature")||"",secret))return new Response("Unauthorized",{status:401});
 let parsed;try{parsed=envelope.safeParse(JSON.parse(raw));}catch{return new Response("Invalid",{status:400});}
 if(!parsed.success)return new Response("Invalid",{status:400});
 const e=parsed.data;const [local,domain,...rest]=e.recipient.toLowerCase().split("@");
 const legacy=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
 const short=/^[a-z0-9][a-z0-9-]{0,23}-[0-9a-f]{16}$/;
 const token=local.startsWith("records+")?local.slice(8):local;
 const isLegacy=legacy.test(token);
 if(rest.length||domain!==process.env.EVERPAW_INBOX_DOMAIN||(!isLegacy&&!(local.startsWith("records+")&&short.test(token))))return new Response(null,{status:202});
 const files=e.attachments.map(a=>({...a,bytes:Buffer.from(a.base64,"base64")}));
 if(files.some(a=>!a.bytes.length||a.bytes.length>4000000||a.bytes.toString("base64")!==a.base64||!(a.mime==="application/pdf"?a.bytes.subarray(0,5).toString()==="%PDF-":a.mime==="image/jpeg"?a.bytes.subarray(0,3).toString("hex")==="ffd8ff":a.bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a")))return new Response("Invalid attachment",{status:400});
 // Temporary fictional attachment pilot: fail closed for every other message.
 if(e.recipient.toLowerCase()!=="records+luna-359f126a930145ee@everpawhealthid.com" ||
 e.sender.toLowerCase()!==process.env.EVERPAW_INBOX_TEST_SENDER ||
 e.subject!=="EVERPAW FICTIONAL TEST 002" ||
 e.messageId!==process.env.EVERPAW_INBOX_TEST_MESSAGE_KEY ||
 files.length!==1 || files[0].mime!=="application/pdf" ||
 files[0].filename!=="Luna_Fictional_Veterinary_Test.pdf" ||
 createHash("sha256").update(files[0].bytes).digest("hex")!=="b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110")
 return new Response("Outside fictional pilot",{status:403});
 const db=inboxAdmin();
 const alias=await db.from("pet_email_aliases").select("pet_id").eq(isLegacy?"token":"public_alias",token).maybeSingle();
 if(alias.error)return new Response("Retry",{status:503});if(!alias.data)return new Response(null,{status:202});
 const petId=alias.data.pet_id;
 if(petId!=="64297876-f0c5-4f72-98fd-f58f8b7b960d")return new Response("Outside fictional pilot",{status:403});
 const inserted=await db.from("inbound_emails").upsert({pet_id:petId,message_key:e.messageId,sender:e.sender,subject:e.subject,body:e.body,simulated:false},{onConflict:"pet_id,message_key",ignoreDuplicates:true}).select("id").maybeSingle();
 if(inserted.error)return new Response("Retry",{status:503});
 const existing=inserted.data?inserted:await db.from("inbound_emails").select("id").eq("pet_id",petId).eq("message_key",e.messageId).eq("simulated",false).single();
 if(existing.error||!existing.data)return new Response("Retry",{status:503});
 const id=existing.data.id;
 for(const a of files){const hash=createHash("sha256").update(a.bytes).digest("hex");const path=petId+"/"+id+"/"+hash;
 const upload=await db.storage.from("inbox-quarantine").upload(path,a.bytes,{contentType:a.mime,upsert:true});if(upload.error)return new Response("Retry",{status:503});
 const saved=await db.from("inbox_attachments").upsert({email_id:id,object_path:path,filename:a.filename,mime_type:a.mime,byte_size:a.bytes.length,sha256:hash},{onConflict:"email_id,sha256",ignoreDuplicates:true});if(saved.error)return new Response("Retry",{status:503});}
 // Do not queue unscanned attachments for extraction.
 return new Response(null,{status:202});
}
