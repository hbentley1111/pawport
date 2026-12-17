import {notFound} from "next/navigation";
import {linkedDemo} from "@/lib/linked-demo";
import {ownerSession} from "@/lib/pet-data";
import {Deals} from "@/components/promotions";
import {AppFrame} from "@/components/app-frame";
import {eligible,type Pref} from "@/lib/promo-feed";
import {miles,radii} from "@/lib/opening-search";
export default async function Page({searchParams}:{searchParams:Promise<{zip?:string;radius?:string;notice?:string}>}){
 if(!linkedDemo)notFound();
 const q=await searchParams;
 const {db}=await ownerSession();
 const [deals,settings,pets]=await Promise.all([db.rpc("demo_promotions",{op:"browse"}),db.rpc("demo_promotions",{op:"preferences"}),db.from("pets").select("id,name").order("name")]);
 const pref:Pref=settings.data??{};
 const zip=q.zip??pref.zip??"28027",radius=Number(q.radius??pref.radius??10);
 const valid=radii.includes(radius)&&miles(zip,zip)!==null;
 return <AppFrame><Deals zip={zip} radius={radius} pref={pref} offers={valid?eligible(deals.data??[],zip,radius):[]} pets={pets.data??[]} notice={settings.error||deals.error||pets.error?"error":valid?q.notice:"invalid"}/></AppFrame>;
}
