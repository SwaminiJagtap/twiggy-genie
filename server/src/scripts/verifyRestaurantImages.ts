
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function main() {
  const { data, error } = await supabase
    .from("restaurants")
    .select("id, cuisine, image_url");

  if (error) throw error;

  const restaurants = data ?? [];
  const uniqueImages = new Set(
    restaurants.map((r) => r.image_url).filter(Boolean)
  );

  console.log("\nRESTAURANT IMAGE VERIFICATION");
  console.log("Total restaurants:", restaurants.length);
  console.log("Unique image URLs:", uniqueImages.size);
  console.log(
    "Missing images:",
    restaurants.filter((r) => !r.image_url).length
  );

  const cuisines = [...new Set(restaurants.map((r) => r.cuisine))];

  console.table(
    cuisines.map((cuisine) => {
      const items = restaurants.filter((r) => r.cuisine === cuisine);

      return {
        cuisine,
        count: items.length,
        uniqueImages: new Set(items.map((r) => r.image_url)).size,
      };
    })
  );
}

main().catch(console.error);
