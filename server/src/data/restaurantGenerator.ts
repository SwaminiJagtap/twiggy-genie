
import fs from "node:fs";
import path from "node:path";

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  city: string;
  area: string;
  rating: number;
  priceForTwo: number;
  isVegOnly: boolean;
  isOpen: boolean;
  openingTime: string;
  closingTime: string;
  preparationTime: number;
  deliveryDistanceKm: number;
}

const cities = [
  { city: "Pune", areas: ["Baner", "Hinjewadi", "Wakad", "Kothrud"] },
  { city: "Mumbai", areas: ["Andheri", "Bandra", "Powai", "Thane"] },
  { city: "Bangalore", areas: ["Whitefield", "Indiranagar", "Koramangala"] },
  { city: "Hyderabad", areas: ["Gachibowli", "Madhapur", "Kondapur"] },
  { city: "Delhi", areas: ["Rohini", "Dwarka", "Saket"] },
  { city: "Nashik", areas: ["College Road", "Gangapur Road", "Indira Nagar"] }
];

const cuisines = [
  "North Indian",
  "South Indian",
  "Chinese",
  "Italian",
  "Maharashtrian",
  "Mexican",
  "Fast Food",
  "Continental",
  "Punjabi",
  "Street Food"
];

const restaurantNames = [
  "Spice Garden",
  "Food Junction",
  "Urban Tadka",
  "Taste Hub",
  "Royal Kitchen",
  "Desi Delight",
  "Food Factory",
  "The Hungry Bowl",
  "Masala House",
  "Flavour Town",
  "Curry Corner",
  "Tasty Treats",
  "Urban Bites",
  "The Food Studio",
  "Fresh Feast",
  "Golden Spoon",
  "Green Leaf",
  "The Wok House",
  "Kitchen Stories",
  "Flavour Express"
];

function generateRestaurants(): Restaurant[] {
  const restaurants: Restaurant[] = [];

  for (let i = 0; i < 120; i++) {
    const cityInfo = cities[i % cities.length];
    const cuisine = cuisines[i % cuisines.length];
    const area = cityInfo.areas[i % cityInfo.areas.length];
    const name = restaurantNames[i % restaurantNames.length];

    restaurants.push({
      id: `REST${String(i + 1).padStart(3, "0")}`,
      name: `${name} ${Math.floor(i / restaurantNames.length) + 1}`,
      cuisine,
      city: cityInfo.city,
      area,
      rating: Number((3.5 + (i % 15) * 0.1).toFixed(1)),
      priceForTwo: 200 + (i % 10) * 100,
      isVegOnly: i % 3 === 0,
      isOpen: true,
      openingTime: "10:00",
      closingTime: "23:00",
      preparationTime: 15 + (i % 6) * 5,
      deliveryDistanceKm: 2 + (i % 10)
    });
  }

  return restaurants;
}

const restaurants = generateRestaurants();

const outputPath = path.join(__dirname, "restaurants.json");

fs.writeFileSync(
  outputPath,
  JSON.stringify(restaurants, null, 2),
  "utf-8"
);

console.log(`Successfully generated ${restaurants.length} restaurants!`);
console.log(`Saved to: ${outputPath}`);
