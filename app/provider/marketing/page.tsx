import Link from "next/link";
import {campaignTimes} from "@/lib/promo-times";
import {notFound} from "next/navigation";
import {linkedDemo} from "@/lib/linked-demo";
import {ownerSession} from "@/lib/pet-data";
import {Marketing} from "@/components/promotions";
import {ProviderFrame} from "@/components/provider-dashboard/frame";
export default async function Page({searchParams}:{searchParams:Promise<{notice?:string}>}){
 if(!linkedDemo)notFound();
 const {db}=await ownerSession();
 const [sites,stats]=await Promise.all([db.rpc("linked_demo_list",{p_view:"sites"}),db.rpc("demo_promotions",{op:"stats"})]);
 return <ProviderFrame><Link className="button secondary" href="/provider/dashboard?analytics=marketing">Marketing analytics →</Link><Marketing sites={sites.data??[]} stats={stats.data??[]} times={await campaignTimes()} notice={sites.error||stats.error?"error":(await searchParams).notice}/></ProviderFrame>;
}
