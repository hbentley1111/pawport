import {parseFictionalWellness} from "./fictional-wellness-parser";
import {veterinaryDocument,verifyDocumentEvidence} from "./inbox-document-schema";
export function extractFictionalDocument(source:string){
 const d=parseFictionalWellness(source);
 const birth=d.birthDate?new Date(d.birthDate):null;
 const result=veterinaryDocument.parse({
 patient:{name:d.petName,species:d.species,breed:d.breed,birthDate:birth&&!Number.isNaN(birth.valueOf())?birth.toISOString().slice(0,10):null,microchip:d.microchip},
 provider:{name:d.clinic,phone:null,email:null},visitDate:null,
 vaccinations:d.vaccinations,medications:[],diagnoses:[],labs:[],visits:[],
 warnings:["Fictional fixture only; unsupported fields have not been extracted."]
 });
 if(!verifyDocumentEvidence(result,source))throw new Error("Source evidence missing");
 return result;
}
