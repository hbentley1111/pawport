import {test} from "node:test";
import assert from "node:assert/strict";
import {inspectTestPdf} from "../scripts/inbox-pdf";

// Construct a real PDF with independently addressable pages and a byte-offset xref.
function sample(lines:string[]){
 const objects=[
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Count "+lines.length+" /Kids ["+lines.map((_,i)=>(4+i*2)+" 0 R").join(" ")+"] >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
 ];
 for(const line of lines){
  const ops=line?"BT /F1 12 Tf 30 650 Td ("+line+") Tj ET":"q Q";
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> >> /Contents "+(objects.length+2)+" 0 R >>",
   "<< /Length "+ops.length+" >>\nstream\n"+ops+"\nendstream");
 }
 let body="%PDF-1.4\n";
 const offsets=objects.map((o,i)=>{
   const offset=body.length;
   body+=(i+1)+" 0 obj\n"+o+"\nendobj\n";
   return String(offset).padStart(10,"0")+" 00000 n \n";
 });
 const start=body.length;
 body+="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n"+offsets.join("")+
  "trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n";
 return Buffer.from(body);
}
test("PDF worker preserves page numbers, text and OCR gaps",async()=>{
 const result=await inspectTestPdf(sample(["Demo patient","","Demo clinic"]));
 if(!("pages" in result))assert.fail(result.error);
 assert.match(result.sourceId,/^[a-f0-9]{64}$/);
 assert.deepEqual(result.pages,[
  {number:1,text:"Demo patient",needsOcr:false},
  {number:2,text:"",needsOcr:true},
  {number:3,text:"Demo clinic",needsOcr:false}
 ]);
});
test("PDF worker bounds formats, encrypted markers, corruption and page counts",async()=>{
 for(const [data,reason] of [
  [Buffer.alloc(4000001),"size_limit"],
  [Buffer.from("plain text"),"invalid_pdf"],
  [Buffer.from("%PDF-1.4 truncated"),"malformed_pdf"],
  [Buffer.from("%PDF-1.4 /Encrypt 4 0 R %%EOF"),"encrypted_pdf"],
  [sample(Array(21).fill("demo")),"page_limit"],
 ] as const){
   const result=await inspectTestPdf(data);
   assert.equal("error" in result?result.error:"ok",reason);
 }
});
test("PDF worker enforces hard deadlines",async()=>{
 const result=await inspectTestPdf(sample(["Demo"]),1);
 assert.equal("error" in result?result.error:"ok","timeout");
});
