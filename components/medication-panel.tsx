import Link from "next/link";
import {Pill} from "lucide-react";
import {MedicationForm} from "./medication-form";
import {medication} from "@/app/care/medications/actions";
import {doseTime,type Medication} from "@/lib/medication";
const messages=new Map([["add","Medication reminders saved."],["stop","Schedule stopped. Remove any imported calendar reminders separately."],["given","Dose recorded as given."],["skipped","Dose recorded as skipped."],["stale","This dose or schedule changed. Check the history before logging again."],["invalid","Could not save. Check dates, time zone, duplicate times and overlapping schedules. Choose at least one future time."]]);
export function MedicationPanel({pets,plans,notice}:{pets:{id:string;name:string}[];plans:Medication[]|null;notice?:string}){
 const list=plans??[];
 const due=list.flatMap(p=>p.doses.filter(d=>!d.outcome).map(d=>({p,d}))).sort((a,b)=>Date.parse(b.d.due)-Date.parse(a.d.due));
 const history=list.flatMap(p=>p.doses.filter(d=>d.outcome).map(d=>({p,d}))).sort((a,b)=>Date.parse(b.d.logged!)-Date.parse(a.d.logged!));
 return <main className="op-shell">
 <Link href="/care" className="op-back">← Care</Link>
 <header className="op-heading"><p><Pill size={18}/> DAILY CARE</p><h1>Medications</h1><div>Review scheduled times and log what happened. An unlogged dose may already have been given.</div></header>
 {notice&&messages.has(notice)&&<p className="op-panel" role="status">{messages.get(notice)}</p>}
 {!plans?<p role="alert">Schedules unavailable. Refresh before logging.</p>:<>
 {!!due.length&&<section className="op-panel"><h2>Due or unlogged · {due.length}</h2>
 {due.map(({p,d})=><article key={d.id} className="routine-card"><h3>{p.pet} · {p.name}</h3><p>Scheduled {doseTime(d.due,p.zone)}</p><p>{p.instructions}</p>
 <form action={medication} style={{display:"flex",flexWrap:"wrap",gap:10,marginTop:12}}><input name="id" type="hidden" value={d.id}/><button className="button" name="op" value="given">Mark given</button><button className="button secondary" name="op" value="skipped">Mark skipped</button></form></article>)}</section>}
 {pets.length?<details className="op-panel" open={!list.length||notice==="invalid"}><summary>Add medication</summary>
 <p className="op-note">Use the schedule from your veterinarian. Choose the same start and end date for one day, or up to 365 days. Earlier times today are omitted. Times follow the selected zone, including daylight saving changes.</p>
 <MedicationForm pets={pets}/></details>:<Link className="op-back" href="/pets/new">Add a pet first</Link>}
 <h2>Upcoming doses</h2>
 {!list.some(p=>p.next)&&<p>No upcoming doses scheduled.</p>}
 <div className="op-results">{list.filter(p=>p.next||(!p.stopped&&p.doses.some(d=>!d.outcome))).sort((a,b)=>(a.next??"Z").localeCompare(b.next??"Z")).map(p=><article className="op-panel" key={p.id}>
 <h3>{p.pet} · {p.name}</h3><strong>{p.next?doseTime(p.next,p.zone):"No future doses"}</strong><p>{p.instructions}</p>
 <p className="op-note">{p.times.map(t=>t.slice(0,5)).join(" · ")} daily through {p.last} · {p.zone}</p>
 {p.next&&<a className="document-link" href={"/care/medications/calendar/"+p.id} download>Download calendar alerts</a>}
 <details><summary>Stop schedule</summary><p>This clears all remaining reminders, including unlogged doses. Logged history stays.</p><form action={medication}><input name="id" type="hidden" value={p.id}/><button className="button secondary" name="op" value="stop">Confirm stop</button></form></details>
 </article>)}</div>
 <p className="op-note">EverPaw checks for reminders about once a minute while open. For alerts with the app closed, import the calendar file and verify alerts in your calendar. Imported events are private, generic reminders and won’t sync. Remove them separately if you stop or replace this schedule.</p>
 <section className="op-panel"><h2>Dose history</h2>
 {!history.length&&<p>Given and skipped doses will appear here.</p>}
 {history.map(({p,d})=><div key={d.id}><strong>{p.pet} · {p.name} · {d.outcome}</strong><p>Scheduled {doseTime(d.due,p.zone)}</p><p className="op-note">Logged {doseTime(d.logged!,p.zone)}</p></div>)}</section>
 </>}
 </main>;
}
