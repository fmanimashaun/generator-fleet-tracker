import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.local and fill it in.`);
  return value;
}

// One Supabase client per request, acting as the signed-in user.
// Every query runs under that user's row-level security; the app never uses the service key.
export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy refreshes them.
        }
      },
    },
  });
}

export type Profile = { id: string; full_name: string; role: "facilities_admin" | "site_lead"; site_id: string | null };

// Returns the signed-in user's profile, or sends them to /login.
export async function requireProfile(): Promise<{ supabase: Awaited<ReturnType<typeof supabaseServer>>; profile: Profile }> {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile, error } = await supabase
    .from("profiles").select("id, full_name, role, site_id").eq("id", user.id).single();
  if (error || !profile) throw new Error("Signed in, but no profile row exists for this user. Run `npm run users:create`.");
  return { supabase, profile: profile as Profile };
}
