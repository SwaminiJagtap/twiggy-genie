import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function main() {
  const { data, error } = await supabase
    .from("restaurants")
    .select("id, name, cuisine, image_url")
    .in("name", ["Chaat Hub 1", "Sweet Corner 85"]);

  if (error) throw error;
  console.table(data);
}

main().catch(console.error);
