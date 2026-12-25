import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function main() {
  const { data, error } = await supabase
    .from("dishes")
    .select("*")
    .in("restaurant_id", ["R001", "R085"])
    .limit(30);

  if (error) throw error;

  console.log("Dishes found:", data?.length);
  console.dir(data, { depth: null });
}

main().catch(console.error);