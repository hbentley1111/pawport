import {test} from "node:test";
import assert from "node:assert/strict";
import {categories,previewRequest} from "../lib/fictional-record-request";
test("request preview requires explicit consent and selected records",()=>{
 assert.throws(()=>previewRequest([],true));
 assert.throws(()=>previewRequest([categories[1]],false));
});
test("request preview is fictional, scoped and deduplicated",()=>{
 const request=previewRequest([categories[1],categories[1]],true);
 assert.match(request.recipient,/@example\.invalid>/);
 assert.match(request.body,/records\+luna-demo@example\.invalid/);
 assert.equal(request.body.match(/Vaccination records/g)?.length,1);
 assert.doesNotMatch(request.body,/Medical certificates/);
 assert.doesNotMatch(previewRequest([categories[0],categories[1]],true).body,/Vaccination records/);
});
