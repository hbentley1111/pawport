import {demoReport,sampleReport} from "../lib/demo-channel-data";
import {test} from "node:test";
import assert from "node:assert/strict";
import {showExamples,summarize} from "../lib/channel-report";
test("Combined provider results reconcile across channels and date windows",()=>{
 const rows=sampleReport();
 for(const weeks of [4,8,12]){
  const both=summarize(rows,"combined",weeks);
  const m=summarize(rows,"marketing",weeks);
  const o=summarize(rows,"openings",weeks);
  assert.equal(both.past.sales,m.past.sales+o.past.sales);
  assert.equal(both.future.upcoming,m.future.upcoming+o.future.upcoming);
  assert.equal(both.past.upcoming,0);
  assert.equal(both.future.sales,0);
  assert.equal(both.series.reduce((n,w)=>n+w.marketing+w.openings,0),both.past.sales);
  assert.ok(o.series.every(w=>!w.marketing));
  assert.equal(both.past.listed,rows.filter(r=>r.week>=0&&r.week<weeks).reduce((n,r)=>n+r.listed,0));
 }
 assert.equal(summarize([],"combined",4).past.sales,0);
});
test("Analytics examples require an approved preview and never mask errors or populated reports",()=>{
 const env={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"everpaw-mobile",NEXT_PUBLIC_SUPABASE_URL:"https://pmkqdzbjvotawouzgzjl.supabase.co"};
 assert.ok(demoReport(env)?.length);
 for(const delta of [{VERCEL_ENV:"production"},{VERCEL_GIT_COMMIT_REF:"main"},{NEXT_PUBLIC_SUPABASE_URL:"other"},{EVERPAW_ANALYTICS_DEMO:"off"}])assert.equal(demoReport({...env,...delta}),undefined);
 assert.equal(showExamples([],"combined",true),true);
 assert.equal(showExamples([],"combined",true,false),false);
 assert.equal(showExamples(null,"combined",true),false);
 assert.equal(showExamples([],"combined",false,true),false);
 const rows=sampleReport().filter(r=>r.channel==="openings");
 assert.equal(showExamples(rows,"combined",true),false);
 assert.equal(showExamples(rows,"marketing",true),true);
 assert.equal(showExamples(rows,"openings",true),false);
});
