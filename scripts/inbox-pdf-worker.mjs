// Development test process only. No storage, network or application credentials required.
import { buffer } from "node:stream/consumers";


async function parse() {
  const data = await buffer(process.stdin);
  if (data.length > 4000000 || !data.subarray(0,5).equals(Buffer.from("%PDF-"))) return {error:"invalid_pdf"};
  if (!data.subarray(-1024).includes("%%EOF")) return {error:"malformed_pdf"};
  if (/\/Encrypt\b/.test(data.toString("latin1"))) return {error:"encrypted_pdf"};
  const {getDocumentProxy}=await import("unpdf");
  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(data), {
      isEvalSupported:false, useSystemFonts:false, disableFontFace:true,
      stopAtErrors:true, verbosity:0, disableAutoFetch:true
    });
    if (!pdf.numPages || pdf.numPages > 20) return {error:"page_limit"};
    const pages=[];
    for(let number=1;number<=pdf.numPages;number++){
      const page=await pdf.getPage(number);
      const content=await page.getTextContent();
      let text="";
      for(const item of content.items){
        if(typeof item.str!=="string") continue;
        text+=item.str+(item.hasEOL?"\n":"");
        if(text.length>30000)return {error:"text_limit"};
      }
      text=text.trim();
      pages.push({number,text,needsOcr:!text});
      page.cleanup();
    }
    return {pages};
  } catch(error) {
    return {error:error?.name==="PasswordException"?"encrypted_pdf":"malformed_pdf"};
  } finally {
    if(pdf)await pdf.destroy();
  }
}
// Keep dependency diagnostics separate from the structured reply.
const write=process.stdout.write.bind(process.stdout);
console.log=console.warn=console.info=()=>{};
try {
 const result=await parse();
 write(JSON.stringify(result));
} catch(error) {
 write(JSON.stringify({error:"worker_failure",reason:error?.code==="ERR_MODULE_NOT_FOUND"?"dependency_missing":"initialization"}));
}
