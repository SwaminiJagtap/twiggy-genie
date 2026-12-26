\# 🍔 Twiggy Genie



\*\*Order food through any AI assistant using the Model Context Protocol (MCP).\*\*



Twiggy Genie is an AI-powered food ordering application that combines restaurant discovery, menu browsing, cart management, and order placement with an intelligent conversational assistant powered by Google Gemini and MCP.



\## 🚀 Live Demo



\- \*\*Frontend:\*\* https://twiggy-genie-cyan-five.vercel.app

\- \*\*Backend:\*\* https://twiggy-genie-3ct8.onrender.com

\- \*\*MCP Endpoint:\*\* https://twiggy-genie-3ct8.onrender.com/mcp



\## ✨ Features



\- AI-powered conversational food ordering using Google Gemini.

\- Restaurant discovery and cuisine-based search.

\- Menu browsing with dietary and price filters.

\- Add, remove, and update cart quantities.

\- Order preview with subtotal, delivery fee, and total.

\- Explicit confirmation before placing an order.

\- Order tracking and cancellation.

\- User registration and login using JWT authentication.

\- Order history through the My Orders section.

\- MCP server exposing food-ordering tools to AI clients.



\## 🛠️ Technology Stack



| Layer | Technology |

|---|---|

| Frontend | React 19, TypeScript, Vite |

| Backend | Node.js, Express 5, TypeScript |

| Database | Supabase |

| AI Model | Google Gemini |

| AI Integration | Model Context Protocol (MCP) |

| Authentication | JWT, bcrypt |

| Validation | Zod |

| Icons | Lucide React |

| Deployment | Vercel, Render |



\## 🧠 MCP Tools



Twiggy Genie exposes 11 tools through its MCP server:



1\. `search\_restaurants` – Search restaurants by location and cuisine.

2\. `get\_menu` – Retrieve restaurant menus with filters.

3\. `add\_to\_cart` – Add dishes to the cart.

4\. `view\_cart` – View cart items and totals.

5\. `update\_cart\_quantity` – Update dish quantities.

6\. `remove\_from\_cart` – Remove items from the cart.

7\. `clear\_cart` – Clear the cart.

8\. `preview\_order` – Preview an order before confirmation.

9\. `place\_order` – Place an order after confirmation.

10\. `track\_order` – Retrieve order details and status.

11\. `cancel\_order` – Cancel an eligible order.



\## 📁 Project Structure



```text

twiggy-genie/

├── client/                 # React frontend

│   ├── src/

│   ├── package.json

│   └── README.md

├── server/                 # Express backend and MCP server

│   ├── src/

│   └── package.json

├── .env.example

├── .gitignore

├── ARCHITECTURE.md

└── README.md

```



\## ⚙️ Local Setup



\### Prerequisites



\- Node.js and npm

\- A Supabase project

\- A Google Gemini API key



\### 1. Clone the repository



```bash

git clone https://github.com/SwaminiJagtap/twiggy-genie.git

cd twiggy-genie

```



\### 2. Configure backend environment variables



Create `server/.env` using `.env.example` as a reference.



Configure your own credentials for the required environment variables.



\### 3. Start the backend



```bash

cd server

npm install

npm start

```



\### 4. Configure and start the frontend



Open another terminal:



```bash

cd client

npm install

```



Create `client/.env`:



```env

VITE\_API\_BASE\_URL=http://localhost:5000/api

```



Start the frontend:



```bash

npm run dev

```



Open the local URL displayed by Vite.



\## 🧪 Testing



The following workflows were tested:



\- MCP connection and initialization.

\- Discovery of all 11 MCP tools using MCP Inspector.

\- Restaurant search and menu retrieval.

\- Cart operations and quantity updates.

\- Order preview.

\- Order tracking and cancellation.

\- Order placement through the production Genie application.



\## 🌐 Deployment



\- Frontend: Vercel

\- Backend: Render

\- Database: Supabase

\- AI: Google Gemini



\## 🔐 Security



\- Environment files are excluded through `.gitignore`.

\- Authentication uses JWT.

\- Passwords are hashed using bcrypt.

\- API keys and secrets must be configured through environment variables.

\- Never commit real credentials or tokens.



\## 👩‍💻 Developer



\*\*Swamini Jagtap\*\*



GitHub: https://github.com/SwaminiJagtap



\---



Built with ❤️ using Google Gemini and Model Context Protocol.



