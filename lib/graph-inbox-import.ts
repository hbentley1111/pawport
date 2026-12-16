import "server-only";
import { quarantineGraphAttachments } from "@/lib/graph-inbox-quarantine";
import { createHash } from "node:crypto";
import { inboxAdmin } from "@/lib/inbox-processing";
import { petRecipientToken, readGraphInboxPage } from "@/lib/microsoft-graph-inbox";

export async function importGraphInboxMetadata() {
  if(process.env.EVERPAW_GRAPH_IMPORT_ENABLED!=="true") throw new Error("Import disabled");
  if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co") throw new Error("Test database required");
  const testAlias=process.env.EVERPAW_GRAPH_TEST_ALIAS;
  const testSubject=process.env.EVERPAW_GRAPH_TEST_SUBJECT;
  const testSender=process.env.EVERPAW_GRAPH_TEST_SENDER?.toLowerCase();
  if(!testAlias || !/^[a-z0-9][a-z0-9-]{0,23}-[0-9a-f]{16}$/.test(testAlias) || !testSubject?.startsWith("EVERPAW FICTIONAL TEST ") || !testSender) throw new Error("Explicit test allowlist required");
  if(process.env.EVERPAW_GRAPH_ATTACHMENTS_ENABLED==="true") throw new Error("Attachments disabled during metadata pilot");
  const db=inboxAdmin();
  const mailbox=process.env.MICROSOFT_RECORDS_MAILBOX;
  if(!mailbox) throw new Error("Mailbox unavailable");
  let next:string|undefined;
  let imported=0, skipped=0, pages=0, quarantined=0, attachmentFailures=0;
  do {
    const page=await readGraphInboxPage(next);
    pages++;
    for(const message of page.value){
      const token=petRecipientToken([...message.toRecipients,...message.ccRecipients,...message.bccRecipients].map(r=>r.emailAddress.address),mailbox);
      if(token!==testAlias || message.subject!==testSubject || message.from?.emailAddress.address.toLowerCase()!==testSender){skipped++;continue;}
      const alias=await db.from("pet_email_aliases").select("pet_id").eq(/^[0-9a-f-]{36}$/.test(token) && token.split("-").length===5 && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(token)?"token":"public_alias",token).maybeSingle();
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
      if(message.hasAttachments && process.env.EVERPAW_GRAPH_ATTACHMENTS_ENABLED==="true"){
        const existing=result.data ? result : await db.from("inbound_emails").select("id").eq("pet_id",alias.data.pet_id).eq("message_key",key).eq("simulated",false).single();
        if(existing.error || !existing.data) throw new Error("Imported message unavailable");
        try {
          const files=await quarantineGraphAttachments(message.id,alias.data.pet_id,existing.data.id);
          quarantined+=files.stored;
          const updated=await db.from("inbound_emails").update({body:"Attachments in private quarantine: "+files.stored+". Skipped: "+files.skipped+". No veterinary verification performed."}).eq("id",existing.data.id);
          if(updated.error) throw new Error("Status update failed");
        } catch { attachmentFailures++; }
      }
    }
    next=page["@odata.nextLink"];
  } while(next && pages<4);
  return {imported,skipped,pages,quarantined,attachmentFailures,moreAvailable:!!next};
}
