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
export function sampleReport():Row[]{
 return Array.from({length:13},(_,n)=>n-1).flatMap(week=>
 (["marketing","openings"] as const).map(channel=>{
 const marketing=channel==="marketing",a=marketing?week%2===0:week%3===0;
 const booked=week<0?marketing?3:5:marketing?[8,5,7,4,6,3][week%6]:[6,8,4,7,3,5][week%6];
 const paid=week<0?0:booked-1;
 const price=marketing?a?6800:5400:a?8500:6000;
 return {channel,week,service:a?"Grooming":"Bath",campaign:marketing?a?"holiday":"spa":null,title:marketing?a?"Holiday grooming special":"Midweek bath":null,listed:booked+3,booked,held:week<0?1:0,paid,sales:price*paid,savings:marketing?paid*(a?1700:600):0,upcoming:week<0?price*booked:0};
 }));
}
