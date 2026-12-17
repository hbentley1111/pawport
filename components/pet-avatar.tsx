"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Camera } from "lucide-react";
import { linkedDemo } from "@/lib/linked-demo";
import type { Pet } from "@/lib/types";

export function PetAvatar({pet, editable=false}:{pet:Pick<Pet,"id"|"name"|"species"|"photo_id">; editable?:boolean}) {
 const [failed,setFailed]=useState<string|null>(null);
 const [missing,setMissing]=useState<string|null>(null);
 const species=pet.species.toLowerCase();
 const stock=linkedDemo && !pet.photo_id
  ? species==="cat" ? "cat" : species==="dog" ? (pet.name.trim().toLowerCase()==="bella" ? "bella" : "dog") : null
  : null;
 const actual=pet.photo_id && failed!==pet.photo_id;
 const placeholder=<span style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,color:"#a9c9df",fontSize:10,lineHeight:1.2,textAlign:"center"}}><Camera size={26} strokeWidth={1.5} aria-hidden="true"/><span>{pet.photo_id?"Photo unavailable":"Add photo"}</span></span>;
 const fallback=stock && missing!==stock ? <Image unoptimized fill sizes="240px" src={`/demo-pets/${stock}.jpg`} alt={`Sample ${species} photo for ${pet.name}`} onError={()=>setMissing(stock)}/> : placeholder;
 return <div className={`companion-avatar avatar-${pet.species.toLowerCase()}`} style={!actual?{background:"#15283b",display:"flex",alignItems:"center",justifyContent:"center"}:undefined}>
 {actual ? <Image unoptimized fill sizes="240px" src={`/pets/${pet.id}/photo?v=${pet.photo_id}`} alt={`${pet.name}’s profile photo`} onError={()=>setFailed(pet.photo_id!)}/>
 : editable ? <Link href={`/pets/${pet.id}/edit#pet-photo`} aria-label={`Upload a photo of ${pet.name}`} style={{display:"flex",width:"100%",height:"100%",alignItems:"center",justifyContent:"center"}}>{fallback}</Link> : fallback}
 </div>;
}
