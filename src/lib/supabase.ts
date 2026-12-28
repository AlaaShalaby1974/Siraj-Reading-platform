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

/** Where a library image is served from: a file of this site (the first stories), or the public
 *  `library` bucket (stories the platform editor uploads). Stored paths are "library/<slug>/<file>". */
export function libraryAssetUrl(path: string | null, source: string | null | undefined): string | null {
  if (!path) return null;
  if (source !== "storage") return `/${path}`;
  return supabase.storage.from("library").getPublicUrl(path.replace(/^library\//, "")).data.publicUrl;
}
