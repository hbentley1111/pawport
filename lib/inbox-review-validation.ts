import { z } from "zod";

export const vaccinationReview = z.object({
 name: z.string().trim().min(1).max(120),
 date: z.iso.date(),
 due: z.iso.date(),
}).refine(row => row.due >= row.date, {path:["due"],message:"Next due cannot precede administration"});

export function vaccinationKey(row:{name:string;date:string}){
 return JSON.stringify([row.name.trim().replace(/\s+/g," ").toLowerCase(),row.date]);
}

export const vaccinationApproval = z.object({
 confirmed: z.literal(true),
 records: z.array(vaccinationReview).min(1).max(50),
}).superRefine(({records},ctx)=>{
 const seen=new Set<string>();
 records.forEach((row,i)=>{
  const key=vaccinationKey(row);
  if(seen.has(key))ctx.addIssue({code:"custom",path:["records",i],message:"Duplicate vaccination in this review"});
  seen.add(key);
 });
});
