import {MedicationPanel} from "@/components/medication-panel";
import {RecordColumns} from "@/components/record-columns";
import {demoReport} from "@/lib/demo-channel-data";
import {campaignTimes} from "@/lib/promo-times";
import {Marketing,Deals} from "@/components/promotions";

import {ProviderFrame} from "@/components/provider-dashboard/frame";
import {Studio} from "@/components/provider-dashboard/studio";
import {HouseholdDashboard} from "@/components/household-dashboard";
import {demoPet,demoVaccinations} from "@/lib/demo";
import {notFound} from "next/navigation";
import {NearbyPanel} from "@/components/nearby-panel";
import {OpeningSchedule} from "@/components/opening-schedule";
import {linkedDemo,type Offer} from "@/lib/linked-demo";
import {AppFrame} from "@/components/app-frame";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function LayoutCheck({searchParams}:{searchParams:Promise<{view?:string}>}){
 if(!linkedDemo||process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="everpaw-mobile")notFound();
 const site={id:"fictional",provider:"Cuts Grooming Studio",zip:"28027"};
 const offers: (Offer&{distance:number})[]=["Grooming","Veterinary care","Boarding"].map((service,i)=>({
 ...site,id:"sample"+i,provider:[site.provider,"Concord Veterinary Clinic","Meadow Creek Pet Lodge"][i],zip:["28027","28025","28075"][i],distance:[0,4.2,8.9][i],service,
 state:"open",starts:["2026-12-22T15:30:00Z","2026-12-22T19:00:00Z","2026-12-23T13:00:00Z"][i],
 request:null,pet:null,seen:null,expires:null,cents:[8500,11000,7200][i],discount:[10,15,0][i]
 }));
 const {view}=await searchParams;
 if(view==="medications")return <AppFrame><div inert><MedicationPanel pets={[{id:"sample",name:"Luna"}]} plans={[]}/></div></AppFrame>;
 if(view==="documents")return <AppFrame><main className="setup-page records-page ep-health"><div className="records-container" inert>
 <details className="ep-trust-details"><summary>How record verification works</summary></details>
 <RecordColumns petId="fictional" count={3} documents={null}>{["FVRCP","Rabies","FeLV"].map(v=>
 <article className="health-record account-card" key={v}><div className="section-heading"><h2>{v}</h2><span>Unverified · Owner entered</span></div>
 <p className="muted">Recorded clinic: Demo Animal Wellness Center</p><div className="record-dates"><span>Administered<strong>Jun 19, 2026</strong></span><span>Next due<strong>Jun 19, 2027</strong></span></div>
 <p className="fine-print">Source: Owner entry</p><details className="record-disclosure"><summary>Request clinic verification</summary></details></article>)}</RecordColumns>
 </div></main></AppFrame>;
 const times=await campaignTimes();
 if(view==="marketing")return <ProviderFrame preview><div inert><Marketing sites={[site]} times={times} stats={[{campaign:"holiday",title:"Holiday grooming special",service:"Grooming",discount:20,radius:50,audience:"nearby",slots:3,available:1,holds:0,bookings:2,redeemed:1,sales:6800}]}/></div></ProviderFrame>;
 if(view==="deals")return <AppFrame><div inert><Deals offers={offers.map((o,i)=>({...o,starts:times[4+i],discount:[20,15,10][i],site:o.id,campaign:o.id,radius:50,audience:"nearby",past:false,unread:true,title:["Holiday grooming special","New patient visit","Weekend boarding"][i]}))} pets={[{id:"demo",name:"Cooper"}]} zip="28027" radius={50} pref={{}}/></div></AppFrame>;
 if(view==="analytics"||view==="analytics-marketing"||view==="analytics-openings")return <ProviderFrame preview><Studio examples={demoReport(process.env)} name="Cuts Grooming Studio — Demo" offers={[]} initial={3} channel={view==="analytics-marketing"?"marketing":view==="analytics-openings"?"openings":"combined"}><p>Sign in to manage your business.</p></Studio></ProviderFrame>;
 if(view?.startsWith("studio"))return <ProviderFrame preview><Studio examples={demoReport(process.env)} name="Cuts Grooming Studio — Demo" offers={offers.slice(0,1)} initial={["studio","studio-calendar","studio-customers","studio-analytics"].indexOf(view)>0?["studio","studio-calendar","studio-customers","studio-analytics"].indexOf(view):0}><p>Sign in to manage your business.</p></Studio></ProviderFrame>;
 if(view==="pets"||view==="records")return <div inert><HouseholdDashboard household="Miller family" pets={[{...demoPet,name:"Cooper"},{...demoPet,id:"sample-three",name:"Bella",breed:"Labrador Retriever"},{...demoPet,id:"sample-two",name:"Luna",species:"Cat",breed:"Domestic Shorthair"}]} vaccinations={demoVaccinations} recordsMode={view==="records"} showCareSummary={false}/></div>;
 return <AppFrame><div inert>
 {view==="provider"?<div className="services-page ep-services"><OpeningSchedule sites={[site]} offers={offers.slice(0,2).map(o=>({...o,...site}))} times={offers.map(o=>o.starts)}/></div>:
 <NearbyPanel zip="28027" radius={10} category="All" valid watch={null} offers={offers} pets={[{id:"demo",name:"Luna"}]}/>}
 </div></AppFrame>;
}
