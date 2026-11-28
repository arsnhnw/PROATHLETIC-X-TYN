import { isSupabaseConfigured } from "@/lib/config";
import type { Styles } from "./types";

/** Visible only when the storefront runs on seed data (no Supabase connected). */
export function DemoNotice({ styles }: { styles?: Styles }) {
  if (isSupabaseConfigured) return null;
  return (
    <div className={styles?.demo} role="note" style={styles ? undefined : { background: "#fff4c2", color: "#3a2f00", fontSize: 12, padding: "6px 16px", textAlign: "center" }}>
      Demo mode — showing seed catalog data. Connect Supabase to enable live inventory, checkout and admin.
    </div>
  );
}
