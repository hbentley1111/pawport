import {test} from "node:test";
import assert from "node:assert/strict";
import {activeResponse,responsePath,responseNotice} from "../lib/demo-response";
const id="56775029-a6b4-471c-985a-084f2ff4c859";
const claim={attempt_id:id,user_id:"owner",created_at:new Date(0).toISOString(),status:"pending"};
const slot={owner_id:"owner",starts_at:new Date(900000).toISOString()};
test("demo response links contain one UUID and no action or personal information",()=>{
 assert.equal(responsePath(id),"/openings/market/respond/"+id);
 for(const suffix of ["?confirm=true","/decline","#yes"," "])assert.throws(()=>responsePath(id+suffix));
});
test("different owner, missing row, superseded attempt and expiry hide the offer",()=>{
 assert.equal(activeResponse("owner",id,claim,slot,1),600000);
 assert.equal(activeResponse("other",id,claim,slot,1),null);
 assert.equal(activeResponse("owner",id,claim,{...slot,owner_id:"other"},1),null);
 assert.equal(activeResponse("owner",id,null,slot,1),null);
 assert.equal(activeResponse("owner","old",claim,slot,1),null);
 assert.equal(activeResponse("owner",id,claim,slot,600000),null);
 assert.equal(activeResponse("owner",id,claim,{...slot,starts_at:new Date(1).toISOString()},2),null);
});
test("resolved reservations stay closed and stale results never report success",()=>{
 for(const status of ["confirmed","declined","unknown"])assert.equal(activeResponse("owner",id,{...claim,status},slot,1),null);
 for(const value of [null,"stale","expired","booked","held"])assert.equal(responseNotice(value),"unavailable");
 assert.equal(responseNotice("confirmed"),"confirmed");
 assert.equal(responseNotice("declined"),"declined");
});
