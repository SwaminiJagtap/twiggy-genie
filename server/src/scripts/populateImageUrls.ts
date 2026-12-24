
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

const dataDir = path.resolve(process.cwd(), "src/data/official");

const restaurants = JSON.parse(
  fs.readFileSync(path.join(dataDir, "restaurants.json"), "utf-8")
);

const dishes = JSON.parse(
  fs.readFileSync(path.join(dataDir, "dishes.json"), "utf-8")
);

// Representative food photographs grouped by cuisine.
const cuisineImages: Record<string, string> = {
  "South Indian":
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=800",
  "North Indian":
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800",
  Chinese:
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800",
  Italian:
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800",
  FastFood:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800",
  Desserts:
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800",
  default:
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800",
};

// Choose a representative photograph based on dish name.
function getDishImage(name: string): string {
  const n = name.toLowerCase();

  if (/dosa|idli|uttapam|upma|vada|sambar/.test(n))
    return "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=800";

  if (/pizza|pasta|lasagna/.test(n))
    return "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800";

  if (/burger|sandwich|fries/.test(n))
    return "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800";

  if (/biryani|rice|pulao|fried rice/.test(n))
    return "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=800";

  if (/cake|ice cream|brownie|dessert|gulab jamun/.test(n))
    return "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800";

  if (/noodle|manchurian|momos|chow mein/.test(n))
    return "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800";

  if (/paneer|butter chicken|curry|dal|tikka/.test(n))
    return "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800";

  return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";
}

async function updateImages() {
  try {
    console.log("Starting image URL population...");

    // Update restaurants in groups by cuisine.
    const restaurantGroups = new Map<string, string[]>();

    for (const restaurant of restaurants) {
      const cuisine = restaurant.cuisine;
      const ids = restaurantGroups.get(cuisine) ?? [];
      ids.push(restaurant.id);
      restaurantGroups.set(cuisine, ids);
    }

    for (const [cuisine, ids] of restaurantGroups) {
      const image =
        cuisineImages[cuisine] ?? cuisineImages.default;

      const { error } = await supabase
        .from("restaurants")
        .update({ image_url: image })
        .in("id", ids);

      if (error) throw error;

      console.log(`Restaurant images updated: ${cuisine}`);
    }

    // Update dishes in groups sharing the same representative image.
    const dishGroups = new Map<string, string[]>();

    for (const dish of dishes) {
      const image = getDishImage(dish.name);
      const ids = dishGroups.get(image) ?? [];
      ids.push(dish.id);
      dishGroups.set(image, ids);
    }

    for (const [image, ids] of dishGroups) {
      const { error } = await supabase
        .from("dishes")
        .update({ image_url: image })
        .in("id", ids);

      if (error) throw error;

      console.log(`Dish images updated: ${ids.length}`);
    }

    console.log("Image URL population completed!");
  } catch (error) {
    console.error("Image population failed:", error);
    process.exitCode = 1;
  }
}

updateImages();
