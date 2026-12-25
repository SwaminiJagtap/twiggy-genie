import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function main() {
  const { data: profiles, error: profileError } = await supabase
    .from("user_profiles")
    .select("*")
    .limit(10);

  if (profileError) throw profileError;

  console.log("USER PROFILES:");
  console.dir(profiles, { depth: null });

  const { data: dishes, error: dishError } = await supabase
    .from("dishes")
    .select("id, name, veg_type, jain_friendly")
    .eq("restaurant_id", "R001")
    .eq("veg_type", "veg");

  if (dishError) throw dishError;

  console.log("VEGETARIAN DISHES:", dishes?.length);
}

main().catch(console.error);
