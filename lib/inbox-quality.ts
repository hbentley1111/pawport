import { veterinaryDocument, verifyDocumentEvidence, type VeterinaryDocument } from "./inbox-document-schema";
import { extractFictionalDocument } from "./inbox-fixture-adapter";
import { lunaFixtureSha256, lunaFixtureText } from "./luna-fictional-fixture";
import { compareInboxIdentity } from "./inbox-identity";

type Page = Readonly<{number:number;text:string}>;
type Source = Readonly<{id:string;pages:readonly Page[]}>;
export interface VeterinaryInterpreter {
 readonly version:string;
 interpret(source:Source):unknown;
}

export const fictionalInterpreter:VeterinaryInterpreter={
 version:"wellness-fixture/1",
 interpret(source){
  if(source.id!==lunaFixtureSha256 || source.pages.length!==1 || source.pages[0].text!==lunaFixtureText)
   throw new Error("Unsupported fixture");
  return extractFictionalDocument(source.pages[0].text);
 }
};

const normalized=(s:string)=>s.trim().replace(/\s+/g," ");
const sections=["vaccinations","medications","diagnoses","labs","visits","additional"] as const;

export function reviewFixture(pet:Parameters<typeof compareInboxIdentity>[1],interpreter=fictionalInterpreter){
 const page=Object.freeze({number:1,text:lunaFixtureText});
 const source=Object.freeze({id:lunaFixtureSha256,pages:Object.freeze([page])});
 return assessInterpretation(source,interpreter.interpret(source),interpreter.version,pet);
}

// Pure validation only. No file access, network, approval or medical write capabilities.
export function assessInterpretation(source:Source,raw:unknown,engine:string,pet:Parameters<typeof compareInboxIdentity>[1]){
 if(!source.id.trim()||!engine.trim()||!source.pages.length||source.pages.length>20 ||
    source.pages.some((p,i)=>p.number!==i+1||!p.text.trim()||p.text.length>30000))throw new Error("Invalid source pages");
 const document:VeterinaryDocument=veterinaryDocument.parse(raw);
 const identity=compareInboxIdentity(document.patient,pet);
 const warnings=new Set(document.warnings);
 const evidence:{section:string;index:number;pages:number[]}[]=[];
 const seen=new Map<string,string>();
 const sourceText=source.pages.map(p=>p.text).join("\n");
 if(!verifyDocumentEvidence(document,sourceText))throw new Error("Evidence absent");
 for(const section of sections){
  const rows=document[section]??[];
  for(let index=0;index<rows.length;index++){
   const record=rows[index];
   const quote=normalized(record.evidence);
   const pages=source.pages.filter(p=>normalized(p.text).includes(quote)).map(p=>p.number);
   if(!pages.length)throw new Error("Evidence crosses pages");
   if(pages.length>1)warnings.add("Evidence appears on multiple pages.");
   evidence.push({section,index,pages});
   const {evidence:original,...fields}=record;
   if(!original.trim())throw new Error("Empty evidence");
   const date="date" in record?record.date:record.startDate;
   if(!date)warnings.add("A record has no documented date.");
   const name="name" in record?record.name:record.summary;
   const key=JSON.stringify([section,"kind" in record?record.kind:null,normalized(name).toLowerCase(),date]);
   const value=JSON.stringify({...fields,name:normalized(name).toLowerCase()});
   if(seen.has(key))warnings.add(seen.get(key)===value?"Duplicate entry.":"Conflicting entries require review.");
   seen.set(key,value);
   if(section==="vaccinations" && "due" in record){
    if(!record.due)warnings.add("Next due date is missing.");
    if(!normalized(quote).toLowerCase().includes(normalized(name).toLowerCase()) ||
      [date,record.due].some(v=>v&&!quote.includes(v)))throw new Error("Vaccine fields lack literal evidence");
   }
  }
 }
 if(!evidence.length)warnings.add("No supported records found.");
 return {document,identity,evidence,warnings:[...warnings],audit:{sourceId:source.id,engine,schema:"vet/2",pageCount:source.pages.length}};
}
