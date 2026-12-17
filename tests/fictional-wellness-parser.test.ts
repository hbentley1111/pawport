import {test} from "node:test";
import assert from "node:assert/strict";
import {parseFictionalWellness} from "../lib/fictional-wellness-parser";
const fixture = `FICTIONAL TEST RECORD
EverPaw Demo Animal Hospital
Patient: Luna
Species: Feline
Breed: Domestic Shorthair
Date of birth: 2023-08-20
Microchip: Not recorded
Vaccination history (fictional)
Rabies 2026-12-16 2027-12-16
FVRCP 2026-12-16 2027-12-16
Sample visit notes
TEST DATA ONLY.`;
test("extract synthetic fixture and evidence",()=>{
 const result=parseFictionalWellness(fixture);
 assert.equal(result.petName,"Luna");
 assert.equal(result.microchip,null);
 assert.equal(result.clinic,"EverPaw Demo Animal Hospital");
 assert.deepEqual(result.vaccinations.map(v=>v.name),["Rabies","FVRCP"]);
 assert.equal(result.vaccinations[0].evidence,"Rabies 2026-12-16 2027-12-16");
});
test("reject invalid dates",()=>assert.throws(()=>parseFictionalWellness(fixture.replace("2027-12-16","2027-02-30"))));
test("reject reversed dates",()=>assert.throws(()=>parseFictionalWellness(fixture.replace("2027-12-16","2025-12-16"))));
test("reject unsupported documents",()=>assert.throws(()=>parseFictionalWellness("Ordinary veterinary record")));
test("reject missing vaccination section",()=>assert.throws(()=>parseFictionalWellness(fixture.replace("Vaccination history (fictional)","Other notes"))));
