import {promoFeed} from "@/lib/promo-feed";
import {linkedDemo,type Offer} from "@/lib/linked-demo";
import { NextResponse } from "next/server";
import { createClient, configured } from "@/lib/supabase/server";
import { demoNotifications } from "@/lib/notifications/data";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!configured())
    return NextResponse.json({ error: "Sign in." }, { status: 401, headers });
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Sign in." }, { status: 401, headers });
  const r = await db.rpc("my_notification_count", {
    p_demo: demoNotifications(),
  });
  let extra=0,medications=0;
  if(linkedDemo){
    const [updates,matches]=await Promise.all(["updates","matches"].map(p_view=>db.rpc("linked_demo_list",{p_view})));
    const med=await db.rpc("medication_tracker",{op:"count"});
    medications=Number(med.data?.count??0);
    const requests=await db.rpc("demo_visit_log",{p_action:"inbox"});
    extra=(await promoFeed(db)).filter(o=>o.unread).length+((requests.data??[]) as {seen:boolean}[]).filter(v=>!v.seen).length+([...(updates.data??[]),...(matches.data??[])] as Offer[]).filter(row=>!row.seen).length;
  }
  return NextResponse.json(
    r.error
      ? { error: "Notifications unavailable." }
      : { count: Number(r.data)+extra+medications,medications },
    { status: r.error ? 503 : 200, headers },
  );
}
