import { test } from "node:test";
import assert from "node:assert/strict";
import { vaccinationApproval } from "../lib/inbox-review-validation";
const row={name:"Rabies",date:"2026-12-16",due:"2027-12-16"};
test("valid confirmed vaccination",()=>assert.equal(vaccinationApproval.safeParse({confirmed:true,records:[row]}).success,true));
test("reject missing confirmation or selection",()=>{
 for(const input of [{confirmed:false,records:[row]},{confirmed:true,records:[]}])assert.equal(vaccinationApproval.safeParse(input).success,false);
});
test("reject impossible or reversed dates",()=>{
 for(const bad of [{...row,date:"2026-02-30"},{...row,due:"2025-12-16"}])assert.equal(vaccinationApproval.safeParse({confirmed:true,records:[bad]}).success,false);
});
test("reject duplicate normalized vaccine and date",()=>assert.equal(vaccinationApproval.safeParse({confirmed:true,records:[row,{...row,name:" rabies "}]}).success,false));
test("allow different vaccines on same date",()=>assert.equal(vaccinationApproval.safeParse({confirmed:true,records:[row,{...row,name:"FVRCP"}]}).success,true));
