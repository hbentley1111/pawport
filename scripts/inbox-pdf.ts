// Offline test harness. Never attach to an inbox or pass user uploads here.
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { resolve } from "node:path";

type Page={number:number;text:string;needsOcr:boolean};
type Failure="invalid_pdf"|"malformed_pdf"|"encrypted_pdf"|"page_limit"|"text_limit"|"size_limit"|"timeout"|"worker_failure";
type Outcome={error:Failure}|{pages:Page[]};

function processPdf(data:Buffer,timeout:number):Promise<Outcome>{
 return new Promise(done=>{
  const child=execFile(process.execPath,["--max-old-space-size=128",resolve("scripts/inbox-pdf-worker.mjs")],{
    timeout, killSignal:"SIGKILL", maxBuffer:4000000, windowsHide:true,
    env:{NODE_ENV:"test",LANG:"C",SYSTEMROOT:process.env.SYSTEMROOT}
  },(error,stdout)=>{
    if(error && !error.killed)console.error("PDF process exited",error.code,error.signal);
    if(error)return done({error:error.killed?"timeout":"worker_failure"});
    try{
      const result=JSON.parse(stdout);
      if(result.reason) console.error("PDF worker error category",result.reason);
      if(result.error||Array.isArray(result.pages))return done(result);
    }catch{console.error("Unexpected PDF worker output format");}
    done({error:"worker_failure"});
  });
  child.stdin?.on("error",()=>{}).end(data);
 });
}

export async function inspectTestPdf(input:Uint8Array,timeoutMs=8000){
 if(input.byteLength<1||input.byteLength>4000000)return {error:"size_limit" as const};
 const data=Buffer.from(input);
 const sourceId=createHash("sha256").update(data).digest("hex");
 const deadline=Number.isInteger(timeoutMs)?Math.max(1,Math.min(timeoutMs,8000)):8000;
 const result=await processPdf(data,deadline);
 return {sourceId,...result};
}
