import Link from "next/link";
import type { Profile } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

export function Header({ profile }: { profile: Profile }) {
  return (
    <header className="top">
      <Link href="/">Generator Fleet Tracker</Link>
      <form action={signOut}>
        <span style={{ color: "var(--muted)", marginRight: 12 }}>
          {profile.full_name} · {profile.role === "facilities_admin" ? "Facilities admin" : "Site lead"}
        </span>
        <button className="link" type="submit">Sign out</button>
      </form>
    </header>
  );
}
