import {test} from "node:test";
import assert from "node:assert/strict";
import {eligible,type Deal} from "../lib/promo-feed";
test("Promotional matches respect consent and both ZIP radii",()=>{
 const local={zip:"28027",audience:"nearby",radius:5,past:false} as Deal;
 assert.equal(eligible([local],"28027",50,{}).length,0);
 assert.equal(eligible([local],"28027",50).length,1);
 assert.equal(eligible([local],"10001",50,{nearby:true}).length,0);
 const repeat={...local,past:true,audience:"returning"};
 assert.equal(eligible([repeat],"10001",5,{nearby:true}).length,0);
 assert.equal(eligible([repeat],"10001",5,{returning_ok:true}).length,1);
 assert.equal(eligible([{...repeat,past:false}],"28027",5).length,0);
});
