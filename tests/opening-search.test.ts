import {test} from "node:test";
import assert from "node:assert/strict";
import {categoryOf,miles,searchAreas} from "../lib/opening-search";
import {appointmentCalendar} from "../lib/opening-calendar";
import type {Offer} from "../lib/linked-demo";
test("ZIP distances preserve leading zeros and reject unknown areas",()=>{
 assert.equal(miles("28027","28027"),0);
 assert.equal(miles("02108","02108"),0);
 assert.equal(miles("00000","28027"),null);
 const distance=miles("28202","28027");
 assert.ok(distance&&distance>5&&distance<50);
 assert.deepEqual(searchAreas("28202",5,["28027"]),[]);
 assert.deepEqual(searchAreas("28202",50,["28027","10001"]),["28027"]);
 assert.deepEqual(searchAreas("28202",51,["28027"]),[]);
});
test("service grouping preserves clinical and boarding distinctions",()=>{
 assert.equal(categoryOf("Nail trim"),"Grooming");
 assert.equal(categoryOf("Bath"),"Grooming");
 assert.equal(categoryOf("Veterinary care"),"Veterinary care");
 assert.equal(categoryOf("Boarding"),"Boarding");
});
test("calendar export requires a confirmed reservation and escapes text",()=>{
 const o:Offer={id:"slot",provider:"Demo, Clinic; A\r\nATTENDEE:bad",zip:"28027",service:"Grooming",
 starts:"2026-12-22T10:30:00-05:00",state:"confirmed",request:"56775029-a6b4-471c-985a-084f2ff4c859",pet:"private",expires:null,seen:true,discount:10,cents:8500};
 const file=appointmentCalendar(o,o.starts);
 assert.match(file,/DTSTART:20261222T153000Z/);
 assert.doesNotMatch(file,/\r\nATTENDEE|private/);
 assert.ok(file.split("\r\n").every(line=>Buffer.byteLength(line)<=75));
 assert.throws(()=>appointmentCalendar({...o,state:"cancelled"},o.starts));
});
