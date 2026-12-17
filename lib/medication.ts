export type Dose={id:string;due:string;outcome:"given"|"skipped"|null;logged:string|null};
export type Medication={id:string;name:string;pet:string;instructions:string;zone:string;times:string[];last:string;stopped:string|null;next:string|null;doses:Dose[]};
export function doseTime(value:string,zone:string){
 return new Intl.DateTimeFormat("en-US",{timeZone:zone,month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(value));
}
export function medicationCalendar(doses:Dose[],now:Date){
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//EverPaw//Medication//EN",
 ...doses.filter(d=>!d.outcome&&Date.parse(d.due)>now.getTime()).flatMap(d=>[
 "BEGIN:VEVENT","UID:"+d.id+"@everpaw","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(new Date(d.due)),
 "DURATION:PT5M","CLASS:PRIVATE","TRANSP:TRANSPARENT","SUMMARY:EverPaw medication reminder",
 "BEGIN:VALARM","TRIGGER:PT0S","ACTION:DISPLAY","DESCRIPTION:Review your pet's medication schedule in EverPaw","END:VALARM","END:VEVENT"]),
 "END:VCALENDAR",""].join("\r\n");
}
