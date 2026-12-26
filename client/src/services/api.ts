const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export interface User {
  id: string;
  name: string;
  email: string;
  diet: string;
  allergens: string[];
  city: string;
  budget: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
}

export interface ChatUIData {
  restaurants: Restaurant[];
  dishes: CartDish[];
  orderPreview: any | null;
}

export interface ChatResponse {
  success: boolean;
  reply: string;
  toolCallCount: number;
  ui?: ChatUIData;
  conversationId?: string;
}

export interface ChatConversation {
  id: string;
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  metadata: ChatUIData | null;
  created_at: string;
}

export interface ConversationsResponse {
  success: boolean;
  conversations: ChatConversation[];
}

export interface ConversationMessagesResponse {
  success: boolean;
  conversation: ChatConversation;
  messages: ChatMessage[];
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
  image_url: string | null;
  created_at: string;
}

export interface RestaurantResponse {
  success: boolean;
  count: number;
  restaurants: Restaurant[];
}

export interface CartDish {
  id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
  restaurant_id: string;
  image_url: string | null;
}

export interface CartItem {
  id: string;
  dish_id: string;
  quantity: number;
  unit_price: number;
  dishes: CartDish | null;
}

export interface CartResponse {
  success: boolean;
  message?: string;
  cartId?: string;
  items: CartItem[];
  itemCount: number;
  totalAmount: number;
}

export interface CartActionResponse {
  success: boolean;
  message: string;
  totalAmount?: number;
  cartItem?: CartItem;
}

export interface UserAddress {
  id: string;
  user_id: string;
  address_type: "Home" | "Office" | "Other";
  recipient_name: string;
  phone: string;
  house_number: string;
  building_name: string | null;
  street_area: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  total_amount: number;
  status: string;
  delivery_address: string;
  estimated_delivery_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface OrdersResponse {
  success: boolean;
  count: number;
  orders: Order[];
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  if (!token) {
    throw new Error("Please login first.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data as T;
}

// Login
export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed.");
  }

  if (data.token) {
    localStorage.setItem("twiggy_token", data.token);
    localStorage.setItem("twiggy_user", JSON.stringify(data.user));
  }

  return data;
}

// Register
export async function registerUser(userData: {
  name: string;
  email: string;
  password: string;
  diet: string;
  allergens: string[];
  city: string;
  budget: number;
}): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Registration failed.");
  }

  return data;
}

// Get saved token
export function getToken(): string | null {
  return localStorage.getItem("twiggy_token");
}

// Get saved user
export function getSavedUser(): User | null {
  const user = localStorage.getItem("twiggy_user");
  return user ? (JSON.parse(user) as User) : null;
}

// Get logged-in user profile
export async function getMyProfile(): Promise<User> {
  const data = await apiRequest<{ user: User }>("/auth/me");
  return data.user;
}

// Update logged-in user's profile
export async function updateMyProfile(
  profileData: {
    name: string;
    diet: string;
    allergens: string[];
    city: string;
    budget: number;
  }
): Promise<User> {
  const data = await apiRequest<{ user: User }>("/auth/me", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });

  localStorage.setItem("twiggy_user", JSON.stringify(data.user));

  return data.user;
}

// Send message to Genie
export async function sendChatMessage(
  message: string,
  sessionId: string,
  history: { role: "user" | "model"; text: string }[]
): Promise<ChatResponse> {
  return apiRequest<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ message, sessionId, history }),
  });
}

// Create a new conversation
export async function createChatConversation(): Promise<ChatConversation> {
  const data = await apiRequest<{
    success: boolean;
    conversation: ChatConversation;
  }>("/chat/conversations", {
    method: "POST",
  });

  return data.conversation;
}

// Get all conversations
export async function getChatConversations(): Promise<ChatConversation[]> {
  const data = await apiRequest<ConversationsResponse>(
    "/chat/conversations"
  );

  return data.conversations;
}

// Get messages from a conversation
export async function getChatMessages(
  conversationId: string
): Promise<ChatMessage[]> {
  const data = await apiRequest<ConversationMessagesResponse>(
    `/chat/conversations/${encodeURIComponent(conversationId)}/messages`
  );

  return data.messages;
}

// Delete one chat conversation
export async function deleteChatConversation(
  conversationId: string
): Promise<void> {
  await apiRequest(
    `/chat/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "DELETE",
    }
  );
}

// Delete all chat conversations
export async function deleteAllChatConversations(): Promise<void> {
  await apiRequest("/chat/conversations", {
    method: "DELETE",
  });
}



// Get restaurants by city
export async function getRestaurantsByCity(
  city: string
): Promise<Restaurant[]> {
  if (!city?.trim()) {
    throw new Error("Please select your city.");
  }

  const response = await fetch(
    `${API_BASE_URL}/restaurants/search?city=${encodeURIComponent(city)}`
  );

  const data: RestaurantResponse = await response.json();

  if (!response.ok || !data.success) {
    throw new Error("Unable to fetch restaurants.");
  }

  return data.restaurants;
}

// Get active cart
export async function getCart(): Promise<CartResponse> {
  return apiRequest<CartResponse>("/cart");
}

export async function getMyOrders(): Promise<Order[]> {
  const data = await apiRequest<OrdersResponse>("/orders");

  return data.orders;
}

// Add dish to cart
export async function addToCart(
  dishId: string,
  quantity = 1
): Promise<CartActionResponse> {
  return apiRequest<CartActionResponse>("/cart/add", {
    method: "POST",
    body: JSON.stringify({ dishId, quantity }),
  });
}

// Update cart item quantity
export async function updateCartItem(
  cartItemId: string,
  quantity: number
): Promise<CartActionResponse> {
  return apiRequest<CartActionResponse>("/cart/update", {
    method: "PATCH",
    body: JSON.stringify({ cartItemId, quantity }),
  });
}

// Remove item from cart
export async function removeCartItem(
  cartItemId: string
): Promise<CartActionResponse> {
  return apiRequest<CartActionResponse>(
    `/cart/remove/${encodeURIComponent(cartItemId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function getMyAddresses(): Promise<UserAddress[]> {
  const data = await apiRequest<{
    success: boolean;
    addresses: UserAddress[];
  }>("/addresses");

  return data.addresses;
}

export async function addAddress(
  address: Omit<UserAddress, "id" | "user_id" | "created_at" | "updated_at">
): Promise<UserAddress> {
  const data = await apiRequest<{ address: UserAddress }>("/addresses", {
    method: "POST",
    body: JSON.stringify(address),
  });

  return data.address;
}

export async function updateAddress(
  id: string,
  address: Partial<Omit<UserAddress, "id" | "user_id" | "created_at" | "updated_at">>
): Promise<UserAddress> {
  const data = await apiRequest<{ address: UserAddress }>(
    `/addresses/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(address),
    }
  );

  return data.address;
}

export async function deleteAddress(id: string): Promise<void> {
  await apiRequest(`/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function setDefaultAddress(id: string): Promise<UserAddress> {
  const data = await apiRequest<{ address: UserAddress }>(
    `/addresses/${encodeURIComponent(id)}/default`,
    {
      method: "PATCH",
    }
  );

  return data.address;
}

// Logout
export function logoutUser(): void {
  localStorage.removeItem("twiggy_token");
  localStorage.removeItem("twiggy_user");
}
