"use client";
import { useState } from "react";
import { vaccinationApproval } from "@/lib/inbox-review-validation";
import { parseFictionalWellness } from "@/lib/fictional-wellness-parser";
import { lunaFixtureText } from "@/lib/luna-fictional-fixture";
const document = parseFictionalWellness(lunaFixtureText);
const initial = document.vaccinations.map(record=>({...record,selected:true}));
export function InboxBetaReview({save}:{save:(input:unknown)=>Promise<{ok:boolean;message:string}>}){
 const [rows,setRows]=useState(initial);
 const [confirmed,setConfirmed]=useState(false);
 const [reviewed,setReviewed]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const selected=rows.filter(r=>r.selected);
 const validation=vaccinationApproval.safeParse({confirmed,records:selected});
 const valid=validation.success;
 return <article className="routine-card"><p className="eyebrow">FICTIONAL BETA PREVIEW</p><h3>Sample vaccination review</h3><p>{document.clinic} · {document.petName}</p><p className="muted">Parsed from a fictional text sample. No quarantined attachment has been opened or scanned.</p>
 <label><input type="checkbox" style={{width:20,height:20,accentColor:"#2563eb",verticalAlign:"middle"}} checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setReviewed(false);}}/> I confirm this fictional record belongs to Luna.</label>
 {rows.map((r,i)=><section key={i} className="routine-card"><label><input type="checkbox" style={{width:20,height:20,accentColor:"#2563eb",verticalAlign:"middle"}} checked={r.selected} onChange={e=>{setRows(old=>old.map((v,j)=>j===i?{...v,selected:e.target.checked}:v));setReviewed(false);}}/> Include vaccination</label><p className="muted">Original source: {r.evidence}</p>
 {(["name","date","due"] as const).map(field=><label key={field} style={{display:"block",marginTop:8}}>{field==="name"?"Vaccination":field==="date"?"Administered":"Next due"}<input style={{display:"block",maxWidth:"100%",width:"100%",minWidth:0,boxSizing:"border-box",background:"#101c2b",border:"1px solid #304359",borderRadius:10,color:"#eaf2ff",colorScheme:"dark",minHeight:44,padding:"8px 12px"}} type={field==="name"?"text":"date"} value={r[field]} onChange={e=>{setRows(old=>old.map((v,j)=>j===i?{...v,[field]:e.target.value}:v));setReviewed(false);}}/></label>)}</section>)}
 <button type="button" className="button" disabled={busy||reviewed||!confirmed||!valid} onClick={async()=>{setBusy(true);try{const result=await save({confirmed,records:selected});setMessage(result.message);setReviewed(result.ok);}catch{setMessage("Unable to save review. Try again.");}finally{setBusy(false);}}}>Save fictional approval of {selected.length} records</button>
 {confirmed&&!validation.success&&<p role="status">{validation.error.issues[0]?.message}</p>}
 {message&&<p role="status">{message}</p>}
 <p className="muted">Only fictional approvals are saved. No medical records are created.</p></article>;
}
