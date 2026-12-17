"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function MarketRefresh({delay,repeat=false}:{delay:number;repeat?:boolean}){
 const router=useRouter();
 useEffect(()=>{
  const refresh=()=>router.refresh();
  const tick=()=>{
   if(!repeat || !document.hidden) refresh();
  };
  const ms=Math.min(delay+250,2147483000);
  const timer=repeat ? window.setInterval(tick,Math.max(1000,ms)) : window.setTimeout(tick,ms);
  window.addEventListener("focus",refresh);
  return ()=>{
   if(repeat) window.clearInterval(timer);
   else window.clearTimeout(timer);
   window.removeEventListener("focus",refresh);
  };
 },[delay,repeat,router]);
 return null;
}
