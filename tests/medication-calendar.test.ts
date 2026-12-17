import {test} from "node:test";
import assert from "node:assert/strict";
import {medicationCalendar} from "../lib/medication";
test("Medication calendar alarms use UTC and omit past and resolved doses",()=>{
 const file=medicationCalendar([{id:"later",due:"2026-12-22T13:00:00Z",logged:null,outcome:null},{id:"earlier",due:"2026-12-20T13:00:00Z",logged:null,outcome:null},{id:"resolved",due:"2026-12-24T13:00:00Z",outcome:"skipped",logged:"2026-12-24T13:00:00Z"}],new Date("2026-12-21T00:00:00Z"));
 assert.equal(file.match(/BEGIN:VALARM/g)?.length,1);
 assert.match(file,/DTSTART:20261222T130000Z/);
 assert.ok(!file.includes("earlier")&&!file.includes("resolved"));
});
