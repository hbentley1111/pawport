import {notFound} from "next/navigation";
import {careContext} from "@/lib/care/data";
import {linkedDemo} from "@/lib/linked-demo";
import {AppFrame} from "@/components/app-frame";
import {MarketRefresh} from "@/components/market-refresh";
import {MedicationPanel} from "@/components/medication-panel";
export default async function Medications({searchParams}:{searchParams:Promise<{notice?:string}>}){
 if(!linkedDemo)notFound();
 const {db,pets}=await careContext();
 const {data,error}=await db.rpc("medication_tracker",{op:"list"});
 return <AppFrame><MarketRefresh repeat delay={30000}/><MedicationPanel notice={(await searchParams).notice} pets={pets.map(({id,name})=>({id,name}))} plans={error?null:data}/></AppFrame>;
}
