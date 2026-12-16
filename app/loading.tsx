import { PawPrint } from "lucide-react";
export default function Loading() {
  return (
    <main aria-busy="true" style={{minHeight:"100dvh",background:"#080f1b",color:"#eaf2ff",display:"grid",placeItems:"center",padding:"24px"}}>
      <div role="status" style={{display:"grid",justifyItems:"center",gap:12}}>
        <PawPrint size={36} color="#22d3ee" aria-hidden="true"/>
        <span style={{fontSize:24,fontWeight:700,letterSpacing:"-.04em"}}>Ever<span style={{color:"#22d3ee"}}>Paw</span></span>
        <span style={{fontSize:13,color:"#9aaabd"}}>Loading…</span>
        <progress aria-label="Loading page" style={{width:100,height:4,accentColor:"#22d3ee"}}/>
      </div>
    </main>
  );
}
