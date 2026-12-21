
import { useState } from "react";

import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import RestaurantPage from "./components/RestaurantPage";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("home");

  return (
    <div className="app-container">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      {activePage === "home" && <ChatWindow />}

      {activePage === "restaurants" && <RestaurantPage />}

      {activePage === "orders" && (
        <main className="chat-window">
          <h2>My Orders</h2>
          <p>Your orders will appear here.</p>
        </main>
      )}

      {activePage === "profile" && (
        <main className="chat-window">
          <h2>My Profile</h2>
          <p>Manage your food preferences and delivery address.</p>
        </main>
      )}

      {activePage === "settings" && (
        <main className="chat-window">
          <h2>Settings</h2>
          <p>Manage your application settings.</p>
        </main>
      )}

      <CartPanel />
    </div>
  );
}

export default App;
