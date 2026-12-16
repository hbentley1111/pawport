"use client";
import Image from "next/image";
import { useState } from "react";
import { PawPrint } from "lucide-react";
import type { Pet } from "@/lib/types";
const stock: Record<string,string> = {
 dog:"https://images.unsplash.com/photo-1552053831-71594a27632d?w=480&h=480&fit=crop&crop=faces&auto=format&q=85",
 cat:"https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=480&h=480&fit=crop&crop=faces&auto=format&q=85"
};
export function PetAvatar({pet}:{pet:Pick<Pet,"id"|"name"|"species"|"photo_id">}) {
 const [failed,setFailed]=useState<string|null>(null);
 const [stockFailed,setStockFailed]=useState<string|null>(null);
 const placeholder=pet.species.toLowerCase()==="dog" && pet.name.trim().toLowerCase()==="bella" ? "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=480&h=480&fit=crop&crop=faces&auto=format&q=85" : stock[pet.species.toLowerCase()];
 const actual=pet.photo_id && failed!==pet.photo_id;
 return <div className={`companion-avatar avatar-${pet.species.toLowerCase()}`}>
 {actual ? <Image unoptimized fill sizes="240px" src={`/pets/${pet.id}/photo?v=${pet.photo_id}`} alt={`${pet.name}’s profile photo`} onError={()=>setFailed(pet.photo_id!)}/>
 : placeholder && stockFailed!==placeholder ? <Image unoptimized fill sizes="240px" src={placeholder} referrerPolicy="no-referrer" alt={`Illustrative ${pet.species.toLowerCase()} photo, not the actual pet`} onError={()=>setStockFailed(placeholder)}/>
 : <PawPrint size={36} strokeWidth={1.5} aria-label="Pet photo unavailable"/>}
 </div>;
}
