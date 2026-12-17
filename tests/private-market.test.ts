import {test} from "node:test";
import assert from "node:assert/strict";
import {holdState,discountedCents} from "../lib/private-market";
const pending={status:"pending",created_at:new Date(0).toISOString()};
test("hold ends at 10 minutes or appointment time, whichever comes first",()=>{
 assert.equal(holdState(900000,599999,pending).state,"held");
 assert.equal(holdState(900000,600000,pending).state,"open");
 assert.equal(holdState(100,50,pending).until,100);
 assert.equal(holdState(100,100,pending).state,"closed");
});
test("declined reopens, confirmed stays booked, ambiguous state stays unavailable",()=>{
 for(const [status,state] of [["declined","open"],["confirmed","confirmed"],["other","unavailable"]])
 assert.equal(holdState(900000,700000,{...pending,status}).state,state);
});
test("discount calculation rounds to cents and rejects invalid offers",()=>{
 assert.equal(discountedCents(8500,10),7650);
 assert.equal(discountedCents(101,50),51);
 assert.equal(discountedCents(8500,100),0);
 assert.throws(()=>discountedCents(-1,5));
 assert.throws(()=>discountedCents(100,105));
});
