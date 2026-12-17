import {test} from "node:test";
import assert from "node:assert/strict";
import {sampleReport,summarize} from "../lib/channel-report";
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