"use client";
import { useState } from "react";
import { Copy } from "lucide-react";

export function InboxAddress({ address }: { address: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setStatus("Address copied.");
    } catch {
      setStatus("Unable to copy automatically. Select and copy the address above.");
    }
  }
  return <div style={{display:"grid",gap:12,minWidth:0}}>
    <code style={{overflowWrap:"anywhere",userSelect:"all"}}>{address}</code>
    <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:12}}>
      <button type="button" className="button secondary" style={{minHeight:44,margin:0}} onClick={copy}><Copy size={16} aria-hidden="true"/> Copy address</button>
      <span role="status" className="muted">{status}</span>
    </div>
  </div>;
}
