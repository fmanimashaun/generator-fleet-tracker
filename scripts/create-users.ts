// Creates the two demo logins and their profiles in YOUR Supabase project.
// Needs the secret key (formerly "service role"), which must stay on your machine: never commit it,
// never put it in the deployed app's environment.
//
//   npm run users:create
//
// Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and DEMO_PASSWORD from .env.local.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY;
const password = process.env.DEMO_PASSWORD;
if (!url || !serviceKey || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and DEMO_PASSWORD in .env.local first.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("DEMO_PASSWORD must be at least 10 characters.");
  process.exit(1);
}

const EASTGATE = "11111111-1111-4111-8111-000000000002";
const DEMO = [
  { email: "admin@example.test", full_name: "Demo Facilities Admin", role: "facilities_admin", site_id: null },
  { email: "eastgate.lead@example.test", full_name: "Demo Eastgate Site Lead", role: "site_lead", site_id: EASTGATE },
] as const;

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

for (const u of DEMO) {
  const { data: list, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  let user = list.users.find((x) => x.email === u.email);
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({ email: u.email, password, email_confirm: true });
    if (error) throw error;
    user = data.user;
    console.log(`created ${u.email}`);
  } else {
    console.log(`exists  ${u.email}`);
  }
  const { error } = await supabase.from("profiles")
    .upsert({ id: user.id, full_name: u.full_name, role: u.role, site_id: u.site_id });
  if (error) throw error;
}
console.log("Done. Sign in with either email and DEMO_PASSWORD.");
