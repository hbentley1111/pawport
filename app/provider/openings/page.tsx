import {OpeningSchedule} from "@/components/opening-schedule";

import {notFound} from "next/navigation";
import {z} from "zod";
import {ownerSession} from "@/lib/pet-data";
import {linkedDemo,availableTimes,type Site,type Offer} from "@/lib/linked-demo";

import {MarketRefresh} from "@/components/market-refresh";

import {ProviderFrame} from "@/components/provider-dashboard/frame";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
async function snapshot(request?:string){
 const {db}=await ownerSession();
 const [a,b]=await Promise.all([db.rpc("linked_demo_list",{p_view:"sites"}),db.rpc("linked_demo_list",{p_view:"provider",p_request:request??null})]);
 return {sites:(a.data??[]) as Site[],offers:(b.data??[]) as Offer[],failed:!!(a.error||b.error),times:availableTimes(Date.now())};
}
export default async function ProviderOpenings({searchParams}:{searchParams:Promise<{request?:string;notice?:string}>}){
 if(!linkedDemo)notFound();
 const {request,notice}=await searchParams;
 if(request!==undefined&&!z.uuid().safeParse(request).success)notFound();
 const {sites,offers,failed,times}=await snapshot(request);
 return <ProviderFrame><MarketRefresh delay={30000} repeat/><OpeningSchedule {...{sites,offers,failed,times,request,notice}}/></ProviderFrame>;
}
