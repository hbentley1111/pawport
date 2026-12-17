import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {screeningBlocker} from "../lib/inbox-screening";
const bytes=Buffer.from("%PDF-1.7 synthetic header only");
const file={id:"sample",mime:"application/pdf",size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
const now=1760000000000;
const mock={attachmentId:file.id,sha256:file.sha256,engine:"mock/1",signaturesUpdatedAt:now-100,scannedAt:now,result:"clean"} as const;
test("mock scan preconditions bind the file, receipt and signature freshness",()=>{
 assert.equal(screeningBlocker(file,bytes,mock,1,now),null);
 for(const receipt of [null,{...mock,result:"infected" as const},{...mock,result:"error" as const},{...mock,engine:""},{...mock,attachmentId:"other"},{...mock,sha256:"bad"},{...mock,signaturesUpdatedAt:now-86400001},{...mock,scannedAt:now+1},{...mock,signaturesUpdatedAt:NaN}]){
  assert.ok(screeningBlocker(file,bytes,receipt,1,now));
 }
});
test("reject changed bytes, oversized files, retry overflow and type confusion",()=>{
 assert.equal(screeningBlocker({...file,sha256:"bad"},bytes,mock,1,now),"hash_mismatch");
 assert.equal(screeningBlocker({...file,mime:"image/png"},bytes,mock,1,now),"unsupported_content");
 assert.equal(screeningBlocker(file,bytes,mock,4,now),"attempt_limit");
 assert.equal(screeningBlocker(file,new Uint8Array(4000001),mock,1,now),"invalid_size");
});
