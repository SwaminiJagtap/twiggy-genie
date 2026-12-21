
import { Search, SlidersHorizontal, MapPin } from "lucide-react";

function RestaurantPage() {
  return (
    <main className="restaurant-page">
      <header className="restaurant-page-header">
        <div>
          <h1>Discover Restaurants</h1>
          <p>Find delicious food from restaurants near you.</p>
        </div>

        <div className="location-label">
          <MapPin size={17} />
          <span>Your location</span>
        </div>
      </header>

      <div className="restaurant-search">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search restaurants or cuisines..."
        />
        <button aria-label="Filters">
          <SlidersHorizontal size={19} />
        </button>
      </div>

      <section className="restaurant-results">
        <div className="results-heading">
          <h2>Explore Restaurants</h2>
          <span>Restaurant listings will appear here.</span>
        </div>

        <div className="restaurant-placeholder">
          <Search size={35} />
          <h3>Ready to discover great food?</h3>
          <p>
            We'll load restaurants from the Twiggy Commerce dataset here.
          </p>
        </div>
      </section>
    </main>
  );
}

export default RestaurantPage;
