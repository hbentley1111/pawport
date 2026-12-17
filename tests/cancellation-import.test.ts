import {test} from "node:test";
import assert from "node:assert/strict";
import {cancellationExample,parseCancellation} from "../lib/cancellation-email";
import {reviewAfterClaim} from "../lib/booking-test-mail";
import type {Offer} from "../lib/linked-demo";
const starts="2030-01-10T17:00:00.000Z";
const sample=cancellationExample(starts);
test("cancellation draft preserves Eastern time, terms and discount",()=>{
 assert.deepEqual(parseCancellation(sample,[starts]),{service:"Grooming",price:"85.00",discount:10,starts});
 for(const invalid of [sample+"\nPrice: $20",sample+"\nCustomer: Sam",sample.replace("10%","110%"),sample.replace("ET","PT"),sample.replace("$85","$0")])assert.equal(parseCancellation(invalid,[starts]),null);
 assert.equal(parseCancellation(sample,[]),null);
});
test("claim review is gated and bound to the held pet and opening",async()=>{
 const cfg={host:"pawport-demo-harold-bentleys-projects.vercel.app",preview:"preview",branch:"everpaw-mobile",database:"https://pmkqdzbjvotawouzgzjl.supabase.co",recipient:"test@example.com",sender:"sender@example.com",key:"mock"};
 const o:Offer={id:"slot",provider:"Studio",zip:"28027",pet:"pet",state:"pending",starts:new Date(Date.now()+3600000).toISOString(),expires:new Date(Date.now()+600000).toISOString(),service:"Grooming",discount:10,cents:8500,request:"b14dc74c-07f8-47bb-a886-6f5c0420543e",seen:false};
 let sends=0;
 const send:typeof fetch=async(_url,options)=>{sends++;assert.ok(String(options?.body).includes(o.request!));return Response.json({id:"ok"})};
 const lookup=async()=>[o];
 assert.equal(await reviewAfterClaim(cfg,undefined,"slot","pet",lookup,send),"disabled");
 assert.equal(await reviewAfterClaim(cfg,"enabled","slot","wrong",lookup,send),"unavailable");
 assert.equal(sends,0);
 assert.equal(await reviewAfterClaim(cfg,"enabled","slot","pet",lookup,send),"accepted");
 assert.equal(sends,1);
});
