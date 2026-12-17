import Link from "next/link";
import {linkedDemo} from "@/lib/linked-demo";
import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/forms";
import { ShieldCheck, HeartPulse, QrCode, CalendarDays } from "lucide-react";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; mode?: string }> }) {
  const { error, mode } = await searchParams;
  return (
    <main className="ep-entry">
      <section className="ep-entry-hero">
        <Brand />
        <div className="ep-entry-copy">
          <p className="ep-kicker">YOUR PET’S LIFE. CONNECTED.</p>
          <h1>More life.<br />More love.<br /><span>Less worry.</span></h1>
          <p>Less paperwork. More paw prints.</p>
        </div>
        <div className="ep-entry-features">
          <span><HeartPulse size={19} /> Health history</span>
          <span><QrCode size={19} /> Digital Health ID</span>
          <span><CalendarDays size={19} /> Everyday care</span>
        </div>
      </section>
      <section className="ep-entry-panel">
        <div className="ep-entry-form">
          <p className="ep-kicker">YOUR PET’S WORLD, CONNECTED</p>
          <h2>Welcome to EverPaw.</h2>
          <p>Make caring for them a little simpler.</p>
          {error && <p role="alert" className="feedback error">That confirmation link is invalid or expired. Try signing in, or create your account again for a new email.</p>}
          <AuthForm signInFirst={mode === "signin"} />
          {linkedDemo && process.env.VERCEL_ENV==="preview" && process.env.VERCEL_GIT_COMMIT_REF==="everpaw-mobile" && <Link href="/demo" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:48,color:"#76e5ff",fontWeight:600}}>Explore the interactive demo →</Link>}
          <div className="ep-entry-trust"><ShieldCheck size={17} /> Private by default. Shared on your terms.</div>
        </div>
      </section>
    </main>
  );
}
