import "server-only";
import { createHash } from "node:crypto";
import { inboxAdmin } from "@/lib/inbox-processing";
import { readGraphAttachments } from "@/lib/microsoft-graph-inbox";

export async function quarantineGraphAttachments(messageId:string,petId:string,emailId:string){
  const db=inboxAdmin();
  const key="graph:"+createHash("sha256").update(messageId).digest("hex");
  const email=await db.from("inbound_emails").select("id").eq("id",emailId).eq("pet_id",petId).eq("message_key",key).eq("simulated",false).single();
  if(email.error || !email.data) throw new Error("Message binding unavailable");
  const attachments=await readGraphAttachments(messageId);
  let stored=0, skipped=0;
  for(const a of attachments){
    const mime=a.contentType;
    if(a.isInline || a["@odata.type"]!=="#microsoft.graph.fileAttachment" || !a.contentBytes || !a.name || !mime || !["application/pdf","image/jpeg","image/png"].includes(mime)){skipped++;continue;}
    const bytes=Buffer.from(a.contentBytes,"base64");
    const magic=mime==="application/pdf"?bytes.subarray(0,5).toString()==="%PDF-":mime==="image/jpeg"?bytes.subarray(0,3).toString("hex")==="ffd8ff":bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a";
    if(!magic || !bytes.length || bytes.length>4000000 || bytes.toString("base64")!==a.contentBytes){skipped++;continue;}
    const hash=createHash("sha256").update(bytes).digest("hex");
    const path=petId+"/"+emailId+"/"+hash;
    const existing=await db.from("inbox_attachments").select("id").eq("email_id",emailId).eq("sha256",hash).maybeSingle();
    if(existing.error) throw new Error("Attachment lookup failed");
    if(existing.data){stored++;continue;}
    const upload=await db.storage.from("inbox-quarantine").upload(path,bytes,{contentType:mime,upsert:true});
    if(upload.error) throw new Error("Quarantine upload failed");
    const save=await db.from("inbox_attachments").upsert({email_id:emailId,object_path:path,filename:a.name.slice(0,200),mime_type:mime,byte_size:bytes.length,sha256:hash},{onConflict:"email_id,sha256",ignoreDuplicates:true});
    if(save.error) throw new Error("Attachment metadata failed");
    stored++;
  }
  return {stored,skipped};
}
