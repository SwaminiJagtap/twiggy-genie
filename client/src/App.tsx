
import { useCallback, useEffect, useState } from "react";

import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import RestaurantPage from "./components/RestaurantPage";
import AuthPage from "./components/AuthPage";
import ProfilePage from "./components/ProfilePage";
import OrdersPage from "./components/OrdersPage";

import {
  getToken,
  getSavedUser,
  logoutUser,
  getChatConversations,
  createChatConversation,
  type User,
  type ChatConversation,
} from "./services/api";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("home");

  const [user, setUser] = useState<User | null>(() => {
    return getToken() ? getSavedUser() : null;
  });

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversation | null>(null);

  const [historyLoading, setHistoryLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const data = await getChatConversations();
      setConversations(data);

      setSelectedConversation((current) => {
        if (current) {
          return data.find((item) => item.id === current.id) || current;
        }

        return data[0] || null;
      });
    } catch (error) {
      console.error("Unable to load conversations:", error);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadConversations();
    }
  }, [user, loadConversations]);

  const handleNewChat = async () => {
    try {
      const conversation = await createChatConversation();

      setConversations((previous) => [
        conversation,
        ...previous.filter((item) => item.id !== conversation.id),
      ]);

      setSelectedConversation(conversation);
      setActivePage("chat");
    } catch (error) {
      console.error("Unable to create conversation:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to start a new chat."
      );
    }
  };

  const handleSelectConversation = (conversation: ChatConversation) => {
    setSelectedConversation(conversation);
    setActivePage("chat");
  };

  const handleNavigate = (page: string) => {
    if (page === "chat" && !selectedConversation) {
      void handleNewChat();
      return;
    }

    setActivePage(page);
  };

  const handleConversationUpdated = () => {
    void loadConversations();
  };

  useEffect(() => {
    const openChat = () => {
      if (selectedConversation) {
        setActivePage("chat");
      } else {
        void handleNewChat();
      }
    };

    window.addEventListener("open-genie-chat", openChat);

    return () => {
      window.removeEventListener("open-genie-chat", openChat);
    };
  }, [selectedConversation]);

  function handleLogin(loggedInUser: User) {
    setUser(loggedInUser);
    setActivePage("home");
    setConversations([]);
    setSelectedConversation(null);
  }

  function handleLogout() {
    logoutUser();
    setUser(null);
    setConversations([]);
    setSelectedConversation(null);
    setActivePage("home");
  }

  if (!user) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        user={user}
        onLogout={handleLogout}
        conversations={conversations}
        selectedConversationId={selectedConversation?.id || null}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        historyLoading={historyLoading}
      />

      <div className="main-content">
        {activePage === "home" && <HomePage />}

        {activePage === "chat" && selectedConversation && (
          <ChatWindow
            key={selectedConversation.id}
            conversation={selectedConversation}
            onConversationUpdated={handleConversationUpdated}
          />
        )}

        {activePage === "restaurants" && <RestaurantPage />}

        {activePage === "orders" && <OrdersPage />}

        {activePage === "profile" && (
          <ProfilePage user={user} onUserUpdated={setUser} />
        )}

        {activePage === "settings" && (
          <main className="chat-window">
            <h2>Settings</h2>
            <p>Manage your application settings.</p>
          </main>
        )}
      </div>

      <CartPanel />
    </div>
  );
}

export default App;
