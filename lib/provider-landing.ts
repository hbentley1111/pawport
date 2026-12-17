import type {createClient} from "./supabase/server";

type DB=Awaited<ReturnType<typeof createClient>>;

// Use the same membership-scoped lookup as the business dashboard.
export async function businessLanding(db:Pick<DB,"rpc">){
 const {data,error}=await db.rpc("my_service_provider_dashboard");
 if(error)throw new Error("Unable to check business access.");
 return Array.isArray(data)&&data.some(org=>org?.status==="active");
}
