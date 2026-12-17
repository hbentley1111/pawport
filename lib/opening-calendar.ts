import type {Offer} from "./linked-demo";
function utc(value:string){
 return new Date(value).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
}
function escapeText(value:string){
 return value.replace(/\\/g,"\\\\").replace(/[\r\n]+/g,"\\n").replace(/[,;]/g,"\\$&");
}
export function appointmentCalendar(o:Offer,stamp:string){
 if(o.state!=="confirmed"||!o.request||!/^[-0-9a-f]{36}$/i.test(o.request))throw new Error("Confirmation required");
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//EverPaw//Smart Openings Demo//EN","CALSCALE:GREGORIAN",
 "BEGIN:VEVENT","UID:"+o.request+"@demo.everpawhealthid.com","DTSTAMP:"+utc(stamp),"DTSTART:"+utc(o.starts),
 "SUMMARY:"+escapeText("EverPaw demo · "+o.service),"LOCATION:"+escapeText(o.provider+" · "+o.zip),
 "DESCRIPTION:Practice appointment only. Check EverPaw for changes.","STATUS:CONFIRMED","TRANSP:TRANSPARENT","END:VEVENT","END:VCALENDAR"];
 return lines.map(line=>{
  let folded="",size=0;
  for(const char of line){
   const bytes=Buffer.byteLength(char);
   if(size+bytes>75){folded+="\r\n ";size=1;}
   folded+=char;size+=bytes;
  }
  return folded;
 }).join("\r\n")+"\r\n";
}
