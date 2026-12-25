
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import ReactMarkdown from "react-markdown";

import {
  Bot,
  Send,
  Sparkles,
  User,
  LoaderCircle,
  Utensils,
  MapPin,
  Leaf,
  Flame,
  ShoppingBag,
  Plus,
  Star,
  Clock,
  CheckCircle2,
} from "lucide-react";

import {
  sendChatMessage,
  getChatMessages,
  type ChatConversation,
} from "../services/api";

interface GenieUIData {
  restaurants?: any[];
  dishes?: any[];
  orderPreview?: any | null;
}

interface Message {
  id?: string;
  role: "user" | "model";
  text: string;
  metadata?: GenieUIData | null;
}

interface ChatWindowProps {
  conversation: ChatConversation;
  onConversationUpdated: () => void;
}

const CART_UPDATED_EVENT = "twiggy-cart-updated";

const suggestions = [
  {
    icon: Leaf,
    title: "Healthy & vegetarian",
    description: "Find vegetarian food under ₹300",
  },
  {
    icon: MapPin,
    title: "Explore restaurants",
    description: "Show me popular restaurants",
  },
  {
    icon: Flame,
    title: "Something spicy",
    description: "Suggest something spicy",
  },
  {
    icon: Utensils,
    title: "Jain food",
    description: "Find Jain food near me",
  },
];

function getText(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function getPrice(item: any): string {
  const price = item?.price ?? item?.final_price ?? item?.amount;
  return price !== undefined ? `₹${price}` : "Price unavailable";
}

function getRestaurantName(item: any): string {
  return (
    item?.restaurant_name ??
    item?.restaurant?.name ??
    item?.name ??
    "Restaurant"
  );
}

function ChatWindow({
  conversation,
  onConversationUpdated,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const previewTriggeredRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      setMessages([]);
      setError("");
      setMessagesLoading(true);

      try {
        const savedMessages = await getChatMessages(conversation.id);

        if (cancelled) return;

        setMessages(
          savedMessages.map((message) => ({
            id: message.id,
            role: message.role,
            text: message.content,
            metadata: message.metadata as GenieUIData | null,
          }))
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load conversation."
          );
        }
      } finally {
        if (!cancelled) {
          setMessagesLoading(false);
        }
      }
    }

    previewTriggeredRef.current = false;
    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [conversation.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function handleSendMessage(messageText: string = input) {
    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || loading || messagesLoading) return;

    setError("");
    setInput("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: trimmedMessage,
      },
    ]);

    setLoading(true);

    try {
      const history = messages.slice(-12).map((message) => ({
        role: message.role,
        text: message.text,
      }));

      const response = await sendChatMessage(
        trimmedMessage,
        conversation.session_id,
        history
      );

      if (!response.success) {
        throw new Error("Genie could not process your message.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "model",
          text: response.reply,
          metadata: response.ui ?? undefined,
        },
      ]);

      window.dispatchEvent(
        new CustomEvent(CART_UPDATED_EVENT, {
          detail: { source: "genie-chat" },
        })
      );

      onConversationUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Genie. Please try again."
      );

      setMessages((previous) => previous.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (messagesLoading || previewTriggeredRef.current) return;

    const shouldPreview = sessionStorage.getItem(
      "twiggy_preview_order"
    );

    if (shouldPreview === "true") {
      sessionStorage.removeItem("twiggy_preview_order");
      previewTriggeredRef.current = true;

      void handleSendMessage(
        "Please preview my current cart. Check the items, quantities, prices, delivery address, and total amount. Do not place the order yet."
      );
    }
  }, [messagesLoading]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void handleSendMessage();
  }


function renderRestaurantCards(restaurants: any[]) {
  if (!restaurants?.length) return null;

  // Remove duplicate restaurants
  const uniqueRestaurants = Array.from(
    new Map(
      restaurants.map((restaurant) => [
        restaurant.id ??
          getRestaurantName(restaurant).trim().toLowerCase(),
        restaurant,
      ])
    ).values()
  );

  // Display maximum 6 restaurants
  const displayedRestaurants = uniqueRestaurants.slice(0, 6);

  return (
    <div className="genie-result-section">
      <h3 className="genie-result-heading">
        <Utensils size={17} />
        Restaurants for you
      </h3>

      <div className="genie-card-list">
        {displayedRestaurants.map((restaurant, index) => (
          <article
            className="genie-food-card restaurant-result-card"
            key={
              restaurant.id ??
              getRestaurantName(restaurant) ??
              index
            }
          >
            {restaurant.image_url ? (
              <img
                src={restaurant.image_url}
                alt={getRestaurantName(restaurant)}
                className="genie-food-image"
                loading="lazy"
              />
            ) : (
              <div className="genie-image-placeholder">
                <Utensils size={28} />
              </div>
            )}

            <div className="genie-food-details">
              <h4>{getRestaurantName(restaurant)}</h4>

              <p>
                {getText(
                  restaurant.cuisine ??
                    restaurant.cuisine_type,
                  "Delicious food"
                )}
              </p>

              <div className="genie-food-meta">
                {restaurant.rating != null && (
                  <span>
                    <Star size={13} />
                    {restaurant.rating}
                  </span>
                )}

                {(restaurant.delivery_time ||
                  restaurant.delivery_time_minutes) && (
                  <span>
                    <Clock size={13} />
                    {restaurant.delivery_time ??
                      `${restaurant.delivery_time_minutes} min`}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}


  function renderDishCards(dishes: any[]) {
    if (!dishes?.length) return null;

    // Remove exact duplicate records. Keep different prices/variants separate.
    const uniqueDishes = Array.from(
      new Map(
        dishes.map((dish) => {
          const variant = getText(
            dish.variant ?? dish.size ?? dish.portion ?? dish.food_type
          ).trim().toLowerCase();
          const key = `${getText(dish.name).trim().toLowerCase()}-${getPrice(dish)}-${variant}`;
          return [key, dish] as const;
        })
      ).values()
    );

    return (
      <div className="genie-result-section">
        <h3 className="genie-result-heading">
          <ShoppingBag size={17} />
          Recommended dishes
        </h3>

        <div className="genie-card-list">
          {uniqueDishes.map((dish, index) => (
            <article
              className="genie-food-card dish-result-card"
              key={dish.id ?? index}
            >
              {dish.image_url ? (
                <img
                  src={dish.image_url}
                  alt={getText(dish.name, "Food")}
                  className="genie-food-image"
                  loading="lazy"
                />
              ) : (
                <div className="genie-image-placeholder">
                  <Utensils size={28} />
                </div>
              )}

              <div className="genie-food-details">
                <h4>{getText(dish.name, "Dish")}</h4>

                <p>
                  {getText(
                    dish.description,
                    getRestaurantName(dish)
                  )}
                </p>

                <div className="genie-dish-bottom">
                  <strong>{getPrice(dish)}</strong>

                  <button
                    type="button"
                    className="genie-add-button"
                    disabled={loading || messagesLoading}
                    onClick={() =>
                      void handleSendMessage(
                        `Add the dish with ID ${getText(dish.id)} and name ${getText(dish.name)} to my cart. Use this exact dishId; do not search the menu again.`
                      )
                    }
                  >
                    <Plus size={15} />
                    Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  function renderOrderPreview(preview: any) {
    if (!preview) return null;

    const items =
      preview.items ??
      preview.order_items ??
      preview.cart_items ??
      [];

    const total =
      preview.totalAmount ??
      preview.total ??
      preview.total_amount ??
      preview.grand_total ??
      preview.final_amount;

    const subtotal = preview.subtotal;
    const deliveryFee =
      preview.deliveryFee ??
      preview.delivery_fee ??
      preview.delivery_charge;

    return (
      <div className="genie-order-preview">
        <div className="genie-order-title">
          <div className="genie-order-icon">
            <ShoppingBag size={20} />
          </div>

          <div>
            <h3>Order Preview</h3>
            <p>Please review your order before confirming.</p>
          </div>
        </div>

        {Array.isArray(items) && items.length > 0 && (
          <div className="genie-preview-items">
            {items.map((item: any, index: number) => (
              <div
                className="genie-preview-item"
                key={item.id ?? index}
              >
                <div>
                  <strong>
                    {getText(item.dishName ?? item.name ?? item.dish_name, "Item")}
                  </strong>
                  <span>
                    Qty: {item.quantity ?? 1}
                  </span>
                </div>

                <strong>
                  {getPrice({
                    price:
                      item.subtotal ??
                      item.total_price ??
                      item.line_total ??
                      item.price,
                  })}
                </strong>
              </div>
            ))}
          </div>
        )}

        <div className="genie-preview-totals">
          {subtotal !== undefined && (
            <div>
              <span>Subtotal</span>
              <strong>₹{subtotal}</strong>
            </div>
          )}

          {deliveryFee !== undefined && (
            <div>
              <span>Delivery fee</span>
              <strong>₹{deliveryFee}</strong>
            </div>
          )}

          {total !== undefined && (
            <div className="genie-preview-grand-total">
              <span>Total amount</span>
              <strong>₹{total}</strong>
            </div>
          )}
        </div>

        {(preview.deliveryAddress ?? preview.delivery_address) && (
          <div className="genie-preview-address">
            <MapPin size={16} />
            <span>
              {typeof (preview.deliveryAddress ?? preview.delivery_address) === "string"
                ? (preview.deliveryAddress ?? preview.delivery_address)
                : getText(
                    (preview.deliveryAddress ?? preview.delivery_address).address ??
                    (preview.deliveryAddress ?? preview.delivery_address).full_address
                  )}
            </span>
          </div>
        )}

        <div className="genie-preview-actions">
          <button
            type="button"
            className="genie-place-order-button"
            disabled={loading || messagesLoading}
            onClick={() =>
              void handleSendMessage("Yes, place my order")
            }
          >
            <CheckCircle2 size={17} />
            Place Order
          </button>

          <button
            type="button"
            className="genie-not-yet-button"
            disabled={loading || messagesLoading}
            onClick={() =>
              void handleSendMessage(
                "No, do not place the order. I want to wait."
              )
            }
          >
            Not Yet
          </button>
        </div>

        <p className="genie-preview-note">
          Your order will only be placed after confirmation.
        </p>
      </div>
    );
  }

  return (
    <main className="chat-window">
      <header className="chat-header">
        <div className="chat-header-info">
          <div className="header-bot-icon">
            <Bot size={22} />
          </div>

          <div>
            <h2>Genie AI Assistant</h2>
            <p>
              <span className="status-dot"></span>
              Your personal food genie is online
            </p>
          </div>
        </div>

        <div className="header-ai-badge">
          <Sparkles size={14} />
          AI Powered
        </div>
      </header>

      <section className="chat-content">
        {messagesLoading ? (
          <div className="chat-loading">
            <LoaderCircle
              size={24}
              className="thinking-spinner"
            />
            <p>Loading your conversation...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="welcome-container">
            <div className="welcome-decoration decoration-one">✦</div>
            <div className="welcome-decoration decoration-two">✧</div>

            <div className="welcome-icon">
              <Bot size={38} />
            </div>

            <div className="welcome-label">
              <Sparkles size={13} />
              YOUR PERSONAL FOOD ASSISTANT
            </div>

            <h1>
              Hungry? Let's find
              <br />
              something <span>delicious!</span>
            </h1>

            <p className="welcome-description">
              Hey there! I'm Genie. Tell me what you're craving,
              and I'll help you discover amazing food and restaurants.
            </p>

            <div className="suggestion-section">
              <div className="suggestion-heading">
                <Sparkles size={17} />
                <span>What are you in the mood for?</span>
              </div>

              <div className="suggestion-grid">
                {suggestions.map((suggestion) => {
                  const Icon = suggestion.icon;

                  return (
                    <button
                      key={suggestion.title}
                      type="button"
                      className="suggestion-card"
                      disabled={loading}
                      onClick={() =>
                        void handleSendMessage(suggestion.description)
                      }
                    >
                      <div className="suggestion-card-icon">
                        <Icon size={20} />
                      </div>

                      <div className="suggestion-card-content">
                        <strong>{suggestion.title}</strong>
                        <span>{suggestion.description}</span>
                      </div>

                      <span className="suggestion-arrow">→</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="message-list">
            {messages.map((message, index) => (
              <div
                key={message.id || `${index}-${message.role}`}
                className={`message-row ${
                  message.role === "user"
                    ? "user-message"
                    : "genie-message"
                }`}
              >
                <div className="message-avatar">
                  {message.role === "model" ? (
                    <Bot size={19} />
                  ) : (
                    <User size={18} />
                  )}
                </div>

                <div className="message-content">
                  <span className="message-sender">
                    {message.role === "model" ? "Genie" : "You"}
                  </span>

                  <div className="message-bubble">
                    <ReactMarkdown>{message.text}</ReactMarkdown>
                  </div>

                  {message.role === "model" && (
                    <>
                      {renderRestaurantCards(
                        message.metadata?.restaurants ?? []
                      )}

                      {renderDishCards(
                        message.metadata?.dishes ?? []
                      )}

                      {renderOrderPreview(
                        message.metadata?.orderPreview
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="message-row genie-message">
                <div className="message-avatar">
                  <Bot size={19} />
                </div>

                <div className="message-content">
                  <span className="message-sender">Genie</span>

                  <div className="typing-indicator">
                    <span>Thinking</span>
                    <LoaderCircle
                      size={16}
                      className="thinking-spinner"
                    />
                    <span className="typing-dots">...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </section>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      <div className="chat-input-wrapper">
        <form className="chat-input-area" onSubmit={handleSubmit}>
          <div className="input-leading-icon">
            <Sparkles size={19} />
          </div>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Genie what you'd like to eat..."
            disabled={loading || messagesLoading}
            aria-label="Message Genie"
          />

          <button
            type="submit"
            className="send-button"
            disabled={loading || messagesLoading || !input.trim()}
            aria-label="Send message"
          >
            {loading ? (
              <LoaderCircle size={19} className="thinking-spinner" />
            ) : (
              <Send size={19} />
            )}
          </button>
        </form>

        <p className="chat-disclaimer">
          <Sparkles size={12} />
          Powered by AI • Review your order before confirming
        </p>
      </div>
    </main>
  );
}

export default ChatWindow;
