
import { useEffect, useRef, useState } from "react";

import {
  Home,
  Store,
  ShoppingBag,
  User,
  Bot,
  Settings,
  LogOut,
  Sparkles,
  ChevronRight,
  MessageCircle,
  Plus,
  MessageSquare,
  LoaderCircle,
  Crown,
  SlidersHorizontal,
  CircleHelp,
} from "lucide-react";

import type {
  User as AppUser,
  ChatConversation,
} from "../services/api";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  user: AppUser;
  onLogout: () => void;
  conversations: ChatConversation[];
  selectedConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (conversation: ChatConversation) => void;
  historyLoading: boolean;
}

function Sidebar({
  activePage,
  onNavigate,
  user,
  onLogout,
  conversations,
  selectedConversationId,
  onNewChat,
  onSelectConversation,
  historyLoading,
}: SidebarProps) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const menuItems = [
    { id: "home", label: "Home", icon: Home },
    { id: "restaurants", label: "Restaurants", icon: Store },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "chat", label: "Chat with Genie", icon: MessageCircle },
  ];

  const renderMenuItem = (item: {
    id: string;
    label: string;
    icon: typeof Home;
  }) => {
    const Icon = item.icon;
    const isActive = activePage === item.id;

    return (
      <button
        key={item.id}
        type="button"
        className={`menu-item ${isActive ? "active" : ""}`}
        onClick={() => onNavigate(item.id)}
        aria-current={isActive ? "page" : undefined}
      >
        <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
        <span>{item.label}</span>

        {isActive && <ChevronRight className="menu-chevron" size={16} />}
      </button>
    );
  };

  const openAccountPage = (page: string) => {
    setAccountMenuOpen(false);
    onNavigate(page);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Bot size={25} strokeWidth={2.2} />
          <span className="logo-sparkle">
            <Sparkles size={11} />
          </span>
        </div>

        <div className="brand-details">
          <h2>Twiggy Genie</h2>
          <span>FOOD • AI • MAGIC</span>
        </div>
      </div>

      <nav className="sidebar-menu" aria-label="Main navigation">
        <p className="menu-heading">MENU</p>

        {menuItems.map(renderMenuItem)}

        <div className="chat-history-heading">
          <p className="menu-heading">CHAT HISTORY</p>

          <button
            type="button"
            className="new-chat-button"
            onClick={onNewChat}
            title="Start a new chat"
            aria-label="Start a new chat"
          >
            <Plus size={17} />
          </button>
        </div>

        <div className="chat-history-list">
          {historyLoading ? (
            <div className="history-empty">
              <LoaderCircle size={15} className="thinking-spinner" />
              <span>Loading chats...</span>
            </div>
          ) : conversations.length === 0 ? (
            <p className="history-empty">No conversations yet</p>
          ) : (
            conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                className={`history-item ${
                  selectedConversationId === conversation.id ? "active" : ""
                }`}
                onClick={() => onSelectConversation(conversation)}
                title={conversation.title}
              >
                <MessageSquare size={16} />
                <span>{conversation.title}</span>
              </button>
            ))
          )}
        </div>
      </nav>

  

      <div className="sidebar-account-area" ref={accountMenuRef}>
        {accountMenuOpen && (
          <div className="account-popup">
            <div className="account-popup-header">
              <div className="account-popup-avatar">
                {user.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <div className="account-popup-user">
                <strong>{user.name}</strong>
                <span>Free plan</span>
              </div>

              <ChevronRight size={17} />
            </div>

            <div className="account-popup-divider" />

            <button
              type="button"
              className="account-popup-item"
              onClick={() => openAccountPage("settings")}
            >
              <Crown size={19} />
              <span>Upgrade plan</span>
            </button>

            <button
              type="button"
              className="account-popup-item"
              onClick={() => openAccountPage("settings")}
            >
              <SlidersHorizontal size={19} />
              <span>Personalization</span>
            </button>

            <button
              type="button"
              className="account-popup-item"
              onClick={() => openAccountPage("profile")}
            >
              <User size={19} />
              <span>Profile</span>
            </button>

            <button
              type="button"
              className="account-popup-item"
              onClick={() => openAccountPage("settings")}
            >
              <Settings size={19} />
              <span>Settings</span>
            </button>

            <div className="account-popup-divider" />

            <button
              type="button"
              className="account-popup-item"
              onClick={() => openAccountPage("settings")}
            >
              <CircleHelp size={19} />
              <span>Help</span>
              <ChevronRight className="account-item-chevron" size={15} />
            </button>

            <button
              type="button"
              className="account-popup-item logout-popup-item"
              onClick={onLogout}
            >
              <LogOut size={19} />
              <span>Log out</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className={`sidebar-footer ${
            accountMenuOpen ? "account-menu-active" : ""
          }`}
          onClick={() => setAccountMenuOpen((open) => !open)}
          aria-expanded={accountMenuOpen}
          aria-haspopup="true"
        >
          <div className="footer-avatar">
            {user.name?.charAt(0).toUpperCase() || "U"}
          </div>

          <div className="footer-user-details">
            <h4>{user.name}</h4>
            <p>{user.email}</p>
          </div>

          <ChevronRight
            className={`account-footer-chevron ${
              accountMenuOpen ? "rotated" : ""
            }`}
            size={18}
          />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
