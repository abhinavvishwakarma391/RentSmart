import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  "https://ckrqagvfxgimkdqmksuh.supabase.co";

const supabasePublishableKey =
  "sb_publishable_2gsni8gfcHo39cn8dtJq1g_CovhCYVu";

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);