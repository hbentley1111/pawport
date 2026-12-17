import { FictionalRecordRequest } from "@/components/fictional-record-request";
import { reviewFixture } from "@/lib/inbox-quality";
import { compareInboxIdentity } from "@/lib/inbox-identity";
import { parseFictionalWellness } from "@/lib/fictional-wellness-parser";
import { lunaFixtureText } from "@/lib/luna-fictional-fixture";
import { vaccinationApproval } from "@/lib/inbox-review-validation";
import { InboxBetaReview } from "@/components/inbox-beta-review";
import { InboxAddress } from "@/components/inbox-address";
import { notFound } from "next/navigation";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { ownedPet } from "@/lib/pet-data";
import { AppFrame } from "@/components/app-frame";
import { Mail, ShieldCheck, FileText } from "lucide-react";
function fixtureIdentity(){const d=parseFictionalWellness(lunaFixtureText);return {name:d.petName,species:d.species,breed:d.breed,birthDate:d.birthDate,microchip:d.microchip};}
export const dynamic = "force-dynamic";
export default async function Inbox({params}:{params:Promise<{petId:string}>}) {
 if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) notFound();
 const {petId}=await params;
 const {db,pet}=await ownedPet(petId);
 const [alias,items]=await Promise.all([db.from("pet_email_aliases").select("public_alias").eq("pet_id",petId).maybeSingle(),db.from("inbound_emails").select("id,sender,subject,body,status,simulated,received_at").eq("pet_id",petId).order("received_at",{ascending:false}).limit(50)]);
 async function generate(){ "use server"; if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) notFound(); const {db}=await ownedPet(petId); const {error}=await db.from("pet_email_aliases").insert({pet_id:petId}); if(error && error.code!=="23505") throw new Error("Unable to create inbox"); revalidatePath(`/pets/${petId}/inbox`); }
 async function simulate(){ "use server"; if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) notFound(); const {db,pet}=await ownedPet(petId); if(process.env.EVERPAW_INBOX_SIMULATION!=="true") throw new Error("Simulation disabled"); const {error}=await db.from("inbound_emails").insert({pet_id:petId,message_key:"sample-wellness-v1",sender:"clinic@example.invalid",subject:"Sample wellness record",body:`SIMULATED ONLY — sample wellness correspondence for ${pet.name}. No medical information has been verified.`}); if(error && error.code!=="23505") throw new Error("Unable to import sample"); revalidatePath(`/pets/${petId}/inbox`); }
 async function review(form:FormData){ "use server"; if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) notFound(); const {db}=await ownedPet(petId); const status=form.get("status"); if(status!=="approved"&&status!=="dismissed") throw new Error("Invalid review"); const {error}=await db.from("inbound_emails").update({status}).eq("id",String(form.get("id"))).eq("pet_id",petId).eq("simulated",true).eq("status","review_required"); if(error) throw new Error("Unable to review"); revalidatePath(`/pets/${petId}/inbox`); }
 const attachments=items.data?.length?await db.from("inbox_attachments").select("id,email_id,filename,byte_size").in("email_id",items.data.map(i=>i.id)):null;
 const extracted=await db.from("inbox_extractions").select("id,email_id,identity_status,review_status").in("email_id",items.data?.map(i=>i.id) || []);
 async function reviewExtraction(form:FormData){ "use server"; if(!(process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co")) notFound(); const {db}=await ownedPet(petId); const status=form.get("status"); if(status!=="rejected")throw new Error("Invalid decision"); const email=await db.from("inbound_emails").select("id").eq("pet_id",petId).eq("id",String(form.get("email"))).single(); if(email.error)throw new Error("Record unavailable"); const result=await db.from("inbox_extractions").update({review_status:status}).eq("id",String(form.get("extraction"))).eq("email_id",email.data.id).eq("review_status","pending").select("id").single(); if(result.error)throw new Error("Review not permitted"); revalidatePath(`/pets/${petId}/inbox`); }
 const betaEnabled=petId==="64297876-f0c5-4f72-98fd-f58f8b7b960d"&&process.env.EVERPAW_INBOX_SIMULATION==="true";
 const preview=betaEnabled?reviewFixture({name:pet.name,species:pet.species,breed:pet.breed,birthDate:pet.birth_date,microchip:pet.microchip}):null;
 const identity=preview?.identity;
 const beta=betaEnabled?await db.from("inbox_beta_approvals").select("records,approved_at").eq("pet_id",petId).maybeSingle():null;
 const rehearsal=beta?.data?await db.rpc("luna_rehearsal",{p_confirm:false}):null;
 const rehearsedRows=rehearsal?.data?.status==="simulated"?vaccinationApproval.safeParse({confirmed:true,records:rehearsal.data.records}):null;
 async function rehearse(form:FormData){
 "use server";
 if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co"||process.env.EVERPAW_INBOX_SIMULATION!=="true"||petId!=="64297876-f0c5-4f72-98fd-f58f8b7b960d")notFound();
 if(form.get("confirm")!=="yes")return;
 const {db}=await ownedPet(petId);
 const result=await db.rpc("luna_rehearsal",{p_confirm:true});
 if(result.error)throw new Error("Unable to run the fictional import");
 revalidatePath(`/pets/${petId}/inbox`);
 }
 async function saveBeta(input:unknown){
 "use server";
 if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="https://pmkqdzbjvotawouzgzjl.supabase.co"||process.env.EVERPAW_INBOX_SIMULATION!=="true"||petId!=="64297876-f0c5-4f72-98fd-f58f8b7b960d") notFound();
 const {db,pet}=await ownedPet(petId);
 const identity=compareInboxIdentity(fixtureIdentity(),{name:pet.name,species:pet.species,breed:pet.breed,birthDate:pet.birth_date,microchip:pet.microchip});
 if(identity.status==="mismatch")return {ok:false,message:"Pet identity conflict"};
 const parsed=vaccinationApproval.safeParse(input);
 if(!parsed.success) return {ok:false,message:"Invalid review"};
 const {error}=await db.from("inbox_beta_approvals").insert({pet_id:petId,records:parsed.data.records});
 if(error&&error.code!=="23505")return {ok:false,message:"Unable to save review"};
 revalidatePath(`/pets/${petId}/inbox`);
 return {ok:true,message:error?"A review already exists.":"Fictional review saved."};
 }
 const live=process.env.EVERPAW_GRAPH_IMPORT_ENABLED==="true" && process.env.EVERPAW_GRAPH_ENABLED==="true" && process.env.MICROSOFT_RECORDS_MAILBOX==="records@everpawhealthid.com";
 const unavailable=!!(alias.error||items.error);
 return <AppFrame><main className="care-page ep-inbox"><Link href={`/pets/${petId}/records`} className="document-link">← Health records</Link><header className="care-heading"><div><p className="eyebrow">EVERPAW SMART INBOX</p><h1>{pet.name}’s inbox</h1><p className="muted">Veterinary correspondence, ready for your review.</p></div></header>{unavailable?<section className="account-card"><h2>Inbox not configured</h2><p>The development database migration must be installed before using this feature.</p></section>:<><section className="account-card"><Mail size={28}/><h2>Personal records address</h2>{alias.data?<><InboxAddress address={live?`records+${alias.data.public_alias}@everpawhealthid.com`:`records+${alias.data.public_alias}@records.example.invalid`}/><p className="muted">{live?"Beta address: send fictional test records only. Imports require manual synchronization.":"Test address only. Live email delivery is not connected."}</p></>:<form action={generate}><button className="button">{live?"Create beta address":"Create test address"}</button></form>}<p><ShieldCheck size={16}/> Only your household owner can access this inbox.</p></section><section className="account-card"><h2>Incoming records</h2>{process.env.EVERPAW_INBOX_SIMULATION==="true"&&<form action={simulate}><button className="button secondary">Import sample email</button></form>}{!items.data?.length&&<p className="muted">No messages yet.</p>}{items.data?.map(item=><article key={item.id} className="routine-card"><FileText size={24}/><h3>{item.subject}</h3><p>{item.sender}</p><p className="muted">Received: {new Date(item.received_at).toISOString().slice(0,16).replace("T"," ")} UTC</p><p>{item.body}</p><p>{item.simulated?"TEST DATA · ":""}{item.status==="review_required"?(item.simulated?"Awaiting review":"Received · Security review pending"):item.status==="approved"?"Approved":item.status==="dismissed"?"Dismissed":"Received"}</p>
 {attachments?.error?<p>Attachment details unavailable</p>:attachments?.data?.filter(a=>a.email_id===item.id).map(a=><section key={a.id} style={{overflowWrap:"anywhere"}}><strong>{a.filename}</strong> · {Math.ceil(a.byte_size/1024)} KB<p className="muted">Awaiting security screening · Preview and import locked</p></section>)}{item.simulated&&item.status==="review_required"&&<form action={review}><input type="hidden" name="id" value={item.id}/><button className="button" name="status" value="approved">Approve sample</button><button className="button secondary" name="status" value="dismissed">Dismiss</button></form>}</article>)}{betaEnabled&&<FictionalRecordRequest/>}<h2>Document review</h2>{petId==="64297876-f0c5-4f72-98fd-f58f8b7b960d"&&process.env.EVERPAW_INBOX_SIMULATION==="true"&&(beta?.error?<p>Beta approval storage unavailable.</p>:beta?.data?<article className="routine-card"><h3>Fictional review saved</h3><p>EverPaw Demo Animal Hospital · Luna</p><p>No medical records were created.</p><details><summary>View original vaccination details</summary><p>Identity: {identity?.status==="unknown"?"Owner confirmation required":identity?.status==="match"?"Matched":"Conflict detected"}</p><p>Source: isolated fictional text fixture, not the quarantined attachment.</p>{preview?.warnings.map(w=><p key={w} className="muted">{w}</p>)}{preview?.document.vaccinations.map((v,i)=><section key={i}><p>{v.name} · {v.date} · Due {v.due}</p><p className="muted">Page {preview?.evidence[i].pages.join(", ")} · {v.evidence}</p></section>)}</details>{vaccinationApproval.safeParse({confirmed:true,records:beta.data.records}).success? (beta.data.records as {name:string;date:string;due:string}[]).map((record,i)=><section className="routine-card" key={i}><h3>{record.name}</h3><p>Administered: {record.date}</p><p>Next due: {record.due}</p></section>):<p>Saved review has an unsupported format.</p>}
 <section className="ep-request">
 <h3>Practice import</h3>
 <p className="muted">Fictional records only. This keeps Luna’s medical history unchanged and sends no reminders.</p>
 {rehearsal?.error?<p>Practice import unavailable. Try again later.</p>:
 rehearsedRows?.success?<div role="status"><strong>Practice import complete</strong>
 <p>Sample care schedule</p>
 <ul>{rehearsedRows.data.records.map(row=><li key={row.name}>{row.name} · Due <time dateTime={row.due}>{row.due}</time></li>)}</ul>
 </div>:rehearsal?.data?.status==="confirmation_required"?
 <form action={rehearse}><label><input type="checkbox" name="confirm" value="yes" required/>I confirm these fictional records belong to Luna.</label>
 <button type="submit" className="button">Run practice import</button></form>:
 <p>Check the saved values and Luna’s identity before continuing. No changes were made.</p>}
 </section></article>:(identity?.status==="mismatch"?<p>Document identity conflict: {identity.conflicts.join(", ")}. Approval blocked.</p>:<InboxBetaReview save={saveBeta}/>))}{extracted.error?<p>Document review unavailable.</p>:!extracted.data?.length?<p className="muted">No incoming attachments have been processed into medical records.</p>:extracted.data.map(x=><article className="routine-card" key={x.id}><h3>Extracted record</h3><p>{x.identity_status==="match"?"Identity matched":x.identity_status==="mismatch"?"Identity conflict":"Identity confirmation required"} · {x.review_status==="accepted"?"Previously accepted":x.review_status==="rejected"?"Rejected":"Awaiting review"}</p><p>Import locked pending security screening.</p>{x.review_status==="pending"&&<form action={reviewExtraction}><input type="hidden" name="email" value={x.email_id}/><input type="hidden" name="extraction" value={x.id}/><button className="button secondary" name="status" value="rejected">Reject extraction</button></form>}</article>)}<p className="muted">Review decisions do not yet change medical records.</p></section></>}</main></AppFrame>;
}
