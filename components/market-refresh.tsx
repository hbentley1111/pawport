"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function MarketRefresh({delay}:{delay:number}){
 const router=useRouter();
 useEffect(()=>{
  const refresh=()=>router.refresh();
  const timer=window.setTimeout(refresh,Math.min(delay+250,2147483000));
  window.addEventListener("focus",refresh);
  return ()=>{
   window.clearTimeout(timer);
   window.removeEventListener("focus",refresh);
  };
 },[delay,router]);
 return null;
}
