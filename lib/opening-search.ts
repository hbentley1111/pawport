import {lookup} from "zipcodes";
export const radii=[5,10,25,50];
export const services=["All","Grooming","Veterinary care","Boarding"];
export function categoryOf(service:string){
 return ["Bath","Nail trim"].includes(service)?"Grooming":service;
}
export function miles(from:string,to:string){
 if(!/^\d{5}$/.test(from)||!/^\d{5}$/.test(to))return null;
 const a=lookup(from),b=lookup(to);
 if(!a||!b)return null;
 const rad=Math.PI/180;
 const h=Math.sin((a.latitude-b.latitude)*rad/2)**2+
  Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin((a.longitude-b.longitude)*rad/2)**2;
 const result=2*3958.8*Math.asin(Math.sqrt(Math.min(1,h)));
 return Number.isFinite(result)?result:null;
}
export function searchAreas(zip:string,radius:number,areas:string[]){
 return radii.includes(radius)?areas.filter(z=>(miles(zip,z)??Infinity)<=radius):[];
}
