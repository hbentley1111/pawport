import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, UserRound, LockKeyhole, LogOut } from "lucide-react";
import { createClient, configured } from "@/lib/supabase/server";
import { accountProfile } from "@/lib/account";
import { OwnerAppFrame } from "@/components/owner-app-frame";
import { ProfileForm, PasswordForm } from "@/components/account-forms";
import { signOut } from "@/app/actions";
import { Submit } from "@/components/forms";
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  if (!configured()) redirect("/login");
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) redirect("/login");
  const profile = accountProfile(user.user_metadata);
  return (
    <OwnerAppFrame>
      <main className="setup-page account-page ep-account">
        <div className="account-container">
          <Link href="/" className="account-back">
            <ArrowLeft size={15} /> Back to overview
          </Link>
          <div className="account-heading">
            <p className="eyebrow">YOUR ACCOUNT</p>
            <h1>Settings</h1>
            <p className="muted">
              Manage your personal details and keep your account secure.
            </p>
          </div>
          <div className="account-grid">
            <section className="account-card" aria-labelledby="details-title">
              <span className="stat-icon green">
                <UserRound size={22} />
              </span>
              <h2 id="details-title">Account holder</h2>
              <p className="muted">
                These details are private and never appear on a shared pet
                passport.
              </p>
              <ProfileForm
                name={profile.full_name}
                phone={profile.contact_phone}
                email={user.email ?? ""}
              />
            </section>
            <section className="account-card" aria-labelledby="security-title">
              <span className="stat-icon lilac">
                <LockKeyhole size={22} />
              </span>
              <h2 id="security-title">Password & security</h2>
              <p className="muted">
                Confirm your current password to choose a new one.
              </p>
              <PasswordForm />
            </section>
          </div>
          <section className="ep-settings-links"><h2>Care & services</h2>
          <Link href="/costs">Costs &amp; planning</Link>
          <Link href="/quotes">Provider quotes</Link>
          <Link href="/insurance">Insurance &amp; coverage</Link>
          <Link className="document-link" href="/services">
            Discover local pet services
          </Link>
          <Link className="document-link" href="/connections">
            Provider scheduling connections
          </Link>
          </section><section className="ep-settings-links"><h2>Business tools</h2>
          <Link className="document-link" href="/provider">
            Provider verification workspace
          </Link>
          <Link className="document-link" href="/provider/claims">
            My business claims
          </Link>

          <Link className="document-link" href="/provider/dashboard">
            Business dashboard
          </Link>
          <Link className="document-link" href="/provider/businesses">
            Business profiles
          </Link>
          </section>
          <div className="account-signout">
            <div>
              <h3>Sign out</h3>
              <p className="muted">Sign out of your EverPaw account.</p>
            </div>
            <form action={signOut}>
              <Submit>
                <LogOut size={16} /> Sign out
              </Submit>
            </form>
          </div>
        </div>
      </main>
    </OwnerAppFrame>
  );
}
