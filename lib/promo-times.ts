import {availableTimes} from "./linked-demo";
import {connection} from "next/server";

export async function campaignTimes(){
 await connection();
 return availableTimes(Date.now());
}
