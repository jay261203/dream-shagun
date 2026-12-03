import { createClient } from "@/lib/supabase/server";

/** Which template this invitation uses, read with the signed-in person's login. Null when it cannot be read (the caller then uses the default). */
export async function templateIdOf(weddingId: string): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("weddings").select("template_id").eq("id", weddingId).maybeSingle();
    return typeof data?.template_id === "string" ? data.template_id : null;
  } catch {
    return null;
  }
}
