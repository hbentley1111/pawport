import "server-only";
import { z } from "zod";

const address = z.object({emailAddress:z.object({address:z.string()})});
const message = z.object({id:z.string(),subject:z.string().nullable().optional(),receivedDateTime:z.string(),from:address.optional(),toRecipients:z.array(address),ccRecipients:z.array(address).default([]),bccRecipients:z.array(address).default([]),hasAttachments:z.boolean()});
const page = z.object({value:z.array(message),"@odata.nextLink":z.string().optional()});

export function petRecipientToken(recipients: string[], mailbox: string): string | null {
  const [local,domain]=mailbox.toLowerCase().split("@");
  const tokens=new Set<string>();
  for(const recipient of recipients){
    const [name,host,...rest]=recipient.toLowerCase().split("@");
    if(rest.length || host!==domain || !name.startsWith(local+"+")) continue;
    const token=name.slice(local.length+1);
    if(!/^[a-z0-9][a-z0-9-]{0,23}-[0-9a-f]{16}$/.test(token) && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(token)) return null;
    tokens.add(token);
  }
  return tokens.size===1 ? [...tokens][0] : null;
}

export async function readGraphInboxPage(nextLink?: string) {
  if(process.env.EVERPAW_GRAPH_ENABLED!=="true") throw new Error("Graph integration disabled");
  const tenant=process.env.MICROSOFT_TENANT_ID;
  const client=process.env.MICROSOFT_CLIENT_ID;
  const secret=process.env.MICROSOFT_CLIENT_SECRET;
  const mailbox=process.env.MICROSOFT_RECORDS_MAILBOX;
  if(!tenant || !/^[0-9a-f-]{36}$/i.test(tenant) || !client || !secret || mailbox!=="records@everpawhealthid.com") throw new Error("Graph configuration unavailable");
  const base="https://graph.microsoft.com/v1.0/users/"+encodeURIComponent(mailbox)+"/mailFolders/inbox/messages";
  const url=new URL(nextLink || base);
  if(url.origin!=="https://graph.microsoft.com" || decodeURIComponent(url.pathname)!==decodeURIComponent(new URL(base).pathname) || url.username || url.password) throw new Error("Invalid Graph continuation");
  if(!nextLink){url.searchParams.set("$top","25");url.searchParams.set("$select","id,subject,receivedDateTime,from,toRecipients,ccRecipients,bccRecipients,hasAttachments");}
  const token=await graphAccessToken();
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Prefer:'IdType="ImmutableId"'},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error("Graph mailbox request failed: "+response.status);
  return page.parse(await response.json());
}

async function graphAccessToken(){
  if(process.env.EVERPAW_GRAPH_ENABLED!=="true") throw new Error("Graph disabled");
  const tenant=process.env.MICROSOFT_TENANT_ID, client=process.env.MICROSOFT_CLIENT_ID, secret=process.env.MICROSOFT_CLIENT_SECRET;
  if(!tenant || !/^[0-9a-f-]{36}$/i.test(tenant) || !client || !secret) throw new Error("Graph configuration unavailable");
  const auth=await fetch("https://login.microsoftonline.com/"+tenant+"/oauth2/v2.0/token",{method:"POST",body:new URLSearchParams({client_id:client,client_secret:secret,scope:"https://graph.microsoft.com/.default",grant_type:"client_credentials"}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!auth.ok) throw new Error("Graph authentication failed: "+auth.status);
  const token=z.object({access_token:z.string().min(1)}).parse(await auth.json()).access_token;
  return token;
}
export async function readGraphAttachments(messageId:string){
  if(process.env.EVERPAW_GRAPH_ATTACHMENTS_ENABLED!=="true" || process.env.MICROSOFT_RECORDS_MAILBOX!=="records@everpawhealthid.com") throw new Error("Attachments disabled");
  const token=await graphAccessToken();
  const url="https://graph.microsoft.com/v1.0/users/records%40everpawhealthid.com/messages/"+encodeURIComponent(messageId)+"/attachments?$top=6";
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Prefer:'IdType="ImmutableId"'},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error("Attachment request failed: "+response.status);
  const reader=response.body?.getReader(); if(!reader) throw new Error("Missing response");
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>6000000){await reader.cancel();throw new Error("Attachment response exceeds beta limit");}chunks.push(value);}
  const result=z.object({value:z.array(z.object({"@odata.type":z.string(),name:z.string().optional(),contentType:z.string().optional(),contentBytes:z.string().optional(),isInline:z.boolean().optional()})).max(5),"@odata.nextLink":z.string().optional()}).parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  if(result["@odata.nextLink"]) throw new Error("Too many attachments");
  return result.value;
}
