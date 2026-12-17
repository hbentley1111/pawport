// Offline regression tool for one hash-pinned ReportLab sample only.
// Never use this narrow decoder for inbox attachments or general PDF input.
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import assert from "node:assert/strict";
import { lunaFixtureSha256, lunaFixtureText } from "../lib/luna-fictional-fixture.ts";
import { parseFictionalWellness } from "../lib/fictional-wellness-parser.ts";

function ascii85(input:string){
 const digits=input.replace(/\s/g,"").replace(/z/g,"!!!!!");
 const bytes:number[]=[];
 for(let i=0;i<digits.length;i+=5){
  const part=digits.slice(i,i+5);
  assert.ok(part.length>1 && /^[!-u]+$/.test(part));
  let value=0;
  for(const ch of part.padEnd(5,"u")) value=value*85+ch.charCodeAt(0)-33;
  const group=Buffer.alloc(4);
  group.writeUInt32BE(value);
  bytes.push(...group.subarray(0,part.length-1));
 }
 return Buffer.from(bytes);
}

const file=process.argv[2];
assert.equal(statSync(file).size,27543,"Unexpected sample size");
const bytes=readFileSync(file);
const digest=createHash("sha256").update(bytes).digest("hex");
assert.equal(digest,lunaFixtureSha256,"Unknown sample");
const pdf=bytes.toString("latin1");
assert.equal(pdf.match(/\/Type \/Page\b/g)?.length,1);
const stream=/\/ASCII85Decode \/FlateDecode[^\n]*[\s\S]*?\bstream\r?\n([\s\S]+?)~>/.exec(pdf);
assert.ok(stream);
const ops=inflateSync(ascii85(stream[1]),{maxOutputLength:64000}).toString("latin1");
const lines:string[]=[];
let row:string|undefined;
for(const token of ops.matchAll(/1 0 0 1 [\d.]+ ([\d.]+) Tm|\(((?:\\.|[^\\()])*)\) Tj/g)){
 if(token[1]){row=token[1];continue;}
 const value=token[2].replace(/\\227/g,"—").replace(/\\([()])/g,"$1");
 const previous=lines.at(-1);
 if(row && previous?.startsWith(row+"|")) lines[lines.length-1]+=" "+value;
 else lines.push((row??"")+"|"+value);
 row=undefined;
}
const source=lines.map(line=>line.slice(line.indexOf("|")+1)).join("\n");
const normalize=(v:string)=>v.replace(/\s+/g," ").trim();
assert.equal(normalize(source),normalize(lunaFixtureText));
const result=parseFictionalWellness(source);
assert.equal(result.petName,"Luna");
assert.deepEqual(result.vaccinations.map(v=>[v.name,v.date,v.due]),[
 ["Rabies","2026-12-16","2027-12-16"],
 ["FVRCP","2026-12-16","2027-12-16"]
]);
console.log({digest,page:1,normalizedTextMatches:true,rows:result.vaccinations.length});
