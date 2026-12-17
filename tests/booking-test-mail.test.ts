import {test} from "node:test";
import assert from "node:assert/strict";
import {sendTestReview} from "../lib/booking-test-mail";
const c={host:"demo-harold-bentleys-projects.vercel.app",preview:"preview",branch:"everpaw-mobile",database:"https://pmkqdzbjvotawouzgzjl.supabase.co",recipient:"test@example.invalid",sender:"demo@example.invalid",key:"fake"};
const o={state:"pending" as const,id:"private-slot",provider:"Private Provider",zip:"28027",pet:"private-pet",seen:false,service:"Bath",cents:2000,discount:10,request:"56775029-a6b4-471c-985a-084f2ff4c859",starts:new Date(6000000).toISOString(),expires:new Date(600000).toISOString()};
test("no delivery from production, wrong branch, unconfigured sender or invalid hold",async()=>{
 let sent=0;
 const fake=async()=>{sent++;return Response.json({id:"fake"});};
 for(const change of [{host:"phishing.invalid"},{preview:"production"},{branch:"main"},{database:"other"},{sender:""},{key:""},{recipient:"a@b.test,other@c.test"}])
  assert.equal(await sendTestReview({...c,...change},o,fake,1),"disabled");
 assert.equal(await sendTestReview(c,o,fake,600000),"unavailable");
 assert.equal(await sendTestReview(c,{...o,state:"declined"},fake,1),"unavailable");
 assert.equal(sent,0);
});
test("test mail uses the sole configured recipient, stable retry key and review-only URL",async()=>{
 const payloads:RequestInit[]=[];
 const fake:typeof fetch=async(_,init)=>{payloads.push(init!);return Response.json({id:"fake"});};
 for(let i=0;i<2;i++)assert.equal(await sendTestReview(c,o,fake,i),"accepted");
 assert.equal(new Headers(payloads[0].headers).get("Idempotency-Key"),"everpaw-demo-review/"+o.request);
 assert.deepEqual(payloads[0].headers,payloads[1].headers);
 const body=JSON.parse(String(payloads[0].body));
 assert.deepEqual(body.to,[c.recipient]);
 assert.ok(body.text.includes("/provider/openings?request="+o.request));
 assert.doesNotMatch(body.text,/private-pet|private-slot|Private Provider|decision=/);
 assert.equal(await sendTestReview(c,o,async()=>new Response(null,{status:429}),0),"mailFailed");
 assert.equal(await sendTestReview(c,o,async()=>{throw Error("timeout");},0),"mailFailed");
});
