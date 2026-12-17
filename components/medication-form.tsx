"use client";
import {useState,useEffect} from "react";
import {medication} from "@/app/care/medications/actions";
export function MedicationForm({pets}:{pets:{id:string;name:string}[]}){
 const [zone,setZone]=useState("");
 const [date,setDate]=useState("");
 const [times,setTimes]=useState(1);
 useEffect(()=>{
  const now=new Date();
  const local=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  setDate(local);
  setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
 },[]);
 return <form className="op-publish" action={medication}>
 <label>Pet<select name="id" required>{pets.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
 <label>Medication name<input required maxLength={100} name="medicine" autoComplete="off"/></label>
 <label>Dose and instructions<input name="directions" maxLength={400} placeholder="As prescribed by your vet"/></label>
 <label>First day<input type="date" name="first" key={date} defaultValue={date} required/></label>
 <label>Last day (inclusive)<input type="date" name="last" required/></label>
 <label>Time zone<input required name="zone" key={zone} defaultValue={zone}/></label>
 {Array.from({length:times},(_,i)=><label key={i}>Daily time {i+1}<input type="time" name="times" required/></label>)}
 {times<4&&<button type="button" className="button secondary" onClick={()=>setTimes(times+1)}>+ Add another time</button>}
 {times>1&&<button type="button" className="button secondary" onClick={()=>setTimes(times-1)}>Remove last time</button>}
 <button className="button" name="op" value="add">Save reminders</button>
 </form>;
}
