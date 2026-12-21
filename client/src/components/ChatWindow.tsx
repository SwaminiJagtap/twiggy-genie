
import { Bot, Send, Sparkles } from "lucide-react";

function ChatWindow() {
  return (
    <main className="chat-window">
      <header className="chat-header">
        <div>
          <h2>Genie AI Assistant</h2>
          <p>Discover food you'll love</p>
        </div>

        <div className="online-status">
          <span></span>
          Online
        </div>
      </header>

      <section className="chat-content">
        <div className="welcome-section">
          <div className="welcome-icon">
            <Bot size={35} />
          </div>

          <h1>Hey there! What are you craving?</h1>

          <p>
            I'm Genie, your personal food ordering assistant.
            Tell me what you want, and I'll help you find it.
          </p>
        </div>

        <div className="suggestion-section">
          <p className="suggestion-heading">
            <Sparkles size={16} />
            Try asking me
          </p>

          <div className="suggestion-list">
            <button>Find vegetarian food under ₹300</button>
            <button>Show me popular restaurants</button>
            <button>Suggest something spicy</button>
            <button>Find Jain food near me</button>
          </div>
        </div>
      </section>

      <div className="chat-input-area">
        <input
          type="text"
          placeholder="Ask Genie what you'd like to eat..."
        />

        <button className="send-button">
          <Send size={20} />
        </button>
      </div>

      <p className="chat-disclaimer">
        Genie can make mistakes. Please review your order before confirming.
      </p>
    </main>
  );
}

export default ChatWindow;
