import {test} from "node:test";
import assert from "node:assert/strict";
import {availableTimes,parseCents,scopedZip,slotLabel} from "../lib/linked-demo";
test("offers reject invalid prices and preserve exact cents",()=>{
 assert.equal(parseCents("85.10"),8510);
 assert.equal(parseCents("0.01"),1);
 for(const bad of ["","-1","1.009","0","1000.01","1e2"])assert.equal(parseCents(bad),null);
});
test("ZIP preserves leading zeroes and rejects broad queries",()=>{
 assert.equal(scopedZip("01234"),"01234");
 for(const bad of ["2802","28027%","",null])assert.equal(scopedZip(bad),null);
});
test("Eastern time choices account for daylight saving changes",()=>{
 for(const month of ["01","07"]){
  const now=Date.parse("2026-"+month+"-12T09:00:00Z");
  const times=availableTimes(now);
  assert.match(slotLabel(times[0]),/8:00 AM ET/);
  assert.ok(times.every(t=>Date.parse(t)>now));
 }
});
