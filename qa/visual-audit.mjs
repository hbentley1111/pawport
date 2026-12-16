// Run from an isolated QA directory with playwright installed.
import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const base = new URL(process.env.QA_BASE_URL || "https://pawport-git-everpaw-mobile-harold-bentleys-projects.vercel.app");
if (!/^pawport-git-(everpaw-mobile|everpaw-visual-qa)-harold-bentleys-projects\.vercel\.app$/.test(base.hostname) || base.protocol !== "https:") throw Error("Only approved development previews are allowed");
const profiles = [
 ["iphone-se",375,667,webkit],["iphone",393,852,webkit],["iphone-max",440,956,webkit],
 ["ipad-mini",768,1024,webkit],["ipad-air",820,1180,webkit],["ipad-landscape",1180,820,webkit],
 ["galaxy",360,800,chromium],["pixel",412,915,chromium],["duo-width",540,720,chromium],
 ["fold-unfolded",884,1104,chromium],["android-tablet",800,1280,chromium],
 ["desktop-chrome",1440,900,chromium],["desktop-webkit",1440,900,webkit]
];
const out=resolve(process.env.QA_OUTPUT || "qa-output");
await mkdir(out,{recursive:true});
const report=[];
const routes=["/","/pets","/records","/care","/services","/account","/appointments","/care/plans","/openings","/openings/market","/pets/new"];
const pet=process.env.QA_PET_ID;
if(pet && !/^[0-9a-f-]{36}$/i.test(pet)) throw Error("Invalid demo pet ID");
if(pet) for(const suffix of ["","/edit","/records","/inbox","/care","/timeline","/insurance","/insurance/new"]) routes.push("/pets/"+pet+suffix);
const state=process.env.QA_STORAGE_STATE;
for(const [name,width,height,engine] of profiles){
 const browser=await engine.launch();
 try {
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<1100,...(state?{storageState:state}:{})});
 const page=await context.newPage();
 for(const route of [...new Set(["/login",...routes])]){
  const result={device:name,width,height,route};
  try {
   const response=await page.goto(new URL(route,base).href,{waitUntil:"domcontentloaded",timeout:30000});
   await page.locator("body").waitFor();
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(1200);
   result.http=response?.status();
   result.actualPath=new URL(page.url()).pathname;
   result.redirected=result.actualPath!==route;
   result.overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
   result.status=result.http>=400?"http-error":result.redirected?"redirect-review":result.overflow>1?"overflow":"captured";
   const filename=name+"-"+(route.replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"home")+".png";
   await page.screenshot({path:resolve(out,filename),fullPage:true,animations:"disabled"});
   result.screenshot=filename;
  }catch(e){result.status="error";result.error=String(e.message).slice(0,300);}
  report.push(result);
 }
 await context.close();
 }finally{await browser.close();}
 await writeFile(resolve(out,"report.json"),JSON.stringify(report,null,2));
}
console.log("Capture complete; manual design review required. See "+out);
