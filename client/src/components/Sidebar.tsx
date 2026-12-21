
import {
  Home,
  Store,
  ShoppingBag,
  User,
  Bot,
  Settings,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Bot size={24} />
        </div>
        <h2>Twiggy Genie</h2>
      </div>

      <div className="sidebar-menu">
        <p className="menu-heading">MENU</p>

        <button
          className={`menu-item ${activePage === "home" ? "active" : ""}`}
          onClick={() => onNavigate("home")}
        >
          <Home size={20} />
          <span>Home</span>
        </button>

        <button
          className={`menu-item ${activePage === "restaurants" ? "active" : ""}`}
          onClick={() => onNavigate("restaurants")}
        >
          <Store size={20} />
          <span>Restaurants</span>
        </button>

        <button
          className={`menu-item ${activePage === "orders" ? "active" : ""}`}
          onClick={() => onNavigate("orders")}
        >
          <ShoppingBag size={20} />
          <span>My Orders</span>
        </button>

        <p className="menu-heading">ACCOUNT</p>

        <button
          className={`menu-item ${activePage === "profile" ? "active" : ""}`}
          onClick={() => onNavigate("profile")}
        >
          <User size={20} />
          <span>Profile</span>
        </button>

        <button
          className={`menu-item ${activePage === "settings" ? "active" : ""}`}
          onClick={() => onNavigate("settings")}
        >
          <Settings size={20} />
          <span>Settings</span>
        </button>
      </div>

      <div className="sidebar-footer">
        <div className="footer-avatar">G</div>
        <div>
          <h4>Welcome!</h4>
          <p>Food lover</p>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
