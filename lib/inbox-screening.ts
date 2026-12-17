// Worker-side preconditions only. Never accept client-supplied scan receipts.
// This module has no storage credentials or ability to mark an attachment clean.
import {createHash} from "node:crypto";

type Receipt={
 attachmentId:string;sha256:string;engine:string;signaturesUpdatedAt:number;
 scannedAt:number;result:"clean"|"infected"|"error";
};
type Attachment={id:string;sha256:string;mime:string;size:number};
const day=86400000;
export function screeningBlocker(file:Attachment,bytes:Uint8Array,receipt:Receipt|null,attempts:number,now=Date.now()){
 if(!Number.isSafeInteger(attempts)||attempts<0||attempts>3)return "attempt_limit";
 if(!file.id||bytes.length<1||bytes.length>4000000||bytes.length!==file.size)return "invalid_size";
 const header=Buffer.from(bytes.subarray(0,8)).toString("hex");
 const types:Record<string,string>={"application/pdf":"255044462d","image/png":"89504e470d0a1a0a","image/jpeg":"ffd8ff"};
 if(!Object.hasOwn(types,file.mime)||!header.startsWith(types[file.mime]))return "unsupported_content";
 if(createHash("sha256").update(bytes).digest("hex")!==file.sha256)return "hash_mismatch";
 if(!receipt)return "awaiting_scan";
 if(receipt.attachmentId!==file.id||receipt.sha256!==file.sha256)return "wrong_receipt";
 if(receipt.result==="infected")return "rejected";
 if(receipt.result!=="clean"||!receipt.engine?.trim()||attempts===0)return "unverified_scan";
 if(![now,receipt.scannedAt,receipt.signaturesUpdatedAt].every(Number.isSafeInteger)||
    receipt.scannedAt>now||receipt.signaturesUpdatedAt>receipt.scannedAt||
    now-receipt.signaturesUpdatedAt>day)return "stale_scan";
 return null;
}
