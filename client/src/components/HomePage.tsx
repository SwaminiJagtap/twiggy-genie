
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Star,
  Clock,
  ArrowRight,
  Utensils,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import {
  getRestaurantsByCity,
  type Restaurant,
  getSavedUser,
} from "../services/api";

import "./HomePage.css";

const cuisineEmojis: Record<string, string> = {
  "North Indian": "🍛",
  "South Indian": "🥘",
  Chinese: "🥡",
  Italian: "🍕",
  Desserts: "🍰",
  Seafood: "🦐",
  Fastfood: "🍔",
  "Fast Food": "🍔",
  Biryani: "🍚",
  Pizza: "🍕",
  default: "🍽️",
};

function HomePage() {
  const user = getSavedUser();
  const city = user?.city || "Pune";

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRestaurants() {
      try {
        setLoading(true);
        setError("");

        const data = await getRestaurantsByCity(city);
        setRestaurants(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load restaurants."
        );
      } finally {
        setLoading(false);
      }
    }

    loadRestaurants();
  }, [city]);

  const cuisines = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(restaurants.map((restaurant) => restaurant.cuisine))
      ),
    ];
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const matchesSearch =
        restaurant.name.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(search.toLowerCase());

      const matchesCuisine =
        selectedCuisine === "All" ||
        restaurant.cuisine === selectedCuisine;

      return matchesSearch && matchesCuisine;
    });
  }, [restaurants, search, selectedCuisine]);

  function getPriceLabel(priceBand: number) {
    return ["", "₹", "₹₹", "₹₹₹"][priceBand] || "₹";
  }

  return (
    <main className="home-page">
      <header className="home-topbar">
        <div>
          <span className="home-greeting">GOOD FOOD, GOOD MOOD ✨</span>
          <h1>What are you craving today?</h1>
          <p>Discover delicious food around you.</p>
        </div>

        <div className="home-location">
          <MapPin size={18} />
          <div>
            <span>DELIVERING TO</span>
            <strong>{city}</strong>
          </div>
        </div>
      </header>

      <section className="home-hero">
        <div className="hero-content">
          <span className="hero-tag">
            <Sparkles size={14} /> YOUR FOOD, YOUR WAY
          </span>

          <h2>
            Hungry?
            <br />
            Let's find your
            <br />
            <span>happiness.</span>
          </h2>

          <p>
            Explore amazing restaurants and discover your next
            favourite meal.
          </p>

          <button
            type="button"
            className="hero-chat-button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("open-genie-chat"))
            }
          >
            Ask Genie for food <ArrowRight size={17} />
          </button>
        </div>

        <div className="hero-food-art" aria-hidden="true">
          <div className="hero-food-circle">🍕</div>
          <span className="floating-food food-one">🍔</span>
          <span className="floating-food food-two">🍜</span>
          <span className="floating-food food-three">🍰</span>
          <span className="floating-sparkle">✦</span>
        </div>
      </section>

      <section className="home-search-section">
        <div className="home-search-box">
          <Search size={21} />
          <input
            type="text"
            placeholder="Search restaurants or cuisines..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </section>

      <section className="home-cuisine-section">
        <div className="home-section-heading">
          <div>
            <span className="section-eyebrow">EXPLORE BY TASTE</span>
            <h2>What are you in the mood for?</h2>
          </div>
        </div>

        <div className="cuisine-list">
          {cuisines.map((cuisine) => (
            <button
              type="button"
              key={cuisine}
              className={`cuisine-chip ${
                selectedCuisine === cuisine ? "selected" : ""
              }`}
              onClick={() => setSelectedCuisine(cuisine)}
            >
              <span>
                {cuisine === "All"
                  ? "🍽️"
                  : cuisineEmojis[cuisine] || cuisineEmojis.default}
              </span>
              {cuisine}
            </button>
          ))}
        </div>
      </section>

      <section className="home-restaurant-section">
        <div className="home-section-heading restaurant-heading">
          <div>
            <span className="section-eyebrow">HANDPICKED FOR YOU</span>
            <h2>Popular restaurants</h2>
            <p>Great places to order from in {city}.</p>
          </div>
          <span className="restaurant-count">
            {restaurants.length} places
          </span>
        </div>

        {loading ? (
          <div className="home-state">
            <RefreshCw className="loading-icon" size={28} />
            <p>Finding delicious places near you...</p>
          </div>
        ) : error ? (
          <div className="home-state">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="home-state">
            <Utensils size={32} />
            <h3>No restaurants found</h3>
            <p>Try another search or cuisine.</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCuisine("All");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="home-restaurant-grid">
            {filteredRestaurants.map((restaurant) => (
              <article
                className="home-restaurant-card"
                key={restaurant.id}
              >
                <div className="restaurant-card-art">
                  <span className="restaurant-food-emoji">
                    {cuisineEmojis[restaurant.cuisine] ||
                      cuisineEmojis.default}
                  </span>

                  <span className="restaurant-card-cuisine">
                    {restaurant.cuisine}
                  </span>

                  {restaurant.is_open && (
                    <span className="restaurant-open-label">
                      OPEN
                    </span>
                  )}
                </div>

                <div className="restaurant-card-info">
                  <h3>{restaurant.name}</h3>
                  <p className="restaurant-description">
                    {restaurant.description}
                  </p>

                  <div className="restaurant-card-meta">
                    <span className="restaurant-rating">
                      <Star size={14} fill="currentColor" />
                      {restaurant.rating.toFixed(1)}
                    </span>

                    <span>
                      <Clock size={14} />
                      {restaurant.open_hours}
                    </span>

                    <span>{getPriceLabel(restaurant.price_band)}</span>
                  </div>

                  <div className="restaurant-card-footer">
                    <span>
                      {restaurant.is_open ? "Available now" : "Currently closed"}
                    </span>
                    <ArrowRight size={17} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default HomePage;
