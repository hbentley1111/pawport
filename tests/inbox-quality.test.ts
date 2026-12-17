import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewFixture, assessInterpretation } from "../lib/inbox-quality";
const pet={name:"Luna",species:"cat",birthDate:"2023-08-20"};
const sample=reviewFixture(pet);
const v=sample.document.vaccinations[0];
test("fixture has source pages but needs owner confirmation",()=>{
 assert.equal(sample.identity.status,"unknown");
 assert.deepEqual(sample.evidence.map(e=>e.pages),[[1],[1]]);
 assert.equal(reviewFixture({...pet,name:"Bella"}).identity.status,"mismatch");
});
test("literal quote alone cannot support unrelated dates",()=>{
 assert.throws(()=>reviewFixture(pet,{version:"mock",interpret:()=>({...sample.document,vaccinations:[{...v,due:"2029-12-16"}]})}),/literal evidence/);
});
test("reject unsupported categories and spanning evidence",()=>{
 assert.throws(()=>reviewFixture(pet,{version:"mock",interpret:()=>({...sample.document,unrecognized:[]})}));
 const source={id:"demo",pages:[{number:1,text:v.name},{number:2,text:v.date+" "+v.due}]};
 assert.throws(()=>assessInterpretation(source,{...sample.document,vaccinations:[v]},"mock",pet),/crosses pages/);
});
test("conflicting and duplicate rows remain visible",()=>{
 const alternate={...v,due:"2028-12-16",evidence:v.name+" "+v.date+" 2028-12-16"};
 const pages=[v,alternate].map((row,i)=>({number:i+1,text:row.evidence}));
 const result=assessInterpretation({id:"mock",pages},{...sample.document,vaccinations:[v,v,alternate]},"mock",pet);
 assert.ok(result.warnings.includes("Duplicate entry."));
 assert.ok(result.warnings.includes("Conflicting entries require review."));
 assert.deepEqual(result.evidence.map(e=>e.pages),[[1],[1],[2]]);
});
