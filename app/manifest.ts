import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
 return { id:"/", name:"EverPaw", short_name:"EverPaw", description:"Your pet’s health, identity and care.", start_url:"/", scope:"/", display:"standalone", background_color:"#f5f5f7", theme_color:"#f5f5f7", icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"},{src:"/apple-icon",sizes:"180x180",type:"image/png"}] };
}
