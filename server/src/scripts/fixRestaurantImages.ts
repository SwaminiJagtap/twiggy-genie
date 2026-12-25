
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

const cuisineImages: Record<string, string[]> = {
  "South Indian": [
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=800",
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=800",
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=800",
  ],
  "North Indian": [
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800",
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800",
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800",
  ],
  Chinese: [
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800",
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800",
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800",
  ],
  Biryani: [
    "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=800",
    "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=800",
    "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800",
  ],
  "Street Food": [
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800",
    "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=800",
    "https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=800",
  ],
  Healthy: [
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800",
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800",
  ],
  Desserts: [
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800",
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800",
    "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800",
  ],
  Seafood: [
    "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=800",
    "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800",
    "https://images.unsplash.com/photo-1559847844-5315695dadae?w=800",
  ],
};

async function main() {
  const applyChanges = process.argv.includes("--apply");

  const { data: restaurants, error } = await supabase
    .from("restaurants")
    .select("id, name, cuisine, image_url")
    .order("id");

  if (error) throw error;

  if (!restaurants?.length) {
    throw new Error("No restaurants found.");
  }

  // Specific corrections for the two restaurants
  // that appeared together with identical images.
  const imageOverrides: Record<string, string> = {
    R029: cuisineImages["South Indian"][0],
    R071: cuisineImages["South Indian"][1],
  };

  const updates = restaurants.map((restaurant) => {
    const images = cuisineImages[restaurant.cuisine];

    if (!images) {
      throw new Error(`Missing image mapping: ${restaurant.cuisine}`);
    }

    const newImage =
      imageOverrides[restaurant.id] ??
      images[
        Number(restaurant.id.replace(/\D/g, "")) % images.length
      ];

    return {
      ...restaurant,
      new_image_url: newImage,
    };
  });

  console.log("\nRESTAURANT IMAGE PREVIEW");

  console.table(
    updates
      .filter((r) => ["R029", "R071"].includes(r.id))
      .map((r) => ({
        id: r.id,
        name: r.name,
        cuisine: r.cuisine,
        newImage: r.new_image_url,
      }))
  );

  console.log(
    "\nTotal unique URLs:",
    new Set(updates.map((r) => r.new_image_url)).size
  );

  if (!applyChanges) {
    console.log("\nPREVIEW ONLY. No database changes made.");
    return;
  }

  for (const restaurant of updates) {
    const { error: updateError } = await supabase
      .from("restaurants")
      .update({ image_url: restaurant.new_image_url })
      .eq("id", restaurant.id);

    if (updateError) {
      throw new Error(
        `Failed updating ${restaurant.id}: ${updateError.message}`
      );
    }
  }

  console.log("\nRestaurant images updated successfully!");
}

main().catch((error) => {
  console.error("Image update failed:", error);
  process.exitCode = 1;
});
