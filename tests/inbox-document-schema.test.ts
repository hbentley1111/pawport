import {test} from "node:test";
import assert from "node:assert/strict";
import {veterinaryDocument,verifyDocumentEvidence} from "../lib/inbox-document-schema";
const fixture={patient:{name:"Luna",species:"Feline",breed:null,birthDate:null,microchip:null},provider:{name:"Demo clinic",phone:null,email:null},visitDate:null,vaccinations:[{name:"Rabies",date:"2026-12-16",due:null,evidence:"Rabies 2026-12-16"}],medications:[],diagnoses:[],labs:[],visits:[],warnings:[]};
test("allows missing dates without inventing values",()=>assert.equal(veterinaryDocument.parse(fixture).vaccinations[0].due,null));
test("rejects reversed dates",()=>assert.equal(veterinaryDocument.safeParse({...fixture,vaccinations:[{...fixture.vaccinations[0],due:"2025-12-16"}]}).success,false));
test("checks source evidence",()=>assert.equal(verifyDocumentEvidence(veterinaryDocument.parse(fixture),"Rabies    2026-12-16"),true));
test("rejects missing evidence in source",()=>assert.equal(verifyDocumentEvidence(veterinaryDocument.parse(fixture),"FVRCP"),false));

test("additional clinical facts require source evidence and known categories",()=>{
 const row={kind:"allergy",name:"Example",date:null,evidence:"Allergy: Example"};
 const doc=veterinaryDocument.parse({...fixture,vaccinations:[],additional:[row]});
 assert.equal(verifyDocumentEvidence(doc,"Unrelated page"),false);
 assert.equal(verifyDocumentEvidence(doc,row.evidence),true);
 assert.equal(veterinaryDocument.safeParse({...doc,additional:[{...row,kind:"unknown"}]}).success,false);
});
test("reject backwards medication courses",()=>{
 const medication={name:"Example",dose:null,frequency:null,route:null,startDate:"2026-12-17",endDate:"2026-12-16",evidence:"Example"};
 assert.equal(veterinaryDocument.safeParse({...fixture,medications:[medication]}).success,false);
});
