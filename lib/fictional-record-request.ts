export const categories=[
 "Complete medical history","Vaccination records","Visit summaries","Laboratory results",
 "Medication history","Surgical records","Medical certificates"
] as const;
export type Category=typeof categories[number];

export function previewRequest(selected:readonly Category[],authorized:boolean){
 if(authorized!==true||!selected.length||selected.some(item=>!categories.includes(item)))throw new Error("Choose records and confirm authorization");
 const records=selected.includes(categories[0])?[categories[0]]:categories.filter(item=>selected.includes(item));
 return {
  recipient:"EverPaw Demo Animal Hospital <clinic@example.invalid>",
  subject:"Fictional request for Luna’s veterinary records",
  body:[
   "Dear EverPaw Demo Animal Hospital team,",
   "For this fictional exercise, I authorize release of the following records for Luna, a Domestic Shorthair cat born August 20, 2023.",
   records.map(item=>"• "+item).join("\n"),
   "In this simulation, return only Luna’s requested records to records+luna-demo@example.invalid. Please omit billing details and information about other pets or households.",
   "This request grants no access to the owner’s EverPaw account. Please verify authorization through your usual clinic process.",
   "Thank you,\nLuna’s demo owner\nEverPaw Health ID"
  ].join("\n\n")
 };
}
