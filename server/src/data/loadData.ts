import fs from "node:fs";
import path from "node:path";

const dataDirectory = __dirname;

export const restaurants = JSON.parse(
  fs.readFileSync(
    path.join(dataDirectory, "restaurants.json"),
    "utf-8"
  )
);

export const dishes = JSON.parse(
  fs.readFileSync(
    path.join(dataDirectory, "dishes.json"),
    "utf-8"
  )
);

console.log(`Loaded ${restaurants.length} restaurants`);
console.log(`Loaded ${dishes.length} dishes`);