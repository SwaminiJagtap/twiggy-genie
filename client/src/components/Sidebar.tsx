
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
  CircleHelp,
  Trash2,
  X,
  MoreHorizontal,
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
  onDeleteConversation?: (conversation: ChatConversation) => void;
  onClearAllConversations?: () => void;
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
  onDeleteConversation,
  onClearAllConversations,
}: SidebarProps) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [historyMenuOpen, setHistoryMenuOpen] = useState(false);
  const [openChatMenu, setOpenChatMenu] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<ChatConversation | null>(null);

  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const historyMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target)
      ) {
        setAccountMenuOpen(false);
      }

      if (
        historyMenuRef.current &&
        !historyMenuRef.current.contains(target)
      ) {
        setHistoryMenuOpen(false);
      }

      if (!(target instanceof Element) ||
          !target.closest(".history-item-wrapper")) {
        setOpenChatMenu(null);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        setHistoryMenuOpen(false);
        setOpenChatMenu(null);
        setDeleteTarget(null);
        setShowClearAllConfirm(false);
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
        <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} />
        <span>{item.label}</span>
      </button>
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget || !onDeleteConversation) return;

    onDeleteConversation(deleteTarget);
    setDeleteTarget(null);
  };

  const confirmClearAll = () => {
    if (!onClearAllConversations) return;

    onClearAllConversations();
    setShowClearAllConfirm(false);
  };

  const openAccountPage = (page: string) => {
    setAccountMenuOpen(false);
    onNavigate(page);
  };

  return (
    <aside className="sidebar">
      {/* Brand */}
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

      {/* Navigation and history */}
      <nav className="sidebar-menu" aria-label="Main navigation">
        <p className="menu-heading">MENU</p>

        {menuItems.map(renderMenuItem)}

        {/* Chat history header */}
        <div className="chat-history-heading">
          <p className="menu-heading">RECENTS</p>

          <div className="history-header-actions">
            <button
              type="button"
              className="history-header-button"
              onClick={onNewChat}
              title="New chat"
              aria-label="New chat"
            >
              <Plus size={19} />
            </button>

            <div className="history-options-container" ref={historyMenuRef}>
              <button
                type="button"
                className="history-header-button"
                onClick={() => setHistoryMenuOpen((open) => !open)}
                title="Chat history options"
                aria-label="Chat history options"
                aria-expanded={historyMenuOpen}
              >
                <MoreHorizontal size={19} />
              </button>

              {historyMenuOpen && (
                <div className="history-options-menu">
                  <button
                    type="button"
                    disabled={conversations.length === 0}
                    onClick={() => {
                      setHistoryMenuOpen(false);
                      setShowClearAllConfirm(true);
                    }}
                  >
                    <Trash2 size={16} />
                    Clear all chats
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Conversation list */}
        <div className="chat-history-list">
          {historyLoading ? (
            <div className="history-empty">
              <LoaderCircle size={16} className="thinking-spinner" />
              <span>Loading chats...</span>
            </div>
          ) : conversations.length === 0 ? (
            <p className="history-empty">No conversations yet</p>
          ) : (
            conversations.map((conversation) => {
              const isActive =
                selectedConversationId === conversation.id;

              return (
                <div
                  key={conversation.id}
                  className={`history-item-wrapper ${
                    isActive ? "active" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="history-item"
                    onClick={() => {
                      onSelectConversation(conversation);
                      setOpenChatMenu(null);
                    }}
                    title={conversation.title}
                  >
                    <MessageSquare size={16} />
                    <span>{conversation.title}</span>
                  </button>

                  <button
                    type="button"
                    className="history-more-button"
                    title="Conversation options"
                    aria-label={`Options for ${conversation.title}`}
                    aria-expanded={openChatMenu === conversation.id}
                    onClick={() =>
                      setOpenChatMenu((current) =>
                        current === conversation.id
                          ? null
                          : conversation.id
                      )
                    }
                  >
                    <MoreHorizontal size={18} />
                  </button>

                  {openChatMenu === conversation.id && (
                    <div className="chat-item-options">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenChatMenu(null);
                          setDeleteTarget(conversation);
                        }}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </nav>

      {/* Account section */}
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
              onClick={() => openAccountPage("help")}
            >
              <CircleHelp size={19} />
              <span>Help & FAQ</span>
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

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="chat-confirm-overlay">
          <div className="chat-confirm-dialog">
            <button
              type="button"
              className="chat-confirm-close"
              onClick={() => setDeleteTarget(null)}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <Trash2 size={25} />
            <h3>Delete conversation?</h3>
            <p>
              Are you sure you want to delete "{deleteTarget.title}"?
              This will permanently delete its messages too.
            </p>

            <div className="chat-confirm-actions">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="danger-confirm-button"
                onClick={confirmDelete}
                disabled={!onDeleteConversation}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear all confirmation */}
      {showClearAllConfirm && (
        <div className="chat-confirm-overlay">
          <div className="chat-confirm-dialog">
            <button
              type="button"
              className="chat-confirm-close"
              onClick={() => setShowClearAllConfirm(false)}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <Trash2 size={25} />
            <h3>Clear all chat history?</h3>
            <p>
              This will permanently delete all your conversations
              and their messages. This action cannot be undone.
            </p>

            <div className="chat-confirm-actions">
              <button
                type="button"
                onClick={() => setShowClearAllConfirm(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="danger-confirm-button"
                onClick={confirmClearAll}
                disabled={!onClearAllConversations}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
