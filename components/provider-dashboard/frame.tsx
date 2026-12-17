import Link from "next/link";
import {PawPrint} from "lucide-react";
import {signOut} from "@/app/actions";
import "./studio.css";
export function ProviderFrame({children,preview=false}:{children:React.ReactNode;preview?:boolean}){
 return <main className="st-page ep-services"><header><Link className="st-brand" href="/provider/dashboard"><PawPrint/>EverPaw Business</Link>{!preview&&<form action={signOut}><button>Sign out</button></form>}</header>{children}</main>;
}
