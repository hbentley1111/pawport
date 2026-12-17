import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {PawPrint,CheckCircle2,ArrowRight,Clock3} from "lucide-react";
import {linkedDemo} from "@/lib/linked-demo";
import "./tour.css";

export const dynamic="force-dynamic";
export const metadata={title:"EverPaw | Interactive demo",robots:{index:false,follow:false}};
const steps=[
 ["Owner","Smart Inbox","Review Cooper’s vaccination","A record from Concord Veterinary Clinic matched Cooper by name and microchip ending in 7619. Review it before saving.","Save to Cooper’s records"],
 ["Owner","Health records","Cooper’s record is up to date","The Bordetella vaccination is now part of Cooper’s history. See how a groomer fills a cancellation nearby.","Switch to provider"],
 ["Provider","Smart Openings","Fill a cancellation","Cuts Grooming Studio has a free afternoon slot. Offer a discount to nearby owners who follow grooming openings.","Publish opening"],
 ["Owner","Smart Openings","A grooming spot just opened","Your saved alert matched a grooming appointment within 10 miles of 28027. Claim it for Cooper and wait for the groomer to confirm.","Claim for Cooper"],
 ["Provider","Booking request","Cooper wants this spot","The appointment is on hold for Cooper. Confirm the time to reserve it and notify his owner.","Confirm appointment"],
 ["Owner","Appointments","Cooper is booked","Cuts Grooming Studio confirmed your appointment. The time is now on your calendar and no longer available to other owners.","Restart demo"]
];
function day(offset:number){
 const date=new Date();
 date.setUTCDate(date.getUTCDate()+offset);
 return date.toLocaleDateString("en-US",{timeZone:"America/New_York",month:"short",day:"numeric",year:"numeric"});
}
export default async function Tour({searchParams}:{searchParams:Promise<{step?:string}>}){
 if(!linkedDemo||process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="everpaw-mobile")notFound();
 const n=Number((await searchParams).step);
 const i=Number.isInteger(n)&&n>=0&&n<steps.length?n:0;
 const [role,section,title,description,action]=steps[i];
 const next=(i+1)%steps.length;
 return <main className="tour">
 <header><strong><PawPrint aria-hidden/> Ever<span>Paw</span></strong><Link href="/login?mode=signin">Exit demo</Link></header>
 <div className="tour-progress"><span>{role} · {section}</span><span>Step {i+1} of 6</span></div>
 <progress max="6" value={i+1} aria-label="Demo progress"/>
 <div className="tour-grid">
 <section>
 <h1>{title}</h1><p>{description}</p>
 {i<2?<article>
 <strong>{i===0?"Vaccination certificate":"Saved vaccinations"}</strong>
 <p>Concord Veterinary Clinic</p>
 <div>Bordetella <b>{day(-2)}</b></div>
 <div>Next dose due <b>{day(363)}</b></div>
 {i===1&&<div>Rabies · current <b>Due {day(218)}</b></div>}
 </article>:<article>
 <strong>Cuts Grooming Studio</strong>
 <p>Full groom · Concord, NC 28027</p>
 <div><Clock3 size={17} aria-hidden/>{day(2)} · 2 PM ET</div>
 <div><s>$85.00</s><strong>$76.50</strong><b>Save 10%</b></div>
 <div>{["","","Ready to publish","Available","Held for Cooper","Confirmed"][i]}{i===5&&<CheckCircle2 size={18}/>}</div>
 </article>}
 <Link className="tour-action" href={"/demo?step="+next}>{action}<ArrowRight size={18}/></Link>
 {i>0&&<Link href={"/demo?step="+(i-1)}>Previous step</Link>}
 </section>
 <aside>
 {i===2?<><h2>Studio schedule</h2><p>{day(2)} · Eastern time</p><div>11 AM · Bella <b>Bath</b></div><div>2 PM <b>Open</b></div><div>4 PM · Max <b>Nail trim</b></div></>:<>
 <Image unoptimized src="/demo-pets/dog.jpg" width={480} height={480} alt="Cooper, a golden retriever"/>
 <h2>Cooper</h2><p>Golden Retriever · 4 years</p>
 {role==="Owner"&&<><div>Annual exam <b>{day(21)}</b></div><div>Grooming <b>{i===5?"Confirmed":i===3?"New match":"Alert on"}</b></div></>}
 </>}
 </aside>
 </div>
 <footer>Interactive demo · Fictional records and appointments. No messages are sent or changes saved.</footer>
 </main>;
}
