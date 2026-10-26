import { supabase } from "@/integrations/supabase/client";
import { check } from "./marketplace";
import type { Database } from "@/integrations/supabase/types";
export type FairPrice = Database["public"]["Tables"]["fair_prices"]["Row"];
export async function getFairPrices() { const result = await supabase.from("fair_prices").select("*").order("as_of", { ascending: false }); check(result); return result.data ?? []; }