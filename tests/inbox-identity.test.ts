import {test} from "node:test";
import assert from "node:assert/strict";
import {compareInboxIdentity} from "../lib/inbox-identity";
const doc={name:"Luna",species:"Feline",breed:"Domestic Shorthair",birthDate:"August 20, 2023",microchip:null};
const pet={...doc,species:"cat",birthDate:"2023-08-20"};
test("missing chip remains unknown",()=>assert.equal(compareInboxIdentity(doc,pet).status,"unknown"));
test("matching chip and name match",()=>assert.equal(compareInboxIdentity({...doc,microchip:"123"},{...pet,microchip:"123"}).status,"match"));
test("name conflict blocks",()=>assert.equal(compareInboxIdentity(doc,{...pet,name:"Bella"}).status,"mismatch"));
test("date conflict blocks",()=>assert.equal(compareInboxIdentity(doc,{...pet,birthDate:"2022-08-20"}).status,"mismatch"));
test("chip conflict blocks",()=>assert.equal(compareInboxIdentity({...doc,microchip:"123"},{...pet,microchip:"456"}).status,"mismatch"));

test("placeholders never establish identity",()=>{
 for(const microchip of [" ", "Unknown","N/A","Not recorded","—"]){
  assert.equal(compareInboxIdentity({...doc,microchip},{...pet,microchip}).status,"unknown");
 }
});
test("calendar rollover and species conflict block a matching chip",()=>{
 const a={...pet,microchip:"123"};
 for(const change of [{birthDate:"2023-02-30"},{birthDate:"February 30, 2023"},{species:"dog"},{breed:"Siamese"}]){
  assert.equal(compareInboxIdentity({...a,...change},a).status,"mismatch");
 }
});
