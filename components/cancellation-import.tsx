"use client";
import {useState} from "react";
import {cancellationExample,parseCancellation} from "@/lib/cancellation-email";
import {slotLabel,type Site} from "@/lib/linked-demo";
import {changeBooking} from "@/app/openings/linked-actions";

export function CancellationImport({sites,times}:{sites:Site[];times:string[]}){
 const [body,setBody]=useState("");
 const [checked,setChecked]=useState(false);
 if(!times.length)return null;
 const sample=cancellationExample(times[Math.min(4,times.length-1)]);
 const draft=checked?parseCancellation(body,times):null;
 return <details className="op-panel">
 <summary>Import a cancellation email</summary>
 <p className="op-note">Paste only the opening details below. Use Eastern time, a 15-minute interval and a time in the next three days. Leave out customer details.</p>
 <textarea aria-label="Cancellation details" maxLength={1500} rows={5} value={body} placeholder={sample} onChange={e=>{setBody(e.target.value);setChecked(false)}} style={{width:"100%",background:"#091523",border:"1px solid #52687f",color:"#edf6ff",borderRadius:10,padding:12,fontSize:16,marginBlock:12}}/>
 <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
 <button className="button secondary" type="button" onClick={()=>{setBody(sample);setChecked(false)}}>Use example</button>
 <button className="button" type="button" onClick={()=>setChecked(true)}>Review details</button></div>
 {checked&&!draft&&<p role="alert">Check the four lines against the example. Choose an available start between 8 AM and 6:45 PM ET.</p>}
 {draft&&<form action={changeBooking} className="op-publish" style={{marginTop:16}}>
 <input type="hidden" name="action" value="publish"/>
 {Object.entries(draft).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
 <label>Location<select required name="id">{sites.map(s=><option key={s.id} value={s.id}>{s.provider} · {s.zip}</option>)}</select></label>
 <p role="status">{draft.service} · {slotLabel(draft.starts)} · ${draft.price} · {draft.discount}% off</p>
 <button className="button">Publish reviewed opening</button>
 </form>}
 </details>;
}
