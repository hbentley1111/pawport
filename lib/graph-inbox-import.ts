import "server-only";
import { createHash } from "node:crypto";
import { inboxAdmin } from "@/lib/inbox-processing";
import { petRecipientToken, readGraphInboxPage } from "@/lib/microsoft-graph-inbox";

export async function importGraphInboxMetadata() {
  if(process.env.EVERPAW_GRAPH_IMPORT_ENABLED!=="true") throw new Error("Import disabled");
  const db=inboxAdmin();
  const mailbox=process.env.MICROSOFT_RECORDS_MAILBOX;
  if(!mailbox) throw new Error("Mailbox unavailable");
  let next:string|undefined;
  let imported=0, skipped=0, pages=0;
  do {
    const page=await readGraphInboxPage(next);
    pages++;
    for(const message of page.value){
      const token=petRecipientToken(message.toRecipients.map(r=>r.emailAddress.address),mailbox);
      if(!token || !message.from?.emailAddress.address){skipped++;continue;}
      const alias=await db.from("pet_email_aliases").select("pet_id").eq("token",token).maybeSingle();
      if(alias.error) throw new Error("Alias lookup failed");
      if(!alias.data){skipped++;continue;}
      const key="graph:"+createHash("sha256").update(message.id).digest("hex");
      const received=new Date(message.receivedDateTime);
      if(!Number.isFinite(received.getTime())){skipped++;continue;}
      const result=await db.from("inbound_emails").upsert({
        pet_id:alias.data.pet_id,message_key:key,sender:message.from.emailAddress.address.slice(0,254),
        subject:(message.subject||"(No subject)").slice(0,500),
        body:message.hasAttachments?"Email received. Attachments have not been imported or scanned.":"Email received. Message body has not been imported.",
        simulated:false,status:"review_required",received_at:received.toISOString()
      },{onConflict:"pet_id,message_key",ignoreDuplicates:true}).select("id").maybeSingle();
      if(result.error) throw new Error("Inbox import failed");
      if(result.data) imported++; else skipped++;
    }
    next=page["@odata.nextLink"];
  } while(next && pages<4);
  return {imported,skipped,pages,moreAvailable:!!next};
}
