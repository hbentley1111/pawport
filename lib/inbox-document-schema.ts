import {z} from "zod";
const text=z.string().trim().min(1).max(500);
const optionalText=text.nullable();
const evidence=z.string().trim().min(1).max(2000);
const date=z.iso.date().nullable();
export const veterinaryDocument=z.object({
 patient:z.object({name:optionalText,species:optionalText,breed:optionalText,birthDate:date,microchip:optionalText}),
 provider:z.object({name:optionalText,phone:optionalText,email:z.email().nullable()}),
 visitDate:date,
 vaccinations:z.array(z.object({name:text,date,due:date,evidence}).refine(v=>!v.date||!v.due||v.due>=v.date)).max(50),
 medications:z.array(z.object({name:text,dose:optionalText,frequency:optionalText,route:optionalText,startDate:date,endDate:date,evidence})).max(50),
 diagnoses:z.array(z.object({name:text,date,evidence})).max(50),
 labs:z.array(z.object({name:text,result:optionalText,unit:optionalText,referenceRange:optionalText,date,evidence})).max(100),
 visits:z.array(z.object({date,summary:z.string().min(1).max(4000),evidence})).max(20),
 warnings:z.array(text).max(50)
}).strict();
export type VeterinaryDocument=z.infer<typeof veterinaryDocument>;
export function verifyDocumentEvidence(document:VeterinaryDocument,source:string){
 const normalize=(v:string)=>v.replace(/\s+/g," ").trim();
 const normalized=normalize(source);
 return [...document.vaccinations,...document.medications,...document.diagnoses,...document.labs,...document.visits].every(row=>normalized.includes(normalize(row.evidence)));
}
