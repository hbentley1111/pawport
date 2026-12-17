import {notFound} from "next/navigation";
import {AppFrame} from "@/components/app-frame";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,scopedZip,type Offer} from "@/lib/linked-demo";
import {MarketRefresh} from "@/components/market-refresh";
import {NearbyPanel,type Watch} from "@/components/nearby-panel";
import {radii,services,categoryOf,miles,searchAreas} from "@/lib/opening-search";
export const dynamic="force-dynamic";
export default async function Nearby({searchParams}:{searchParams:Promise<{zip?:string;radius?:string;category?:string;notice?:string}>}){
 if(!linkedDemo)notFound();
 const q=await searchParams;
 const {db}=await ownerSession();
 const [areas,saved,pets]=await Promise.all([db.rpc("linked_watch",{p_action:"areas"}),db.rpc("linked_watch",{p_action:"current"}),db.from("pets").select("id,name").order("name")]);
 const watch=saved.data as Watch|null;
 const zip=scopedZip(q.zip??watch?.zip??"28027")??"";
 const radius=Number(q.radius??watch?.radius??10);
 const category=q.category??watch?.category??"All";
 const valid=!!zip&&miles(zip,zip)!==null&&radii.includes(radius)&&services.includes(category);
 const targets=valid?searchAreas(zip,radius,areas.data??[]):[];
 const slots=targets.length?await db.rpc("linked_demo_list",{p_view:"owner",p_zip:targets.join(",")}):null;
 const offers=((slots?.data??[]) as Offer[]).filter(o=>category==="All"||categoryOf(o.service)===category)
 .map(o=>({...o,distance:miles(zip,o.zip)??Infinity})).filter(o=>o.distance<=radius)
 .sort((a,b)=>a.distance-b.distance||Date.parse(a.starts)-Date.parse(b.starts));
 return <AppFrame><MarketRefresh delay={30000} repeat/><NearbyPanel zip={zip} radius={radius} category={category} notice={q.notice} watch={watch} offers={offers} pets={pets.data??[]} valid={valid} failed={!!(areas.error||saved.error||pets.error||slots?.error)}/></AppFrame>;
}
