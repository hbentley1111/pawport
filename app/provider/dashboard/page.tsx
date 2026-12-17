import {demoReport} from "@/lib/demo-channel-data";
import {Studio} from "@/components/provider-dashboard/studio";
import {linkedDemo,type Offer} from "@/lib/linked-demo";
import {MarketRefresh} from "@/components/market-refresh";
import { ownerSession } from "@/lib/pet-data";
import { providerDashboard } from "@/lib/provider-dashboard/data";
import {ProviderFrame} from "@/components/provider-dashboard/frame";
import { ProviderDashboard } from "@/components/provider-dashboard/dashboard";
export const dynamic = "force-dynamic";
export default async function Dashboard({searchParams}:{searchParams:Promise<{analytics?:string}>}) {
  const {analytics}=await searchParams;
  const channel=analytics==="marketing"||analytics==="openings"?analytics:"combined";
  const { db } = await ownerSession();
  const organizations = await providerDashboard(db);
  const ecosystemCounts = Object.fromEntries(
    await Promise.all(
      (organizations || [])
        .filter((o) => o.status === "active")
        .map(async (o) => {
          const { data } = await db.rpc("ecosystem_dashboard_summary", {
            p_org: o.id,
          });
          return [o.id, data] as const;
        }),
    ),
  );
  const business=organizations?.find(o=>o.status==="active");
  const management=organizations?<ProviderDashboard organizations={organizations} ecosystemCounts={ecosystemCounts}/>:<p role="status">Business dashboard is temporarily unavailable.</p>;
  if(!business||!linkedDemo)return <ProviderFrame>{management}</ProviderFrame>;
  const {data,error}=await db.rpc("linked_demo_list",{p_view:"provider",p_request:null});
  const [history,report]=await Promise.all([db.rpc("demo_visit_log",{p_action:"schedule"}),db.rpc("provider_channel_report")]);
  return <ProviderFrame><MarketRefresh delay={30000} repeat/><Studio examples={demoReport(process.env)} key={analytics??"overview"} report={report.error?null:report.data} initial={analytics?3:0} channel={channel} visits={history.error?null:history.data} name={organizations?.length===1?business.name:"All accessible businesses"} offers={error?null:(data??[]) as Offer[]}>{management}</Studio></ProviderFrame>;
}
