
import { useState } from "react";
import {
  Utensils,
  Bell,
  Check,
} from "lucide-react";

type FoodPreferences = {
  diet: string;
  cuisine: string;
  spiceLevel: string;
  budget: string;
};

type NotificationPreferences = {
  orderUpdates: boolean;
  offers: boolean;
  aiRecommendations: boolean;
};

const defaultFood: FoodPreferences = {
  diet: "No preference",
  cuisine: "Any cuisine",
  spiceLevel: "Medium",
  budget: "₹300 - ₹500",
};

const defaultNotifications: NotificationPreferences = {
  orderUpdates: true,
  offers: false,
  aiRecommendations: true,
};

function SettingsPage() {
  const [activeSection, setActiveSection] = useState("food");

  const [food, setFood] = useState<FoodPreferences>(() => {
    const saved = localStorage.getItem("twiggy-food-preferences");
    return saved ? JSON.parse(saved) : defaultFood;
  });

  const [notifications, setNotifications] =
    useState<NotificationPreferences>(() => {
      const saved = localStorage.getItem("twiggy-notifications");
      return saved ? JSON.parse(saved) : defaultNotifications;
    });

  const [savedMessage, setSavedMessage] = useState("");

  const saveFoodPreferences = () => {
    localStorage.setItem("twiggy-food-preferences", JSON.stringify(food));
    showSavedMessage();
  };

  const saveNotifications = () => {
    localStorage.setItem("twiggy-notifications", JSON.stringify(notifications));
    showSavedMessage();
  };

  const showSavedMessage = () => {
    setSavedMessage("Settings saved successfully!");
    window.setTimeout(() => setSavedMessage(""), 2500);
  };

  const sections = [
    { id: "food", label: "Food Preferences", icon: Utensils },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <h1>Settings</h1>
        <p>Customize your Twiggy Genie experience.</p>
      </div>

      <div className="settings-layout">
        <aside className="settings-navigation">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => setActiveSection(section.id)}
              >
                <Icon size={18} />
                <span>{section.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="settings-content">
          {savedMessage && (
            <div className="settings-success">
              <Check size={17} />
              {savedMessage}
            </div>
          )}

          {activeSection === "food" && (
            <section>
              <h2>Food Preferences</h2>
              <p className="settings-description">
                Tell Genie what kind of food you enjoy.
              </p>

              <div className="settings-field">
                <label>Dietary Preference</label>
                <select
                  value={food.diet}
                  onChange={(e) =>
                    setFood({ ...food, diet: e.target.value })
                  }
                >
                  <option>No preference</option>
                  <option>Vegetarian</option>
                  <option>Non-vegetarian</option>
                  <option>Vegan</option>
                  <option>Eggetarian</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Preferred Cuisine</label>
                <select
                  value={food.cuisine}
                  onChange={(e) =>
                    setFood({ ...food, cuisine: e.target.value })
                  }
                >
                  <option>Any cuisine</option>
                  <option>North Indian</option>
                  <option>South Indian</option>
                  <option>Chinese</option>
                  <option>Italian</option>
                  <option>Mexican</option>
                  <option>Continental</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Spice Level</label>
                <select
                  value={food.spiceLevel}
                  onChange={(e) =>
                    setFood({ ...food, spiceLevel: e.target.value })
                  }
                >
                  <option>Mild</option>
                  <option>Medium</option>
                  <option>Spicy</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Preferred Budget</label>
                <select
                  value={food.budget}
                  onChange={(e) =>
                    setFood({ ...food, budget: e.target.value })
                  }
                >
                  <option>Below ₹300</option>
                  <option>₹300 - ₹500</option>
                  <option>₹500 - ₹1000</option>
                  <option>Above ₹1000</option>
                </select>
              </div>

              <button
                className="settings-save-button"
                onClick={saveFoodPreferences}
              >
                Save Preferences
              </button>
            </section>
          )}

          {activeSection === "notifications" && (
            <section>
              <h2>Notifications</h2>
              <p className="settings-description">
                Manage the updates you want to receive.
              </p>

              {[
                {
                  key: "orderUpdates",
                  title: "Order Updates",
                  description: "Receive updates about your food orders.",
                },
                {
                  key: "offers",
                  title: "Offers & Promotions",
                  description: "Stay informed about offers and discounts.",
                },
                {
                  key: "aiRecommendations",
                  title: "AI Recommendations",
                  description: "Get personalized food suggestions from Genie.",
                },
              ].map((item) => (
                <div className="settings-toggle-row" key={item.key}>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>

                  <input
                    type="checkbox"
                    checked={
                      notifications[
                        item.key as keyof NotificationPreferences
                      ]
                    }
                    onChange={(e) =>
                      setNotifications({
                        ...notifications,
                        [item.key]: e.target.checked,
                      })
                    }
                  />
                </div>
              ))}

              <button
                className="settings-save-button"
                onClick={saveNotifications}
              >
                Save Notifications
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default SettingsPage;
