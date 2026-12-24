
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Star,
  Clock,
  SlidersHorizontal,
  Utensils,
  RefreshCw,
} from "lucide-react";

import {
  getRestaurantsByCity,
  getSavedUser,
} from "../services/api";

import type { Restaurant } from "../services/api";

function RestaurantPage() {
  const savedUser = getSavedUser();
  const city = savedUser?.city || "";

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [openOnly, setOpenOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadRestaurants() {
    if (!city) {
      setError("Your city is not available. Please update your profile.");
      setLoading(false);
      return;
    }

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

  useEffect(() => {
    void loadRestaurants();
  }, [city]);

  const cuisines = useMemo(() => {
    const uniqueCuisines = Array.from(
      new Set(
        restaurants
          .map((restaurant) => restaurant.cuisine)
          .filter(Boolean)
      )
    );

    return ["All", ...uniqueCuisines];
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const searchMatch =
        restaurant.name.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.description.toLowerCase().includes(search.toLowerCase());

      const cuisineMatch =
        selectedCuisine === "All" ||
        restaurant.cuisine === selectedCuisine;

      const openMatch = !openOnly || restaurant.is_open;

      return searchMatch && cuisineMatch && openMatch;
    });
  }, [restaurants, search, selectedCuisine, openOnly]);

  function getPriceLabel(priceBand: number) {
    if (priceBand <= 1) return "Budget friendly";
    if (priceBand === 2) return "Moderate";
    return "Premium";
  }

  function getCuisineEmoji(cuisine: string) {
    const value = cuisine.toLowerCase();

    if (value.includes("indian")) return "🍛";
    if (value.includes("chinese")) return "🥡";
    if (value.includes("pizza") || value.includes("italian")) return "🍕";
    if (value.includes("south")) return "🥘";
    if (value.includes("dessert")) return "🍰";
    if (value.includes("burger")) return "🍔";
    if (value.includes("cafe")) return "☕";

    return "🍽️";
  }

  return (
    <main className="restaurant-page">
      <header className="restaurant-page-header">
        <div>
          <span className="restaurant-eyebrow">
            <Utensils size={14} />
            FOOD EXPLORATION
          </span>

          <h1>Discover Restaurants</h1>

          <p>
            Explore delicious food and discover your next favourite place.
          </p>
        </div>

        <div className="location-label">
          <MapPin size={17} />
          <div>
            <span>Delivering in</span>
            <strong>{city || "Location unavailable"}</strong>
          </div>
        </div>
      </header>

      <section className="restaurant-search-section">
        <div className="restaurant-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search restaurants, cuisines or food..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch("")}
            >
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          className={`restaurant-filter-button ${openOnly ? "selected" : ""}`}
          onClick={() => setOpenOnly((previous) => !previous)}
        >
          <SlidersHorizontal size={17} />
          Open now
        </button>
      </section>

      <section className="restaurant-cuisine-section">
        <h3>Explore by cuisine</h3>

        <div className="cuisine-chips">
          {cuisines.map((cuisine) => (
            <button
              type="button"
              key={cuisine}
              className={`cuisine-chip ${
                selectedCuisine === cuisine ? "active" : ""
              }`}
              onClick={() => setSelectedCuisine(cuisine)}
            >
              {cuisine !== "All" && (
                <span>{getCuisineEmoji(cuisine)}</span>
              )}
              {cuisine}
            </button>
          ))}
        </div>
      </section>

      <section className="restaurant-results">
        <div className="results-heading">
          <div>
            <h2>Restaurants near you</h2>
            <p>
              {loading
                ? "Finding delicious places..."
                : `${filteredRestaurants.length} restaurants found`}
            </p>
          </div>

          <button
            type="button"
            className="restaurant-refresh"
            onClick={() => void loadRestaurants()}
            disabled={loading}
            title="Refresh restaurants"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="restaurant-state">
            <div className="restaurant-loader"></div>
            <p>Discovering restaurants for you...</p>
          </div>
        ) : error ? (
          <div className="restaurant-state">
            <span className="restaurant-state-icon">⚠️</span>
            <h3>Couldn't load restaurants</h3>
            <p>{error}</p>
            <button
              type="button"
              className="restaurant-retry"
              onClick={() => void loadRestaurants()}
            >
              Try again
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="restaurant-state">
            <span className="restaurant-state-icon">🔎</span>
            <h3>No restaurants found</h3>
            <p>Try another search or choose a different cuisine.</p>
            <button
              type="button"
              className="restaurant-retry"
              onClick={() => {
                setSearch("");
                setSelectedCuisine("All");
                setOpenOnly(false);
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="restaurant-grid">
            {filteredRestaurants.map((restaurant) => (
              <article className="restaurant-card" key={restaurant.id}>
                <div className="restaurant-card-image">
                  <div className="restaurant-food-emoji">
                    {getCuisineEmoji(restaurant.cuisine)}
                  </div>

                  <span
                    className={`restaurant-status ${
                      restaurant.is_open ? "open" : "closed"
                    }`}
                  >
                    <span></span>
                    {restaurant.is_open ? "Open" : "Closed"}
                  </span>

                  <span className="restaurant-price-badge">
                    {getPriceLabel(restaurant.price_band)}
                  </span>
                </div>

                <div className="restaurant-card-content">
                  <div className="restaurant-card-title">
                    <h3>{restaurant.name}</h3>

                    <span className="restaurant-rating">
                      <Star size={13} fill="currentColor" />
                      {Number(restaurant.rating || 0).toFixed(1)}
                    </span>
                  </div>

                  <p className="restaurant-cuisine">
                    {restaurant.cuisine}
                  </p>

                  <p className="restaurant-description">
                    {restaurant.description || "Discover delicious food here."}
                  </p>

                  <div className="restaurant-card-footer">
                    <span>
                      <MapPin size={13} />
                      {restaurant.city}
                    </span>

                    <span>
                      <Clock size={13} />
                      {restaurant.open_hours || "Hours unavailable"}
                    </span>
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

export default RestaurantPage;
