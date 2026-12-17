import {birthDay} from "./inbox-identity";
import {parseFictionalWellness} from "./fictional-wellness-parser";
import {veterinaryDocument,verifyDocumentEvidence} from "./inbox-document-schema";
export function extractFictionalDocument(source:string){
 const d=parseFictionalWellness(source);
 const birth=d.birthDate?birthDay(d.birthDate):null;
 const result=veterinaryDocument.parse({
 patient:{name:d.petName,species:d.species,breed:d.breed,birthDate:birth,microchip:d.microchip},
 provider:{name:d.clinic,phone:null,email:null},visitDate:null,
 vaccinations:d.vaccinations,medications:[],diagnoses:[],labs:[],visits:[],
 warnings:["Fictional fixture only; unsupported fields have not been extracted."]
 });
 if(!verifyDocumentEvidence(result,source))throw new Error("Source evidence missing");
 return result;
}
