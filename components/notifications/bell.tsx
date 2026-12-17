"use client";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
export function NotificationBell() {
  const [meds,setMeds]=useState(0);
  const [dismissed,setDismissed]=useState(0);
  const [count, setCount] = useState<number | null>(null),
    path = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    let request = 0;
    const refresh = async () => {
      const id = ++request;
      try {
        const r = await fetch("/api/notifications/count", {
            cache: "no-store",
            signal: controller.signal,
          }),
          data = await r.json();
        if (!controller.signal.aborted && id === request)
          {
            setCount(r.ok ? data.count : null);
            const due=r.ok?Number(data.medications??0):0;
            setMeds(due);
            if(!due)setDismissed(0);
          }
      } catch {
        if (!controller.signal.aborted && id === request) setCount(null);
      }
    };
    void refresh();
    const timer=process.env.NEXT_PUBLIC_SUPABASE_URL==="https://pmkqdzbjvotawouzgzjl.supabase.co"?window.setInterval(()=>{if(!document.hidden)void refresh();},60000):undefined;
    window.addEventListener("focus", refresh);
    window.addEventListener("pawport:notifications-updated", refresh);
    return () => {
      window.clearInterval(timer);
      controller.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pawport:notifications-updated", refresh);
    };
  }, [path]);
  return (
    <>
    {meds>0&&meds!==dismissed&&path!=="/care/medications"&&<div role="status" style={{position:"fixed",top:"calc(82px + env(safe-area-inset-top))",right:12,maxWidth:"calc(100vw - 24px)",background:"#102941",border:"1px solid #4da6bb",borderRadius:14,padding:"6px 12px",display:"flex",alignItems:"center",gap:8,zIndex:60,boxShadow:"0 8px 24px #0006"}}>
    <Link href="/care/medications" style={{color:"#9beeff",fontSize:15,display:"flex",alignItems:"center",minHeight:44}}>Medication reminders · {meds} unlogged</Link>
    <button aria-label="Dismiss medication banner" style={{color:"white",background:"transparent",border:0,width:44,height:44,fontSize:20}} onClick={()=>setDismissed(meds)}>×</button></div>}
    <Link
      href="/notifications"
      className="notification-bell"
      aria-label={`Notifications${count ? `, ${count} unread` : ""}`}
    >
      <Bell size={21} aria-hidden="true" />
      {count !== null && count > 0 && (
        <span aria-hidden="true">{count > 9 ? "9+" : count}</span>
      )}
    </Link></>
  );
}
