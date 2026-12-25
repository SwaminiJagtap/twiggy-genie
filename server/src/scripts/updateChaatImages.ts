import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function main() {
  const updates = [
    {
      id: "R001",
      image_url: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=800",
    },
    {
      id: "R085",
      image_url: "https://images.unsplash.com/photo-1630383249896-424e482df921?w=800",
    },
  ];

  for (const item of updates) {
    const { error } = await supabase
      .from("restaurants")
      .update({ image_url: item.image_url })
      .eq("id", item.id);

    if (error) throw error;
    console.log(`Updated ${item.id}`);
  }
}

main().catch(console.error);
