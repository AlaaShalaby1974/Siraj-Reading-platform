import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/** The ACALA database (Supabase project ACALA-Development). The publishable key is public by design:
 *  every row is guarded by row-level security in the database, not by hiding this key. */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "https://xpcdxzviqdtltesycjuz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_8UFw5EOS18TlzxQCW2NARA_gpXxTfG4";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "siraj-auth" },
});
