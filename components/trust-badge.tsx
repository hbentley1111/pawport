import { ShieldCheck, ShieldAlert, Clock3, ShieldX } from "lucide-react";
import { trustLabel, type Trust } from "@/lib/records";
import { formatDate } from "@/lib/validation";
export function TrustBadge({ trust }: { trust: Trust }) {
  const verified = trustLabel(trust) === "Vet verified" && trust.request_status !== "revoked";
  const pending = !verified && trust.request_status === "pending";
  const revoked = trust.request_status === "revoked";
  const Icon = verified ? ShieldCheck : revoked ? ShieldX : pending ? Clock3 : ShieldAlert;
  const label = verified ? "Veterinarian verified" : revoked ? "Verification revoked" : pending ? "Pending verification" : trustLabel(trust) === "Document supported" ? "Document supported · Unverified" : "Unverified · Owner entered";
  return (
    <div className="trust-detail">
      <span className={`trust-badge ${verified ? "trust-verified" : "trust-document"}`} style={{background: verified ? "#103344" : "#352a1b", color: verified ? "#67e8f9" : "#fcd58a", border: "1px solid currentColor"}}>
        <Icon size={15} aria-hidden="true" /> {label}
      </span>
      {verified ? <small>Verified by {trust.verified_by}<br />{formatDate(trust.verified_at || null)}</small> : <small>Not verified proof of vaccination</small>}
    </div>
  );
}
