"use client";
import {useState} from "react";
import {categories,previewRequest,type Category} from "@/lib/fictional-record-request";

export function FictionalRecordRequest(){
 const [selected,setSelected]=useState<Category[]>([]);
 const [authorized,setAuthorized]=useState(false);
 const [confirmed,setConfirmed]=useState(false);
 const full=selected.includes(categories[0]);
 const draft=confirmed&&authorized&&selected.length?previewRequest(selected,authorized):null;
 function toggle(item:Category){
  setAuthorized(false);
  setSelected(previous=>previous.includes(item)?previous.filter(value=>value!==item):
    item===categories[0]?[item]:[...previous,item]);
 }
 return <details className="routine-card ep-request">
  <summary>Request records from my vet</summary>
  <p className="muted">Fictional preview only. Nothing will be sent or saved.</p>
  <h3>Luna · EverPaw Demo Animal Hospital</h3>
  <label><input type="checkbox" checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setAuthorized(false);}}/> I confirm the demo clinic address is clinic@example.invalid.</label>
  <fieldset><legend>Which records do you need?</legend>
   {categories.map(item=><label key={item}><input type="checkbox" checked={selected.includes(item)} disabled={full&&item!==categories[0]} onChange={()=>toggle(item)}/>{item}</label>)}
  </fieldset>
  <label><input type="checkbox" checked={authorized} disabled={!confirmed||!selected.length} onChange={e=>setAuthorized(e.target.checked)}/> I authorize the simulated release of these records for Luna.</label>
  <div aria-live="polite">{draft?<section><h3>Email preview</h3><p>{draft.recipient}</p><strong>{draft.subject}</strong><p style={{whiteSpace:"pre-line"}}>{draft.body}</p></section>:<p>Confirm the clinic, choose records and authorize the request to preview your email.</p>}</div>
  <button className="button secondary" type="button" onClick={()=>{setConfirmed(false);setAuthorized(false);setSelected([]);}}>Clear draft</button>
 </details>;
}
