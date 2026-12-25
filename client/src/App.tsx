
import { useCallback, useEffect, useState } from "react";

import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import RestaurantPage from "./components/RestaurantPage";
import AuthPage from "./components/AuthPage";
import ProfilePage from "./components/ProfilePage";
import OrdersPage from "./components/OrdersPage";
import SettingsPage from "./components/SettingsPage";

import {
  getToken,
  getSavedUser,
  logoutUser,
  getChatConversations,
  createChatConversation,
  deleteChatConversation,
  deleteAllChatConversations,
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

  // Load chat history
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

  // Create a new chat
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

  // Select an existing chat
  const handleSelectConversation = (conversation: ChatConversation) => {
    setSelectedConversation(conversation);
    setActivePage("chat");
  };

  // Delete one conversation
  const handleDeleteConversation = async (
    conversation: ChatConversation
  ) => {
    try {
      await deleteChatConversation(conversation.id);

      const remainingConversations = conversations.filter(
        (item) => item.id !== conversation.id
      );

      setConversations(remainingConversations);

      if (selectedConversation?.id === conversation.id) {
        const nextConversation = remainingConversations[0] || null;

        setSelectedConversation(nextConversation);
        setActivePage(nextConversation ? "chat" : "home");
      }
    } catch (error) {
      console.error("Unable to delete conversation:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to delete this chat."
      );
    }
  };

  // Delete all conversations
  const handleClearAllConversations = async () => {
    try {
      await deleteAllChatConversations();

      setConversations([]);
      setSelectedConversation(null);
      setActivePage("home");
    } catch (error) {
      console.error("Unable to clear chat history:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to clear chat history."
      );
    }
  };

  // Navigate between pages
  const handleNavigate = (page: string) => {
    if (page === "chat" && !selectedConversation) {
      void handleNewChat();
      return;
    }

    setActivePage(page);
  };

  // Refresh conversation history after a chat update
  const handleConversationUpdated = () => {
    void loadConversations();
  };

  // Listen for the open chat event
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

  // Login
  function handleLogin(loggedInUser: User) {
    setUser(loggedInUser);
    setActivePage("home");
    setConversations([]);
    setSelectedConversation(null);
  }

  // Logout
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
        onDeleteConversation={handleDeleteConversation}
        onClearAllConversations={handleClearAllConversations}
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
        
          {activePage === "settings" && <SettingsPage />}
      </div>

      <CartPanel />
    </div>
  );
}

export default App;
