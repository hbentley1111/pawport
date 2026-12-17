// Deliberately limited to the fictional wellness document format.
export function parseFictionalWellness(text:string){
 if(text.length>30000||!text.includes("FICTIONAL TEST RECORD")||!text.includes("TEST DATA ONLY.")) throw new Error("Unsupported fictional fixture");
 const field=(name:string)=>text.match(new RegExp("^"+name+":[ \\t]*(.+)$","m"))?.[1].trim()??null;
 const clinic=text.match(/^\s*(EverPaw Demo Animal Hospital)\s*$/m)?.[1]??null;
 const section=text.split("Vaccination history (fictional)")[1]?.split("Sample visit notes")[0];
 if(!section)throw new Error("Vaccination section missing");
 const vaccinations=section.split("\n").flatMap(line=>{
 const m=line.trim().match(/^(.+?)\s+(\d{4}-\d{2}-\d{2})\s+(\d{4}-\d{2}-\d{2})$/);
 if(!m)return [];
 const valid=(s:string)=>{const d=new Date(s+"T00:00:00Z");return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===s;};
 if(!valid(m[2])||!valid(m[3])||m[3]<m[2])throw new Error("Invalid vaccination dates");
 return [{name:m[1],date:m[2],due:m[3],evidence:line.trim()}];
 });
 if(!vaccinations.length)throw new Error("No supported vaccination rows");
 const chip=field("Microchip");
 return {petName:field("Patient"),species:field("Species"),breed:field("Breed"),birthDate:field("Date of birth"),microchip:chip==="Not recorded"?null:chip,clinic,vaccinations};
}
