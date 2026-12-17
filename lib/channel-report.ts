export type Channel="marketing"|"openings"|"combined";
export type Row={channel:Exclude<Channel,"combined">;week:number;campaign:string|null;title:string|null;service:string;listed:number;booked:number;held:number;paid:number;sales:number;savings:number;upcoming:number};
export function totals(rows:Row[]){
 const result={listed:0,booked:0,held:0,paid:0,sales:0,savings:0,upcoming:0};
 for(const row of rows)for(const key of Object.keys(result) as (keyof typeof result)[]) result[key]+=row[key];
 return result;
}
export function summarize(rows:Row[],channel:Channel,weeks:number){
 const selected=rows.filter(r=>channel==="combined"||r.channel===channel);
 const past=selected.filter(r=>r.week>=0&&r.week<weeks);
 const future=totals(selected.filter(r=>r.week===-1));
 const series=Array.from({length:weeks},(_,i)=>{
  const list=past.filter(r=>r.week===weeks-i-1);
  return {marketing:totals(list.filter(r=>r.channel==="marketing")).sales,openings:totals(list.filter(r=>r.channel==="openings")).sales};
 });
 const groups=new Map<string,Row[]>();
 for(const row of past){
  const key=channel==="combined"?row.channel:row.campaign??row.service;
  const group=groups.get(key)??[];
  group.push(row);
  groups.set(key,group);
 }
 return {past:totals(past),future,series,groups:Array.from(groups,([key,list])=>({key,label:channel==="combined"?(key==="marketing"?"Marketing":"Smart Openings"):list[0].title??list[0].service,...totals(list)})).sort((a,b)=>b.sales-a.sales)};
}
export function showExamples(rows:Row[]|null|undefined,channel:Channel,allowed:boolean,choice?:boolean){
 if(!allowed||rows===null)return false;
 return choice??!(rows??[]).some(r=>channel==="combined"||r.channel===channel);
}
