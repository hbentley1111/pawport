import {notFound} from "next/navigation";
import {linkedDemo,availableTimes} from "@/lib/linked-demo";
import {ownerSession} from "@/lib/pet-data";
import {Marketing} from "@/components/promotions";
import {ProviderFrame} from "@/components/provider-dashboard/frame";
export default async function Page({searchParams}:{searchParams:Promise<{notice?:string}>}){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const [sites,stats]=await Promise.all([db.rpc("linked_demo_list",{p_view:"sites"}),db.rpc("demo_promotions",{op:"stats"})]);
 return <ProviderFrame><Marketing sites={sites.data??[]} stats={stats.data??[]} times={availableTimes(Date.now())} notice={sites.error||stats.error?"error":(await searchParams).notice}/></ProviderFrame>;
}
